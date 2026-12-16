/**
 * Bismillah Computer Online Exam API — Google Apps Script
 * Run setupExamSystem() once. Deploy as Web App: Execute as Me / Anyone.
 * Keep the one-time ADMIN KEY private; never place it in frontend code.
 */
const CFG={SID:'EXAM_DB_ID',KEY:'EXAM_ADMIN_KEY',SESSION:43200,TABS:{
 Students:['StudentID','Name','Email','Phone','Hash','Salt','Status','CreatedAt'],
 Courses:['CourseID','Name','Description','Active','CreatedAt'],
 Exams:['ExamID','CourseID','Title','Minutes','PassMarks','TotalMarks','Active','CreatedAt'],
 Questions:['QuestionID','ExamID','Question','A','B','C','D','Correct','Marks','Active'],
 Attempts:['AttemptID','StudentID','ExamID','StartedAt','SubmittedAt','Score','Total','Grade','Result','CertificateID'],
 Answers:['AttemptID','QuestionID','Selected'],
 Certificates:['CertificateID','AttemptID','StudentID','ExamID','IssuedAt','Status']
}};
function setupExamSystem(){
 const p=PropertiesService.getScriptProperties();let id=p.getProperty(CFG.SID),ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.create('Bismillah Computer Exam Database');
 p.setProperty(CFG.SID,ss.getId());
 Object.keys(CFG.TABS).forEach(n=>{let s=ss.getSheetByName(n);if(!s)s=ss.insertSheet(n);if(!s.getLastRow()){s.appendRow(CFG.TABS[n]);s.setFrozenRows(1);}});
 const first=ss.getSheets()[0];if(first.getName()==='Sheet1'&&!first.getLastRow())ss.deleteSheet(first);
 if(!p.getProperty(CFG.KEY)){const k=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');p.setProperty(CFG.KEY,k);Logger.log('ONE-TIME PRIVATE ADMIN KEY: '+k);}
 Logger.log('Private database: '+ss.getUrl());return ss.getUrl();
}
function doGet(e){
 const p=e&&e.parameter?e.parameter:{};
 if(String(p.action||'')==='verify')return out(publicVerifyCertificate(p.id||''));
 return out({success:true,service:'Bismillah Computer Exam API',version:'0.2'});
}
function doPost(e){try{const raw=e.postData.contents||'{}';if(raw.length>40000)return out({success:false,message:'Request too large'});const r=JSON.parse(raw);return out(dispatch(r));}catch(x){return out({success:false,message:'Request could not be processed'});}}
function dispatch(r){switch(r.action){
 case'register':return register(r);case'login':return login(r);case'courses':return courses();case'exams':return exams(r);case'start':return start(r);case'submit':return submit(r);case'results':return results(r);case'adminLogin':return adminLogin(r);case'adminCheck':return adminCheck(r);case'adminCourse':return adminCourse(r);case'adminExam':return adminExam(r);case'adminQuestion':return adminQuestion(r);case'adminResults':return adminResults(r);case'manualRegister':return manualRegister(r);case'manualLookup':return manualLookup(r);case'manualSaveResult':return manualSaveResult(r);case'manualAdminStudents':return manualAdminStudents(r);case'manualAdminResults':return manualAdminResults(r);case'manualVerifyCertificate':return manualVerifyCertificate(r);default:return{success:false,message:'Unknown action'};}}
function register(r){const name=clean(r.name,100),email=clean(r.email,150).toLowerCase(),pw=String(r.password||'');if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||pw.length<10)return{success:false,message:'নাম, সঠিক ইমেইল ও কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন।'};const s=tab('Students'),a=rows(s);if(a.some(x=>x.Email===email))return{success:false,message:'এই ইমেইলে অ্যাকাউন্ট আছে।'};const salt=Utilities.getUuid();s.appendRow(['STU-'+uid(),name,email,clean(r.phone,25),digest(pw,salt),salt,'Pending',new Date()]);return{success:true,message:'রেজিস্ট্রেশন জমা হয়েছে। অনুমোদনের পর লগইন করতে পারবেন।'};}
function login(r){const email=clean(r.email,150).toLowerCase(),u=rows(tab('Students')).find(x=>x.Email===email);if(!u||u.Hash!==digest(String(r.password||''),u.Salt)||u.Status!=='Active')return{success:false,message:'তথ্য সঠিক নয় অথবা অ্যাকাউন্ট অনুমোদিত হয়নি।'};const t=token('student',u.StudentID);return{success:true,token:t,student:{id:u.StudentID,name:u.Name}};}
function courses(){return{success:true,courses:rows(tab('Courses')).filter(x=>String(x.Active)==='TRUE').map(x=>({id:x.CourseID,name:x.Name,description:x.Description}))};}
function exams(r){if(!student(r.token))return{success:false,message:'আবার লগইন করুন।'};return{success:true,exams:rows(tab('Exams')).filter(x=>String(x.Active)==='TRUE').map(x=>({id:x.ExamID,courseID:x.CourseID,title:x.Title,minutes:x.Minutes,total:Number(x.TotalMarks)}))};}
function start(r){const u=student(r.token),ex=rows(tab('Exams')).find(x=>x.ExamID===clean(r.examID,80)&&String(x.Active)==='TRUE');if(!u||!ex)return{success:false,message:'লগইন বা পরীক্ষার তথ্য সঠিক নয়।'};const id='ATT-'+uid(),now=new Date();tab('Attempts').appendRow([id,u.StudentID,ex.ExamID,now,'',0,ex.TotalMarks,'','','']);const qs=rows(tab('Questions')).filter(q=>q.ExamID===ex.ExamID&&String(q.Active)==='TRUE');return{success:true,attemptID:id,startedAt:now.toISOString(),minutes:Number(ex.Minutes),questions:qs.map(q=>({id:q.QuestionID,text:q.Question,options:[q.A,q.B,q.C,q.D],marks:Number(q.Marks)}))};}
function submit(r){const u=student(r.token);if(!u)return{success:false,message:'আবার লগইন করুন।'};const lock=LockService.getScriptLock();lock.waitLock(10000);try{const s=tab('Attempts'),v=s.getDataRange().getValues(),h=v[0],ix=Object.fromEntries(h.map((x,i)=>[x,i])),n=v.findIndex((a,i)=>i>0&&a[ix.AttemptID]===r.attemptID&&a[ix.StudentID]===u.StudentID);if(n<1||v[n][ix.SubmittedAt])return{success:false,message:'পরীক্ষার সেশন পাওয়া যায়নি বা জমা হয়েছে।'};const ex=rows(tab('Exams')).find(x=>x.ExamID===v[n][ix.ExamID]);if(new Date()>new Date(new Date(v[n][ix.StartedAt]).getTime()+Number(ex.Minutes)*60000+30000))return{success:false,message:'পরীক্ষার সময় শেষ।'};const qs=rows(tab('Questions')).filter(q=>q.ExamID===ex.ExamID&&String(q.Active)==='TRUE'),ans={};(Array.isArray(r.answers)?r.answers:[]).forEach(a=>{if(a&&a.id)ans[a.id]=String(a.option||'').toUpperCase();});let score=0,total=0;qs.forEach(q=>{const m=Number(q.Marks)||0;total+=m;if(ans[q.QuestionID]===String(q.Correct).toUpperCase())score+=m;tab('Answers').appendRow([r.attemptID,q.QuestionID,ans[q.QuestionID]||'']);});const passed=score>=Number(ex.PassMarks),grade=gradeFor(score,total),cert=passed?'BC-EX-'+new Date().getFullYear()+'-'+uid():'';[[ix.SubmittedAt+1,new Date()],[ix.Score+1,score],[ix.Total+1,total],[ix.Grade+1,grade],[ix.Result+1,passed?'Pass':'Fail'],[ix.CertificateID+1,cert]].forEach(([col,val])=>s.getRange(n+1,col).setValue(val));if(cert)tab('Certificates').appendRow([cert,r.attemptID,u.StudentID,ex.ExamID,new Date(),'Valid']);return{success:true,result:{score,total,grade,status:passed?'Pass':'Fail',certificateID:cert,message:passed?'মূল সার্টিফিকেট Bismillah Computer থেকে সংগ্রহ করুন।':''}};}finally{lock.releaseLock();}}
function results(r){const u=student(r.token);if(!u)return{success:false,message:'আবার লগইন করুন।'};return{success:true,results:rows(tab('Attempts')).filter(x=>x.StudentID===u.StudentID&&x.SubmittedAt).map(x=>({examID:x.ExamID,score:x.Score,total:x.Total,grade:x.Grade,status:x.Result,certificateID:x.CertificateID||''}))};}
function adminLogin(r){const saved=PropertiesService.getScriptProperties().getProperty(CFG.KEY)||'',given=String(r.adminKey||'');if(!saved||!equal(given,saved))return{success:false,message:'অ্যাডমিন কী সঠিক নয়।'};return{success:true,token:token('admin','yes')};}
function adminCheck(r){return{success:isAdmin(r.adminToken)};}
function adminCourse(r){if(!isAdmin(r.adminToken))return{success:false,message:'অনুমতি নেই।'};const id='CRS-'+uid(),name=clean(r.name,120);if(!name)return{success:false,message:'কোর্সের নাম দিন।'};tab('Courses').appendRow([id,name,clean(r.description,500),true,new Date()]);return{success:true,courseID:id};}
function adminExam(r){if(!isAdmin(r.adminToken))return{success:false,message:'অনুমতি নেই।'};const id='EXM-'+uid(),mins=Number(r.minutes),pass=Number(r.passMarks);if(!rows(tab('Courses')).some(x=>x.CourseID===r.courseID)||!clean(r.title,150)||!Number.isInteger(mins)||mins<1||mins>240||!Number.isFinite(pass)||!Number.isInteger(pass)||pass<0)return{success:false,message:'পরীক্ষার তথ্য যাচাই করুন।'};tab('Exams').appendRow([id,r.courseID,clean(r.title,150),mins,pass,0,false,new Date()]);return{success:true,examID:id};}
function adminQuestion(r){if(!isAdmin(r.adminToken))return{success:false,message:'অনুমতি নেই।'};const opts=Array.isArray(r.options)?r.options:[],correct=String(r.correct||'').toUpperCase(),marks=Number(r.marks);if(!rows(tab('Exams')).some(x=>x.ExamID===r.examID)||!clean(r.question,1000)||opts.length!==4||opts.some(x=>!clean(x,300))||!['A','B','C','D'].includes(correct)||!Number.isFinite(marks)||!Number.isInteger(marks)||marks<=0)return{success:false,message:'প্রশ্ন/অপশন/সঠিক উত্তর/নম্বর যাচাই করুন।'};tab('Questions').appendRow(['QUE-'+uid(),r.examID,clean(r.question,1000),...opts.map(x=>clean(x,300)),correct,marks,true]);const sum=rows(tab('Questions')).filter(x=>x.ExamID===r.examID&&String(x.Active)==='TRUE').reduce((a,x)=>a+Number(x.Marks||0),0);const es=tab('Exams'),d=es.getDataRange().getValues();for(let i=1;i<d.length;i++)if(d[i][0]===r.examID){es.getRange(i+1,6).setValue(sum);break;}return{success:true,totalMarks:sum};}
function adminResults(r){if(!isAdmin(r.adminToken))return{success:false,message:'অনুমতি নেই।'};return{success:true,results:rows(tab('Attempts')).filter(x=>x.SubmittedAt).map(x=>({attemptID:x.AttemptID,studentID:x.StudentID,examID:x.ExamID,score:x.Score,total:x.Total,grade:x.Grade,result:x.Result,certificateID:x.CertificateID||''}))};}
function adminSetStudentStatus(id,status){const s=tab('Students'),v=s.getDataRange().getValues();for(let i=1;i<v.length;i++)if(v[i][0]===id){s.getRange(i+1,7).setValue(status==='Active'?'Active':'Pending');return true;}return false;}
function adminSetExamActive(id,active){const s=tab('Exams'),v=s.getDataRange().getValues();for(let i=1;i<v.length;i++)if(v[i][0]===id){if(active){const ex=rows(s).find(x=>x.ExamID===id),qs=rows(tab('Questions')).filter(q=>q.ExamID===id&&String(q.Active)==='TRUE'),total=qs.reduce((n,q)=>n+Number(q.Marks||0),0);if(!qs.length||!Number.isFinite(total)||total<=0||Number(ex.PassMarks)>total)throw Error('পরীক্ষা চালু করতে আগে বৈধ প্রশ্ন যোগ করুন এবং পাস নম্বর মোট নম্বরের বেশি রাখবেন না।');s.getRange(i+1,6).setValue(total);}s.getRange(i+1,7).setValue(Boolean(active));return true;}return false;}
function student(t){const id=CacheService.getScriptCache().get('student:'+String(t||''));return id?rows(tab('Students')).find(x=>x.StudentID===id&&x.Status==='Active'):null;}
function isAdmin(t){return CacheService.getScriptCache().get('admin:'+String(t||''))==='yes';}
function token(type,id){const t=Utilities.getUuid()+Utilities.getUuid();CacheService.getScriptCache().put(type+':'+t,id,CFG.SESSION);return t;}
function tab(n){const id=PropertiesService.getScriptProperties().getProperty(CFG.SID);if(!id)throw Error('Run setupExamSystem first');return SpreadsheetApp.openById(id).getSheetByName(n);}
function rows(s){const v=s.getDataRange().getValues();return v.length<2?[]:v.slice(1).filter(a=>a.some(x=>x!==''&&x!==null)).map(a=>Object.fromEntries(v[0].map((h,i)=>[h,a[i]])));}
function digest(p,s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s+'|'+p,Utilities.Charset.UTF_8).map(b=>(b+256).toString(16).slice(-2)).join('');}
function clean(v,n){return String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);}
function uid(){return Utilities.getUuid().replace(/-/g,'').slice(0,10).toUpperCase();}
function equal(a,b){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;}
function gradeFor(s,t){const p=t?s/t*100:0;return p>=80?'A+':p>=70?'A':p>=60?'A-':p>=50?'B':p>=40?'C':'F';}
function out(x){return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);}

