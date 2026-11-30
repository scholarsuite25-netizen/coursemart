# DWC — 30 scoped implementation prompts

## 01 — AI literacy and tool setup

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Explain the stack and set up learning accounts. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open each core tool in its own browser tab; verify access, free-learning eligibility and account security; create a project folder and a tool inventory. Write the DWC Store brief and draw the frontend/backend/database map. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 02 — Prompt engineering

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Write precise, reusable and testable AI prompts. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Submit a vague prompt to ChatGPT, then the structured store prompt. Compare the missing shipping rules and ask for clarification. Save both responses, revise one rule and create acceptance tests for all three baskets. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 03 — Product specification and reference websites

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Convert market needs and reference patterns into requirements. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Review two permitted reference sites and record navigation, layout, mobile and accessibility patterns. Fill the requirements template with screen IDs and acceptance tests, and ask AI to identify ambiguities before generating designs. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 04 — Google Stitch UI and UX

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Design and review mobile-first screens. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open Stitch; provide the approved design brief. Request catalogue, product detail, cart, checkout and confirmation. Review desktop/mobile states, then export or save approved design evidence. Compare with the bundled practice store. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 05 — Google AI Studio Build mode

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Navigate the primary development environment. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open AI Studio Build mode. Attach the product brief and exported design, ask for a file plan and build a sample-data preview. Inspect generated source and runtime, then test four baskets. Export a checkpoint. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 06 — AI Studio models, settings and Markdown instructions

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Control models, context and project instructions. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: In AI Studio check available models/settings, quota and capability. Copy the project instruction templates into the project. Ask for a constraints summary and one minimal change, then inspect source and rerun the tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 07 — Build and refine the functional application

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Implement catalogue, cart and three checkout journeys. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Open practice_store.html and calculate all baskets. In AI Studio reproduce the catalogue and conditional shipping behaviour. Run the sample Node totals tests (optional) or manually record results, including empty basket and missing address. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 08 — GitHub and initial Vercel deployment

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Preserve code and publish a safe learning preview. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Export from AI Studio to a private GitHub repository or import its ZIP. Inspect secrets, review files, save baseline SHA. If eligible, create a non-commercial Vercel preview and verify build and three journeys; otherwise record a deployment rehearsal. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 09 — Supabase database design

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Create relational schema and enforce data access. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Inspect the sample SQL migration. In an approved Supabase test project create the schema and insert sample products. Use RLS tests to verify active catalogue and order ownership. Keep the migration in Git; do not use service credentials in browser tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 10 — Authentication and authorisation

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Protect sessions, roles and order ownership. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Configure a permitted test sign-in flow. Create two synthetic accounts and verify session expiry, logout, owner-only order access and denied admin requests. Record positive and negative test cases. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 11 — Environment variables and secrets

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Separate public configuration from server credentials. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Copy .env.example to a local ignored configuration file only when needed. Classify each variable, configure the host separately, and scan the output bundle for a fake marker. Rehearse revoking a leaked placeholder. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 12 — Storage and product fulfilment

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Secure digital files and physical delivery. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw the order-to-entitlement flow, create a private storage bucket only if approved, use a dummy document and test unpaid, wrong-owner, paid-owner and expired-link scenarios. Keep signed URLs out of logs. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 13 — Free APIs and rate-limit management

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Integrate external APIs reliably and within limits. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Choose a public API and complete the API evaluation worksheet. Use the fixture JSON for 200, 429 and error responses. Ask AI Studio to add timeout, cache and bounded retry logic. Test without sending network requests first. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 14 — Resend transactional email

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Send reliable email and configure sender domain. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Prepare a Resend account/domain verification worksheet; if no approved domain, use a mock. Review sender DNS, create receipt HTML and text, implement server adapter with test mode, simulate duplicate event and failure. Review logs without exposing recipients. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 15 — Paystack and international payment alternatives

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Implement test-mode payment and verified fulfilment. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Use the payment fixtures to classify successful, declined, duplicate and wrong-amount events. Draft server-side transaction and webhook verification. If approved, run a Paystack sandbox transaction using official test data only. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 16 — Advanced GitHub, Vercel and alternative cloud hosting

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Manage build pipelines and portable releases. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Review GitHub CI template, map scripts to the actual generated package manifest, plan preview/production environment variables and compare alternative hosting requirements. Rehearse a release using a known-good commit and smoke tests. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 17 — Custom domains, DNS, Cloudflare and HTTPS

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Connect a domain and verify secure routing. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Fill the fictional DNS worksheet, document existing records and proposed host instructions, simulate verification and rollback. If an owned approved test domain exists, connect using exact host records and verify HTTPS without touching unrelated MX records. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 18 — SEO, indexing, accessibility and sharing

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Make public pages discoverable and usable. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Write page title, description, canonical and Open Graph values; create sitemap/robots plan. Run keyboard navigation and inspect labels/contrast. Use Lighthouse or browser diagnostics when available. Keep private routes authenticated. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 19 — Testing, security and performance

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Run an evidence-based release gate. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Fill the test matrix, run the provided totals tests, plan live-service negative cases, inspect accessibility and mobile. Record vulnerabilities by severity and block release for critical findings. Review dependencies and personal data collection. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 20 — Antigravity introduction (advanced)

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Understand advanced agentic development safely. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: For advanced learners, open Antigravity on an approved machine and import a copy of the existing repo. Review workspace permissions, plan and diff. Ask for a small cart review and verify its output independently. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 21 — Import AI Studio projects through GitHub

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Continue the same source without rebuilding. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Export the AI Studio project and save the baseline SHA. Clone the approved repo or open its ZIP in Antigravity. Run supported install/build/test commands. Make a small change in a feature branch and review before pushing. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 22 — Agentic development, rules, skills and workflows

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Coordinate bounded agent tasks with human approval. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Define an agent task to implement mock receipt delivery. Assign planner, implementer, reviewer and tester responsibilities. Require approval for network/destructive/deployment actions. Inspect diff and log results. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 23 — Advanced prompting and context management

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Guide complex changes without losing project context. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Give an agent a minimal context pack: relevant files, failing test, exact expected outcome, constraints and baseline SHA. Request root cause and regression, then compare actual diff to agreed scope. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 24 — Complex architecture and integrations

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Design reliable boundaries and asynchronous workflows. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw modular architecture and order workflow. Define request schema, idempotency key, failure handling and asynchronous job responsibilities. Compare a serverless endpoint with a separate worker. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 25 — SDLC, Agile, DevOps and CI/CD

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Establish repeatable quality and release workflows. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Write a user story, acceptance criteria and small backlog. Adapt the CI example to the repo. Rehearse test/build gates, preview deployment, review and release approval; record the rollback target. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 26 — Automated testing, debugging and refactoring

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Fix defects safely and preserve behaviour. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Deliberately reproduce digital-only shipping defect in a separate branch or describe the failing case using the sample tests. Fix the minimal logic, rerun tests and document before/after. Use browser tests for conditional address. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 27 — Independent Next.js and Node.js hosting

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Choose and configure compatible hosting safely. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Complete hosting matrix for Vercel, Netlify, Render, Railway, Cloudflare, Node-capable cPanel and VPS. Review the sample Next.js Dockerfile and Nginx plan. Map ports, DNS, TLS, persistence, process supervision and backups. No server purchase needed. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 28 — Multi-tenancy and SaaS development

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Isolate tenant data and enforce entitlements. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draw tenant schema and role matrix. Design policies for tenant membership, project scope, file paths and background jobs. Simulate quota and two-tenant attacks using fictional IDs. Draft subscription rules without live billing. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 29 — Monitoring, backups, migration, recovery and rollback

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Operate reliable releases and recover from incidents. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Draft a runbook with backup inventory, RPO/RTO, restore test, alert owner and known-good commit. Simulate a broken release and decide whether code rollback is compatible with database changes. Write incident communications. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.


## 30 — Commercialisation and international readiness

Act as a senior web application instructor. Work on the existing DWC Demo Store. Goal: Complete capstone and assess launch readiness. Follow PRODUCT_SPEC.md, AGENTS.md and TEST_PLAN.md. Task: Complete capstone portfolio: working prototype or mock, tests, architecture, prompt log, accessibility and cost model. Document market eligibility, privacy requirements and launch decision. Record a demo using approved software; no real customer transactions. Do not activate billing, real payments or real customer accounts. Provide a scoped plan, implementation steps, files affected, tests with expected results and unresolved limitations. Ask before making destructive changes, sending emails or deploying. Inspect the actual framework and runtime; preserve working functionality.
