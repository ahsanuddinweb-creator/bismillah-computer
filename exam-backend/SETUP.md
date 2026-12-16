# Bismillah Computer — Manual Exam & Result System

Free Google Apps Script + private Google Sheets. This version is for in-person exams and manual mark entry, not online MCQ exams.

## Workflow
1. Student registers with name, father's name (optional), mobile number and course.
2. The system creates a unique roll such as BC-2026-0001.
3. Bismillah Computer conducts the written/practical/viva exam in person.
4. Admin enters the roll, sees the matching student and enters obtained marks, total marks, pass marks and exam date.
5. The system calculates grade and Pass/Fail. A passing result gets a Certificate ID.
6. Student enters the roll on the result lookup page to view name, course, marks, grade, result and Certificate ID.
7. Certificate ID verification shows certificate details only. The original paper certificate is collected from Bismillah Computer; no student PDF download or online printing.

## One-time setup
1. Sign in to the Bismillah Computer Google account and open https://script.google.com/.
2. Create a standalone project named Bismillah Computer Exam API.
3. Copy the complete Code.gs into the Apps Script editor and save.
4. Run setupExamSystem() once and approve Google permissions.
5. Run setupManualResultSheets() once. It creates ManualStudents, ManualResults and ManualCertificates tabs.
6. Copy the one-time PRIVATE ADMIN KEY from the execution log and keep it secret. Never put it in HTML or GitHub.
7. Deploy as Web App: Execute as Me; Who has access: Anyone. Keep the generated Google Sheet private.\n8. In exam/index.html, replace PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE with the Web App URL, then deploy the Preview. Never put the Admin Key in the HTML.

## API actions
- manualRegister: public registration; fields name, fatherName, phone, course. Returns a generated roll.
- manualLookup: public roll lookup; field roll. Returns student name/course and published result rows.
- adminLogin: existing admin key login; returns short-lived admin token.
- manualSaveResult: admin only; fields adminToken, roll, course, obtained, total, passMarks, optional examDate.
- manualAdminStudents and manualAdminResults: admin-only lists.
- manualVerifyCertificate: certificate lookup by certificateID.

## Important
- This is a backend foundation. Public registration/result forms and protected admin panel still need to be connected to the deployed Apps Script URL and tested.
- Roll-only lookup means anyone who knows a roll can see that student's published name and result. Give each student their roll privately and avoid publishing a roll list.
- Do not share your Google password or admin key. Keep the Sheet private.
- Google Apps Script/Sheets have free quotas and concurrency limits; suitable for a small pilot, not guaranteed unlimited service.
- New manual certificates are stored in this new database. They are not yet connected to the separate legacy certificate verification spreadsheet/API unless that integration is explicitly added and tested.
- No production deployment or merge is included in this change.
