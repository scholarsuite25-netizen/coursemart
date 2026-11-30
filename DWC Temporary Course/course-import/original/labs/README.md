# DWC practice labs and configuration templates
These are teaching examples, not a finished live store. Start with `../practice_store.html` and open module pages from `../index.html`. No installation or account required for the learning materials. AI Studio is the primary builder; Antigravity is advanced optional. No required offline deployment.

- `checkout.mjs` / `checkout.test.mjs`: dependency-free Node.js learning fixture. Run `node --test checkout.test.mjs` in this folder on a compatible installed Node runtime. Pure totals and fake verification tests, not a payment integration.
- `PRODUCT_SPEC.md`, `AGENTS.md`, `TEST_PLAN.md`, `CHANGELOG.md`: copy into the existing AI Studio project with a project-specific README. Preserve the spec and explicitly reference these in prompts.
- `supabase_learning.sql`: review and use only in a new approved learning database; not run against a real database here. Includes catalogue and owner-only read policies; backend writes and settlement are separate work.
- `.env.example`, `gitignore.example`: placeholders and secret exclusions. Adapt variable prefixes to actual stack. Never paste real secrets into AI prompts.
- `api_payment_fixtures.json`, `integrations.md`: API/Resend/Paystack/storage contracts, mock exercises and failure cases.
- `CI.example.yml`: illustrative GitHub Actions checks, not activated or executed. Adapt to actual app and review versions.
- `hosting_examples.md`: custom Node.js and Next.js hosting, Docker, reverse proxy, cPanel, DNS and migration rehearsal. Not deployed or container-tested.

For each external service verify current plan, eligibility, region, limits and licence. Real account integrations, domain registration, deployment and payments were not executed for this course.
