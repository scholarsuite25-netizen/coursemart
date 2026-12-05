export interface ModuleEnrichment {
  beginnerAnalogy: string;
  glossary: Array<{ term: string; plainEnglish: string }>;
  nicheTransfer: {
    bookingApp: string;
    saasApp: string;
    marketplaceApp: string;
  };
  sequencingNote?: string;
  labFiles: string[];
}

export const VIBE_CODING_MODULE_ENRICHMENT: Record<string, ModuleEnrichment> = {
  'dwc-vibe-intro': {
    beginnerAnalogy:
      'Think of building a web app like opening a modern shop: Stitch designs the storefront window, AI Studio writes the back-office rules, Supabase is your locked filing cabinet, and Vercel puts your shop on a public street address.',
    glossary: [
      { term: 'Frontend', plainEnglish: 'Everything the visitor sees and clicks in the browser.' },
      { term: 'Backend / Server', plainEnglish: 'Private code that checks prices, passwords, and permissions away from visitors.' },
      { term: 'Environment Variable (.env)', plainEnglish: 'A private settings file that holds secret keys so they never appear in public code.' },
    ],
    nicheTransfer: {
      bookingApp: 'Client booking form (frontend) + slot availability & conflict check (backend) + appointments table (database).',
      saasApp: 'Workspace dashboard (frontend) + plan-limit & billing check (backend) + tenants & users tables (database).',
      marketplaceApp: 'Vendor storefront (frontend) + commission & escrow check (backend) + listings & orders tables (database).',
    },
    sequencingNote:
      'Complete this Study Guide and mark it done before starting Module 01 so your certificate reaches 100% completion cleanly.',
    labFiles: ['README.md', 'PROMPT_LIBRARY.md', 'labs/practice_store.html'],
  },
  'dwc-vibe-01': {
    beginnerAnalogy:
      'Prompting an AI without a specification is like telling a contractor "build me a nice house" with no blueprint—you get something pretty that fails inspection.',
    glossary: [
      { term: 'Product Spec', plainEnglish: 'A 1-page written list of who uses the app, what they can do, and what rules must never break.' },
      { term: 'API', plainEnglish: 'A waiter taking your order from the dining room (browser) to the kitchen (server) and bringing back the result.' },
    ],
    nicheTransfer: {
      bookingApp: 'Spec defines patient/client roles, slot durations, cancellation windows, and double-booking prevention.',
      saasApp: 'Spec defines workspace owner vs. member roles, seat quotas, and data isolation rules.',
      marketplaceApp: 'Spec defines buyer vs. vendor roles, listing approval, and payout calculation rules.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/practice_store.html'],
  },
  'dwc-vibe-02': {
    beginnerAnalogy:
      'A good prompt has four parts like a clear work order: Role (who), Context (what exists), Task (what to change), and Verification (how to prove it worked).',
    glossary: [
      { term: 'Context Window', plainEnglish: 'The amount of text an AI can read at once before forgetting earlier details.' },
      { term: 'Acceptance Criteria', plainEnglish: 'Yes/no checks that prove a feature actually works.' },
    ],
    nicheTransfer: {
      bookingApp: 'Prompt specifies exact booking states (pending, confirmed, cancelled) instead of "make a calendar."',
      saasApp: 'Prompt specifies exact CSV export columns and role permissions instead of "add reporting."',
      marketplaceApp: 'Prompt specifies exact payout fee math and refund states instead of "add vendor payouts."',
    },
    labFiles: ['PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-02b': {
    beginnerAnalogy:
      'Debugging with AI is like visiting a doctor: you share exact symptoms (the error message), what you tried, and ask for the smallest fix—never "rewrite my whole body."',
    glossary: [
      { term: 'Console Error', plainEnglish: 'The browser’s built-in diagnostic log showing exactly which line broke and why.' },
      { term: 'Regression', plainEnglish: 'Fixing one bug and accidentally breaking something that used to work.' },
    ],
    nicheTransfer: {
      bookingApp: 'Reproduce a double-booking bug in 3 steps, capture the server response, and patch only the slot-lock check.',
      saasApp: 'Reproduce a permission leak in 3 steps, inspect the API status code, and patch only the tenant filter.',
      marketplaceApp: 'Reproduce a wrong fee total in 3 steps, log inputs/outputs, and patch only the fee helper.',
    },
    sequencingNote:
      'Beginner Path: Start with the zero-install `labs/practice_store.html` file in any browser first. The Node CLI `labs/prompt_loop` folder is optional for learners who already have Node.js installed.',
    labFiles: ['labs/practice_store.html', 'labs/prompt_loop/README.md', 'labs/prompt_loop/checkout.mjs'],
  },
  'dwc-vibe-03': {
    beginnerAnalogy:
      'Data modeling is designing the columns of a spreadsheet before you start entering rows—and storing money in kobo (integers) avoids rounding errors.',
    glossary: [
      { term: 'Schema / Table', plainEnglish: 'The blueprint of columns and data types stored in your database.' },
      { term: 'Minor Units (Kobo/Cents)', plainEnglish: 'Storing ₦10,000 as 1000000 kobo so computers never lose a kobo to decimal rounding.' },
    ],
    nicheTransfer: {
      bookingApp: 'Tables: `services`, `providers`, `appointments`, `availability_slots` with integer durationMinutes and priceKobo.',
      saasApp: 'Tables: `workspaces`, `memberships`, `subscriptions`, `usage_events` with integer seatLimit and amountKobo.',
      marketplaceApp: 'Tables: `vendors`, `listings`, `orders`, `payouts` with integer commissionBps and netAmountKobo.',
    },
    labFiles: ['labs/supabase_learning.sql', 'labs/api_payment_fixtures.json'],
  },
  'dwc-vibe-04': {
    beginnerAnalogy:
      'Google Stitch lets you sketch the rooms of your house visually first, so you agree on layout and buttons before laying any plumbing or wiring.',
    glossary: [
      { term: 'Wireframe / Prototype', plainEnglish: 'A clickable visual draft of your screens before backend logic is connected.' },
      { term: 'Responsive Design', plainEnglish: 'Screens that automatically rearrange cleanly on phones, tablets, and laptops.' },
    ],
    nicheTransfer: {
      bookingApp: '5 core screens: Service Directory, Provider Calendar, Booking Checkout, Client Portal, Practitioner Schedule.',
      saasApp: '5 core screens: Landing/Pricing, Sign In, Team Workspace, Billing & Seats, Audit Activity Log.',
      marketplaceApp: '5 core screens: Browse Listings, Listing Detail, Cart/Escrow, Buyer Orders, Vendor Dashboard.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/practice_store.html'],
  },
  'dwc-vibe-05': {
    beginnerAnalogy:
      'Turning a design into working components is like replacing cardboard furniture in a model home with real doors and drawers that actually open.',
    glossary: [
      { term: 'Component', plainEnglish: 'A reusable UI building block (like a button, card, or navbar) used across pages.' },
      { term: 'State', plainEnglish: 'Information the screen remembers right now, such as what is currently in the cart.' },
    ],
    nicheTransfer: {
      bookingApp: 'Reusable `SlotPicker`, `AppointmentCard`, and `StatusBadge` components with loading and empty states.',
      saasApp: 'Reusable `QuotaMeter`, `InviteMemberModal`, and `RoleSelector` components with validation states.',
      marketplaceApp: 'Reusable `ListingCard`, `FilterSidebar`, and `PayoutSummaryCard` components with empty states.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/practice_store.html'],
  },
  'dwc-vibe-06': {
    beginnerAnalogy:
      'AI Studio and Antigravity are your workshop and chief builder: you keep a clear instruction manual (`AGENTS.md`) so the AI never guesses your rules.',
    glossary: [
      { term: 'Repository (Repo)', plainEnglish: 'The master project folder that tracks every file and change history.' },
      { term: 'Guardrail', plainEnglish: 'A written rule telling the AI what it must never touch or invent.' },
    ],
    nicheTransfer: {
      bookingApp: 'Repo rules enforce timezone-safe ISO timestamps and prevent overlapping slot writes.',
      saasApp: 'Repo rules enforce tenant_id filtering on every database query.',
      marketplaceApp: 'Repo rules enforce server-side fee math on every order and payout.',
    },
    labFiles: ['AGENTS.md', 'CHANGELOG.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-07': {
    beginnerAnalogy:
      'Git commits are save-points in a video game: if a new change breaks the app, you can rewind safely to the last working save-point.',
    glossary: [
      { term: 'Commit', plainEnglish: 'A named snapshot of your working files at a point in time.' },
      { term: 'Branch', plainEnglish: 'A safe side-copy of your project where you test new features without breaking live users.' },
    ],
    nicheTransfer: {
      bookingApp: 'Branch `feat/reschedule-flow` lets you test calendar changes before merging to `main`.',
      saasApp: 'Branch `feat/team-invites` lets you test role emails before deploying to production.',
      marketplaceApp: 'Branch `feat/vendor-kyc` lets you test document uploads without risking live checkout.',
    },
    labFiles: ['CHANGELOG.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-08': {
    beginnerAnalogy:
      'Checking a user’s session and role on the server is like a hotel front desk checking your ID—not trusting a guest who just says "I own the penthouse."',
    glossary: [
      { term: 'Authentication (AuthN)', plainEnglish: 'Verifying who the user is (email + password / OTP).' },
      { term: 'Authorization / RBAC', plainEnglish: 'Checking what that user is allowed to do (customer vs. instructor vs. admin).' },
    ],
    nicheTransfer: {
      bookingApp: 'Patients only see their own appointments; practitioners only see assigned bookings; admins manage staff.',
      saasApp: 'Members view workspace data; Billing Admins manage cards/seats; Owners can delete workspaces.',
      marketplaceApp: 'Buyers view their orders; Vendors edit only their own listings; Admins approve payouts.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/supabase_learning.sql'],
  },
  'dwc-vibe-09': {
    beginnerAnalogy:
      'Supabase is a managed filing room where every drawer (table) has a lock (Row Level Security) that only opens for the person whose ID matches the folder.',
    glossary: [
      { term: 'SQL', plainEnglish: 'The standard language used to create tables and ask questions of a database.' },
      { term: 'Row Level Security (RLS)', plainEnglish: 'Database-level rules ensuring User A can never read or edit User B’s private rows.' },
    ],
    nicheTransfer: {
      bookingApp: 'RLS ensures `auth.uid() = patient_id OR auth.uid() = provider_id` for SELECT, INSERT, and UPDATE.',
      saasApp: 'RLS checks membership in `workspace_members` for every SELECT, INSERT, UPDATE, and DELETE.',
      marketplaceApp: 'RLS lets anyone SELECT published listings, while only the owning vendor can INSERT/UPDATE/DELETE.',
    },
    labFiles: ['labs/supabase_learning.sql', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-10': {
    beginnerAnalogy:
      'Client-side price totals are like a shopper’s handwritten calculator; the server must always re-ring every item at the cash register before charging.',
    glossary: [
      { term: 'Server-Side Recomputation', plainEnglish: 'Ignoring prices sent from the browser and looking up real prices on the server.' },
      { term: 'Idempotency', plainEnglish: 'Ensuring a double-click or retry never creates two orders or charges twice.' },
    ],
    nicheTransfer: {
      bookingApp: 'Server checks slot availability, service fee, and deposit amount before creating a booking.',
      saasApp: 'Server checks seat count, plan tier price, and prorated billing before upgrading a workspace.',
      marketplaceApp: 'Server sums vendor item prices, platform commission, and shipping before initializing payment.',
    },
    labFiles: ['labs/api_payment_fixtures.json', 'labs/prompt_loop/checkout.fixed.mjs'],
  },
  'dwc-vibe-11': {
    beginnerAnalogy:
      'A payment webhook is the bank calling your store’s back office directly to confirm the money actually arrived—never trusting the customer’s screenshot.',
    glossary: [
      { term: 'Webhook', plainEnglish: 'An automated server-to-server notification sent by Paystack when a payment succeeds.' },
      { term: 'HMAC Signature', plainEnglish: 'A cryptographic seal proving the webhook truly came from Paystack and was not forged.' },
    ],
    nicheTransfer: {
      bookingApp: 'Webhook marks the appointment `confirmed` and sends calendar confirmation only after HMAC verification.',
      saasApp: 'Webhook activates the paid workspace plan and updates `current_period_end` safely.',
      marketplaceApp: 'Webhook unlocks digital downloads and credits the vendor’s pending balance idempotently.',
    },
    labFiles: ['labs/api_payment_fixtures.json', 'labs/integrations.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-12': {
    beginnerAnalogy:
      'Protecting paid files is like checking a concert wristband at the VIP door every time someone enters, instead of leaving the VIP tent link on a public poster.',
    glossary: [
      { term: 'Signed / Short-Lived Token', plainEnglish: 'A temporary pass that expires quickly and only works for one specific file and user.' },
      { term: 'Entitlement', plainEnglish: 'Proof in the database that a user paid for or holds an active membership for an item.' },
    ],
    nicheTransfer: {
      bookingApp: 'Telehealth video links and medical intake PDFs require verified booking ownership.',
      saasApp: 'Private invoice PDFs and exported workspace reports require active workspace membership.',
      marketplaceApp: 'Paid templates, audio packs, or software keys require a completed order entitlement.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/integrations.md'],
  },
  'dwc-vibe-13': {
    beginnerAnalogy:
      'An Admin Desk is the store manager’s back office: you can approve manual transfers, issue refunds, and inspect logs—with every action recorded in an audit trail.',
    glossary: [
      { term: 'Audit Log', plainEnglish: 'A permanent record of who changed what, and when, for accountability.' },
      { term: 'Manual Reconciliation', plainEnglish: 'Matching a bank transfer receipt to a pending order before unlocking access.' },
    ],
    nicheTransfer: {
      bookingApp: 'Admin desk manages practitioner approvals, manual bank deposits, and no-show refunds.',
      saasApp: 'Admin desk manages enterprise invoices, suspended workspaces, and support impersonation logs.',
      marketplaceApp: 'Admin desk approves new vendor stores, resolves disputes, and releases payouts.',
    },
    labFiles: ['PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-14': {
    beginnerAnalogy:
      'Transactional email authentication (SPF, DKIM, DMARC) is like official company letterhead and wax seal so Gmail knows your receipts are genuine, not spam.',
    glossary: [
      { term: 'Transactional Email', plainEnglish: 'Automated 1-to-1 emails triggered by user actions (receipts, OTP codes, password resets).' },
      { term: 'DNS / MX / SPF / DKIM', plainEnglish: 'Domain records you add at your domain registrar to prove you own the sending domain.' },
    ],
    nicheTransfer: {
      bookingApp: 'Sends booking confirmation, 24-hour reminder, and reschedule notifications.',
      saasApp: 'Sends team invite links, invoice receipts, and security alert emails.',
      marketplaceApp: 'Sends order receipts, download links, and vendor sale notifications.',
    },
    sequencingNote:
      'Beginner Note: DNS records (SPF/DKIM/MX) are covered in full detail in Module 17; here, focus on using a verified sender domain and keeping API keys server-side.',
    labFiles: ['labs/integrations.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-15': {
    beginnerAnalogy:
      'Automated tests are like a pre-flight checklist run by a robot before every takeoff—so you catch broken math or leaks in 5 seconds instead of after launch.',
    glossary: [
      { term: 'Unit Test', plainEnglish: 'A fast, offline check verifying one small rule (like discount math) works every time.' },
      { term: 'Smoke Test', plainEnglish: 'A quick check that main pages and API routes start up and respond without crashing.' },
    ],
    nicheTransfer: {
      bookingApp: 'Tests verify overlapping slots are rejected and cancellation fee rules match policy.',
      saasApp: 'Tests verify seat-limit enforcement and cross-tenant isolation return 403.',
      marketplaceApp: 'Tests verify commission splits and coupon stacking never produce negative totals.',
    },
    labFiles: ['labs/prompt_loop/checkout.test.mjs', 'TEST_PLAN.md'],
  },
  'dwc-vibe-16': {
    beginnerAnalogy:
      'Deploying to Vercel is like moving your finished shop from a private warehouse onto a well-lit public avenue with automatic HTTPS security.',
    glossary: [
      { term: 'Preview Deployment', plainEnglish: 'A temporary private URL generated for every branch so you can test before going live.' },
      { term: 'Production Environment', plainEnglish: 'The live public website real customers visit and pay on.' },
    ],
    nicheTransfer: {
      bookingApp: 'Deploy staging preview to test clinic calendar flows before updating the live clinic URL.',
      saasApp: 'Deploy with separate staging and production Supabase keys so test signups never touch customer data.',
      marketplaceApp: 'Deploy with Paystack test keys in preview and live keys only in production.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'TEST_PLAN.md'],
  },
  'dwc-vibe-17': {
    beginnerAnalogy:
      'A custom domain and DNS records are like putting your business name on the building and registering your street address in the global phonebook.',
    glossary: [
      { term: 'A / CNAME Record', plainEnglish: 'DNS entries that point your domain name (example.com) to your hosting server.' },
      { term: 'TLS / HTTPS', plainEnglish: 'The padlock encryption that keeps passwords and card details private in transit.' },
    ],
    nicheTransfer: {
      bookingApp: 'Point `book.yourclinic.com` to Vercel and verify SSL padlock before accepting patient bookings.',
      saasApp: 'Point `app.yourtool.io` and configure wildcard or custom-domain routing cleanly.',
      marketplaceApp: 'Point `shop.yourbrand.com` and verify `www` redirects cleanly to your canonical domain.',
    },
    labFiles: ['labs/integrations.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-18': {
    beginnerAnalogy:
      'Health checks and error logs are your store’s smoke detectors and security cameras—alerting you the moment checkout slows down or fails.',
    glossary: [
      { term: '/api/health', plainEnglish: 'A lightweight endpoint monitoring tools ping every minute to confirm the app is alive.' },
      { term: 'Structured Logging', plainEnglish: 'Recording errors with request IDs and timestamps—never logging passwords or secret keys.' },
    ],
    nicheTransfer: {
      bookingApp: 'Alert if calendar sync or reminder emails fail for > 1% of bookings.',
      saasApp: 'Alert on 500 server errors or spike in failed webhook deliveries.',
      marketplaceApp: 'Alert immediately if Paystack initialize or webhook verification returns unexpected errors.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'TEST_PLAN.md'],
  },
  'dwc-vibe-19': {
    beginnerAnalogy:
      'Security hardening is a final walk-through before opening day: checking every lock, removing test passwords, and confirming privacy policies are posted.',
    glossary: [
      { term: 'Rate Limiting', plainEnglish: 'Slowing down repeated automated requests so bots cannot brute-force logins.' },
      { term: 'NDPA 2023 / Privacy Notice', plainEnglish: 'Clear disclosure of what personal data you collect, why, and how users can request deletion.' },
    ],
    nicheTransfer: {
      bookingApp: 'Rate-limit OTP/booking endpoints and redact patient notes from public API responses.',
      saasApp: 'Enforce strict CORS, CSRF/cookie flags, and audit log retention.',
      marketplaceApp: 'Verify zero secret keys in client bundles and rate-limit coupon/checkout endpoints.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'TEST_PLAN.md'],
  },
  'dwc-vibe-20': {
    beginnerAnalogy:
      'Multi-agent workflows let you act as a project manager: one specialist inspects code, another writes fixes, and a third verifies tests—just like a real team.',
    glossary: [
      { term: 'Subagent', plainEnglish: 'A focused AI helper given one clear job and a bounded set of files to avoid confusion.' },
      { term: 'Verification Gate', plainEnglish: 'A mandatory check (tests + build) that must pass before work is accepted.' },
    ],
    nicheTransfer: {
      bookingApp: 'One agent builds calendar UI, one writes conflict-check API, one verifies edge cases.',
      saasApp: 'One agent audits RBAC rules, one updates billing hooks, one runs isolation tests.',
      marketplaceApp: 'One agent updates cart math, one updates Paystack webhook, one runs E2E tests.',
    },
    labFiles: ['AGENTS.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-21': {
    beginnerAnalogy:
      'Giving an AI strict workspace rules (`AGENTS.md`) is like giving every new staff member a 1-page Standard Operating Procedure on day one.',
    glossary: [
      { term: 'Deterministic Verification', plainEnglish: 'Proving something works by running real commands and tests, not guessing.' },
      { term: 'Scope Boundary', plainEnglish: 'Telling the agent which files it may edit and which files must stay untouched.' },
    ],
    nicheTransfer: {
      bookingApp: 'SOP forbids changing clinic cancellation policy constants without updating tests.',
      saasApp: 'SOP forbids adding any database table without an accompanying RLS policy.',
      marketplaceApp: 'SOP forbids modifying checkout pricing without server/client parity tests.',
    },
    labFiles: ['AGENTS.md', 'CHANGELOG.md'],
  },
  'dwc-vibe-22': {
    beginnerAnalogy:
      'Automated UI verification with Playwright is like hiring a robot mystery shopper who clicks every button on phone and laptop screens after every edit.',
    glossary: [
      { term: 'E2E (End-to-End) Test', plainEnglish: 'A test that opens a real browser and walks through an entire user journey.' },
      { term: 'Viewport', plainEnglish: 'The screen size (e.g., 390px mobile vs 1280px desktop) being tested.' },
    ],
    nicheTransfer: {
      bookingApp: 'Robot books a slot on mobile, cancels it, and confirms slot re-opens.',
      saasApp: 'Robot creates workspace, invites member, and confirms non-admin cannot delete workspace.',
      marketplaceApp: 'Robot adds item to cart, applies coupon, and verifies gated routes stay locked when logged out.',
    },
    labFiles: ['TEST_PLAN.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-23': {
    beginnerAnalogy:
      'Performance optimization is clearing clutter from your shop aisles so customers on slower 3G phones can load pages and check out fast.',
    glossary: [
      { term: 'Code Splitting / Lazy Loading', plainEnglish: 'Loading heavy pages only when the user visits them, keeping initial load fast.' },
      { term: 'Core Web Vitals', plainEnglish: 'Google’s measures of how fast a page loads, responds to clicks, and stays visually steady.' },
    ],
    nicheTransfer: {
      bookingApp: 'Lazy-load heavy calendar views and compress practitioner photos.',
      saasApp: 'Paginate large analytics tables instead of loading 10,000 rows at once.',
      marketplaceApp: 'Lazy-load admin dashboards and compress product thumbnails.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'TEST_PLAN.md'],
  },
  'dwc-vibe-24': {
    beginnerAnalogy:
      'Accessibility (WCAG 2.2 AA) ensures your app works smoothly for everyone—including keyboard-only users, screen-reader users, and people in bright sunlight.',
    glossary: [
      { term: 'Focus Ring (:focus-visible)', plainEnglish: 'A clear visible outline showing which button or input is currently selected via Tab.' },
      { term: 'ARIA Label / Role', plainEnglish: 'Invisible labels helping screen readers announce buttons and error alerts accurately.' },
    ],
    nicheTransfer: {
      bookingApp: 'Keyboard-navigable date picker and `role="alert"` on unavailable-slot messages.',
      saasApp: 'Accessible modal dialogs (`Escape` to close) and clear contrast on status badges.',
      marketplaceApp: 'Skip-to-main-content link, labeled coupon inputs, and clear contrast on prices.',
    },
    labFiles: ['PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-25': {
    beginnerAnalogy:
      'AI integration in your own app works best with guardrails: cap output length, cache duplicate answers, and fall back gracefully if a provider is busy.',
    glossary: [
      { term: 'Rate Limit (429)', plainEnglish: 'An API telling you to slow down because too many requests arrived at once.' },
      { term: 'Deterministic Fallback', plainEnglish: 'A safe backup response returned when live AI providers are offline or rate-limited.' },
    ],
    nicheTransfer: {
      bookingApp: 'AI intake assistant summarizes patient symptoms with zero medical diagnosis claims.',
      saasApp: 'AI report summarizer caches identical queries by SHA-256 hash to save API cost.',
      marketplaceApp: 'AI course Q&A helper uses product metadata and falls back cleanly offline.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/integrations.md'],
  },
  'dwc-vibe-26': {
    beginnerAnalogy:
      'Background jobs and queues let your web page reply "Got it!" in under a second while heavy work (emails, PDFs, reports) finishes reliably behind the scenes.',
    glossary: [
      { term: 'Cron / Scheduled Job', plainEnglish: 'A task that runs automatically on a timer (e.g. daily at midnight).' },
      { term: 'Retry & Idempotency Key', plainEnglish: 'Safely re-running a failed background job without sending duplicate emails.' },
    ],
    nicheTransfer: {
      bookingApp: 'Scheduled cron sends 24-hour appointment reminders once per booking.',
      saasApp: 'Background worker generates monthly PDF usage invoices without timing out HTTP requests.',
      marketplaceApp: 'Background worker dispatches order receipts and updates search indexes.',
    },
    labFiles: ['PROMPT_LIBRARY.md', 'labs/integrations.md'],
  },
  'dwc-vibe-27': {
    beginnerAnalogy:
      'SEO and social metadata are your shop’s signage on Google and WhatsApp: when someone shares your link, they see a clean title, image, and accurate price.',
    glossary: [
      { term: 'Canonical URL', plainEnglish: 'The single official web address for a page so search engines do not split ranking.' },
      { term: 'Structured Data (JSON-LD)', plainEnglish: 'Machine-readable product/course/event tags that help Google understand real facts.' },
    ],
    nicheTransfer: {
      bookingApp: 'LocalBusiness / Event schema with real clinic hours and locations.',
      saasApp: 'Clean OpenGraph cards and `sitemap.xml` covering public landing and docs pages.',
      marketplaceApp: 'Course/Product JSON-LD using only verified prices and real review counts.',
    },
    labFiles: ['PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-28': {
    beginnerAnalogy:
      'Analytics and funnel tracking measure where visitors drop off—like counting how many people walk into your shop, pick up an item, and reach the till.',
    glossary: [
      { term: 'Conversion Funnel', plainEnglish: 'The step-by-step path from landing on a page to completing a signup or purchase.' },
      { term: 'Attribution', plainEnglish: 'Knowing which link, campaign, or partner referral brought a customer.' },
    ],
    nicheTransfer: {
      bookingApp: 'Track service view → slot selection → booking confirmed without tracking sensitive health details.',
      saasApp: 'Track signup → workspace created → first team invite → paid upgrade.',
      marketplaceApp: 'Track product view → add to cart → checkout started → payment verified.',
    },
    labFiles: ['PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-29': {
    beginnerAnalogy:
      'CI/CD pipelines are an automated quality gate at your factory exit: no code ships to customers unless typecheck, tests, and build all pass.',
    glossary: [
      { term: 'CI/CD', plainEnglish: 'Continuous Integration & Continuous Deployment—automated testing and publishing on every push.' },
      { term: 'Rollback', plainEnglish: 'Instantly switching live traffic back to the previous healthy version if an issue appears.' },
    ],
    nicheTransfer: {
      bookingApp: 'GitHub Actions blocks merge if appointment conflict tests fail.',
      saasApp: 'GitHub Actions blocks deploy if RBAC isolation tests fail.',
      marketplaceApp: 'GitHub Actions runs offline mocked tests (never hitting live Paystack/AI APIs).',
    },
    labFiles: ['TEST_PLAN.md', 'CHANGELOG.md'],
  },
  'dwc-vibe-30': {
    beginnerAnalogy:
      'Commercial launch readiness means your app has real support routes, legal policies, safe backups, and a clear incident recovery plan before taking real money.',
    glossary: [
      { term: 'Runbook', plainEnglish: 'A step-by-step checklist for handling outages, webhook delays, or customer refunds.' },
      { term: 'Disaster Recovery / Backup', plainEnglish: 'Exporting and verifying database snapshots so you can restore if something goes wrong.' },
    ],
    nicheTransfer: {
      bookingApp: 'Privacy notice, cancellation/refund policy, and manual booking override runbook.',
      saasApp: 'Terms of service, workspace export/backup, and support SLA contact desk.',
      marketplaceApp: 'Refund policy, webhook replay runbook, and verified payment reconciliation checklist.',
    },
    labFiles: ['TEST_PLAN.md', 'CHANGELOG.md', 'PROMPT_LIBRARY.md'],
  },
  'dwc-vibe-capstone': {
    beginnerAnalogy:
      'Your Capstone proves you can take any business idea—whether a store, booking platform, SaaS dashboard, or marketplace—from a 1-page spec to a tested, deployed app.',
    glossary: [
      { term: 'Capstone Portfolio', plainEnglish: 'Your documented live app, repo, test report, and honest verification log.' },
      { term: 'Scope Truthfulness', plainEnglish: 'Reporting exactly what was tested live vs. mocked, never claiming untested features work.' },
    ],
    nicheTransfer: {
      bookingApp: 'Build & submit a Clinic/Service Booking App with slot conflict protection, RLS, and payment confirmation.',
      saasApp: 'Build & submit a Multi-Tenant SaaS App with workspace roles, seat limits, and audit logs.',
      marketplaceApp: 'Build & submit a Niche Marketplace or DWC Demo Store with server-verified pricing and webhook fulfillment.',
    },
    sequencingNote:
      'You may build the DWC Demo Store OR your own chosen niche web app (Booking, SaaS, or Marketplace). Submit your GitHub repo, live URL, and verification summary in the Assignments tab above.',
    labFiles: ['README.md', 'AGENTS.md', 'TEST_PLAN.md', 'PROMPT_LIBRARY.md', 'labs/practice_store.html'],
  },
};
