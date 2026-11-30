# DWC existing LMS — course import package

**Confirmed enrolment fee: ₦10,000 (NGN).** 31 modules including 02B. Written course only; future videos are not included.

1. Download and extract this ZIP on your computer. Open your existing DWC web application workspace in Google Antigravity.
2. Copy the `course-import/` folder into a temporary private workspace location (outside public/static folders). Keep it out of public Git repositories and deployment artifacts. Copy or open `ANTIGRAVITY_IMPORT_PROMPT.md` and submit its complete text to Antigravity.
3. Antigravity should inspect the existing LMS, map the supplied manifest to its actual schema, import into staging, and report tests. Use existing credentials through secure configuration; do not paste secrets into prompts.
4. Review `ACCEPTANCE_CHECKLIST.md` and approve publication only after successful tests. Remove the temporary source files from deployable assets; retain a private backup.

`course-import/course-manifest.json` provides stable keys, module order, price and file paths. `modules/` contains the complete split Markdown lessons. `original/` contains all 27 original files unmodified, including HTML/Markdown reference copies and labs. The assessment import CSV adds a question for Module 02B. The original assessment CSV remains unchanged. No new LMS, runnable migration, payment gateway or production deployment is included. The manifest is portable, not a schema guaranteed to match the existing application.
