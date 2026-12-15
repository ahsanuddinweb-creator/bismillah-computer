# Bismillah Computer Online Exam Backend

Free Google Apps Script + private Google Sheets starter backend. **Not live until the owner configures and deploys it.**

## Owner setup
1. Sign in to the Bismillah Computer Google account and open https://script.google.com/.
2. Create a standalone project named **Bismillah Computer Exam API**.
3. Copy `Code.gs` from this folder into the Apps Script editor and save.
4. Run `setupExamSystem()` once and approve permissions.
5. In the execution log, copy the one-time **PRIVATE ADMIN KEY** and keep it confidential. Never put it in HTML, GitHub, or a public sheet.
6. Deploy → New deployment → Web app. Choose **Execute as: Me** and **Who has access: Anyone**. Copy the Web App URL.
7. Keep the generated spreadsheet private.

## Included
- Private sheets for students, courses, exams, questions, attempts, answers and certificates.
- Student registration (Pending), admin approval via Apps Script function `adminSetStudentStatus(studentID, 'Active')`, and login.
- Salted password hashes and expiring session tokens.
- Server-side answer checking and scoring; answer keys are never returned to students.
- Passing creates a unique Certificate ID. The student receives a message to collect the original certificate from Bismillah Computer.
- Admin-only course/exam/question creation and results list.
- Exam activation checks that at least one valid question exists and that the pass mark does not exceed the total question marks.
- Exam duration, pass marks and question marks are validated before saving.

## Not yet ready for public launch
- This backend is not yet connected to the public exam page.
- Cross-origin requests and each endpoint must be tested against the deployed Web App URL.
- Admin dashboard UI, account recovery, attempt limits, stronger abuse prevention, and privacy/retention notice are still needed.
- Google Apps Script/Sheets have quotas and concurrency limits; use only for a small pilot.
- Exam certificates are not automatically written into the existing certificate-verification Sheet/API. That integration must be implemented and tested separately before claiming new IDs verify.
- Do not expose the staff certificate maker to students. Students can only view results/Certificate ID; original certificate pickup is in person.