// ===== Manual examination, roll and result workflow =====
function setupManualResultSheets(){
 const ss=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty(CFG.SID));
 const defs={ManualStudents:['Roll','Name','FatherName','Phone','Course','RegisteredAt'],ManualResults:['Roll','Course','Obtained','Total','PassMarks','Grade','Status','ExamDate','CertificateID','UpdatedAt'],ManualCertificates:['CertificateID','Roll','StudentName','Course','IssueDate','Status']};
 Object.keys(defs).forEach(n=>{let s=ss.getSheetByName(n);if(!s)s=ss.insertSheet(n);if(!s.getLastRow()){s.appendRow(defs[n]);s.setFrozenRows(1);}});
 return ss.getUrl();
}
function manualTab(n){const id=PropertiesService.getScriptProperties().getProperty(CFG.SID);if(!id)throw Error('আগে setupExamSystem চালান');const s=SpreadsheetApp.openById(id).getSheetByName(n);if(!s)throw Error('আগে setupManualResultSheets চালান');return s;}
function manualRegister(r){
 const name=clean(r.name,100),father=clean(r.fatherName,100),phone=clean(r.phone,20),course=clean(r.course,120);
 if(!name||!phone||phone.replace(/\D/g,'').length<8||!course)return{success:false,message:'নাম, মোবাইল নম্বর ও কোর্সের নাম সঠিকভাবে দিন।'};
 const lock=LockService.getScriptLock();lock.waitLock(10000);
 try{const s=manualTab('ManualStudents'),all=rows(s);if(all.some(x=>String(x.Phone)===phone&&String(x.Course).toLowerCase()===course.toLowerCase()))return{success:false,message:'এই মোবাইল নম্বরে এই কোর্সে রেজিস্ট্রেশন আছে।'};const year=new Date().getFullYear(),roll='BC-'+year+'-'+String(s.getLastRow()).padStart(4,'0');s.appendRow([roll,name,father,phone,course,new Date()]);return{success:true,roll:roll,name:name,course:course,message:'রেজিস্ট্রেশন সম্পন্ন হয়েছে। রোল নম্বরটি সংরক্ষণ করুন।'};}finally{lock.releaseLock();}
}
function manualLookup(r){
 const roll=clean(r.roll,30).toUpperCase();if(!roll)return{success:false,message:'রোল নম্বর দিন।'};
 const st=rows(manualTab('ManualStudents')).find(x=>String(x.Roll).toUpperCase()===roll);if(!st)return{success:false,message:'এই রোল নম্বরে শিক্ষার্থী পাওয়া যায়নি।'};
 const results=rows(manualTab('ManualResults')).filter(x=>String(x.Roll).toUpperCase()===roll).map(x=>({course:x.Course,obtained:Number(x.Obtained),total:Number(x.Total),grade:x.Grade,status:x.Status,examDate:x.ExamDate,certificateID:x.CertificateID||''}));
 return{success:true,student:{roll:st.Roll,name:st.Name,fatherName:st.FatherName||'',course:st.Course},results:results};
}
function manualSaveResult(r){
 if(!isAdmin(r.adminToken))return{success:false,message:'অ্যাডমিন অনুমতি প্রয়োজন।'};
 const roll=clean(r.roll,30).toUpperCase(),course=clean(r.course,120),obt=Number(r.obtained),total=Number(r.total),pass=Number(r.passMarks),st=rows(manualTab('ManualStudents')).find(x=>String(x.Roll).toUpperCase()===roll);
 if(!st)return{success:false,message:'রোল নম্বর পাওয়া যায়নি।'};
 if(course.toLowerCase()!==String(st.Course).toLowerCase())return{success:false,message:'এই রোলের রেজিস্টার্ড কোর্সের নামের সঙ্গে মিল নেই।'};
 if(!course||!Number.isFinite(obt)||!Number.isFinite(total)||!Number.isFinite(pass)||!Number.isInteger(obt)||!Number.isInteger(total)||!Number.isInteger(pass)||total<1||obt<0||obt>total||pass<0||pass>total)return{success:false,message:'প্রাপ্ত নম্বর, পূর্ণমান ও পাস নম্বর যাচাই করুন।'};
 const status=obt>=pass?'Pass':'Fail',grade=gradeFor(obt,total),s=manualTab('ManualResults'),all=rows(s);let row=all.find(x=>String(x.Roll).toUpperCase()===roll&&String(x.Course).toLowerCase()===course.toLowerCase()),cert='';
 if(status==='Pass')cert=row&&row.CertificateID?row.CertificateID:'BC-'+new Date().getFullYear()+'-'+uid();else if(row&&row.CertificateID){const cs=manualTab('ManualCertificates'),oldCert=rows(cs).find(x=>x.CertificateID===row.CertificateID);if(oldCert){const ci=rows(cs).indexOf(oldCert)+2;cs.getRange(ci,6).setValue('Revoked');}}
 const values=[roll,course,obt,total,pass,grade,status,clean(r.examDate,20)||Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy-MM-dd'),cert,new Date()];
 if(row)s.getRange(all.indexOf(row)+2,1,1,values.length).setValues([values]);else s.appendRow(values);
 if(cert){const cs=manualTab('ManualCertificates'),existing=rows(cs).find(x=>x.CertificateID===cert);if(!existing)cs.appendRow([cert,roll,st.Name,course,new Date(),'Valid']);}
 return{success:true,result:{roll:roll,name:st.Name,fatherName:st.FatherName||'',course:course,obtained:obt,total:total,grade:grade,status:status,examDate:values[7],certificateID:cert,message:status==='Pass'?'মূল সার্টিফিকেট Bismillah Computer থেকে সংগ্রহ করুন।':''}};
}
function manualAdminStudents(r){if(!isAdmin(r.adminToken))return{success:false,message:'অ্যাডমিন অনুমতি প্রয়োজন।'};return{success:true,students:rows(manualTab('ManualStudents')).map(x=>({roll:x.Roll,name:x.Name,fatherName:x.FatherName,phone:x.Phone,course:x.Course,registeredAt:x.RegisteredAt}))};}
function manualAdminResults(r){if(!isAdmin(r.adminToken))return{success:false,message:'অ্যাডমিন অনুমতি প্রয়োজন।'};return{success:true,results:rows(manualTab('ManualResults'))};}
function publicVerifyCertificate(rawID){
 const id=clean(rawID,60).toUpperCase();
 if(!id)return{success:false,verified:false,message:'Certificate ID দিন।'};
 try{
  const manual=rows(manualTab('ManualCertificates')).find(x=>String(x.CertificateID).toUpperCase()===id);
  if(manual)return{success:true,verified:String(manual.Status).toLowerCase()==='valid',certificate:{certificateID:manual.CertificateID,studentName:manual.StudentName,roll:manual.Roll,courseName:manual.Course,issueDate:dateText(manual.IssueDate),status:manual.Status}};
 }catch(err){}
 try{
  const cert=rows(tab('Certificates')).find(x=>String(x.CertificateID).toUpperCase()===id);
  if(cert){
   const attempt=rows(tab('Attempts')).find(x=>x.AttemptID===cert.AttemptID)||{};
   const stu=rows(tab('Students')).find(x=>x.StudentID===cert.StudentID)||{};
   const exam=rows(tab('Exams')).find(x=>x.ExamID===cert.ExamID)||{};
   return{success:true,verified:String(cert.Status).toLowerCase()==='valid',certificate:{certificateID:cert.CertificateID,studentName:stu.Name||'',roll:'',courseName:exam.Title||'',issueDate:dateText(cert.IssuedAt),grade:attempt.Grade||'',status:cert.Status}};
  }
 }catch(err){}
 return{success:false,verified:false,message:'সনদটি পাওয়া যায়নি।'};
}
function dateText(v){
 if(v instanceof Date)return Utilities.formatDate(v,Session.getScriptTimeZone(),'dd/MM/yyyy');
 return clean(v,40);
}
function manualVerifyCertificate(r){
 const id=clean(r.certificateID,60).toUpperCase(),c=rows(manualTab('ManualCertificates')).find(x=>String(x.CertificateID).toUpperCase()===id);
 if(!c)return{success:false,verified:false,message:'সনদটি পাওয়া যায়নি।'};
 return{success:true,verified:String(c.Status)==='Valid',certificate:{certificateID:c.CertificateID,studentName:c.StudentName,roll:c.Roll,courseName:c.Course,issueDate:c.IssueDate,status:c.Status,notice:'মূল সার্টিফিকেট Bismillah Computer থেকে সংগ্রহ করতে হবে।'}};
}
