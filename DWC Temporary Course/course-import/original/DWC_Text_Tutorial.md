# AI Literacy, Vibe Coding and Web Application Development

**A Practical & Comprehensive Approach | Text-based learner edition**

Digital Wealth Creators (DWC) · Beginner, Intermediate and Advanced · 30 core modules plus Module 02B.

This course is a guided, self-paced practical manual. It preserves the original curriculum and adds step-by-step instructions for the DWC Demo Store. It is not a record of live authenticated demonstrations. Menus, quotas, model availability, payment eligibility and service terms may differ by account, region and date. Follow current official documentation; if a control is missing, record a blocker and use the indicated fallback. No purchase, billing activation, production DNS change, public launch or live payment is required or authorised by this course.

## How to study

1. Read each module's objective and concepts. Open the official service link where needed and perform authentication yourself. Use a dedicated learning account and fictional data.
2. Follow the numbered walkthrough. Copy the implementation prompt to ChatGPT, Stitch, AI Studio or Antigravity as appropriate; review the proposed plan before authorising changes. For setup-only tasks, ask for explanation, not code.
3. Perform the checks and save actual evidence: screenshots with secrets masked, test logs, commit IDs and redacted error messages. Mark each checkpoint PASS, FAIL, MOCK ONLY or NOT TESTED. Do not invent results.
4. Complete the practical assignment and knowledge check before progressing. Use the labs supplied in the ZIP when live services are unavailable. Local testing is optional; offline deployment is not compulsory.

## The continuous capstone

Build an original learning webstore for a fictional digital prompt guide (₦2,000) and printed workbook (₦5,000). A single ₦1,000 shipping fee applies when any physical product is present. These are training assumptions, not DWC sales prices. The digital-only basket totals ₦2,000; physical-only ₦6,000; mixed ₦8,000 for one of each. No real money, addresses, customer accounts or digital fulfilment are processed by the supplied simulator.

**Core workflow:** ChatGPT (requirements and prompt engineering) → Google Stitch (UI/UX) → Google AI Studio (primary build and iteration) → database, authentication, email and test payments → GitHub → compatible hosting and testing. Antigravity is introduced at advanced level for repo-scale work, debugging and DevOps.

## Account and tool preparation

| Tool | Purpose | When required |
|---|---|---|
| [ChatGPT](https://chatgpt.com/) | Requirements, prompts, troubleshooting | Module 01 onward |
| [Google Stitch](https://stitch.withgoogle.com/) | UI/UX design | 04 |
| [Google AI Studio](https://aistudio.google.com/) | Primary development | 05 onward |
| [GitHub](https://github.com/) | Version control | 08 onward |
| [Vercel](https://vercel.com/) | Compatible personal learning deployments | 08, 16 |
| [Supabase](https://supabase.com/) | Database, auth and storage | 09–12 |
| [Firebase](https://console.firebase.google.com/) | Alternative auth/backend | 10 |
| [Resend](https://resend.com/) | Transactional email | 14 |
| [Paystack](https://paystack.com/) / [Flutterwave](https://flutterwave.com/) | Test-mode payment | 15 |
| [Cloudflare](https://cloudflare.com/) | DNS, HTTPS, security | 17 |
| [Google Search Console](https://search.google.com/search-console/) / [Google Analytics](https://analytics.google.com/) | Search and measurement | 18 |
| [Google Antigravity](https://antigravity.google/) | Advanced agentic development | 20 onward |
| [Node.js](https://nodejs.org/) / [Git](https://git-scm.com/) | Optional desktop labs, local testing and version control | 02B, 21 onward |

**Cost rule:** Vercel Hobby is for personal, non-commercial use; do not host a commercial store or paid service on that plan. Verify all other free-tier and commercial terms, quotas, region availability and billing requirements before proceeding. If access is blocked, use the supplied mock lab and record the limitation.

## Fundamental coding literacy

HTML defines structure, CSS appearance, and JavaScript behaviour. A frontend runs in the browser; the backend validates requests and controls access; a database persists structured data. An API is a defined way for software to communicate. JSON is a common data format. A function takes inputs and returns a result. A condition chooses between actions. A programming loop repeats operations; a prompt engineering loop iterates on AI outputs using evidence. They are related concepts but not the same.

Example: a `for...of` loop calculates the subtotal in kobo. A bounded `while` loop can repeat a safe simulated operation, but must stop after a maximum number of attempts.

```js
const items = [{price: 200000, qty: 1}, {price: 500000, qty: 1}];
let subtotal = 0;
for (const item of items) subtotal += item.price * item.qty;
console.log(subtotal); // 700000 kobo = NGN 7,000, before shipping
let attempts = 0;
while (attempts < 3) {
  attempts += 1;
  console.log(`Practice attempt ${attempts}`);
}
```

To practise, paste into a browser developer console on your own blank page or run in a local Node.js file; never paste untrusted code into a logged-in website. Change quantity to 2 and calculate the expected result before running again. Production retry loops require safe idempotency and error handling.


---

# Module 01: AI literacy and tool setup

**Level:** Beginner

**Learning objective:** Explain the stack and set up learning accounts

## Start with the problem
DWC Demo Store sells a downloadable prompt guide and a printed workbook. Identify the buyer, desired outcome and three checkout journeys. A website presents content; a web app performs workflows and stores state.

## Open tools before prompting
Open ChatGPT, Stitch, AI Studio, GitHub, Supabase, Vercel, Resend and Paystack. Check account access, plan terms, region and quota. Antigravity is optional until advanced level. Never paste secrets or buy credits for a lab.

## Understand the architecture
ChatGPT specifies; Stitch designs; AI Studio builds. Browser frontend calls a server backend; the database stores orders; storage delivers files. GitHub records changes; Vercel hosts a compatible build.

## Practise and verify
Write a one-page brief and inventory with columns: tool, purpose, access, plan, quota and billing. Use fictional customers and no real money. Compare AI output against primary sources; record assumptions.

## Checkpoint
Explain why a pretty checkout is not proof of payment. Evidence: tool inventory, product brief and three expected customer journeys. Responsible AI means human review, privacy and attribution.

## Step-by-step practical walkthrough

1. Create a folder named dwc-demo-store and a notebook or text file named tool-inventory.md. Use a desktop browser and a dedicated learning email; enable MFA where supported.
2. Open ChatGPT, Stitch, AI Studio, GitHub, Vercel, Supabase, Resend and Paystack using the official links below. Select sign in or sign up as applicable, complete authentication yourself and check the dashboard. Do not enter payment details or secrets in prompts. Keep Antigravity for Module 20.
3. Record each service's available plan, model quota, region, billing status and purpose. For Firebase, Cloudflare, Google Search Console, Analytics and Flutterwave, bookmark their sites for the relevant modules; no need to create unnecessary projects today.
4. Open practice_store.html in the supplied pack. Add the digital guide and check the displayed total of ₦2,000; reset and add the printed workbook, expecting ₦6,000 with shipping; reset and add both, expecting ₦8,000.
5. Write three customer journeys and a one-page definition of the problem. If a website blocks access, record the error and use the practice store instead; do not create duplicate accounts to evade quotas.
6. Evidence: access inventory, three observed totals and a brief. Continue only after you can explain frontend, backend, database and hosting.

## Practical assignment
Open each core tool in its own browser tab; verify access, free-learning eligibility and account security; create a project folder and a tool inventory. Write the DWC Store brief and draw the frontend/backend/database map.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Explain the stack and set up learning accounts. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open each core tool in its own browser tab; verify access, free-learning eligibility and account security; create a project folder and a tool inventory. Write the DWC Store brief and draw the frontend/backend/database map. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Which tool is the primary application builder in this course?
- Google AI Studio
- Google Stitch
- Resend

Correct answer: Google AI Studio.

## Reference links (verify current controls and terms)
- https://chatgpt.com/
- https://stitch.withgoogle.com/
- https://aistudio.google.com/
- https://github.com/
- https://supabase.com/
- https://vercel.com/
- https://resend.com/
- https://paystack.com/
- https://antigravity.google/

---

# Module 02: Prompt engineering

**Level:** Beginner

**Learning objective:** Write precise, reusable and testable AI prompts

## Weak versus strong
Weak: Build a modern store. Strong: Define the audience, products, roles, constraints, mobile screens and tests. Ask for clarification before making decisions about price, shipping or fulfilment.

## Prompt structure
Specify role, goal, context, inputs, constraints, output format and acceptance tests. Include exclusions: no real payment, no secrets, no new paid dependency. Ask for a plan before code.

## Worked example
Prompt: Design DWC Demo Store with a NGN 2,000 digital guide and NGN 5,000 printed workbook. Shipping is NGN 1,000 for physical baskets only. Show separate fulfilment after one verified mixed payment.

## Iterate deliberately
Ask ChatGPT to identify missing rules, then revise one requirement at a time. Use reference screenshots only with permission. Save prompt, response, assumptions, corrections and results. Limit repeated broad prompts.

## Checkpoint
A digital-only cart must never ask for a shipping address. Test that observable behaviour rather than requesting a beautiful site. Evidence: prompt versions and a three-journey acceptance matrix.

## Step-by-step practical walkthrough

1. Open ChatGPT and begin a new chat labelled DWC Demo Store. Enter the weak prompt “Build a modern webstore.” Read the answer without treating it as a specification.
2. Now enter: “Act as a product analyst. Design a learning webstore selling a ₦2,000 digital guide and ₦5,000 printed workbook. One ₦1,000 shipping fee applies only when any physical item exists. No real payments. Identify user roles, screens, data, edge cases and acceptance tests. Ask about unresolved rules; do not write code yet.”
3. Compare the two responses for missing requirements. Ask the model to list assumptions and propose testable criteria. Reject invented pricing or unsupported services.
4. Save the agreed requirements to PRODUCT_SPEC.md, and write a test for digital-only, physical-only, mixed and empty cart. Ask for a single revision, not an entire rewrite.
5. Record the exact prompt, output, review and next prompt. When the response looks plausible but a requirement is omitted, quote that requirement and ask for a revised acceptance criterion.
6. Evidence: two prompts, a comparison table and approved requirements. Proceed to the dedicated loop before designing screens.

## Practical assignment
Submit a vague prompt to ChatGPT, then the structured store prompt. Compare the missing shipping rules and ask for clarification. Save both responses, revise one rule and create acceptance tests for all three baskets.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Write precise, reusable and testable AI prompts. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Submit a vague prompt to ChatGPT, then the structured store prompt. Compare the missing shipping rules and ask for clarification. Save both responses, revise one rule and create acceptance tests for all three baskets. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Which prompt requirement is objectively testable?
- Digital-only orders never require an address
- Make the app more modern
- Use an impressive interface

Correct answer: Digital-only orders never require an address.

## Reference links (verify current controls and terms)
- https://chatgpt.com/
- https://ai.google.dev/gemini-api/docs/prompting-strategies

---

# Module 02B: The prompt engineering loop — practical laboratory

**Level:** Beginner (with optional coding practice)

**Learning objective:** Produce a precise prompt, evaluate a real result against acceptance criteria, diagnose a defect, request a scoped correction and validate the result without introducing regressions.

## The method

Define → Prompt → Generate → Inspect → Test → Diagnose → Refine → Retest → Accept or escalate. Every iteration should address an evidenced gap, not simply say “make it better”. Stop after a bounded number of attempts or when all agreed tests pass. Record unresolved blockers rather than declaring success. A programming loop repeats code; the prompt engineering loop is a controlled human/AI review cycle.

## Walkthrough A: use the simulator without installing anything

1. Extract the training ZIP and open `practice_store.html` in your browser. Click Reset. The empty basket must prevent checkout.
2. Select the digital guide. Confirm ₦2,000, no delivery address, and a simulated download message only after clicking simulated payment. Record the result.
3. Reset and select printed workbook. Clear the fictional address and click simulated payment. The exercise must block checkout. Enter a fictional address and try again; expect simulated confirmation and ₦6,000 total.
4. Select both products; confirm ₦8,000 and both fulfilment messages. Record actual observations. This is a browser-only simulation, not real payment or download security.
5. Imagine a faulty AI-generated checkout displayed ₦3,000 for digital-only. Write a correction prompt using the format below, then compare your prompt with the example. The fault is deliberately hypothetical in this walkthrough; the next lab contains a real failing fixture.

## Walkthrough B: run a real failing test and correct it

The supplied `labs/prompt_loop` folder contains a deliberately broken JavaScript implementation, nine Node tests, a reference correction and previous logs. Install a supported Node.js LTS runtime only if you choose this optional local coding exercise. Extract the ZIP, open a terminal in `labs/prompt_loop` and make a backup copy of `checkout.mjs` before editing. Run:

```bash
node --version
node --test checkout.test.mjs
```

Expected baseline: 7 pass, 2 fail. The digital-only test and the client-price-ignored test fail because `const shipping=100000;` unconditionally adds ₦1,000. Read the failing assertion and compare expected and actual values. Tests use kobo, not naira.

### Copy-ready diagnostic prompt

> Act as a senior JavaScript developer and test reviewer. Read the attached checkout.mjs, checkout.test.mjs and redacted failing test output. Expected digital-only total is 200000 kobo with no shipping. Physical-only and mixed orders must retain the 100000 kobo shipping fee. Diagnose the root cause before editing. Propose the smallest change to the shipping calculation; preserve validation, currency, API contract and payment verification. Do not add dependencies, weaken tests, modify unrelated files or deploy. Show the exact diff, why it works, commands to rerun tests, and remaining limitations. Wait for approval before applying the change.

6. Submit your own files and actual error output to ChatGPT or AI Studio (if accessible). Inspect the suggested diff. Do not assume the AI executed tests. Confirm it changes only the necessary calculation. A reference correction is:

```js
const shipping = physical ? 100000 : 0;
```

7. Apply the approved correction in your working copy; if the AI is unavailable, use the included `checkout.fixed.mjs` as reference. Rerun `node --test checkout.test.mjs`. The expected result is 9 passing tests. Keep the original broken fixture for later learners.
8. Ask for an independent review: “Review this diff against the original business rules. Identify new regressions or missing test cases. Do not edit code.” Verify findings independently; add an appropriate extra test only if it covers a missing behaviour.
9. Record the prompt and observed output, diff, actual test results and decision. If results fail, give the next prompt the exact failing evidence and repeat within a maximum of three attempts; then stop and escalate.

## Copy-ready prompt template

```text
ROLE: [relevant specialist]
CONTEXT: [project, current version, relevant files]
GOAL: [one observable outcome]
EVIDENCE: [actual error, expected vs observed result]
CONSTRAINTS: [preserve existing functionality, no secrets or billing]
DELIVERABLE: [plan, minimal diff, tests, limitations]
ACCEPTANCE: [specific passing conditions]
STOP: [ask before destructive changes or deployment]
```

## Iteration log example

| Iteration | Evidence | Action | Acceptance |
|---|---|---|---|
| Baseline | 2 tests fail in broken fixture | Diagnose unconditional shipping | FAIL |
| Corrective prompt | Digital-only shipping must be zero | Propose scoped conditional shipping | Review required |
| Retest | Reference implementation: 9 tests pass | Review actual results and diff | PASS for supplied fixture only |

The recorded 7/9 and 9/9 results describe the supplied local fixture, not an external AI session or real payment system. You must run and record your own results. No actual API call or provider authentication is necessary to complete the local exercise.

## Practical assignment and knowledge check

Create a separate prompt-loop log and repeat the method for a different defect (e.g. invalid quantity). Explain why the visual preview alone cannot establish server correctness. What should you do when an AI reports success but the tests fail? **Answer:** trust the reproducible test evidence, provide the discrepancy and request a scoped correction; do not classify the feature as complete.


---

# Module 03: Product specification and reference websites

**Level:** Beginner

**Learning objective:** Convert market needs and reference patterns into requirements

## Discover before designing
Identify the audience, business problem, competitors and success criteria. Separate must-have features from later ideas. Interview potential users; do not copy competitor branding or protected assets.

## Reference website review
Choose two legitimate reference sites. Compare navigation, card hierarchy, search, checkout friction and mobile accessibility. Capture only necessary approved screenshots. Describe patterns in words rather than cloning a site.

## Define the product
Pages: catalogue, product detail, cart, checkout, order status, account and admin. Roles: guest, customer and admin. Specify loading, empty, error and forbidden states plus refund and support paths.

## Create the specification
Record PRODUCT_SPEC.md with scope, functional rules, data, non-functional requirements and acceptance criteria. Ask AI to map screens to requirements; review ambiguities and remove invented features.

## Checkpoint
Evidence: requirements traceability matrix linking requirement ID, screen, test and result. A reference design is inspiration, not permission to reproduce content or a working backend.

## Step-by-step practical walkthrough

1. Open two authorised reference stores and inspect catalogue, product details, cart, checkout and mobile layouts; avoid copying protected branding, images or text.
2. Create a requirements table with columns user story, business rule, screen, acceptance test and priority. Separate must-have features from optional AI recommendations, reviews and vendor dashboards.
3. Ask ChatGPT to turn your observations into an original information architecture and data model. Attach permitted screenshots or URLs; if it cannot access a URL, supply your own notes and say what they represent.
4. Create PRODUCT_SPEC.md, TEST_PLAN.md and a sitemap. Approve customer and administrator roles; vendor access is optional until the SaaS lesson.
5. Inspect the specification for missing checkout errors, accessibility, currency and private downloads. If the AI invents features, remove them and record the decision.
6. Evidence: original brief, sitemap and requirements traceability matrix. Use these in Stitch.

## Practical assignment
Review two permitted reference sites and record navigation, layout, mobile and accessibility patterns. Fill the requirements template with screen IDs and acceptance tests, and ask AI to identify ambiguities before generating designs.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Convert market needs and reference patterns into requirements. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Review two permitted reference sites and record navigation, layout, mobile and accessibility patterns. Fill the requirements template with screen IDs and acceptance tests, and ask AI to identify ambiguities before generating designs. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is a legitimate use of a reference website?
- Extract general design patterns and create an original implementation
- Copy its proprietary images and code
- Assume its hidden backend works the same way

Correct answer: Extract general design patterns and create an original implementation.

## Reference links (verify current controls and terms)
- https://www.w3.org/WAI/standards-guidelines/wcag/
- https://developer.mozilla.org/

---

# Module 04: Google Stitch UI and UX

**Level:** Beginner

**Learning objective:** Design and review mobile-first screens

## Start with an approved brief
Open Stitch and create a design using the structured prompt. Request a consistent palette, typography, spacing and reusable components. Use the supplied fictional products, not real customer data.

## Review five screens
Catalogue: distinguish digital and physical. Detail: price and fulfilment. Cart: quantities. Checkout: conditional address and shipping. Confirmation: delivery summary and digital access after payment.

## Revise using evidence
Check keyboard focus, labels, contrast, small screen layout and responsive desktop. Ask for one precise revision, such as a visible digital download label. Include empty and error states.

## Transfer approved design
Save design artifacts or supported export. Use the current Stitch export or AI Studio handoff if available; otherwise attach screenshots and the spec in AI Studio. Design output is not verified business logic.

## Checkpoint
Evidence: five approved screens and three checkout walkthroughs. Inspect the supplied offline practice store to compare intended behaviours. Never claim the design itself processes payments.

## Step-by-step practical walkthrough

1. Visit https://stitch.withgoogle.com/ and sign in with your learning Google account. Start a design project using the available creation control. Paste the approved brief and request mobile-first original screens.
2. Generate catalogue, product detail, cart, checkout, confirmation, account and admin views. Request green and gold accents, legible typography, visible focus, clear product type badges and meaningful empty/error states.
3. Use the design preview or available editing controls to compare desktop and mobile. Ask for one change at a time: “In checkout, display address fields only if the basket contains a physical product; preserve all other screens.”
4. Save the approved design screenshots and any supported export. Use the available handoff to AI Studio if offered; otherwise transfer authorised screenshots and the written spec manually.
5. If the generated screens are inconsistent, specify the shared header, spacing and component rules; if export is missing, retain evidence and use the manual handoff.
6. Evidence: seven reviewed screens and a design handoff. A working payment system is not established by a design mockup.

## Practical assignment
Open Stitch; provide the approved design brief. Request catalogue, product detail, cart, checkout and confirmation. Review desktop/mobile states, then export or save approved design evidence. Compare with the bundled practice store.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Design and review mobile-first screens. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open Stitch; provide the approved design brief. Request catalogue, product detail, cart, checkout and confirmation. Review desktop/mobile states, then export or save approved design evidence. Compare with the bundled practice store. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What does a Stitch prototype establish?
- Intended interface and interaction design
- Verified payment settlement
- Enforced database access rules

Correct answer: Intended interface and interaction design.

## Reference links (verify current controls and terms)
- https://stitch.withgoogle.com/
- https://www.w3.org/WAI/standards-guidelines/wcag/

---

# Module 05: Google AI Studio Build mode

**Level:** Beginner

**Learning objective:** Navigate the primary development environment

## Start the project
Open AI Studio, enter Build mode for web apps and confirm the available runtime. Supply the approved Stitch design and product spec. Ask for a plan, file structure and sample data first.

## Inspect the workspace
Use the preview to exercise the app, inspect the generated files and identify client, server and dependency manifest. Read logs and errors before prompting. UI labels can change; follow the current documentation.

## Build the first version
Request a mobile-friendly catalogue and cart with fictional data. Implement checkout logic but use a simulated confirmation, not payment. Confirm the runtime and package scripts before adding dependencies.

## Control revisions
Ask for a small scoped change, affected files, rationale and acceptance tests. Re-run preview and inspect mobile layout. Preserve a checkpoint before major changes; avoid prompts that rewrite working code.

## Checkpoint
Evidence: working preview, source export, architecture sketch and test log. The app can be built without Antigravity. Do not assume AI Studio output is automatically a Next.js project.

## Step-by-step practical walkthrough

1. Visit https://aistudio.google.com/ and sign in. Review terms and available quota. Open the Build experience and create an app; do not connect a billed cloud project.
2. Provide PRODUCT_SPEC.md, TEST_PLAN.md and approved Stitch artifacts through supported attachments or pasted text. Ask for a phased implementation: catalogue and cart first, no external services yet.
3. Inspect the generated preview and code/file view. Find package.json, framework, start/build scripts and client/server entry points. Do not assume the export is Next.js.
4. Add the guide, workbook and mixed cart. Inspect totals and empty-cart behaviour. Use browser responsive mode or the preview's device selector to test narrow screens.
5. If preview fails, copy the actual build error without secrets. Ask for diagnosis, smallest patch and rerun. Save a working version/export before continuing.
6. Evidence: actual preview, framework inventory and four checkout cases. Continue to settings and persistent context.

## Practical assignment
Open AI Studio Build mode. Attach the product brief and exported design, ask for a file plan and build a sample-data preview. Inspect generated source and runtime, then test four baskets. Export a checkpoint.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Navigate the primary development environment. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open AI Studio Build mode. Attach the product brief and exported design, ask for a file plan and build a sample-data preview. Inspect generated source and runtime, then test four baskets. Export a checkpoint. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What should be verified before selecting a hosting provider?
- The actual generated framework and runtime
- The colour palette only
- That every app is necessarily Next.js

Correct answer: The actual generated framework and runtime.

## Reference links (verify current controls and terms)
- https://aistudio.google.com/
- https://ai.google.dev/gemini-api/docs/aistudio-build-mode

---

# Module 06: AI Studio models, settings and Markdown instructions

**Level:** Beginner

**Learning objective:** Control models, context and project instructions

## Choose the appropriate model
Review currently available model capabilities, latency and quota; do not assume the most expensive model is required. Use a smaller suitable model for routine changes and stronger reasoning only where allowed.

## Review settings safely
Inspect available Build and model settings. When exposed, temperature affects variability and output limits constrain response size. Avoid fixed values across every model; test a short task and document results.

## Create instruction files
README.md explains setup. PRODUCT_SPEC.md defines business rules. AGENTS.md gives coding constraints. TEST_PLAN.md lists acceptance tests. CHANGELOG.md records revisions. Include architecture and security notes.

## Use the files in a prompt
Ask AI Studio to read these files, summarise constraints, identify conflicting rules and propose a scoped implementation. File names alone do not guarantee tool compliance; verify generated changes and run tests.

## Checkpoint
Evidence: five Markdown files, model choice rationale, quota log and a prompt referencing the files. Never include API keys or confidential client data in project instructions.

## Step-by-step practical walkthrough

1. In the current AI Studio Build workspace, inspect available model and configuration controls; record the selected model, quota and whether a setting is for Build or a Gemini API prompt session.
2. Choose an available model appropriate for the task and budget. Use more capable reasoning only when needed. Do not assume temperature, thinking settings or API model controls are exposed in Build.
3. Add PRODUCT_SPEC.md, AGENTS.md, TEST_PLAN.md and CHANGELOG.md to the project using supported file tools or in exported code. Reference them explicitly in every major task; a Markdown file alone does not guarantee an agent reads it.
4. Ask the agent to summarise the rules from the files before editing. Check the summary against the source and correct omissions.
5. If settings are unavailable, log the limitation; use explicit prompt constraints instead. If the model changes, repeat the baseline tests.
6. Evidence: configuration record, Markdown files and correctly restated constraints.

## Practical assignment
In AI Studio check available models/settings, quota and capability. Copy the project instruction templates into the project. Ask for a constraints summary and one minimal change, then inspect source and rerun the tests.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Control models, context and project instructions. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: In AI Studio check available models/settings, quota and capability. Copy the project instruction templates into the project. Ask for a constraints summary and one minimal change, then inspect source and rerun the tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Why explicitly reference project instruction files?
- Their presence alone does not guarantee the AI follows them
- They replace all tests
- They are a safe place for API keys

Correct answer: Their presence alone does not guarantee the AI follows them.

## Reference links (verify current controls and terms)
- https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/rate-limits

---

# Module 07: Build and refine the functional application

**Level:** Beginner

**Learning objective:** Implement catalogue, cart and three checkout journeys

## Separate UI and business logic
Use product type, price in minor units and quantity. Derive shipping only if a physical item exists. Keep cart state separate from payment and fulfilment. Start with sample data and simulated results.

## Worked calculation
Digital guide NGN 2,000; printed workbook NGN 5,000; shipping NGN 1,000. Digital only = 2,000; physical only = 6,000; mixed = 8,000. No address for digital-only orders.

## Implement states
Handle empty cart, invalid quantity, missing address for physical goods, loading and failure. On the real backend, recompute totals from trusted product data; client calculations are only previews.

## Iterate and test
In AI Studio request the minimal cart change, inspect diff and test all three paths in preview. Check phone layout, keyboard use and readable errors. Keep known-good baseline and log failed cases.

## Checkpoint
Run the supplied practice_store.html for a local simulation, then repeat in your AI Studio app. Evidence: four screenshots and pass/fail records. No real payment or personal data.

## Step-by-step practical walkthrough

1. Open the existing Build project. Ask for an implementation plan split into catalogue, cart, conditional checkout, simulated order and confirmation. Approve one stage at a time.
2. Use integer amounts in kobo on the server, validate product IDs and quantities, and derive shipping from product type. Never trust a client-supplied total.
3. Add validation for empty cart and missing physical address. Use a mock order service with clearly labelled simulated status; do not claim live settlement.
4. Test digital-only ₦2,000, physical-only ₦6,000, mixed ₦8,000 and missing address rejection. Recheck after every patch.
5. If a correction breaks a previously working journey, revert the scoped change and provide the failing test to the agent. Export a known-good baseline.
6. Evidence: four passing cases and a changelog, not merely a screenshot of a beautiful store.

## Practical assignment
Open practice_store.html and calculate all baskets. In AI Studio reproduce the catalogue and conditional shipping behaviour. Run the sample Node totals tests (optional) or manually record results, including empty basket and missing address.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Implement catalogue, cart and three checkout journeys. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open practice_store.html and calculate all baskets. In AI Studio reproduce the catalogue and conditional shipping behaviour. Run the sample Node totals tests (optional) or manually record results, including empty basket and missing address. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is the mixed cart total for one of each product?
- NGN 8,000
- NGN 7,000
- NGN 6,000

Correct answer: NGN 8,000.

## Reference links (verify current controls and terms)
- https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- https://developer.mozilla.org/en-US/docs/Web/JavaScript

---

# Module 08: GitHub and initial Vercel deployment

**Level:** Beginner

**Learning objective:** Preserve code and publish a safe learning preview

## Prepare the repository
Use AI Studio's supported GitHub export or download the ZIP and import it into a private GitHub repo. Exclude .env, credentials, node_modules and private data. Keep .env.example with placeholders.

## Review first commit
Inspect package.json, lockfile, build scripts and files. Commit approved baseline, use a feature branch and review changes before merge. Record commit SHA and never publish secrets.

## Deploy a compatible preview
In Vercel import the GitHub repo, choose framework and root directory according to the actual build. Review build command and environment settings. The Hobby plan is for personal non-commercial use only.

## Verify the online result
Check preview URL, mobile screens, refresh and deep links, empty/physical/digital/mixed cart. Record build logs and deployment ID. Keep checkout simulation only; no production payment or real orders.

## Checkpoint
Evidence: GitHub commit, preview URL if approved, screenshots and rollback reference. If the build runtime is incompatible, diagnose before changing framework or buying hosting.

## Step-by-step practical walkthrough

1. Sign in at https://github.com/ and create a private learning repository called dwc-demo-store. Check that .gitignore excludes .env files and that .env.example contains placeholders only.
2. Use AI Studio's supported GitHub export/sync if available, authorise only the target repository and inspect the diff. Alternative: download the ZIP, extract, inspect files and run git init, git add ., git commit -m "Learning baseline", git branch -M main and push to your empty repo via authenticated Git.
3. Sign in at https://vercel.com/, add/import a project and select the repository. Verify detected framework, build command and environment; do not blindly deploy a standalone Node server as a static site.
4. For a personal non-commercial learning deployment only, select an eligible plan and deploy when authorised. Open the preview URL and rerun checkout tests. If terms exclude your use, use a permitted alternative or local mock.
5. If build fails, inspect deployment logs, missing environment variables, runtime and lockfile. If the project cannot run on Vercel, adapt the architecture or select Node-compatible hosting.
6. Evidence: commit SHA, deployment URL or recorded blocker, build log and smoke-test results.

## Practical assignment
Export from AI Studio to a private GitHub repository or import its ZIP. Inspect secrets, review files, save baseline SHA. If eligible, create a non-commercial Vercel preview and verify build and three journeys; otherwise record a deployment rehearsal.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Preserve code and publish a safe learning preview. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Export from AI Studio to a private GitHub repository or import its ZIP. Inspect secrets, review files, save baseline SHA. If eligible, create a non-commercial Vercel preview and verify build and three journeys; otherwise record a deployment rehearsal. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Which Vercel Hobby use is allowed by its stated plan restriction?
- Personal non-commercial learning
- A paid customer storefront
- Unlimited commercial hosting

Correct answer: Personal non-commercial learning.

## Reference links (verify current controls and terms)
- https://docs.github.com/en/get-started
- https://vercel.com/docs
- https://vercel.com/docs/plans/hobby

---

# Module 09: Supabase database design

**Level:** Intermediate

**Learning objective:** Create relational schema and enforce data access

## Model the data
Tables: products, orders, order_items, fulfilments. Use primary keys, foreign keys, CHECK constraints, timestamps and integer minor-unit amounts. Product type is physical or digital; status is explicit.

## Configure Supabase
Create an approved learning project, inspect plan and region. Apply a migration in SQL editor or supported CLI. Use synthetic records and enable row-level security (RLS) on exposed tables.

## Define policies
Public may read active products only. Customers read their own orders and items. Writes and payment state changes go through an authenticated trusted backend. Keep elevated keys server-only.

## Test with evidence
Use two test users and an unauthenticated request. Active products visible; inactive hidden; cross-user reads denied; direct unauthorised writes denied. Save versioned migration and tests.

## Checkpoint
Evidence: ER diagram, schema, policy matrix and role tests. RLS is database enforcement, not a browser filter. Database project creation is optional if only the mock lab is used.

## Step-by-step practical walkthrough

1. Open https://supabase.com/, sign in and create a dedicated learning project only on an eligible plan. Choose a region and secure database password; never record the password in screenshots.
2. Open the SQL editor and inspect labs/supabase_learning.sql. Run only in the new disposable learning project after reviewing the statements. Inspect products, orders, order_items and fulfilments in the table view.
3. Seed fictional product records and enable RLS on exposed tables. Inspect policies: public active catalogue; authenticated customers own orders; privileged writes server-only.
4. In AI Studio use a project URL and publishable key only for permitted client access. Place elevated key in server secrets if needed; never expose it. Test with two customer sessions, not with the SQL editor owner account.
5. If RLS returns no rows, check policy, authenticated session and ownership. Never disable RLS merely to make a preview work.
6. Evidence: migration file, table inspection and allowed/denied role tests; if no cloud access, review SQL and mark live tests NOT TESTED.

## Practical assignment
Inspect the sample SQL migration. In an approved Supabase test project create the schema and insert sample products. Use RLS tests to verify active catalogue and order ownership. Keep the migration in Git; do not use service credentials in browser tests.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Create relational schema and enforce data access. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Inspect the sample SQL migration. In an approved Supabase test project create the schema and insert sample products. Use RLS tests to verify active catalogue and order ownership. Keep the migration in Git; do not use service credentials in browser tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Where must RLS be enforced?
- At the database
- Only through hidden buttons
- Only in the browser's cart state

Correct answer: At the database.

## Reference links (verify current controls and terms)
- https://supabase.com/docs/guides/database
- https://supabase.com/docs/guides/database/postgres/row-level-security

---

# Module 10: Authentication and authorisation

**Level:** Intermediate

**Learning objective:** Protect sessions, roles and order ownership

## Identity versus permission
Authentication answers who is signed in; authorisation answers what that identity may do. A customer reads only owned orders, while admin access requires server-verified privileges.

## Configure auth
Enable a supported sign-in method. Configure permitted callback URLs and test confirmation, login, logout and password recovery using test addresses. Do not store passwords yourself.

## Protect every boundary
Validate session on protected server routes, check ownership, use RLS for data, and never trust a role sent by the browser. Cookie-based apps need appropriate CSRF protection and safe session handling.

## Negative tests
Sign in as customer A and attempt B's order ID; deny. Try a direct admin API call; deny. Test logged-out requests, expired sessions and invalid redirect URLs. Use synthetic identities.

## Checkpoint
Evidence: permissions matrix and screenshots of allowed and denied operations. Hiding an admin button is not access control. Avoid logging tokens or account credentials.

## Step-by-step practical walkthrough

1. In Supabase Auth, inspect providers and enable an approved test sign-in method. Set site URL and permitted redirect URLs for preview and staging; do not use broad production wildcards.
2. Build sign-up, confirmation, sign-in, sign-out and recovery using provider SDK. Use two disposable test identities with addresses you control. Protect server routes and verify user ID from session.
3. Assign administrator privileges only via a trusted server/database mechanism, never an editable profile field or browser input. Test customer A versus B and direct admin endpoint access.
4. Optional Firebase alternative: create an approved project at https://console.firebase.google.com/, register a web app, enable Authentication provider and use Firestore/Storage Security Rules if using those databases. Do not assume Supabase RLS applies to Firebase.
5. If verification mail does not arrive, check provider restrictions, test SMTP configuration and spam; if callback fails, compare exact allowed URL. Never disable email verification for production as a workaround.
6. Evidence: login/logout, recovery or blocker, two-user denial and admin authorisation tests.

## Practical assignment
Configure a permitted test sign-in flow. Create two synthetic accounts and verify session expiry, logout, owner-only order access and denied admin requests. Record positive and negative test cases.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Protect sessions, roles and order ownership. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Configure a permitted test sign-in flow. Create two synthetic accounts and verify session expiry, logout, owner-only order access and denied admin requests. Record positive and negative test cases. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is authorisation?
- Enforcement of permitted actions and resource access
- The act of selecting a theme
- Only entering a password

Correct answer: Enforcement of permitted actions and resource access.

## Reference links (verify current controls and terms)
- https://supabase.com/docs/guides/auth
- https://supabase.com/docs/guides/database/postgres/row-level-security

---

# Module 11: Environment variables and secrets

**Level:** Intermediate

**Learning objective:** Separate public configuration from server credentials

## Classify configuration
Public project URLs and publishable keys may be visible when intended; private API keys, payment secret keys and database service credentials must remain server-only. In Next.js NEXT_PUBLIC variables are exposed.

## Local and hosted settings
Use AI Studio's supported secrets/environment configuration. Include .env.example placeholders and ignore local secret files. Add deployment-specific values in host settings; do not assume automatic transfer.

## Server proxy example
Browser calls /api/order; server reads PAYSTACK_SECRET_KEY, validates input and calls the provider. Return only required data. Never send the key in a browser response or AI prompt.

## Rotate and diagnose
If a key leaks, revoke it immediately, issue a new key, update deployment settings and investigate access. Review logs, bundles and repo history; deleting a committed file does not remove the exposure.

## Checkpoint
Evidence: secret inventory, environment matrix and scan for leaked keys. Test that client bundles do not contain a synthetic secret marker. Use placeholders, not actual credentials, in submissions.

## Step-by-step practical walkthrough

1. Inspect labs/.env.example and create a local or platform secret configuration using placeholders first. Distinguish public configuration from private keys.
2. In AI Studio use supported server secret controls; in Vercel use project environment variables, selecting preview or production explicitly. Next.js NEXT_PUBLIC_ and Vite VITE_ variables are bundled into browser code; never put secret keys there.
3. Use server-only reads such as process.env.RESEND_API_KEY in a Node server; validate required variables at startup without printing values. Add .env and .env.local to .gitignore.
4. Inspect git status and tracked files, build output and browser DevTools network responses. Verify no secret appears in client bundle or logs.
5. If a key was committed or exposed, revoke/rotate it immediately, remove it from history where appropriate and redeploy; do not merely delete the file.
6. Evidence: redacted variable inventory, .env.example, ignored-file check and safe missing-variable error.

## Practical assignment
Copy .env.example to a local ignored configuration file only when needed. Classify each variable, configure the host separately, and scan the output bundle for a fake marker. Rehearse revoking a leaked placeholder.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Separate public configuration from server credentials. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Copy .env.example to a local ignored configuration file only when needed. Classify each variable, configure the host separately, and scan the output bundle for a fake marker. Rehearse revoking a leaked placeholder. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Where should PAYSTACK_SECRET_KEY be used?
- Server-side only
- A NEXT_PUBLIC variable
- A public GitHub README

Correct answer: Server-side only.

## Reference links (verify current controls and terms)
- https://nextjs.org/docs/app/guides/environment-variables
- https://vercel.com/docs/environment-variables

---

# Module 12: Storage and product fulfilment

**Level:** Intermediate

**Learning objective:** Secure digital files and physical delivery

## Model fulfilment
Physical goods require delivery details and shipment status. Digital goods require a verified entitlement. Mixed orders contain both; one paid order can create two distinct fulfilment tasks.

## Configure private storage
Create a private bucket for downloadable products. Limit file types and sizes. Keep product preview images separate from paid files. Do not expose paid files through public bucket URLs.

## Authorise downloads
Server checks identity, order ownership and verified paid status, then issues a short-lived signed URL. A signed URL can be shared until expiry; consider one-time controlled delivery if necessary.

## Test both paths
Attempt unpaid and cross-user downloads; deny. Verify paid owner download, expiry, repeated requests and failed shipment updates. Avoid storing unnecessary addresses or logging signed URLs.

## Checkpoint
Evidence: storage policy, entitlement flow and tests. Do not confuse a payment callback with verified payment. Use a placeholder PDF for practice, no customer files.

## Step-by-step practical walkthrough

1. In the learning storage project create a public bucket for approved product images and a separate private bucket for fictional digital files. Upload a harmless sample PDF/text file.
2. Create a server endpoint that checks authenticated user, paid order and matching entitlement, then creates a short-lived signed URL. Never derive authorization from a URL parameter alone.
3. Use the supplied fixture to simulate verified payment; verify physical fulfilment stays pending shipping and digital fulfilment becomes available only after simulated verification.
4. Test anonymous request, wrong user, unpaid order and valid user. Inspect download response without logging signed links. Use a mock if no provider access.
5. If a private file is available through a public URL, remove public access, invalidate links if supported and recheck policies.
6. Evidence: four access results and separate digital/physical fulfilment state.

## Practical assignment
Draw the order-to-entitlement flow, create a private storage bucket only if approved, use a dummy document and test unpaid, wrong-owner, paid-owner and expired-link scenarios. Keep signed URLs out of logs.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Secure digital files and physical delivery. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw the order-to-entitlement flow, create a private storage bucket only if approved, use a dummy document and test unpaid, wrong-owner, paid-owner and expired-link scenarios. Keep signed URLs out of logs. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
When may the server issue a paid download URL?
- After identity, ownership and paid entitlement checks
- As soon as a basket is created
- Whenever a browser says payment succeeded

Correct answer: After identity, ownership and paid entitlement checks.

## Reference links (verify current controls and terms)
- https://supabase.com/docs/guides/storage
- https://supabase.com/docs/guides/storage/security/access-control

---

# Module 13: Free APIs and rate-limit management

**Level:** Intermediate

**Learning objective:** Integrate external APIs reliably and within limits

## Choose a suitable API
Read terms, attribution, authentication, free quota and commercial restrictions. Public access is not necessarily free commercial use. Examples: country metadata or weather data for a suitable feature.

## Server-side integration
Define request/response shape and validate input. Use a server proxy when keys or sensitive data are involved. Set timeouts, allowlisted destinations, response size limits and schema validation.

## Handle failures
On 429, respect Retry-After when provided; use bounded exponential backoff and jitter. Cache permitted responses, debounce searches, limit concurrency and stop when budget is exhausted. Do not bypass quotas.

## Work with fixtures
Simulate 200, 400, 429, 500 and timeout responses. Ask AI Studio to implement a friendly fallback and avoid exposing raw secrets or sensitive payloads. Add usage logging without personal data.

## Checkpoint
Evidence: API selection table, mock integration, rate-limit test and cost ceiling. API key and service approval are optional; do not activate billing for the training lab.

## Step-by-step practical walkthrough

1. Choose a genuinely suitable API, such as country metadata for delivery selection. Read provider documentation, authentication, attribution, limits and commercial terms. Record decision; a public endpoint is not necessarily commercially free.
2. Begin with labs/api_payment_fixtures.json or create fixtures for 200, 400, 429, 500 and timeout. Build an adapter with an explicit allowlisted host, timeout and validated response schema.
3. If eligible, call the documented endpoint from a controlled server or browser as appropriate; no secret in client. Cache only permitted data, debounce repeated searches, limit parallel calls and log counts.
4. On 429 honour Retry-After when provided, use bounded exponential backoff with jitter, then stop and show a friendly fallback. Avoid retrying unsafe writes without idempotency.
5. Use a small prompt scope and specify token/output budget; batch related tasks without resending huge context; use fixtures rather than unnecessary model calls. Never circumvent provider limits with extra accounts.
6. Evidence: provider terms record, fixture tests and graceful fallback; actual API calls optional.

## Practical assignment
Choose a public API and complete the API evaluation worksheet. Use the fixture JSON for 200, 429 and error responses. Ask AI Studio to add timeout, cache and bounded retry logic. Test without sending network requests first.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Integrate external APIs reliably and within limits. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Choose a public API and complete the API evaluation worksheet. Use the fixture JSON for 200, 429 and error responses. Ask AI Studio to add timeout, cache and bounded retry logic. Test without sending network requests first. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is the appropriate response to a 429?
- Respect retry guidance and reduce request rate
- Create extra accounts to evade quotas
- Retry continuously with no delay

Correct answer: Respect retry guidance and reduce request rate.

## Reference links (verify current controls and terms)
- https://ai.google.dev/gemini-api/docs/rate-limits
- https://ai.google.dev/gemini-api/docs/pricing
- https://open-meteo.com/en/docs
- https://restcountries.com/

---

# Module 14: Resend transactional email

**Level:** Intermediate

**Learning objective:** Send reliable email and configure sender domain

## Plan email events
Welcome, verification, password reset, contact form, order receipt and digital access notification. Auth-provider email flows and application transactional events are distinct; use supported SMTP/provider integration.

## Configure sender identity
Create a Resend learning account if allowed. Add an owned sending domain or subdomain and copy the exact DNS verification records shown. SPF and DKIM establish sender trust; plan DMARC reporting/alignment.

## Use a server-only key
Create an appropriately scoped API key. Store RESEND_API_KEY on the server. Send from verified identity; validate recipient and message content. Keep HTML and plain text versions with accessible links.

## Handle delivery safely
Trigger order email only after verified payment; use idempotent event records, retry transient failures and monitor bounces/complaints. Do not email reset tokens to logs or send unsolicited bulk messages.

## Checkpoint
Evidence: DNS record checklist, simulated receipt, email adapter and failure tests. A sandbox or mock is acceptable; real sending needs approved account, verified domain and quota.

## Step-by-step practical walkthrough

1. Sign in at https://resend.com/. Inspect current free plan and sender restrictions. Use an approved sender identity or sandbox/test restrictions shown in your account.
2. If domain is authorised, add a dedicated sending subdomain and copy exact SPF/DKIM or other required records into its authoritative DNS. Verify status in Resend; do not alter existing mail records blindly.
3. Create a scoped API key and store RESEND_API_KEY server-side. Use the documented SDK/API from a backend email adapter with HTML and plain-text templates; start with mock logging of event IDs only.
4. Trigger an order receipt only after verified payment; use an idempotent event record and handle temporary failure. Test using an address you control and only with approval. For Supabase Auth email, configure its supported custom SMTP separately if needed.
5. If sender is unverified, remain in mock mode. If delivery fails, inspect sender identity, recipient restrictions, quota and DNS verification; redact logs.
6. Evidence: template, mock success/failure and actual delivery receipt only if permitted. No claim of real email delivery otherwise.

## Practical assignment
Prepare a Resend account/domain verification worksheet; if no approved domain, use a mock. Review sender DNS, create receipt HTML and text, implement server adapter with test mode, simulate duplicate event and failure. Review logs without exposing recipients.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Send reliable email and configure sender domain. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Prepare a Resend account/domain verification worksheet; if no approved domain, use a mock. Review sender DNS, create receipt HTML and text, implement server adapter with test mode, simulate duplicate event and failure. Review logs without exposing recipients. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
When should an order receipt be triggered?
- After authoritative payment verification
- When the user clicks Buy
- When a digital item is viewed

Correct answer: After authoritative payment verification.

## Reference links (verify current controls and terms)
- https://resend.com/docs
- https://resend.com/docs/dashboard/domains/introduction

---

# Module 15: Paystack and international payment alternatives

**Level:** Intermediate

**Learning objective:** Implement test-mode payment and verified fulfilment

## Select provider by market
Paystack supports eligible businesses and markets; Stripe, PayPal and Flutterwave are possible alternatives depending on country, currency, compliance and fees. Verify eligibility before choosing.

## Create test transaction
Server recomputes amount in minor units, creates a pending order and unique reference, then initializes checkout using a test secret key. Browser receives only the permitted checkout information.

## Verify before delivering
Server checks provider status, reference, amount, currency and order mapping. Verify webhook signature against the raw request body per documentation. Make fulfilment idempotent for repeated events.

## Practise failure cases
Simulate successful, declined, abandoned, wrong-amount and duplicate events. Never mark paid from redirect alone. Store minimal payment metadata, not card numbers. Reconcile refunds separately.

## Checkpoint
Evidence: test-only sequence diagram, verification logic and five results. No live keys or real charges. Live acceptance needs business verification, security review and explicit approval.

## Step-by-step practical walkthrough

1. Sign in to https://paystack.com/ and select test mode if available. Record merchant eligibility and currencies. Never use live credentials or real cards; use provider-documented test instruments.
2. On server create pending order and unique reference from validated cart; compute amount in kobo. Initialise payment using test secret; redirect using only provider-approved checkout URL/data.
3. Implement server verification of reference, success status, exact amount, currency and order mapping. Verify webhook signature against raw body according to provider docs; make settlement and fulfilment idempotent in a transaction.
4. Use fixture cases success, declined, abandoned, mismatched amount and duplicate event. Only verified success delivers a digital entitlement. Test real sandbox only with approved access.
5. For alternatives inspect Flutterwave, Stripe and PayPal official sandbox docs and regional merchant rules; implement the same adapter contract rather than changing core order logic. No live transaction.
6. Evidence: five test cases, redacted test reference if available and proof that callback alone cannot mark paid.

## Practical assignment
Use the payment fixtures to classify successful, declined, duplicate and wrong-amount events. Draft server-side transaction and webhook verification. If approved, run a Paystack sandbox transaction using official test data only.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Implement test-mode payment and verified fulfilment. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Use the payment fixtures to classify successful, declined, duplicate and wrong-amount events. Draft server-side transaction and webhook verification. If approved, run a Paystack sandbox transaction using official test data only. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What must happen before fulfilment?
- Server verifies status, reference, amount, currency and order
- Redirect displays a success page
- Client sends a paid=true flag

Correct answer: Server verifies status, reference, amount, currency and order.

## Reference links (verify current controls and terms)
- https://paystack.com/docs/payments/accept-payments/
- https://paystack.com/docs/payments/verify-payments/
- https://paystack.com/docs/payments/webhooks/
- https://docs.stripe.com/
- https://developer.paypal.com/

---

# Module 16: Advanced GitHub, Vercel and alternative cloud hosting

**Level:** Intermediate

**Learning objective:** Manage build pipelines and portable releases

## Separate development and production
Use private repo, feature branches, pull requests, lockfile and protected release branch. CI runs lint, typecheck where configured, unit tests and production build. Keep secrets out of CI logs.

## Deploy with environments
Configure preview and production separately. Verify framework, Node version, build command, runtime limits and environment variables. Check pricing and plan suitability; do not deploy a commercial app on Vercel Hobby.

## Compare alternatives
Netlify, Render and Railway may support different app/runtime patterns; Cloudflare needs compatible adapters for dynamic Next.js. Check server functions, persistent disk, background jobs, region and terms before selection.

## Portable build rehearsal
Inspect AI Studio export. For Node projects use documented start/build scripts; for Next.js distinguish static export, server runtime and adapters. Export artifact, run smoke tests, record exact commit.

## Checkpoint
Evidence: CI plan, preview/prod config, alternative host comparison and known-good deploy. Use approved free learning preview or mock evidence; do not provision paid resources.

## Step-by-step practical walkthrough

1. Create a feature branch in GitHub, inspect changes and open a pull request. Configure CI using the project lockfile and actual npm scripts. Keep main as reviewed release baseline.
2. Connect a compatible Vercel project using repository import independent of AI Studio. Set separate preview/prod variables; inspect build and function logs. Personal Hobby is not a commercial hosting plan.
3. Try alternative deployment paths on paper or approved sandbox: Netlify for supported frontend/framework adapters, Render/Railway for compatible server runtime, Cloudflare for supported Workers/adapters. Check actual plan limits and terms.
4. Run npm ci only if an npm lockfile exists; use the project's documented package manager otherwise. Run lint/test/build scripts that exist, then compare commit SHA and deployed version.
5. If deployment is wrong, revert the PR or redeploy known-good artifact; do not force push shared history. Confirm database compatibility separately.
6. Evidence: pull request, CI result, host comparison and preview smoke test or blocker.

## Practical assignment
Review GitHub CI template, map scripts to the actual generated package manifest, plan preview/production environment variables and compare alternative hosting requirements. Rehearse a release using a known-good commit and smoke tests.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Manage build pipelines and portable releases. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Review GitHub CI template, map scripts to the actual generated package manifest, plan preview/production environment variables and compare alternative hosting requirements. Rehearse a release using a known-good commit and smoke tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What determines the correct build command?
- The actual framework and package scripts
- The hosting provider's logo
- A random command generated by AI

Correct answer: The actual framework and package scripts.

## Reference links (verify current controls and terms)
- https://docs.github.com/en/actions
- https://vercel.com/docs
- https://nextjs.org/docs/app/getting-started/deploying
- https://docs.netlify.com/
- https://render.com/docs
- https://docs.railway.com/

---

# Module 17: Custom domains, DNS, Cloudflare and HTTPS

**Level:** Intermediate

**Learning objective:** Connect a domain and verify secure routing

## Domain fundamentals
Registrar owns registration; nameservers identify DNS authority; A/AAAA point to IP, CNAME aliases hostnames and TXT records hold verification data. MX handles mail. Domain registration may cost money.

## Connect the host
Add domain in Vercel or chosen host, then use its exact required DNS records. Decide canonical apex or www. Configure app subdomain and optional mail subdomain. Avoid blindly replacing existing records.

## Cloudflare and HTTPS
If using Cloudflare, check proxy compatibility and SSL mode; use valid origin certificates and Full (strict) when applicable. Verify TLS, redirect HTTP to HTTPS, and avoid redirect loops or mixed content.

## Migration rehearsal
Save DNS export, TTL, existing MX/SPF/DKIM/DMARC and rollback values. Test using a staging hostname first; update authoritative records, wait for propagation and verify both web and email.

## Checkpoint
Evidence: fictional DNS worksheet, domain map, HTTPS checklist and rollback plan. Do not buy a domain or change production DNS for this lab without approval.

## Step-by-step practical walkthrough

1. Choose a fictional domain worksheet first; use demo.digitalwealthcreators.org.ng only if owner approval is obtained. Identify registrar and authoritative DNS nameservers; export existing records before any change.
2. Add hostname in selected hosting dashboard. Copy its exact A/AAAA/CNAME/TXT requirements. If Cloudflare is authoritative, use DNS panel; otherwise use current DNS provider. Do not replace MX or sender verification records.
3. For Cloudflare proxied setup use valid origin certificate and Full (strict) where compatible; follow host instructions on proxying. Verify DNS with nslookup or dig and HTTPS by opening URL and inspecting certificate.
4. Configure canonical host/redirect, app callback URLs and permitted origin. Test HTTP-to-HTTPS, www/apex as applicable and email continuity.
5. If propagation or cert issuance fails, inspect authoritative records, conflicting records, proxy compatibility and TTL; revert to saved DNS if necessary. Never buy a domain for the lab.
6. Evidence: DNS change worksheet, HTTPS checks or marked hypothetical results.

## Practical assignment
Fill the fictional DNS worksheet, document existing records and proposed host instructions, simulate verification and rollback. If an owned approved test domain exists, connect using exact host records and verify HTTPS without touching unrelated MX records.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Connect a domain and verify secure routing. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Fill the fictional DNS worksheet, document existing records and proposed host instructions, simulate verification and rollback. If an owned approved test domain exists, connect using exact host records and verify HTTPS without touching unrelated MX records. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Which records should be used for connecting a domain?
- Exact records supplied by the chosen host
- Any IP address from a tutorial
- Delete every existing record first

Correct answer: Exact records supplied by the chosen host.

## Reference links (verify current controls and terms)
- https://vercel.com/docs/domains
- https://developers.cloudflare.com/dns/
- https://letsencrypt.org/docs/

---

# Module 18: SEO, indexing, accessibility and sharing

**Level:** Intermediate

**Learning objective:** Make public pages discoverable and usable

## Structure public content
Use descriptive title, meta description, semantic headings, unique URLs and useful product content. Add canonical URL and appropriate structured data. Do not index private accounts, test pages or checkout sessions.

## Index intentionally
Create sitemap.xml and robots.txt for intended public pages. Use noindex for preview pages when appropriate; robots.txt is not access control. Verify ownership and submit sitemap in Search Console when ready.

## Social sharing
Add Open Graph title, description, image and canonical URL. Test previews on relevant social platforms. Avoid putting customer IDs, tokens or private content into shareable links.

## Accessibility and quality
Check keyboard navigation, focus, accessible names, alt text, contrast, error messages and mobile reflow. Measure performance with browser tools and Lighthouse; treat scores as diagnostics rather than guarantees.

## Checkpoint
Evidence: metadata sample, sitemap plan, accessibility checklist and sharing preview. Indexing is not guaranteed; never publish a training sandbox as a real commercial store.

## Step-by-step practical walkthrough

1. Inspect each public page for meaningful title, description, canonical URL and one logical H1. Generate sitemap.xml and robots.txt; never rely on robots.txt to protect private pages.
2. Add appropriate Open Graph metadata and image for sharing. Use Product structured data only for real, accurate products; demo sites should be noindexed unless specifically approved for indexing.
3. If authorised for a public production domain, sign in to Search Console, add URL-prefix or domain property and verify using the exact supported method; submit sitemap, inspect URL and request indexing if appropriate. Indexing is not guaranteed.
4. Configure Google Analytics only after privacy/consent review and with a test property; avoid personal data in events. Use share preview tests and check mobile keyboard, contrast, alt text and form labels.
5. If indexing fails, inspect noindex, status codes, canonical, redirects and sitemap. If demo should remain private, use authentication, not robots.txt as security.
6. Evidence: metadata checklist, accessibility findings and search/analytics setup evidence or blocker.

## Practical assignment
Write page title, description, canonical and Open Graph values; create sitemap/robots plan. Run keyboard navigation and inspect labels/contrast. Use Lighthouse or browser diagnostics when available. Keep private routes authenticated.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Make public pages discoverable and usable. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Write page title, description, canonical and Open Graph values; create sitemap/robots plan. Run keyboard navigation and inspect labels/contrast. Use Lighthouse or browser diagnostics when available. Keep private routes authenticated. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Does robots.txt secure a private customer page?
- No, authentication and authorisation are required
- Yes, it encrypts the page
- Yes, it prevents all direct requests

Correct answer: No, authentication and authorisation are required.

## Reference links (verify current controls and terms)
- https://developers.google.com/search/docs
- https://www.w3.org/WAI/standards-guidelines/wcag/
- https://ogp.me/

---

# Module 19: Testing, security and performance

**Level:** Intermediate

**Learning objective:** Run an evidence-based release gate

## Build a test pyramid
Unit tests for totals and validation; integration for auth, RLS, email and payment; end-to-end for three customer journeys. Include mobile, keyboard, empty, failed and unauthorised paths.

## Threat model
Protect auth, role changes, payment webhooks, private files and secrets. Validate inputs, prevent injection and broken access control, rate-limit abuse, minimise personal data and scan dependencies.

## Performance review
Measure page load, interaction and layout shift; compress images, avoid huge bundles, cache safely and profile backend queries. Do not cache private responses in shared caches.

## Release gate
Run build and tests on the exact commit. Document defects, severity, reproduction, fix and retest. Review dependency licences and privacy. Block public release for critical security or payment defects.

## Checkpoint
Evidence: test report, risk register and release decision. A successful preview or AI assertion does not prove security. Use synthetic data for all tests.

## Step-by-step practical walkthrough

1. Open browser DevTools, inspect console and network; test at narrow, tablet and desktop widths. Use synthetic accounts, not real customer data.
2. Run unit tests, integration tests and browser end-to-end tests for catalogue, cart, checkout, auth and downloads. Check server validation, XSS-safe rendering, CSRF protection as applicable, RLS and least privilege.
3. Run Lighthouse or equivalent against approved local/preview site; record performance measurements and accessibility findings, not fabricated scores. Inspect dependency and secret scan results.
4. Ask AI Studio for a prioritised fix based on actual logs and one reproducible failure. Recheck the whole suite after the patch.
5. If performance falls, compare network waterfall, images, bundle size and server calls. If security fails, block release and fix boundary rather than hiding UI.
6. Evidence: test matrix, redacted logs, measurements and risk register.

## Practical assignment
Fill the test matrix, run the provided totals tests, plan live-service negative cases, inspect accessibility and mobile. Record vulnerabilities by severity and block release for critical findings. Review dependencies and personal data collection.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Run an evidence-based release gate. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Fill the test matrix, run the provided totals tests, plan live-service negative cases, inspect accessibility and mobile. Record vulnerabilities by severity and block release for critical findings. Review dependencies and personal data collection. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is acceptable evidence of readiness?
- Executed tests and resolved critical findings
- A successful screenshot alone
- An AI assurance without tests

Correct answer: Executed tests and resolved critical findings.

## Reference links (verify current controls and terms)
- https://owasp.org/www-project-top-ten/
- https://playwright.dev/docs/intro
- https://web.dev/vitals/

---

# Module 20: Antigravity introduction (advanced)

**Level:** Advanced

**Learning objective:** Understand advanced agentic development safely

## Why introduce it now
AI Studio remains the core course environment. Antigravity is an advanced option for repository-scale changes, local tools, browser tests and DevOps. It does not replace the beginner workflow.

## Prepare your workspace
Open the existing repository on an approved computer. Inspect system requirements, Node runtime and package manager. Install only approved dependencies; check plan terms and agent capabilities.

## Control agent permissions
Restrict the workspace, require approvals for destructive commands, network, credentials and deployment. Ask for plan and diffs. Never give agents unrestricted access to personal files or production secrets.

## Use a small task
Ask the agent to inspect the cart implementation, propose a fix and run tests. Review affected files, terminal output and browser evidence. Decline unnecessary rewrites and paid services.

## Checkpoint
Evidence: workspace inventory, approved plan, diff and test result. No compulsory offline deployment. Local preview is an advanced testing option; online deployment remains separately authorised.

## Step-by-step practical walkthrough

1. Open https://antigravity.google/ on a supported computer. Follow official installation/sign-in instructions for the available IDE or extension; inspect requirements and plan. Do not install unknown third-party extensions.
2. Open the learning repository or authorised exported copy as a dedicated workspace. Set conservative tool and terminal permissions, inspect agent capabilities and limit access to project files.
3. Ask the agent to read spec/test files, inspect the cart and propose one fix without editing. Review plan and approve only necessary changes; do not grant unrestricted command execution.
4. After the change, review diff, run existing tests and inspect preview. Preserve Git history and log what was done.
5. If agent wants to install dependencies, send data externally or deploy, stop and review approval, cost and necessity. If unsupported, perform the same review in AI Studio.
6. Evidence: workspace, scoped plan, diff and baseline/retest results.

## Practical assignment
For advanced learners, open Antigravity on an approved machine and import a copy of the existing repo. Review workspace permissions, plan and diff. Ask for a small cart review and verify its output independently.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Understand advanced agentic development safely. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: For advanced learners, open Antigravity on an approved machine and import a copy of the existing repo. Review workspace permissions, plan and diff. Ask for a small cart review and verify its output independently. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Is Antigravity mandatory for beginners?
- No, AI Studio remains the main environment
- Yes, before opening Stitch
- Yes, before drafting a prompt

Correct answer: No, AI Studio remains the main environment.

## Reference links (verify current controls and terms)
- https://antigravity.google/docs/home
- https://antigravity.google/docs/getting-started

---

# Module 21: Import AI Studio projects through GitHub

**Level:** Advanced

**Learning objective:** Continue the same source without rebuilding

## Export safely
From AI Studio use supported GitHub export or ZIP download. Verify files and package scripts, strip credentials and commit to a private repo. Record the baseline commit and runtime requirements.

## Import in Antigravity
Clone the authorised repo or open the extracted folder. Read README, PRODUCT_SPEC, AGENTS and TEST_PLAN. Inspect package.json and lockfile; use the project's package manager and documented commands.

## Run a baseline
Install dependencies only with approval. Use npm ci when a compatible npm lockfile exists, then run the project's build/test scripts and local preview. Save baseline test evidence before changes.

## Round trip through GitHub
Use a feature branch, review diff, commit and push only after approval. If returning to AI Studio, use its supported GitHub import and verify behaviour. Resolve conflicts intentionally; do not overwrite changes.

## Checkpoint
Evidence: baseline SHA, import checklist, test output and one reviewed commit. Preserve the same application; avoid a framework rewrite simply because a different tool is used.

## Step-by-step practical walkthrough

1. Export or sync the AI Studio app to the authorised GitHub repository. Record current SHA and ensure no secrets are tracked. Do not overwrite concurrent edits.
2. Clone with git clone using the repository URL, then cd into the folder. Inspect README, package.json and lockfile; choose supported Node version and package manager.
3. Run the documented baseline install/build/test and preview commands if available. Create git switch -c fix/checkout-validation. Open workspace in Antigravity and request a scoped patch.
4. Review git diff, run tests, commit and push after approval, then open a pull request. If returning to AI Studio, use supported GitHub import/sync and inspect conflicts before resolving.
5. If import fails, compare branch, permissions and repo visibility; use ZIP transfer as fallback, preserve history where possible and never overwrite blindly.
6. Evidence: baseline SHA, branch, test log and reviewed PR.

## Practical assignment
Export the AI Studio project and save the baseline SHA. Clone the approved repo or open its ZIP in Antigravity. Run supported install/build/test commands. Make a small change in a feature branch and review before pushing.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Continue the same source without rebuilding. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Export the AI Studio project and save the baseline SHA. Clone the approved repo or open its ZIP in Antigravity. Run supported install/build/test commands. Make a small change in a feature branch and review before pushing. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What prevents accidental loss of a working baseline?
- A recorded commit SHA and reviewed branch changes
- Deleting the repository
- Rebuilding from scratch in each tool

Correct answer: A recorded commit SHA and reviewed branch changes.

## Reference links (verify current controls and terms)
- https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- https://docs.github.com/en/repositories
- https://antigravity.google/docs/home

---

# Module 22: Agentic development, rules, skills and workflows

**Level:** Advanced

**Learning objective:** Coordinate bounded agent tasks with human approval

## Define agent roles
Planner proposes requirements; implementer edits scoped files; reviewer checks security and correctness; tester executes evidence-based checks. Roles can be one agent in separate tasks; do not assume autonomous parallelism.

## Define rules and skills
Store project rules in AGENTS.md or supported workspace instruction mechanism. Use reusable skills for test or deployment procedures only after reviewing their contents and permissions. Pin trusted dependencies.

## Workflow example
Task: add order receipt. Plan, inspect email adapter, implement mock path, test success/failure, review diff, request approval. No real email or payment by default. Keep secrets outside prompts.

## Review artifacts
Inspect implementation plans, terminal logs, diffs and browser evidence. Treat webpages and tool output as untrusted; reject embedded instructions. Limit scope, execution time and resource budget.

## Checkpoint
Evidence: agent task contract, approval log and test results. Do not grant permission for unrelated actions or automatic public deployment.

## Step-by-step practical walkthrough

1. Create a project instruction file specifying architecture, style, prohibited actions, secret policy and required acceptance tests. Inspect Antigravity's current rules/skills/workflow configuration and supported file conventions.
2. Define three bounded tasks: analyst proposes changes, implementer changes one component, reviewer checks diff and tests. A single agent can perform roles sequentially when multiple agents are unavailable.
3. Ask the agent to make a plan and stop before actions requiring external permissions. Use small tasks with explicit file boundaries, outputs and test commands.
4. Review any suggested skill/plugin code and data access before enabling it. Prefer least privilege; never automatically install untrusted skills or provide production credentials.
5. If agents conflict or duplicate changes, designate one owner per file/branch, review diffs and integrate via PR. Stop loops after a set attempt limit and escalate.
6. Evidence: project instructions, agent task record, approved diffs and test results.

## Practical assignment
Define an agent task to implement mock receipt delivery. Assign planner, implementer, reviewer and tester responsibilities. Require approval for network/destructive/deployment actions. Inspect diff and log results.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Coordinate bounded agent tasks with human approval. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Define an agent task to implement mock receipt delivery. Assign planner, implementer, reviewer and tester responsibilities. Require approval for network/destructive/deployment actions. Inspect diff and log results. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What should an agent do before an unauthorised deployment?
- Stop and request explicit approval
- Deploy immediately
- Use a new paid account automatically

Correct answer: Stop and request explicit approval.

## Reference links (verify current controls and terms)
- https://antigravity.google/docs/home
- https://antigravity.google/docs/features

---

# Module 23: Advanced prompting and context management

**Level:** Advanced

**Learning objective:** Guide complex changes without losing project context

## Set context deliberately
Provide relevant file paths, requirements, current error, expected behaviour and constraints. Ask the agent to read source rather than invent missing details. Avoid uploading entire private databases or tokens.

## Write a change contract
Example: Fix digital-only cart shipping; preserve mixed order behaviour, no new dependency, no schema change. Return plan, diff summary, tests and remaining risk. Stop and ask if assumptions conflict.

## Manage long tasks
Break work into bounded steps with acceptance criteria. Keep decisions in PRODUCT_SPEC and CHANGELOG. Use summaries and relevant files rather than repeatedly pasting long conversations. Monitor quota.

## Debug with evidence
Provide exact stack trace, reproduction steps, expected versus actual result and known-good commit. Ask for root cause, minimal fix and regression test. Verify claims by executing tests.

## Checkpoint
Evidence: scoped prompt, relevant context pack, before/after diff and regression result. A large prompt or a confident answer does not guarantee correctness.

## Step-by-step practical walkthrough

1. Start a fresh context with a compact summary: architecture, current branch, requirements, relevant files, failing tests and known constraints. Do not attach unnecessary customer data or entire repos.
2. Chain prompts: analyse requirements → propose plan → implement one patch → review independently → test. Make each output structured and feed only verified information into the next stage.
3. Use context checkpoints in CHANGELOG.md and a decision log. Ask the model to cite file paths and show evidence instead of asserting that tests ran.
4. Run a failing test before repair, then repeat full suite. For an ambiguous error, request hypotheses and discriminating tests, not a broad rewrite.
5. If context becomes inconsistent, restart from the approved summary, relevant files and actual test output. Enforce retry/time budget; if unresolved, document blocker.
6. Evidence: prompt chain, context snapshot, failing/passing logs and final human acceptance decision.

## Practical assignment
Give an agent a minimal context pack: relevant files, failing test, exact expected outcome, constraints and baseline SHA. Request root cause and regression, then compare actual diff to agreed scope.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Guide complex changes without losing project context. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Give an agent a minimal context pack: relevant files, failing test, exact expected outcome, constraints and baseline SHA. Request root cause and regression, then compare actual diff to agreed scope. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is the best debugging context?
- Reproducible steps, logs, expected result and relevant code
- An entire private production database
- Only a vague request to fix everything

Correct answer: Reproducible steps, logs, expected result and relevant code.

## Reference links (verify current controls and terms)
- https://ai.google.dev/gemini-api/docs/prompting-strategies
- https://antigravity.google/docs/home

---

# Module 24: Complex architecture and integrations

**Level:** Advanced

**Learning objective:** Design reliable boundaries and asynchronous workflows

## Choose architecture by need
Start with a modular monolith: UI, server routes, database and storage. Add queues/workers when long tasks need retries or outlive request limits. Do not split services prematurely.

## Map the order workflow
Client submits cart; server validates and creates pending order; provider verifies payment; transaction records paid status; worker creates fulfilments and sends receipt. Keep external side effects retryable.

## Contract and resilience
Validate API schemas, use unique idempotency keys, timeouts and bounded retries. Define job status, attempt count and dead-letter/manual review. Do not retry permanent failures endlessly.

## Select deployment pattern
Static frontends, serverless functions, Node servers and workers have different capabilities. Check persistence, execution time, concurrency and secrets. Use private network and least privilege for internal services.

## Checkpoint
Evidence: architecture diagram, sequence diagram, integration contract and failure matrix. Explain why a background worker may require different hosting from the frontend.

## Step-by-step practical walkthrough

1. Draw system boundaries: browser, API, DB, private storage, payment provider and email adapter. Define interfaces and trust boundaries before adding services.
2. Create API contracts for catalogue, checkout, verification and fulfilment. Specify input schemas, status codes, auth and idempotency; version the contracts.
3. Add one integration at a time using mock adapters, then provider sandbox if approved. Use a transaction or durable event/outbox design to avoid losing settlement or duplicating notifications.
4. Use test fixtures for payment success, email failure and retry. Verify the paid order persists even if email delivery fails, and duplicate webhook does not create two entitlements.
5. If integration causes coupling, extract a small adapter with stable interface; do not introduce microservices merely for complexity. Keep monitoring and secrets server-side.
6. Evidence: architecture diagram, contracts, integration failure tests and documented tradeoffs.

## Practical assignment
Draw modular architecture and order workflow. Define request schema, idempotency key, failure handling and asynchronous job responsibilities. Compare a serverless endpoint with a separate worker.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Design reliable boundaries and asynchronous workflows. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw modular architecture and order workflow. Define request schema, idempotency key, failure handling and asynchronous job responsibilities. Compare a serverless endpoint with a separate worker. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Why make fulfilment idempotent?
- Duplicate events must not create duplicate delivery
- To avoid all authentication
- To hide payment errors

Correct answer: Duplicate events must not create duplicate delivery.

## Reference links (verify current controls and terms)
- https://nextjs.org/docs
- https://nodejs.org/en/learn
- https://supabase.com/docs

---

# Module 25: SDLC, Agile, DevOps and CI/CD

**Level:** Advanced

**Learning objective:** Establish repeatable quality and release workflows

## SDLC from idea to maintenance
Discover, specify, design, implement, test, deploy, operate and improve. Use iterative increments and traceability; define acceptance before code. Maintain risk, bug and change logs.

## Agile practice
Write a user story with clear acceptance criteria. Estimate small tasks, prioritise backlog, demonstrate the increment and review feedback. Avoid treating Agile as no documentation or no plan.

## CI pipeline
On pull request run dependency install from lockfile, lint, typecheck, tests and build where applicable. Scan dependencies and secrets. Store artifacts and logs without credentials. Require review before merging.

## CD and approvals
Deploy preview on approved changes, run smoke tests and release only after gate. Use scoped deployment secrets and environment approvals. Record version and rollback plan; test database compatibility separately.

## Checkpoint
Evidence: backlog, acceptance tests, CI configuration and simulated release checklist. No automatic production deployment from an unreviewed branch.

## Step-by-step practical walkthrough

1. Create GitHub Issues or a local backlog: title, story, acceptance tests, priority and definition of done. Organise work into small increments, not one huge AI request.
2. For each increment record requirement, design, implementation, tests and release evidence. Use a feature branch and PR with reviewer checklist.
3. Adapt labs/CI.example.yml to existing scripts and runner versions. Run install, lint/typecheck where available, test, build and scans; do not print secrets or automatically deploy production.
4. Use preview deployment and smoke tests; require explicit production approval, known-good SHA and DB migration plan. Record release notes.
5. If CI fails, reproduce on same runtime/lockfile; fix failing step rather than bypassing checks. If release fails, execute planned rollback in staging.
6. Evidence: backlog, CI output, approved PR, release checklist and retrospective.

## Practical assignment
Write a user story, acceptance criteria and small backlog. Adapt the CI example to the repo. Rehearse test/build gates, preview deployment, review and release approval; record the rollback target.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Establish repeatable quality and release workflows. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Write a user story, acceptance criteria and small backlog. Adapt the CI example to the repo. Rehearse test/build gates, preview deployment, review and release approval; record the rollback target. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What should happen before merging a release change?
- Run configured checks and review the diff
- Disable all checks
- Expose production credentials in CI

Correct answer: Run configured checks and review the diff.

## Reference links (verify current controls and terms)
- https://docs.github.com/en/actions
- https://www.atlassian.com/agile
- https://owasp.org/www-project-devsecops-guideline/

---

# Module 26: Automated testing, debugging and refactoring

**Level:** Advanced

**Learning objective:** Fix defects safely and preserve behaviour

## Reproduce a bug
Example: digital-only cart shows shipping fee. Record steps, inputs, expected and actual result. Identify smallest failing test and inspect code/data flow before editing.

## Implement regression tests
Test pure total function for empty, digital, physical and mixed baskets. Add browser tests for labels, address visibility and confirmation. Test denial paths at backend; UI tests alone are insufficient.

## Refactor without feature drift
Extract repeated logic, preserve public contracts and keep changes small. Run tests before and after. Review diff for unexpected dependencies, hidden behaviour changes and security regressions.

## Use Antigravity selectively
Give exact reproduction, scope and test command. Review proposed plan and browser evidence, then run independent tests. Avoid broad self-modifying or unattended deployment tasks.

## Checkpoint
Evidence: failing-then-passing regression, reviewed diff and performance observation. If tests cannot run, report the blocker rather than mark passed.

## Step-by-step practical walkthrough

1. Run the baseline tests before editing; inspect actual failure, stack trace and relevant file. Reproduce the bug with a minimal test.
2. Ask for the smallest fix preserving behaviour. Use branch and diff to inspect changes; avoid large AI-generated refactors unless planned.
3. Run unit, integration and browser tests as appropriate. Add negative tests for missing address, invalid product quantity and mismatched payment reference.
4. Refactor only when tests pass; extract repeated logic and remove unused code after confirming references. Run build and full suite again.
5. If tests pass but bug persists, check test coverage, mock realism and environment differences. If regression appears, revert the scoped patch and investigate.
6. Evidence: reproducible defect, before/after logs, diff and regression results.

## Practical assignment
Deliberately reproduce digital-only shipping defect in a separate branch or describe the failing case using the sample tests. Fix the minimal logic, rerun tests and document before/after. Use browser tests for conditional address.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Fix defects safely and preserve behaviour. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Deliberately reproduce digital-only shipping defect in a separate branch or describe the failing case using the sample tests. Fix the minimal logic, rerun tests and document before/after. Use browser tests for conditional address. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What makes a regression test useful?
- It catches a previously failing behaviour
- It only tests unrelated code
- It automatically proves every security property

Correct answer: It catches a previously failing behaviour.

## Reference links (verify current controls and terms)
- https://playwright.dev/docs/intro
- https://nodejs.org/en/learn/test-runner/introduction

---

# Module 27: Independent Next.js and Node.js hosting

**Level:** Advanced

**Learning objective:** Choose and configure compatible hosting safely

## Match runtime to host
Next.js static export serves files but cannot run dynamic server features; Node server or Docker supports dynamic routes when correctly configured. Generic static hosting is not enough for every Node/Next app.

## Compare providers
Vercel, Netlify, Render, Railway and Cloudflare have different adapters and limits. Hostinger, DigitalOcean, Hetzner and Contabo offer VPS options; cPanel requires actual Node app support. Verify plan, region, runtime and terms.

## Deploy on a VPS (advanced)
On approved host install supported Node or Docker, build using lockfile and run documented start command. Bind app privately behind Nginx or Traefik; use TLS, firewall, non-root process, secrets and health checks.

## Operate and scale
Use systemd or PM2 for Node process supervision, or Docker Compose with restart policy. Coolify and Dokploy can automate container deployments; secure admin access. Separate apps by user/container, ports and subdomains; backup persistent data.

## Checkpoint
Evidence: hosting comparison, illustrative Compose/reverse-proxy plan and smoke checklist. No VPS rental required. Verify runtime features, build, migrations, TLS, backups and rollback before switching DNS.

## Step-by-step practical walkthrough

1. Inspect the exported project: static site, Next.js server or standalone Node service? Read package.json and runtime requirements. Compare provider documentation for shared hosting Node support, VPS or managed runtime.
2. For Next.js server use project install/build/start scripts; static export cannot provide dynamic server features. For Node app use documented entrypoint/start command, bind to a private port behind a reverse proxy.
3. Review labs/hosting_examples.md for illustrative Docker, systemd/PM2 and Nginx/Traefik options. On an approved server use non-root app user, firewall, TLS, secrets and restart policy; never open database/admin ports publicly.
4. Optional cPanel: verify actual Node application feature, runtime, entry point and reverse proxy support with host. If absent, use supported managed or VPS option. Do not rent a server just for training.
5. Run health endpoint, build, checkout, TLS, logs and restart checks on approved staging; if none, produce a deployment rehearsal and mark NOT TESTED. Maintain rollback artifact and data backup.
6. Evidence: hosting decision, runtime commands, environment map, smoke checklist and actual results if deployed.

## Practical assignment
Complete hosting matrix for Vercel, Netlify, Render, Railway, Cloudflare, Node-capable cPanel and VPS. Review the sample Next.js Dockerfile and Nginx plan. Map ports, DNS, TLS, persistence, process supervision and backups. No server purchase needed.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Choose and configure compatible hosting safely. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Complete hosting matrix for Vercel, Netlify, Render, Railway, Cloudflare, Node-capable cPanel and VPS. Review the sample Next.js Dockerfile and Nginx plan. Map ports, DNS, TLS, persistence, process supervision and backups. No server purchase needed. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Which deployment supports dynamic Next.js server features when configured correctly?
- A compatible Node.js server or Docker runtime
- Static HTML hosting alone
- A domain registrar without a runtime

Correct answer: A compatible Node.js server or Docker runtime.

## Reference links (verify current controls and terms)
- https://nextjs.org/docs/app/getting-started/deploying
- https://nextjs.org/docs/app/guides/self-hosting
- https://docs.docker.com/guides/nextjs/
- https://developers.cloudflare.com/workers/
- https://coolify.io/docs
- https://docs.dokploy.com/

---

# Module 28: Multi-tenancy and SaaS development

**Level:** Advanced

**Learning objective:** Isolate tenant data and enforce entitlements

## Model tenants and memberships
A tenant is an organisation or account scope. Use tenants, memberships, projects and entitlements; add tenant_id to scoped records. A user may belong to more than one tenant with different roles.

## Enforce boundaries
Validate membership on server and RLS policy. Never trust a tenant ID from the URL without checking membership. Scope storage paths and background jobs; quotas and admin operations must use verified tenant context.

## Subscription concepts
Define plans, limits, usage ledger, billing state and entitlement rules. Verify payment events server-side, process idempotently, and handle grace, cancellation and refund policies. No live billing in course.

## Test isolation
Create two fictitious tenants, users and jobs. Cross-tenant read/write/download denied. Test quota concurrency, role downgrade, cancellation and membership removal. Prevent leakage via caches and logs.

## Checkpoint
Evidence: tenant ERD, policy matrix, test cases and unit economics model. Do not claim production isolation without independent testing.

## Step-by-step practical walkthrough

1. Extend the data model with tenants, memberships, tenant-scoped products/orders and entitlements. Include tenant_id in relevant constraints and indexes. Keep existing single-store app working.
2. Implement server tenant selection from verified membership; RLS must enforce tenant access even if client passes a different tenant ID. Scope cache keys, private storage and background jobs.
3. Define plans, quotas, billing state, cancellation and grace behaviour without activating live billing. Update entitlement only after verified provider event; use atomic quota counters.
4. Create tenant A and B and two users. Test cross-tenant read/write/download denied, membership removal, role downgrade and quota race cases.
5. If isolation fails, block release; repair policy and server logic, and review cache/job/log leakage. Do not rely on a subdomain alone for isolation.
6. Evidence: tenant diagram, policy matrix, negative tests and cost assumptions.

## Practical assignment
Draw tenant schema and role matrix. Design policies for tenant membership, project scope, file paths and background jobs. Simulate quota and two-tenant attacks using fictional IDs. Draft subscription rules without live billing.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Isolate tenant data and enforce entitlements. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw tenant schema and role matrix. Design policies for tenant membership, project scope, file paths and background jobs. Simulate quota and two-tenant attacks using fictional IDs. Draft subscription rules without live billing. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What must a server verify when receiving tenant_id?
- Authenticated membership and permission
- Only that the ID is formatted correctly
- The customer's chosen colour scheme

Correct answer: Authenticated membership and permission.

## Reference links (verify current controls and terms)
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://owasp.org/www-project-top-ten/

---

# Module 29: Monitoring, backups, migration, recovery and rollback

**Level:** Advanced

**Learning objective:** Operate reliable releases and recover from incidents

## Monitor and alert
Track uptime, errors, latency, job failures, payment reconciliation and cost. Use structured logs with request IDs, redact sensitive data and define alert thresholds and owner. Do not expose logs publicly.

## Back up and rehearse restore
Backup database, storage, configuration and deployment references. Encrypt and restrict access; define retention, recovery point and recovery time objectives. Test restore in a separate environment.

## Migration and rollback
Take verified backups, test compatible schema migrations, deploy to staging and record known-good commit. Use backward-compatible expand/contract migrations. Rolling back code alone may not reverse data changes.

## Incident response
Detect, triage, contain, communicate, recover and review. Revoke compromised credentials, stop risky operations, preserve relevant evidence and notify as required. Reconcile payment and fulfilment after recovery.

## Checkpoint
Evidence: incident runbook, recovery drill, backup inventory and rollback decision. Simulate a failed release without touching real data or DNS.

## Step-by-step practical walkthrough

1. Record known-good commit, deployed version, migration version and environment inventory without secrets. Define uptime, error rate, latency and payment mismatch alerts.
2. Create a backup plan for database, storage and configuration with encryption, retention, restricted access, recovery point and recovery time objectives. Test restore into separate learning environment.
3. Rehearse an incident: failed checkout release. Capture logs, identify impact, pause risky actions, revert code to known-good version and re-run smoke tests. Reconcile pending orders and duplicate events.
4. For schema migrations use compatible expand/contract changes and verified backups; code rollback does not automatically undo schema/data changes. Write a specific migration recovery decision.
5. If restore is unavailable, do not report recovery as proven; record dependencies and blocker. Never restore over production without explicit approval and verified backup.
6. Evidence: incident timeline, backup/restore evidence or marked rehearsal, rollback record and post-incident actions.

## Practical assignment
Draft a runbook with backup inventory, RPO/RTO, restore test, alert owner and known-good commit. Simulate a broken release and decide whether code rollback is compatible with database changes. Write incident communications.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Operate reliable releases and recover from incidents. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draft a runbook with backup inventory, RPO/RTO, restore test, alert owner and known-good commit. Simulate a broken release and decide whether code rollback is compatible with database changes. Write incident communications. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
Does a code rollback automatically undo database changes?
- No, schema/data compatibility must be assessed separately
- Yes, always
- Only if the app uses a custom domain

Correct answer: No, schema/data compatibility must be assessed separately.

## Reference links (verify current controls and terms)
- https://docs.github.com/en/actions
- https://supabase.com/docs/guides/platform/backups
- https://nextjs.org/docs/app/guides/self-hosting

---

# Module 30: Commercialisation and international readiness

**Level:** Advanced

**Learning objective:** Complete capstone and assess launch readiness

## Product and economics
Define target market, pricing, cost per transaction, support burden, refunds and margin. Include domain, hosting, storage, AI usage, email, payment and backup costs. Free learning tiers do not guarantee free commerce.

## Internationalise responsibly
Use locale-aware currency formatting, time zones, translations and accessible design. Determine merchant eligibility, tax, consumer rights and privacy obligations by market; obtain qualified advice for launch.

## Capstone release checklist
Demo all three checkout types, user isolation, private downloads, verified test payments, email mock, deployment preview, SEO, accessibility, security and rollback. Record commit and evidence for each requirement.

## Launch only after acceptance
Choose a compliant hosting plan, domain, monitoring and support workflow. Require approval for live payments and public exposure. Resolve high-risk findings, review licences and publish accurate product claims.

## Checkpoint
Submit capstone portfolio, demo video, test report, cost model and release decision. A non-commercial simulation is acceptable; certification is based on evidence, not buying paid services or claiming untested features.

## Step-by-step practical walkthrough

1. Prepare a capstone portfolio: approved product spec, original design, actual preview or local simulation, repo commit, test matrix and integration evidence. Separate completed, mock and untested features.
2. Create an economics worksheet with selling price, payment fees, email/storage/AI usage, hosting/domain, support, tax and refunds. Use current provider quotes only when verified; avoid promises of permanently free commerce.
3. Review locale formatting, currency, timezone, translations, accessibility, privacy, consumer rights, merchant eligibility, intellectual property and support. Seek qualified local advice before commercial launch.
4. Demonstrate three checkout types, auth isolation, private downloads, test payment, email failure recovery, mobile UI and rollback. Show evidence for each; do not use live payments without approval.
5. Choose a compliant commercial hosting plan only after review. Prepare help page, refund policy, monitoring and incident owner; resolve serious findings before launch.
6. Evidence: capstone acceptance report, costs, release decision and list of outstanding blockers. Certification or launch claims must match actual evidence.

## Practical assignment
Complete capstone portfolio: working prototype or mock, tests, architecture, prompt log, accessibility and cost model. Document market eligibility, privacy requirements and launch decision. Record a demo using approved software; no real customer transactions.

## Copy-ready implementation prompt
Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Complete capstone and assess launch readiness. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Complete capstone portfolio: working prototype or mock, tests, architecture, prompt log, accessibility and cost model. Document market eligibility, privacy requirements and launch decision. Record a demo using approved software; no real customer transactions. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.

## Knowledge check
What is required before a commercial launch?
- Accepted tests, compliant hosting, security and explicit payment approval
- A free plan and a logo alone
- A successful simulated payment only

Correct answer: Accepted tests, compliant hosting, security and explicit payment approval.

## Reference links (verify current controls and terms)
- https://www.w3.org/WAI/standards-guidelines/wcag/
- https://vercel.com/docs/plans
- https://paystack.com/docs/
- https://commission.europa.eu/law/law-topic/data-protection_en

---

# Capstone assessment and references

## Submission checklist

Submit a product brief and design evidence, source or mock project, Git commit where available, architecture diagram, role matrix, test results, prompt iteration log, hosting/DNS worksheet, cost and risk assessment, and a launch decision. An unavailable provider is not a passing integration test; clearly label MOCK ONLY or NOT TESTED. To be publication-ready, resolve production blockers and security issues in a separately authorised release.

Suggested assessment (100 points): requirements and UI 15; prompting and evidence 15; checkout and functional tests 20; data/auth/security 15; integration and deployment evidence 15; DevOps and recovery 10; commercial readiness and documentation 10. A serious security or unverified payment issue blocks a live launch regardless of total score. This is a proposed learning rubric, not an accredited certification.

## Companion files in the ZIP

Open `practice_store.html` for a checkout simulation. Read `labs/README.md`, `PRODUCT_SPEC.md`, `AGENTS.md`, `TEST_PLAN.md`, `hosting_examples.md`, `integrations.md`, and the other templates in `labs/`. The `prompt_loop` folder includes the broken fixture and reference solution. The SQL, CI and hosting examples are teaching templates, not deployed infrastructure. `PROMPT_LIBRARY.md` contains the original 30 implementation prompts. `ASSESSMENT_BANK.csv` contains the original knowledge checks. Use `LEARNER_PROGRESS.csv` to record module status and evidence. The standalone HTML contains the written lessons; download and extract the ZIP to access companion files.

## Selected official documentation

- [AI Studio Build mode](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) and [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Google Antigravity getting started](https://antigravity.google/docs/get-started)
- [GitHub documentation](https://docs.github.com/)
- [Vercel Hobby terms](https://vercel.com/docs/plans/hobby) and [environment variables](https://vercel.com/docs/environment-variables)
- [Supabase Auth](https://supabase.com/docs/guides/auth), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [API keys](https://supabase.com/docs/guides/getting-started/api-keys), and [storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Firebase authentication](https://firebase.google.com/docs/auth) and [security rules](https://firebase.google.com/docs/rules)
- [Resend docs](https://resend.com/docs), [Paystack verification](https://paystack.com/docs/payments/verify-payments/) and [webhooks](https://paystack.com/docs/payments/webhooks/)
- [Cloudflare DNS](https://developers.cloudflare.com/dns/), [Search Central](https://developers.google.com/search/docs), [Analytics help](https://support.google.com/analytics/)
- [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying), [self-hosting](https://nextjs.org/docs/app/guides/self-hosting), [Node.js](https://nodejs.org/en/learn), [Docker Next.js guide](https://docs.docker.com/guides/nextjs/)
- [WCAG accessibility guidelines](https://www.w3.org/WAI/standards-guidelines/wcag/)

Selected platform facts checked 30 November 2026: AI Studio Build supports iterative full-stack development; its current documented GitHub sync/import/export capabilities should be verified in the learner's account. Vercel Hobby restricts usage to personal non-commercial projects. Supabase publishable keys do not bypass RLS. Antigravity installation paths depend on the selected surface. All other external workflows remain guided instructions and require learner-side verification.

**Digital Wealth Creators (DWC)** | support@digitalwealthcreators.org.ng | https://digitalwealthcreators.org.ng | +234 803 471 0699

