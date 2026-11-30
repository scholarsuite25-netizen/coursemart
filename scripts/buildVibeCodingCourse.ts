/**
 * Deterministic generator & verifier for src/data/vibeCodingCourse.ts.
 *
 * Imports verbatim UTF-8 Markdown from `DWC Temporary Course/course-import/`,
 * verifies SHA-256 hashes against `course-manifest.json`, parses
 * `assessment-import.csv` using a strict RFC-4180 CSV parser (handling quoted
 * fields with embedded commas), merges Q1 with the 4 module-specific Q2-Q5 MCQs
 * (155 questions total across 31 assessed modules at 80% passmark), and writes
 * `src/data/vibeCodingCourse.ts` with zero runtime `fs` dependencies.
 *
 * Usage:
 *   node ./node_modules/tsx/dist/cli.mjs scripts/buildVibeCodingCourse.ts
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CourseQuizQuestion } from '../src/types/marketplace.ts';

interface ManifestModule {
  key: string;
  number: string;
  order: number;
  title: string;
  level: string;
  learning_objective: string;
  content_file: string;
  format: string;
  sha256: string;
}

interface CourseManifest {
  course: {
    stable_key: string;
    suggested_slug: string;
    title: string;
    subtitle: string;
    description: string;
    currency: string;
    price_major: number;
  };
  introduction_file: string;
  capstone_file: string;
  modules: ManifestModule[];
  assessment_file: string;
  assessment_count: number;
}

interface LessonMeta {
  moduleNumber: string;
  title: string;
  level: string;
  learningObjective: string;
  isUngraded: boolean;
  isPreview: boolean;
  sectionTitle: string;
  durationMinutes: number;
  summary: string;
  keyTakeaways: string[];
}

interface QuizExpansionMeta {
  quizId: string;
  quizTitle: string;
  passingScore: number;
  q1Id: string;
  q1Explanation: string;
  extraQuestions: CourseQuizQuestion[];
}

export function parseCsvRfc4180(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const LESSON_METADATA_BY_ID: Record<string, LessonMeta> = {
  "dwc-vibe-intro": {
    "moduleNumber": "Intro",
    "title": "Course Introduction & Study Guide",
    "level": "All Levels",
    "learningObjective": "Understand the course study workflow, continuous DWC Demo Store capstone, account preparation, and fundamental coding literacy.",
    "isUngraded": true,
    "isPreview": true,
    "sectionTitle": "Course Orientation",
    "durationMinutes": 15,
    "summary": "Orientation manual covering how to study, the continuous DWC Demo Store capstone (₦2,000 digital guide, ₦5,000 workbook, ₦1,000 shipping), tool account setup, and fundamental coding literacy in JavaScript.",
    "keyTakeaways": [
      "Follow the four-step study loop: read objectives, run walkthroughs with human review, log PASS/FAIL/MOCK ONLY/NOT TESTED evidence, and complete the knowledge check.",
      "Build one continuous DWC Demo Store across digital-only (₦2,000), physical-only (₦6,000), and mixed (₦8,000) checkout journeys using fictional data only.",
      "Prepare free learning accounts across ChatGPT, Google Stitch, Google AI Studio, GitHub, Vercel, Supabase, Resend, and Paystack while respecting non-commercial plan limits.",
      "Distinguish frontend, backend, database, APIs, JSON, functions, conditionals, and bounded programming loops from the prompt engineering loop."
    ]
  },
  "dwc-vibe-01": {
    "moduleNumber": "01",
    "title": "AI literacy and tool setup",
    "level": "Beginner",
    "learningObjective": "Explain the stack and set up learning accounts",
    "isUngraded": false,
    "isPreview": true,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 15,
    "summary": "Defines the DWC Demo Store problem, prepares learning accounts across the core toolchain without entering secrets or billing details, maps frontend/backend/database/storage/hosting roles, and verifies the three basket totals in practice_store.html.",
    "keyTakeaways": [
      "Start with the problem: identify the buyer, desired outcome, and the three checkout journeys; a web app performs workflows and stores state rather than merely presenting content.",
      "Open ChatGPT, Stitch, AI Studio, GitHub, Supabase, Vercel, Resend, and Paystack first to verify access, terms, region, and quota without pasting secrets or activating billing.",
      "Map the architecture: ChatGPT specifies, Stitch designs, AI Studio builds, browser frontend calls server backend, database stores orders, storage delivers files, GitHub versions, and Vercel hosts.",
      "Practise and verify with a tool inventory, one-page problem brief, and practice_store.html totals (₦2,000, ₦6,000, ₦8,000) — never treating a pretty checkout UI as proof of payment."
    ]
  },
  "dwc-vibe-02": {
    "moduleNumber": "02",
    "title": "Prompt engineering",
    "level": "Beginner",
    "learningObjective": "Write precise, reusable and testable AI prompts",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Contrasts weak vague prompts against structured, testable specifications defining role, goal, context, inputs, constraints, output format, exclusions, and acceptance criteria, plus deliberate single-rule iteration.",
    "keyTakeaways": [
      "Replace weak prompts (\"Build a modern store\") with strong specifications defining audience, products, roles, constraints, mobile screens, and testable acceptance criteria.",
      "Structure every prompt with role, goal, context, inputs, constraints, output format, acceptance tests, and explicit exclusions (no real payment, no secrets, no unapproved paid dependency).",
      "Use the worked DWC Demo Store prompt to enforce ₦2,000 digital guide, ₦5,000 workbook, conditional ₦1,000 shipping, and separate fulfilment after verified mixed payment.",
      "Iterate deliberately one requirement at a time, saving prompt versions and a three-journey acceptance matrix (e.g., digital-only carts never require a shipping address)."
    ]
  },
  "dwc-vibe-02b": {
    "moduleNumber": "02B",
    "title": "The prompt engineering loop — practical laboratory",
    "level": "Beginner (with optional coding practice)",
    "learningObjective": "Produce a precise prompt, evaluate a real result against acceptance criteria, diagnose a defect, request a scoped correction and validate the result without introducing regressions.",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 25,
    "summary": "Hands-on laboratory teaching the 9-step prompt engineering loop (Define → Prompt → Generate → Inspect → Test → Diagnose → Refine → Retest → Accept or escalate) via practice_store.html (Walkthrough A) and the failing Node fixture in labs/prompt_loop (Walkthrough B).",
    "keyTakeaways": [
      "Follow the controlled human/AI review loop (Define → Prompt → Generate → Inspect → Test → Diagnose → Refine → Retest → Accept or escalate) with bounded attempts.",
      "Verify all four checkout states in practice_store.html (empty blocked, digital ₦2,000 without address, physical ₦6,000 requiring address, mixed ₦8,000 with dual fulfilment).",
      "Diagnose the real baseline failure in labs/prompt_loop (7 pass, 2 fail due to unconditional 100000 kobo shipping) using kobo assertions and a scoped diff (const shipping = physical ? 100000 : 0;) to reach 9/9 passing tests.",
      "Trust reproducible test evidence over AI assertions of success, perform an independent regression review, and document iterations in a structured prompt-loop log."
    ]
  },
  "dwc-vibe-03": {
    "moduleNumber": "03",
    "title": "Product specification and reference websites",
    "level": "Beginner",
    "learningObjective": "Convert market needs and reference patterns into requirements",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Turns user discovery and ethical review of two permitted reference websites into an original information architecture, PRODUCT_SPEC.md, TEST_PLAN.md, sitemap, and requirements traceability matrix.",
    "keyTakeaways": [
      "Discover audience, problem, competitors, and success criteria before designing; separate must-have MVP features from optional future ideas.",
      "Review two permitted reference sites for navigation, hierarchy, search, checkout friction, and mobile accessibility—describing patterns in words without copying proprietary assets or assuming hidden backend logic.",
      "Define core pages (catalogue, detail, cart, checkout, order status, account, admin), roles (guest, customer, admin), and loading/empty/error/forbidden/refund states.",
      "Document PRODUCT_SPEC.md, TEST_PLAN.md, and a requirements traceability matrix linking requirement ID, screen, test, and result while pruning AI-invented features."
    ]
  },
  "dwc-vibe-04": {
    "moduleNumber": "04",
    "title": "Google Stitch UI and UX",
    "level": "Beginner",
    "learningObjective": "Design and review mobile-first screens",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Uses Google Stitch with an approved product brief to design mobile-first e-commerce screens, review accessibility and responsive states, request scoped single-change revisions, and transfer design artifacts to AI Studio.",
    "keyTakeaways": [
      "Start Stitch from an approved structured brief requesting consistent palette, typography, spacing, reusable components, and fictional product data.",
      "Review all five core screens (catalogue, product detail, cart, conditional checkout, post-payment confirmation) plus account and admin views.",
      "Revise using concrete usability and accessibility evidence—keyboard focus, labels, contrast, narrow mobile layout, and explicit empty/error states—one precise change at a time.",
      "Transfer approved exports or screenshots with PRODUCT_SPEC.md into AI Studio, recognising that a Stitch prototype establishes UI/UX intent only, never payment settlement or database rules."
    ]
  },
  "dwc-vibe-05": {
    "moduleNumber": "05",
    "title": "Google AI Studio Build mode",
    "level": "Beginner",
    "learningObjective": "Navigate the primary development environment",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Introduces Google AI Studio Build mode as the primary development environment: requesting an architecture plan first, inspecting generated package.json and runtime entry points, building a simulated catalogue/cart, and controlling scoped revisions.",
    "keyTakeaways": [
      "Start in AI Studio Build mode without linking a billed cloud project; supply Stitch designs and PRODUCT_SPEC.md and request a phased plan, file structure, and sample data first.",
      "Inspect the workspace and generated files (package.json, start/build scripts, client/server entry points) rather than assuming every generated app is Next.js.",
      "Build a mobile-friendly catalogue, cart, and simulated checkout first without external services, testing digital, physical, mixed, and empty cart states.",
      "Control revisions with small scoped prompts, affected-file lists, and acceptance tests while preserving a working checkpoint export before major edits."
    ]
  },
  "dwc-vibe-06": {
    "moduleNumber": "06",
    "title": "AI Studio models, settings and Markdown instructions",
    "level": "Beginner",
    "learningObjective": "Control models, context and project instructions",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Covers choosing appropriate AI Studio models by capability/latency/quota, verifying exposed Build vs API settings, authoring the five core project Markdown files, and explicitly referencing them in prompts.",
    "keyTakeaways": [
      "Select models based on task complexity, latency, and quota—using lighter models for routine edits and stronger reasoning only when needed.",
      "Verify which settings are actually exposed in Build mode versus Gemini API sessions instead of assuming fixed temperature or thinking controls exist everywhere.",
      "Maintain five core Markdown files: README.md (setup), PRODUCT_SPEC.md (business rules), AGENTS.md (coding constraints), TEST_PLAN.md (acceptance tests), and CHANGELOG.md (revisions)—never storing secrets inside them.",
      "Explicitly reference instruction files in every major prompt and ask the agent to summarise constraints before editing, since file presence alone does not guarantee compliance."
    ]
  },
  "dwc-vibe-07": {
    "moduleNumber": "07",
    "title": "Build and refine the functional application",
    "level": "Beginner",
    "learningObjective": "Implement catalogue, cart and three checkout journeys",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 14,
    "summary": "Implements clean separation between UI and server-trusted kobo pricing/shipping logic across all three checkout journeys, error/empty states, mobile responsiveness, and parity verification against practice_store.html.",
    "keyTakeaways": [
      "Separate UI from business logic using product type, integer minor units (kobo), and quantity—deriving shipping only when a physical item is present.",
      "Verify the worked calculations: digital-only ₦2,000 (no address), physical-only ₦6,000, and mixed ₦8,000 (₦2,000 + ₦5,000 + ₦1,000 shipping).",
      "Handle empty cart, invalid quantity, missing physical address, loading, and failure states while recomputing totals on the server from trusted product records.",
      "Iterate with minimal scoped patches, inspect diffs, recheck all four cases after each change, and export a known-good baseline."
    ]
  },
  "dwc-vibe-08": {
    "moduleNumber": "08",
    "title": "GitHub and initial Vercel deployment",
    "level": "Beginner",
    "learningObjective": "Preserve code and publish a safe learning preview",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 1: Foundations & Vibe Coding Basics (Modules 01–08)",
    "durationMinutes": 15,
    "summary": "Covers exporting AI Studio code into a private GitHub repository without leaking secrets, reviewing the baseline commit SHA, deploying a non-commercial Vercel learning preview matching the actual runtime, and verifying the live preview.",
    "keyTakeaways": [
      "Export or import code into a private GitHub repository with .gitignore excluding .env, credentials, and node_modules, keeping placeholders only in .env.example.",
      "Inspect package.json, lockfile, and build scripts before committing the baseline on a feature branch and recording the baseline commit SHA.",
      "Match Vercel framework, root directory, and build settings to the actual runtime, respecting that the Vercel Hobby plan is strictly for personal non-commercial use.",
      "Verify the online preview across mobile screens, deep links/refresh, and empty/digital/physical/mixed cart flows while keeping checkout simulated."
    ]
  },
  "dwc-vibe-09": {
    "moduleNumber": "09",
    "title": "Supabase database design",
    "level": "Intermediate",
    "learningObjective": "Create relational schema and enforce data access",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Models products, orders, order_items, and fulfilments in PostgreSQL with integer minor-unit amounts and CHECK constraints, applies labs/supabase_learning.sql in a disposable Supabase project, and verifies database-enforced RLS policies.",
    "keyTakeaways": [
      "Model products, orders, order_items, and fulfilments with primary keys, foreign keys, CHECK constraints, timestamps, and integer minor-unit prices.",
      "Enable Row-Level Security (RLS) on all exposed tables in a dedicated learning Supabase project using synthetic records.",
      "Enforce RLS policies at the database: public reads active products only, customers read only their own orders/items, and privileged writes/payment updates happen server-side.",
      "Test with two customer sessions and an unauthenticated client (not the SQL editor owner account) and never disable RLS to work around empty query results."
    ]
  },
  "dwc-vibe-10": {
    "moduleNumber": "10",
    "title": "Authentication and authorisation",
    "level": "Intermediate",
    "learningObjective": "Protect sessions, roles and order ownership",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Distinguishes authentication (identity) from authorisation (permitted actions), configures Supabase Auth (or Firebase Auth + Security Rules), enforces server-side ownership and admin checks, and executes negative cross-user/admin access tests.",
    "keyTakeaways": [
      "Separate authentication (who is signed in) from authorisation (what that verified identity is permitted to do).",
      "Configure supported sign-in, confirmation, logout, and password recovery with exact allowed redirect URLs (avoiding broad production wildcards) and never store raw passwords yourself.",
      "Protect every server route by deriving user identity from the verified session, checking resource ownership, using RLS/Security Rules, and never trusting browser-supplied roles.",
      "Run negative tests using two synthetic accounts: cross-user order access denied, direct admin API denied, logged-out/expired sessions denied, and invalid redirect URLs rejected."
    ]
  },
  "dwc-vibe-11": {
    "moduleNumber": "11",
    "title": "Environment variables and secrets",
    "level": "Intermediate",
    "learningObjective": "Separate public configuration from server credentials",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 13,
    "summary": "Classifies public client variables (NEXT_PUBLIC_ / VITE_) vs server-only credentials (PAYSTACK_SECRET_KEY, RESEND_API_KEY, service role keys), teaches server-proxy patterns, and outlines secret leak rotation and bundle scanning.",
    "keyTakeaways": [
      "Separate intentionally public configuration (project URL, publishable key) from server-only secrets (PAYSTACK_SECRET_KEY, RESEND_API_KEY, DB service credentials).",
      "Never store secrets in NEXT_PUBLIC_ or VITE_ variables, client bundles, AI prompts, or Git-tracked files; keep .env.example with placeholders only.",
      "Route sensitive operations through a server proxy (e.g., browser calls /api/order; server reads PAYSTACK_SECRET_KEY, validates input, and returns only needed fields).",
      "If a secret leaks, revoke/rotate it immediately, update host environment settings, purge Git history as needed, and scan build outputs for synthetic secret markers."
    ]
  },
  "dwc-vibe-12": {
    "moduleNumber": "12",
    "title": "Storage and product fulfilment",
    "level": "Intermediate",
    "learningObjective": "Secure digital files and physical delivery",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 13,
    "summary": "Models separate digital and physical fulfilment tasks for mixed orders, configures private storage buckets apart from public product images, issues short-lived signed URLs only after server entitlement checks, and tests denial paths.",
    "keyTakeaways": [
      "Model mixed orders with two distinct fulfilment tasks: physical delivery status and verified digital entitlement.",
      "Keep paid downloadable files in a private storage bucket with size/type limits—completely separate from public preview image buckets.",
      "Issue short-lived signed download URLs only after server-side checks confirm authenticated identity, order ownership, and verified paid status—never from a URL parameter or redirect alone.",
      "Verify four access scenarios (anonymous, wrong owner, unpaid order, valid paid owner) plus expiry handling without logging signed URLs or storing unnecessary addresses."
    ]
  },
  "dwc-vibe-13": {
    "moduleNumber": "13",
    "title": "Free APIs and rate-limit management",
    "level": "Intermediate",
    "learningObjective": "Integrate external APIs reliably and within limits",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Evaluates external API licensing and quotas, implements allowlisted server-proxy adapters with timeouts and schema validation, handles HTTP 429 with Retry-After and bounded backoff + jitter, and tests 200/400/429/500/timeout via fixtures.",
    "keyTakeaways": [
      "Evaluate provider terms, attribution, auth, quotas, and commercial rights before adopting a free API—public access does not imply commercial permission.",
      "Build server-side adapters with allowlisted hostnames, timeouts, response size limits, and input/output schema validation.",
      "Handle 429 rate limits by honouring Retry-After, applying bounded exponential backoff with jitter, caching permitted responses, debouncing, and never evading quotas with extra accounts.",
      "Test 200, 400, 429, 500, and timeout scenarios using local JSON fixtures first to verify graceful fallbacks without burning quotas."
    ]
  },
  "dwc-vibe-14": {
    "moduleNumber": "14",
    "title": "Resend transactional email",
    "level": "Intermediate",
    "learningObjective": "Send reliable email and configure sender domain",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Plans transactional email events separately from auth-provider emails, configures sending subdomains with SPF/DKIM/DMARC records, builds server-only HTML + plain-text email adapters with RESEND_API_KEY, and enforces idempotent post-verification dispatch.",
    "keyTakeaways": [
      "Separate application transactional emails (receipts, contact forms, digital access alerts) from auth-provider SMTP flows.",
      "Configure a dedicated sending subdomain in Resend using exact SPF, DKIM, and DMARC DNS records without blindly overwriting existing mail records.",
      "Store RESEND_API_KEY server-side, validate recipients/content, and supply both HTML and plain-text templates (staying in mock mode when no verified domain exists).",
      "Trigger order receipts only after authoritative payment verification using idempotent event records, transient retry handling, and redacted logs."
    ]
  },
  "dwc-vibe-15": {
    "moduleNumber": "15",
    "title": "Paystack and international payment alternatives",
    "level": "Intermediate",
    "learningObjective": "Implement test-mode payment and verified fulfilment",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Compares Paystack with Stripe, PayPal, and Flutterwave by market eligibility, initializes test-mode transactions from server-computed kobo totals, verifies status/reference/amount/currency/order + raw-body webhook signatures, and tests 5 payment outcomes idempotently.",
    "keyTakeaways": [
      "Select payment providers (Paystack, Flutterwave, Stripe, PayPal) by merchant eligibility, currency, compliance, and adapter contract without rewriting core order logic.",
      "Compute totals in integer minor units (kobo) on the server, create a pending order with a unique reference, and initialize checkout using a test secret key.",
      "Never mark an order paid from a redirect or client flag; verify provider status, reference, amount, currency, order mapping, and raw-body webhook signature server-side.",
      "Make fulfilment idempotent and test all five outcomes via fixtures: success, declined, abandoned, wrong-amount mismatch, and duplicate event."
    ]
  },
  "dwc-vibe-16": {
    "moduleNumber": "16",
    "title": "Advanced GitHub, Vercel and alternative cloud hosting",
    "level": "Intermediate",
    "learningObjective": "Manage build pipelines and portable releases",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Establishes feature branches, PR reviews, and lockfile-driven CI checks, configures separate preview/production Vercel environments, compares Netlify/Render/Railway/Cloudflare runtime constraints, and rehearses portable build releases.",
    "keyTakeaways": [
      "Use private repos, feature branches, pull requests, lockfile installs, and protected main branches with CI running lint, typecheck, tests, and build without printing secrets.",
      "Configure preview and production environment variables separately on Vercel and enforce non-commercial limits on Hobby plans.",
      "Compare alternative hosts (Netlify, Render, Railway, Cloudflare Workers/adapters) by server functions, persistent disk, background jobs, region, and pricing.",
      "Derive build/start commands from the actual framework and package.json scripts, verify commit SHA parity, and revert via PR/redeploy rather than force-pushing shared history."
    ]
  },
  "dwc-vibe-17": {
    "moduleNumber": "17",
    "title": "Custom domains, DNS, Cloudflare and HTTPS",
    "level": "Intermediate",
    "learningObjective": "Connect a domain and verify secure routing",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Explains registrars, nameservers, and DNS record types (A/AAAA/CNAME/TXT/MX), connects custom domains using exact host-supplied records without breaking email MX/SPF/DKIM, configures Cloudflare Full (strict) TLS, and rehearses staged DNS migration and rollback.",
    "keyTakeaways": [
      "Understand DNS roles: registrar (ownership), nameservers (authority), A/AAAA (IP), CNAME (alias), TXT (verification/SPF/DKIM), and MX (email).",
      "Export existing DNS records and TTLs before any change; apply only exact records supplied by the chosen host while preserving MX and mail verification records.",
      "Configure Cloudflare proxying and Full (strict) SSL with valid origin certificates, HTTP-to-HTTPS redirects, and checks against redirect loops or mixed content.",
      "Rehearse with a fictional DNS worksheet or approved staging subdomain, verify via nslookup/dig and TLS inspection, and keep a tested rollback plan."
    ]
  },
  "dwc-vibe-18": {
    "moduleNumber": "18",
    "title": "SEO, indexing, accessibility and sharing",
    "level": "Intermediate",
    "learningObjective": "Make public pages discoverable and usable",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 14,
    "summary": "Covers semantic HTML, canonical URLs, sitemap.xml/robots.txt (clarifying robots.txt is not security), Open Graph sharing without token leakage, Search Console/Analytics privacy rules, and WCAG keyboard/contrast/reflow verification.",
    "keyTakeaways": [
      "Give public pages descriptive titles, meta descriptions, one logical H1, canonical URLs, and accurate structured data while keeping private/checkout/demo pages out of public indexes.",
      "Use sitemap.xml and robots.txt for intentional crawling—never as access control; protect private customer pages with server authentication and authorisation.",
      "Configure Open Graph metadata for clean social previews without embedding customer IDs, tokens, or private data in shareable URLs.",
      "Audit keyboard navigation, focus indicators, accessible form labels, alt text, contrast, mobile reflow, and Lighthouse diagnostics."
    ]
  },
  "dwc-vibe-19": {
    "moduleNumber": "19",
    "title": "Testing, security and performance",
    "level": "Intermediate",
    "learningObjective": "Run an evidence-based release gate",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 2: Intermediate Full-Stack Building (Modules 09–19)",
    "durationMinutes": 13,
    "summary": "Establishes an evidence-based release gate combining unit/integration/E2E test pyramids, OWASP threat modelling, performance/caching safety, dependency/licence review, and blocking release on critical security or payment defects.",
    "keyTakeaways": [
      "Build a complete test pyramid: unit tests for totals/validation, integration tests for auth/RLS/email/payment, and E2E tests for all three checkout journeys including denial paths.",
      "Threat-model auth boundaries, role changes, webhooks, private storage, secrets, XSS/injection, rate limits, and data minimisation.",
      "Measure real page load, interaction, layout shift, bundle size, and waterfalls—and never cache private user responses in shared caches.",
      "Enforce an evidence-based release gate on the exact commit SHA: block release for critical security or payment defects, and never treat screenshots or AI assurances as proof."
    ]
  },
  "dwc-vibe-20": {
    "moduleNumber": "20",
    "title": "Antigravity introduction (advanced)",
    "level": "Advanced",
    "learningObjective": "Understand advanced agentic development safely",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 14,
    "summary": "Introduces Google Antigravity as an optional advanced workspace tool for repo-scale work, local tests, and DevOps while maintaining strict workspace scoping, human approvals for destructive/network/deploy actions, and independent verification.",
    "keyTakeaways": [
      "AI Studio remains the primary environment for beginners; Antigravity is an advanced option for repo-scale refactoring, local test execution, and DevOps.",
      "Open only dedicated learning repositories in Antigravity, inspect Node/package requirements, and avoid unknown extensions or unapproved dependencies.",
      "Enforce least-privilege permissions: require explicit human approval before destructive commands, external network calls, credential access, or deployment.",
      "Start with a small inspect-and-plan task, review proposed diffs and terminal outputs, and verify test results independently."
    ]
  },
  "dwc-vibe-21": {
    "moduleNumber": "21",
    "title": "Import AI Studio projects through GitHub",
    "level": "Advanced",
    "learningObjective": "Continue the same source without rebuilding",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 14,
    "summary": "Establishes lossless round-tripping of the same codebase between AI Studio and Antigravity via GitHub: exporting safely, recording baseline SHAs, running npm ci/tests before edits, working in feature branches, and resolving conflicts intentionally.",
    "keyTakeaways": [
      "Export from AI Studio via GitHub sync or ZIP into a private repository, strip any credentials, and record the baseline commit SHA.",
      "Clone into Antigravity, read README/PRODUCT_SPEC/AGENTS/TEST_PLAN, inspect package.json and lockfile, and run baseline install/build/test commands before making edits.",
      "Create a dedicated feature branch (e.g., fix/checkout-validation), review git diff, re-run tests, and open a reviewed PR rather than rebuilding from scratch.",
      "Round-trip back to AI Studio via GitHub import or ZIP fallback while intentionally resolving conflicts instead of blindly overwriting concurrent work."
    ]
  },
  "dwc-vibe-22": {
    "moduleNumber": "22",
    "title": "Agentic development, rules, skills and workflows",
    "level": "Advanced",
    "learningObjective": "Coordinate bounded agent tasks with human approval",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 13,
    "summary": "Structures bounded multi-role agent workflows (planner, implementer, reviewer, tester), governs workspace rules in AGENTS.md and vetted skills, treats external webpages/tool outputs as untrusted, and requires human approval gates.",
    "keyTakeaways": [
      "Separate planner, implementer, reviewer, and tester responsibilities with explicit file boundaries, outputs, and test commands (sequentially or across agents).",
      "Encode architecture, coding rules, prohibited actions, and secret policies in AGENTS.md, and audit any reusable skill code/permissions before enabling it.",
      "Treat external webpages and tool outputs as untrusted data to reject prompt-injection instructions, and enforce bounded execution time, retries, and resource budgets.",
      "Require explicit human approval before any destructive action, external email/payment, dependency install, or deployment."
    ]
  },
  "dwc-vibe-23": {
    "moduleNumber": "23",
    "title": "Advanced prompting and context management",
    "level": "Advanced",
    "learningObjective": "Guide complex changes without losing project context",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 14,
    "summary": "Keeps complex agent sessions accurate using minimal context packs, explicit change contracts, prompt chaining (analyse → plan → patch → review → test), CHANGELOG checkpoints, and evidence-backed debugging.",
    "keyTakeaways": [
      "Supply a minimal, high-signal context pack (relevant file paths, architecture summary, requirements, constraints, baseline SHA)—never whole private databases or tokens.",
      "Define a strict change contract specifying what must be preserved, forbidden dependencies/schema edits, and required deliverables (plan, diff, tests, risk).",
      "Chain structured prompts (analyse → plan → patch → independent review → test) and checkpoint decisions in PRODUCT_SPEC.md and CHANGELOG.md.",
      "Debug with reproducible steps, exact stack traces, expected vs actual outputs, and discriminating tests—restarting from a clean summary if context drifts."
    ]
  },
  "dwc-vibe-24": {
    "moduleNumber": "24",
    "title": "Complex architecture and integrations",
    "level": "Advanced",
    "learningObjective": "Design reliable boundaries and asynchronous workflows",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 13,
    "summary": "Designs modular monolith boundaries before splitting into microservices, models transactional vs asynchronous order/fulfilment pipelines, enforces idempotency keys and dead-letter handling, and matches hosting patterns to workloads.",
    "keyTakeaways": [
      "Start with a clean modular monolith (UI, server routes, database, storage) and introduce queues/workers only when tasks need retries or outlive request timeouts.",
      "Keep payment settlement transactional and external side effects (fulfilments, transactional emails) retryable via durable outbox/event patterns.",
      "Enforce versioned API schemas, unique idempotency keys, timeouts, bounded retries, and dead-letter/manual review so duplicate events never create duplicate deliveries.",
      "Select deployment runtimes (static frontend, serverless functions, Node servers, background workers) by persistence, execution limits, concurrency, and private networking needs."
    ]
  },
  "dwc-vibe-25": {
    "moduleNumber": "25",
    "title": "SDLC, Agile, DevOps and CI/CD",
    "level": "Advanced",
    "learningObjective": "Establish repeatable quality and release workflows",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 13,
    "summary": "Covers end-to-end SDLC traceability, Agile user stories with acceptance criteria, lockfile-based CI checks adapted from labs/CI.example.yml, and gated CD previews with explicit production approvals and rollback plans.",
    "keyTakeaways": [
      "Follow the full SDLC (discover, specify, design, implement, test, deploy, operate, improve) with requirement-to-test traceability and risk/change logs.",
      "Write small Agile user stories with explicit acceptance criteria and Definition of Done rather than treating Agile as \"no documentation\".",
      "Run CI on pull requests using lockfile installs, lint, typecheck, tests, build, and dependency/secret scans without exposing credentials in logs.",
      "Gate production CD behind preview smoke tests, code review, explicit environment approval, known-good rollback SHA, and separate database compatibility checks."
    ]
  },
  "dwc-vibe-26": {
    "moduleNumber": "26",
    "title": "Automated testing, debugging and refactoring",
    "level": "Advanced",
    "learningObjective": "Fix defects safely and preserve behaviour",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 13,
    "summary": "Reproduces defects with minimal failing tests before editing, pairs pure unit tests with backend denial tests and Playwright browser tests, refactors without feature drift, and uses Antigravity selectively with diff verification.",
    "keyTakeaways": [
      "Reproduce every defect with exact steps, inputs, and a minimal failing test before editing code.",
      "Write regression tests across pure calculation functions, backend authorisation denial paths, and browser UI behaviour (labels, conditional address, confirmation).",
      "Refactor only after tests pass—extracting repeated logic in small steps, preserving public contracts, and auditing diffs for hidden regressions or unapproved dependencies.",
      "Verify bug resolution against real logs and full test suites; if a regression appears, revert the scoped patch and investigate rather than weakening tests."
    ]
  },
  "dwc-vibe-27": {
    "moduleNumber": "27",
    "title": "Independent Next.js and Node.js hosting",
    "level": "Advanced",
    "learningObjective": "Choose and configure compatible hosting safely",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 15,
    "summary": "Matches static vs dynamic Next.js/Node.js runtimes to compatible hosting (managed PaaS, Docker, VPS with Nginx/Traefik + systemd/PM2, Coolify/Dokploy, or Node-verified cPanel), reviewing labs/hosting_examples.md and hardening checklist.",
    "keyTakeaways": [
      "Match application architecture to runtime: static HTML exports cannot execute dynamic Next.js server routes, whereas a configured Node.js server or Docker runtime can.",
      "Compare managed hosts (Vercel, Netlify, Render, Railway, Cloudflare), VPS providers (Hostinger, DigitalOcean, Hetzner, Contabo), and Node-capable cPanel by runtime, limits, and terms.",
      "Harden VPS/Docker deployments with non-root users, private port binding behind Nginx/Traefik, TLS, firewalls, server secrets, and closed database/admin ports.",
      "Supervise processes with systemd, PM2, or Docker Compose restart policies (or Coolify/Dokploy) and verify health checks, logs, backups, and rollback on staging before DNS changes."
    ]
  },
  "dwc-vibe-28": {
    "moduleNumber": "28",
    "title": "Multi-tenancy and SaaS development",
    "level": "Advanced",
    "learningObjective": "Isolate tenant data and enforce entitlements",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 13,
    "summary": "Extends the single-store schema to multi-tenant SaaS (tenants, memberships, tenant_id scoping, entitlements, usage ledgers), enforces verified membership on server + RLS + caches + storage + jobs, and tests cross-tenant isolation.",
    "keyTakeaways": [
      "Model tenants, memberships (supporting users in multiple tenants with distinct roles), tenant_id-scoped records, plans, quotas, and entitlement ledgers.",
      "Never trust a client/URL tenant_id or subdomain alone—always verify authenticated membership and permission server-side and in RLS policies.",
      "Scope cache keys, private storage paths, logs, and background jobs to verified tenant context and update entitlements atomically after verified provider events.",
      "Prove isolation with two-tenant negative tests covering cross-tenant read/write/download denial, membership removal, role downgrade, and concurrent quota limits."
    ]
  },
  "dwc-vibe-29": {
    "moduleNumber": "29",
    "title": "Monitoring, backups, migration, recovery and rollback",
    "level": "Advanced",
    "learningObjective": "Operate reliable releases and recover from incidents",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 14,
    "summary": "Builds operational reliability: redacted structured monitoring/alerting, encrypted backups with RPO/RTO restore drills, expand/contract database migrations (understanding code rollback ≠ DB rollback), and incident response runbooks.",
    "keyTakeaways": [
      "Monitor uptime, error rates, latency, job failures, payment reconciliation, and cost using structured request-ID logs with sensitive fields redacted and private log access.",
      "Maintain encrypted backups for database, storage, and configuration with defined retention, RPO, and RTO—testing restores in an isolated environment.",
      "Use verified backups and backward-compatible expand/contract migrations, recognising that rolling back application code does not automatically undo database schema or data changes.",
      "Follow a disciplined incident response lifecycle (detect, triage, contain, communicate, recover, review), revoking leaked credentials and reconciling pending orders/fulfilments."
    ]
  },
  "dwc-vibe-30": {
    "moduleNumber": "30",
    "title": "Commercialisation and international readiness",
    "level": "Advanced",
    "learningObjective": "Complete capstone and assess launch readiness",
    "isUngraded": false,
    "isPreview": false,
    "sectionTitle": "Part 3: Advanced Production, Security & Deployment (Modules 20–30)",
    "durationMinutes": 14,
    "summary": "Evaluates unit economics and total operating costs, internationalisation (locale formatting, accessibility, privacy/consumer obligations), the full capstone demonstration checklist, and strict commercial launch acceptance criteria.",
    "keyTakeaways": [
      "Model full unit economics (price, payment fees, AI/email/storage usage, hosting/domain, support, tax, refunds)—recognising free learning tiers do not mean free commerce.",
      "Internationalise responsibly with locale-aware currency/timezones, WCAG accessibility, privacy/consumer compliance, and qualified local legal/tax review.",
      "Demonstrate the full capstone checklist: all three checkout journeys, auth isolation, private downloads, verified test payments, email mock, deployment preview, SEO, accessibility, security, and rollback.",
      "Authorise a commercial launch only after accepted tests, compliant hosting, resolved high-risk security findings, support/refund workflows, and explicit payment approval."
    ]
  },
  "dwc-vibe-capstone": {
    "moduleNumber": "Capstone",
    "title": "Capstone assessment and references",
    "level": "All Levels",
    "learningObjective": "Compile the final capstone submission portfolio, access the 23 companion lab files in the learner ZIP, and consult verified official documentation.",
    "isUngraded": true,
    "isPreview": false,
    "sectionTitle": "Capstone & Official References",
    "durationMinutes": 10,
    "summary": "Final submission checklist, 100-point proposed assessment rubric (noting critical security/payment blockers), guide to companion files in the learner ZIP, and curated official documentation links.",
    "keyTakeaways": [
      "Compile the full capstone submission portfolio (brief, source/mock, commit SHA, architecture, role matrix, test logs, prompt log, DNS worksheet, cost/risk model, launch decision) marking unavailable services honestly as MOCK ONLY or NOT TESTED.",
      "Apply the 100-point learning rubric where any unresolved serious security or unverified payment defect blocks live launch regardless of total points.",
      "Use the companion files in the downloadable learner ZIP (practice_store.html, labs/*, PROMPT_LIBRARY.md, LEARNER_PROGRESS.csv) strictly as teaching templates and simulations.",
      "Consult the curated official reference links for AI Studio, Antigravity, GitHub, Vercel, Supabase, Firebase, Resend, Paystack, Cloudflare, Search Console, Next.js, Node.js, Docker, and WCAG."
    ]
  }
};

const QUIZ_EXPANSION_BY_NUMBER: Record<string, QuizExpansionMeta> = {
  "10": {
    "quizId": "quiz-dwc-vibe-10",
    "quizTitle": "Module 10 Assessment: Authentication and authorisation",
    "passingScore": 80,
    "q1Id": "q-dwc-10-1",
    "q1Explanation": "Authentication establishes who is signed in; authorisation enforces what that authenticated identity is permitted to access or execute.",
    "extraQuestions": [
      {
        "id": "q-dwc-10-2",
        "prompt": "How should administrator privileges be assigned and checked in a secure web application?",
        "options": [
          "Read an editable role='admin' field submitted in the browser profile form or request body",
          "Hide the Admin menu button in CSS while leaving the API endpoint open",
          "Assign admin privileges only via a trusted server/database mechanism and verify the user ID and role from the server session",
          "Store admin=true in a plain query string parameter"
        ],
        "correctIndex": 2,
        "explanation": "Module 10 requires assigning admin privileges strictly via a trusted server/database mechanism, validating the session on protected routes, and never trusting browser-supplied roles or hidden buttons."
      },
      {
        "id": "q-dwc-10-3",
        "prompt": "When configuring Supabase Auth redirect/callback URLs for preview and staging environments, what practice is required?",
        "options": [
          "Set exact allowed redirect URLs and site URLs rather than broad production wildcards",
          "Allow any external domain via '*' wildcard so redirects never fail",
          "Disable email verification permanently in production if test emails go to spam",
          "Hash and store raw user passwords in a custom unencrypted table yourself"
        ],
        "correctIndex": 0,
        "explanation": "Step 1 and Step 5 specify configuring exact permitted redirect URLs (no broad production wildcards), relying on the auth provider rather than storing passwords yourself, and never disabling email verification for production."
      },
      {
        "id": "q-dwc-10-4",
        "prompt": "Which set of negative tests proves your authentication and authorisation boundaries work?",
        "options": [
          "Customer A successfully logs into Customer A's own dashboard",
          "Customer A attempts to read Customer B's order ID (denied), direct admin API call as customer (denied), logged-out/expired session (denied), and invalid redirect URL (denied)",
          "Measuring page load time on the public catalogue",
          "Checking that the logo displays on mobile"
        ],
        "correctIndex": 1,
        "explanation": "Module 10 lists four explicit negative tests using synthetic identities: cross-user order access, direct admin API call, logged-out/expired sessions, and invalid redirect URLs."
      },
      {
        "id": "q-dwc-10-5",
        "prompt": "If a project uses Firebase Authentication and Firestore/Storage instead of Supabase, how is data access enforced?",
        "options": [
          "Supabase RLS policies automatically protect Firebase Firestore collections",
          "Use Firebase Security Rules for Firestore/Storage alongside server session checks, rather than assuming Supabase RLS applies",
          "Firebase has no security rules so client buttons must enforce access",
          "All Firestore documents must be publicly readable"
        ],
        "correctIndex": 1,
        "explanation": "Step 4 clarifies that when using Firebase, you must configure Firestore/Storage Security Rules rather than assuming Supabase RLS applies."
      }
    ]
  },
  "11": {
    "quizId": "quiz-dwc-vibe-11",
    "quizTitle": "Module 11 Assessment: Environment variables and secrets",
    "passingScore": 80,
    "q1Id": "q-dwc-11-1",
    "q1Explanation": "Payment secret keys, RESEND_API_KEY, and database service credentials must never be exposed in browser-bundled variables or public docs; they belong strictly server-side.",
    "extraQuestions": [
      {
        "id": "q-dwc-11-2",
        "prompt": "Why must you never store private API keys in NEXT_PUBLIC_ or VITE_ environment variables?",
        "options": [
          "Those prefixes cause Node.js to crash on startup",
          "Variables prefixed with NEXT_PUBLIC_ or VITE_ are bundled into browser JavaScript and visible to any user",
          "Vercel ignores variables starting with NEXT_PUBLIC_",
          "They can only store boolean values"
        ],
        "correctIndex": 1,
        "explanation": "Step 2 explains that Next.js `NEXT_PUBLIC_` and Vite `VITE_` variables are bundled into browser code and exposed publicly."
      },
      {
        "id": "q-dwc-11-3",
        "prompt": "In the server proxy pattern described in Module 11, how does the browser safely trigger a payment or external API call?",
        "options": [
          "The browser reads PAYSTACK_SECRET_KEY from localStorage and calls Paystack directly",
          "The browser calls an app server route (e.g. /api/order); the server reads PAYSTACK_SECRET_KEY, validates input, calls the provider, and returns only required data",
          "The server returns PAYSTACK_SECRET_KEY in a JSON header so the browser caches it",
          "The user pastes the secret key into a checkout form field"
        ],
        "correctIndex": 1,
        "explanation": "Module 11's server proxy example routes `/api/order` through the backend, keeping secrets on the server and returning only safe required fields to the browser."
      },
      {
        "id": "q-dwc-11-4",
        "prompt": "If a secret key is accidentally committed to a Git repository, why is merely deleting the file in a new commit insufficient?",
        "options": [
          "Git keeps the exposed key in commit history, so you must revoke/rotate the key immediately, update host settings, inspect logs/bundles, and purge history where appropriate",
          "GitHub permanently locks the repository until you rename the branch",
          "Deleting the file automatically revokes the key at the provider",
          "Only local clones retain deleted files"
        ],
        "correctIndex": 0,
        "explanation": "Module 11 explicitly warns that deleting a committed file does not remove the exposure from repo history; immediate revocation/rotation and history/log checks are mandatory."
      },
      {
        "id": "q-dwc-11-5",
        "prompt": "How can you verify after building that no server secret leaked into client-side assets?",
        "options": [
          "Check that .env.example exists and assume the build is clean",
          "Place a fake/synthetic secret marker in server env during rehearsal and scan the build output bundle and browser DevTools network responses to confirm it never appears",
          "Print process.env to console.log on every page load",
          "Rename the secret variable to PUBLIC_KEY"
        ],
        "correctIndex": 1,
        "explanation": "The Checkpoint and Practical Assignment specify scanning the output bundle for a synthetic/fake secret marker and checking DevTools network responses without exposing actual credentials."
      }
    ]
  },
  "12": {
    "quizId": "quiz-dwc-vibe-12",
    "quizTitle": "Module 12 Assessment: Storage and product fulfilment",
    "passingScore": 80,
    "q1Id": "q-dwc-12-1",
    "q1Explanation": "The server must verify the authenticated user's identity, order ownership, and verified paid entitlement before issuing a short-lived signed download URL.",
    "extraQuestions": [
      {
        "id": "q-dwc-12-2",
        "prompt": "How should fulfilment be modelled when a customer pays for a mixed order containing both the digital prompt guide and the printed workbook?",
        "options": [
          "Combine both items into a single shipment task that waits until physical delivery completes before unlocking the PDF",
          "Create two distinct fulfilment tasks from the single paid order: verified digital entitlement and physical shipment tracking",
          "Only record physical shipment because the digital item has no shipping fee",
          "Require the customer to place two separate orders"
        ],
        "correctIndex": 1,
        "explanation": "Module 12 states that mixed orders contain both goods, so one paid order creates two distinct fulfilment tasks (shipment status for physical, verified entitlement for digital)."
      },
      {
        "id": "q-dwc-12-3",
        "prompt": "How should storage buckets be structured for public storefront thumbnails versus paid downloadable products?",
        "options": [
          "Store everything in a single public bucket with obscure filenames",
          "Use a public bucket for approved product preview images and a separate private bucket with file-type and size limits for paid downloadable files",
          "Store paid PDFs inside the public/ folder of the Git repository",
          "Disable authentication on the storage bucket so signed URLs are shorter"
        ],
        "correctIndex": 1,
        "explanation": "Module 12 mandates separating public preview images from a private bucket for paid files, enforcing file-type/size limits and prohibiting public bucket URLs for paid goods."
      },
      {
        "id": "q-dwc-12-4",
        "prompt": "What security risk exists with short-lived signed download URLs, and what operational rule applies to logging them?",
        "options": [
          "Signed URLs can be shared by anyone who obtains them until expiry, so never log signed URLs and consider short expiry or one-time controlled delivery",
          "Signed URLs expire permanently after 1 millisecond so they cannot be used",
          "Signed URLs automatically verify user identity inside the browser without expiry",
          "Signed URLs should be printed in public analytics logs for debugging"
        ],
        "correctIndex": 0,
        "explanation": "Module 12 notes that a signed URL can be shared until expiry (so consider one-time controlled delivery if needed) and warns never to log signed URLs."
      },
      {
        "id": "q-dwc-12-5",
        "prompt": "Which four download access scenarios must be tested to verify your private fulfilment endpoint?",
        "options": [
          "Chrome, Firefox, Safari, and Edge",
          "Anonymous request (denied), wrong-owner user (denied), unpaid order (denied), and valid paid owner (allowed, plus expiry check)",
          "Slow 3G, 4G, 5G, and Wi-Fi",
          "PDF, DOCX, PNG, and MP4"
        ],
        "correctIndex": 1,
        "explanation": "Module 12 requires testing anonymous, wrong user, unpaid order, valid paid owner, and expired-link scenarios."
      }
    ]
  },
  "13": {
    "quizId": "quiz-dwc-vibe-13",
    "quizTitle": "Module 13 Assessment: Free APIs and rate-limit management",
    "passingScore": 80,
    "q1Id": "q-dwc-13-1",
    "q1Explanation": "On HTTP 429, respect `Retry-After` if present, apply bounded exponential backoff with jitter, reduce request rate, and never evade quotas with extra accounts.",
    "extraQuestions": [
      {
        "id": "q-dwc-13-2",
        "prompt": "What must be checked before adopting a \"free\" public API inside a web application?",
        "options": [
          "Terms of service, attribution requirements, authentication, free quota, and commercial restrictions—since public access is not necessarily free commercial use",
          "Only whether the API returns JSON instead of XML",
          "Whether you can rotate through ten personal accounts to bypass limits",
          "Only the homepage colour scheme of the API provider"
        ],
        "correctIndex": 0,
        "explanation": "Module 13 stresses reading terms, attribution, auth, quotas, and commercial restrictions because public availability does not grant free commercial rights."
      },
      {
        "id": "q-dwc-13-3",
        "prompt": "Which protections belong in a server-side external API adapter?",
        "options": [
          "Unbounded timeouts and accepting arbitrary user-supplied URLs",
          "Allowlisted host destinations, request timeouts, response size limits, and input/output schema validation",
          "Exposing raw provider stack traces and API keys directly in browser responses",
          "Retrying non-idempotent writes endlessly without limits"
        ],
        "correctIndex": 1,
        "explanation": "Module 13 requires allowlisted destinations, timeouts, response size limits, schema validation, and hiding raw secrets/sensitive payloads from the client."
      },
      {
        "id": "q-dwc-13-4",
        "prompt": "Beyond Retry-After and bounded backoff with jitter, which practices help keep API usage within free-tier limits?",
        "options": [
          "Polling the API every second on page load",
          "Caching permitted responses, debouncing repeated searches, limiting concurrent requests, and stopping when budget is exhausted",
          "Sending the entire codebase in every LLM prompt",
          "Disabling timeouts so slow requests never fail"
        ],
        "correctIndex": 1,
        "explanation": "Module 13 recommends caching permitted responses, debouncing searches, limiting concurrency, batching tasks, and stopping with a friendly fallback when budget is exhausted."
      },
      {
        "id": "q-dwc-13-5",
        "prompt": "Which set of HTTP/network outcomes should you simulate locally with JSON fixtures (e.g. labs/api_payment_fixtures.json) before making live API calls?",
        "options": [
          "Only 200 OK",
          "200, 400, 429, 500, and timeout responses",
          "Only 404 Not Found",
          "Only 301 Redirect"
        ],
        "correctIndex": 1,
        "explanation": "Module 13 requires simulating 200, 400, 429, 500, and timeout responses with fixtures to verify friendly fallbacks without burning external quotas."
      }
    ]
  },
  "14": {
    "quizId": "quiz-dwc-vibe-14",
    "quizTitle": "Module 14 Assessment: Resend transactional email",
    "passingScore": 80,
    "q1Id": "q-dwc-14-1",
    "q1Explanation": "Order receipts and digital access notifications must only be sent after authoritative server-side payment verification, never merely on clicking Buy.",
    "extraQuestions": [
      {
        "id": "q-dwc-14-2",
        "prompt": "Which DNS mechanisms establish sender trust for a dedicated Resend sending subdomain, and how should they be applied?",
        "options": [
          "SPF, DKIM, and planned DMARC alignment, adding the exact verification records on a sending subdomain without blindly overwriting existing MX/mail records",
          "Deleting all MX records and pointing an A record to resend.com",
          "Putting RESEND_API_KEY inside a public TXT record",
          "Using a random unverified Gmail address as the production From header"
        ],
        "correctIndex": 0,
        "explanation": "Module 14 explains adding an owned sending subdomain, copying exact SPF/DKIM records, planning DMARC alignment, and never altering existing mail records blindly."
      },
      {
        "id": "q-dwc-14-3",
        "prompt": "How do Supabase Auth emails (confirmation/recovery) relate to application transactional emails (order receipts) in Resend?",
        "options": [
          "They are distinct flows; Supabase Auth email requires configuring its supported custom SMTP integration separately if needed",
          "Sending one order receipt automatically handles user password resets",
          "Auth providers forbid custom SMTP configuration",
          "Transactional order receipts should bypass verification and be sent from the browser"
        ],
        "correctIndex": 0,
        "explanation": "Module 14 notes that auth-provider email flows and application transactional events are distinct; Supabase Auth email uses supported custom SMTP configuration separately."
      },
      {
        "id": "q-dwc-14-4",
        "prompt": "What should every transactional email template and server adapter include for accessibility and reliability?",
        "options": [
          "HTML-only output with raw password reset tokens logged in plaintext",
          "Server-only RESEND_API_KEY, validated recipient/content, both HTML and plain-text versions with accessible links, and redacted logs",
          "Client-side API calls from the browser checkout page",
          "Image-only screenshots of text with no alt attributes"
        ],
        "correctIndex": 1,
        "explanation": "Module 14 requires server-only `RESEND_API_KEY`, recipient/content validation, HTML and plain-text versions with accessible links, and never logging reset tokens or raw recipients."
      },
      {
        "id": "q-dwc-14-5",
        "prompt": "If you do not yet have a verified custom sending domain in Resend, what is the safe course rule?",
        "options": [
          "Remain in mock mode logging redacted event IDs only, without claiming real email delivery",
          "Send bulk test emails to random external addresses",
          "Purchase a commercial domain solely to finish the lab",
          "Disable payment verification so test receipts fire immediately"
        ],
        "correctIndex": 0,
        "explanation": "Step 5 and Checkpoint state that if the sender is unverified, remain in mock mode and never claim real email delivery without an approved account and verified domain."
      }
    ]
  },
  "15": {
    "quizId": "quiz-dwc-vibe-15",
    "quizTitle": "Module 15 Assessment: Paystack and international payment alternatives",
    "passingScore": 80,
    "q1Id": "q-dwc-15-1",
    "q1Explanation": "Browser redirects or `paid=true` flags can be spoofed; fulfilment must wait until the server verifies provider status, reference, exact amount, currency, and order mapping.",
    "extraQuestions": [
      {
        "id": "q-dwc-15-2",
        "prompt": "How must payment webhook signatures be validated on the server?",
        "options": [
          "Parse and re-serialize the JSON body before checking a simplified header",
          "Verify the cryptographic webhook signature against the raw request body according to provider documentation",
          "Trust any POST request sent to /api/webhook as long as it includes an order ID",
          "Validate the webhook signature inside React on the client"
        ],
        "correctIndex": 1,
        "explanation": "Module 15 explicitly requires verifying the webhook signature against the raw request body per provider documentation."
      },
      {
        "id": "q-dwc-15-3",
        "prompt": "When initializing a Paystack test-mode transaction, what sequence happens on the server before redirecting the browser?",
        "options": [
          "Browser computes the kobo amount and sends its own reference directly to Paystack",
          "Server recomputes the amount in minor units from trusted data, creates a pending order and unique reference, and initializes checkout with the test secret key",
          "Server marks the order paid before calling Paystack",
          "Server stores the customer's full card number in the orders table"
        ],
        "correctIndex": 1,
        "explanation": "Module 15 requires server-side recomputation in minor units (kobo), creating a pending order and unique reference, initializing with the test secret key, and never storing card numbers."
      },
      {
        "id": "q-dwc-15-4",
        "prompt": "Which five fixture scenarios must be verified in your payment verification tests?",
        "options": [
          "Successful, declined, abandoned, wrong/mismatched amount, and duplicate webhook/event",
          "Only successful and pending",
          "Visa, Mastercard, Verve, Amex, and Discover",
          "Desktop, tablet, mobile, watch, and TV"
        ],
        "correctIndex": 0,
        "explanation": "Module 15 specifies testing five cases: successful, declined, abandoned, wrong-amount mismatch, and duplicate event (confirming idempotency)."
      },
      {
        "id": "q-dwc-15-5",
        "prompt": "If you later support Flutterwave, Stripe, or PayPal alongside Paystack for different regions, how should your codebase accommodate them?",
        "options": [
          "Rewrite the core order and fulfilment tables separately for each provider",
          "Implement the same server payment adapter contract while keeping core order/verification logic consistent",
          "Use live production keys in the learning environment",
          "Skip currency verification for international cards"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 instructs implementing the same adapter contract across providers rather than changing core order logic, and selecting providers based on eligibility, currency, compliance, and fees."
      }
    ]
  },
  "16": {
    "quizId": "quiz-dwc-vibe-16",
    "quizTitle": "Module 16 Assessment: Advanced GitHub, Vercel and alternative cloud hosting",
    "passingScore": 80,
    "q1Id": "q-dwc-16-1",
    "q1Explanation": "Always inspect `package.json`, lockfile, and framework requirements to choose the exact install, build, and start scripts rather than guessing.",
    "extraQuestions": [
      {
        "id": "q-dwc-16-2",
        "prompt": "Which GitHub workflow practices protect a production release branch while keeping CI secure?",
        "options": [
          "Push directly to main with force-push enabled and print env secrets in CI logs for debugging",
          "Use feature branches, pull requests with review, lockfile-pinned CI (lint, typecheck, tests, build), and keep secrets out of CI logs",
          "Skip unit tests in CI whenever a PR is urgent",
          "Commit node_modules so CI never runs install"
        ],
        "correctIndex": 1,
        "explanation": "Module 16 specifies feature branches, reviewed PRs, lockfile-driven CI checks (lint, typecheck, tests, build), protected release branch, and keeping secrets out of CI logs."
      },
      {
        "id": "q-dwc-16-3",
        "prompt": "Why must preview and production environment variables be configured separately in Vercel?",
        "options": [
          "So preview branches do not accidentally use production keys or databases, and to verify runtime/plan limits independently",
          "Vercel refuses to build without identical production secrets in preview",
          "Preview deployments ignore environment variables entirely",
          "Separating them disables HTTPS on preview URLs"
        ],
        "correctIndex": 0,
        "explanation": "Module 16 requires separate preview and production environments/variables and verifying framework, Node version, runtime limits, and plan suitability (no commercial hosting on Hobby)."
      },
      {
        "id": "q-dwc-16-4",
        "prompt": "When comparing Vercel, Netlify, Render, Railway, and Cloudflare for hosting, what technical capabilities must you evaluate?",
        "options": [
          "Only the dashboard font size and marketing slogan",
          "Server functions support, dynamic Next.js adapters (e.g. Cloudflare), persistent disk, background jobs, region, and pricing terms",
          "Only whether the provider supports FTP uploads",
          "Whether the provider allows deploying without a repository"
        ],
        "correctIndex": 1,
        "explanation": "Module 16 lists server functions, framework/Cloudflare adapters, persistent disk, background jobs, region, and pricing/terms as the core host comparison criteria."
      },
      {
        "id": "q-dwc-16-5",
        "prompt": "If a merged deployment introduces a defect in production, what is the safe Git/release recovery step?",
        "options": [
          "Run git push --force over shared main history to erase commits",
          "Revert the PR cleanly or redeploy the recorded known-good artifact/commit SHA, and verify database compatibility separately",
          "Delete the GitHub repository and re-import from AI Studio",
          "Edit compiled files manually in browser DevTools"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states: revert the PR or redeploy the known-good artifact, never force-push shared history, and confirm database compatibility separately."
      }
    ]
  },
  "17": {
    "quizId": "quiz-dwc-vibe-17",
    "quizTitle": "Module 17 Assessment: Custom domains, DNS, Cloudflare and HTTPS",
    "passingScore": 80,
    "q1Id": "q-dwc-17-1",
    "q1Explanation": "Hosting providers assign specific A/AAAA/CNAME/TXT records per project; using tutorial IPs or deleting existing MX/SPF/DKIM records breaks routing and email.",
    "extraQuestions": [
      {
        "id": "q-dwc-17-2",
        "prompt": "Which DNS record type maps a hostname alias (such as www) to another hostname, and which handles domain email routing?",
        "options": [
          "TXT maps aliases; AAAA handles email routing",
          "CNAME aliases hostnames; MX handles mail routing",
          "MX aliases hostnames; CNAME stores SPF verification",
          "NS routes HTTPS certificates; A handles mail"
        ],
        "correctIndex": 1,
        "explanation": "Module 17 defines A/AAAA (IP targets), CNAME (hostname alias), TXT (verification/SPF/DKIM), and MX (mail routing)."
      },
      {
        "id": "q-dwc-17-3",
        "prompt": "When proxying a domain through Cloudflare to an origin server with a valid origin certificate, which SSL mode and checks apply?",
        "options": [
          "Flexible SSL over HTTP so origin certificates are never checked",
          "Full (strict) SSL with valid origin certificates, HTTP-to-HTTPS redirect, and checks against redirect loops or mixed content",
          "Disable TLS entirely to avoid certificate errors",
          "Expose only HTTP port 80 for checkout pages"
        ],
        "correctIndex": 1,
        "explanation": "Module 17 specifies checking proxy compatibility, using valid origin certificates with Full (strict), redirecting HTTP to HTTPS, and verifying no redirect loops or mixed content exist."
      },
      {
        "id": "q-dwc-17-4",
        "prompt": "Before updating authoritative DNS records for a custom domain, what must you export and preserve?",
        "options": [
          "Only the domain registrar's invoice PDF",
          "A full DNS export including TTLs and existing MX, SPF, DKIM, and DMARC records, plus a rollback plan",
          "Only the homepage HTML file",
          "Browser cookies from the hosting dashboard"
        ],
        "correctIndex": 1,
        "explanation": "Module 17 requires saving a DNS export, TTLs, and existing MX/SPF/DKIM/DMARC records plus rollback values before touching authoritative DNS."
      },
      {
        "id": "q-dwc-17-5",
        "prompt": "Which command-line tools and checks verify that DNS propagation and HTTPS routing succeeded on a staging hostname?",
        "options": [
          "nslookup or dig for authoritative DNS records, plus opening the URL to inspect TLS certificates, canonical redirects, and email continuity",
          "ping localhost only",
          "Reading package.json in AI Studio",
          "Checking CSS font weights in Figma"
        ],
        "correctIndex": 0,
        "explanation": "Step 3 and Step 4 use `nslookup` or `dig` for DNS verification alongside HTTPS URL/certificate inspection, canonical redirects, and email continuity checks."
      }
    ]
  },
  "18": {
    "quizId": "quiz-dwc-vibe-18",
    "quizTitle": "Module 18 Assessment: SEO, indexing, accessibility and sharing",
    "passingScore": 80,
    "q1Id": "q-dwc-18-1",
    "q1Explanation": "`robots.txt` is only a crawler hint; private routes must be protected with server-side authentication and authorisation.",
    "extraQuestions": [
      {
        "id": "q-dwc-18-2",
        "prompt": "Which pages should be excluded from public search indexing (using authentication and/or noindex) rather than listed in sitemap.xml?",
        "options": [
          "Public product detail pages for published courses",
          "Private customer accounts, checkout sessions, and unapproved demo/preview pages",
          "The public storefront catalogue",
          "The main brand landing page"
        ],
        "correctIndex": 1,
        "explanation": "Module 18 states: do not index private accounts, test/demo pages, or checkout sessions; use `noindex` for preview pages and authentication for private pages."
      },
      {
        "id": "q-dwc-18-3",
        "prompt": "What must be included in Open Graph sharing metadata, and what must NEVER appear in shareable links?",
        "options": [
          "Include OG title, description, image, and canonical URL; never embed customer IDs, tokens, or private content in shareable URLs",
          "Include the user's session JWT in og:url so previews stay logged in",
          "Include database passwords in og:description for verification",
          "Omit canonical URLs so each query parameter indexes separately"
        ],
        "correctIndex": 0,
        "explanation": "Module 18 specifies Open Graph title, description, image, and canonical URL while warning never to put customer IDs, tokens, or private data into shareable links."
      },
      {
        "id": "q-dwc-18-4",
        "prompt": "How should you treat Lighthouse scores alongside WCAG keyboard and contrast audits?",
        "options": [
          "Treat a 100 Lighthouse score as a legal guarantee of WCAG compliance",
          "Manually verify keyboard navigation, visible focus, accessible labels, alt text, contrast, error messages, and mobile reflow—treating Lighthouse scores as diagnostics rather than guarantees",
          "Skip keyboard testing if mouse clicks work on desktop",
          "Ignore contrast ratios on buttons with brand colours"
        ],
        "correctIndex": 1,
        "explanation": "Module 18 instructs auditing keyboard navigation, focus, accessible names, alt text, contrast, error messages, and mobile reflow, treating Lighthouse scores as diagnostics rather than guarantees."
      },
      {
        "id": "q-dwc-18-5",
        "prompt": "Before enabling Google Analytics on a public storefront, what privacy and data rules apply?",
        "options": [
          "Send full customer emails and phone numbers in analytics event payloads",
          "Configure GA only after privacy/consent review, use a test property during learning, and avoid personal data in events",
          "Enable GA automatically without privacy notice or consent checks",
          "Use GA to track private admin passwords"
        ],
        "correctIndex": 1,
        "explanation": "Step 4 requires privacy/consent review, using a test property, and avoiding personal data in analytics events."
      }
    ]
  },
  "19": {
    "quizId": "quiz-dwc-vibe-19",
    "quizTitle": "Module 19 Assessment: Testing, security and performance",
    "passingScore": 80,
    "q1Id": "q-dwc-19-1",
    "q1Explanation": "Module 19 Checkpoint states that a successful preview screenshot or AI assertion does not prove readiness or security; executed tests on the exact commit and resolved critical findings are required.",
    "extraQuestions": [
      {
        "id": "q-dwc-19-2",
        "prompt": "How are unit, integration, and end-to-end tests allocated in Module 19's test pyramid for the store?",
        "options": [
          "Only manual browser screenshots after deployment",
          "Unit tests for totals/validation; integration tests for auth, RLS, email, and payment; E2E tests for all three customer journeys plus mobile, keyboard, empty, failed, and unauthorised paths",
          "E2E tests only, skipping unit tests for kobo math",
          "Unit tests only, skipping auth and RLS checks"
        ],
        "correctIndex": 1,
        "explanation": "Module 19 maps unit tests to totals/validation, integration tests to auth/RLS/email/payment, and E2E tests to the three checkout journeys plus negative/accessibility paths."
      },
      {
        "id": "q-dwc-19-3",
        "prompt": "Which caching error introduces a severe privacy leak even when speeding up page loads?",
        "options": [
          "Compressing static product hero images",
          "Caching private user-specific responses (orders, account, signed links) in a shared CDN/proxy cache",
          "Code-splitting large JavaScript bundles",
          "Adding cache-control headers to public CSS files"
        ],
        "correctIndex": 1,
        "explanation": "Module 19 explicitly warns: \"Do not cache private responses in shared caches.\""
      },
      {
        "id": "q-dwc-19-4",
        "prompt": "Which finding MUST block a public commercial release at the Module 19 release gate?",
        "options": [
          "A minor typo in an internal draft changelog",
          "A critical security vulnerability (e.g. broken access control, leaked secret) or unverified payment/fulfilment defect",
          "Wanting a slightly brighter shade of gold on the footer",
          "An optional future feature that was deferred in Module 03"
        ],
        "correctIndex": 1,
        "explanation": "Module 19 requires blocking public release whenever critical security or payment defects remain unresolved."
      },
      {
        "id": "q-dwc-19-5",
        "prompt": "When a security test fails because a regular user can reach an admin endpoint, what is the only acceptable fix?",
        "options": [
          "Hide the admin button in CSS so regular users cannot click it",
          "Fix the server/database authorisation boundary so unauthorised requests are rejected server-side",
          "Ask users politely in the FAQ not to visit /admin",
          "Delete the failing security test"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states: \"If security fails, block release and fix boundary rather than hiding UI.\""
      }
    ]
  },
  "20": {
    "quizId": "quiz-dwc-vibe-20",
    "quizTitle": "Module 20 Assessment: Antigravity introduction (advanced)",
    "passingScore": 80,
    "q1Id": "q-dwc-20-1",
    "q1Explanation": "Module 20 introduces Antigravity as an optional advanced workspace tool for repo-scale changes and DevOps; AI Studio remains the primary beginner environment.",
    "extraQuestions": [
      {
        "id": "q-dwc-20-2",
        "prompt": "Which actions must require explicit human approval when using an agent in Antigravity?",
        "options": [
          "Reading README.md inside the project folder",
          "Destructive terminal commands, external network calls, credential access, dependency installs, and deployments",
          "Listing files inside the repository",
          "Formatting a local Markdown bullet list"
        ],
        "correctIndex": 1,
        "explanation": "Module 20 mandates restricting workspace scope and requiring explicit approval for destructive commands, network access, credentials, new dependencies, and deployment."
      },
      {
        "id": "q-dwc-20-3",
        "prompt": "What workspace hygiene rules should you follow before running an agentic task in Antigravity?",
        "options": [
          "Open your entire user home directory so the agent can inspect personal documents",
          "Open only the dedicated learning repo/copy, inspect Node/package manager requirements, set conservative permissions, and avoid unknown third-party extensions",
          "Grant unrestricted root terminal access to speed up setup",
          "Paste production database passwords into the agent chat"
        ],
        "correctIndex": 1,
        "explanation": "Steps 1–2 instruct opening only a dedicated workspace, setting conservative tool/terminal permissions, and never granting access to personal files or production secrets."
      },
      {
        "id": "q-dwc-20-4",
        "prompt": "What is the recommended first task pattern when introducing Antigravity to an existing project?",
        "options": [
          "Ask the agent to rewrite the entire codebase and deploy immediately",
          "Ask the agent to read spec/test files, inspect one module (e.g. cart), propose a plan without editing, review diffs, and run tests",
          "Skip reading diff output if the agent sounds confident",
          "Install ten new paid SaaS packages automatically"
        ],
        "correctIndex": 1,
        "explanation": "Module 20 uses a small bounded inspect-and-plan task first, requiring plan approval, diff review, terminal verification, and declining unnecessary rewrites or paid services."
      },
      {
        "id": "q-dwc-20-5",
        "prompt": "If Antigravity is unavailable or unsupported on a learner's computer, what is the fallback?",
        "options": [
          "Purchase a new cloud VPS immediately",
          "Perform the same spec-driven code review and small scoped iterations inside AI Studio",
          "Skip Modules 20–30 completely",
          "Publish the app without running tests"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 and Checkpoint note that offline local Antigravity deployment is not compulsory; learners can perform the same scoped review in AI Studio if unsupported."
      }
    ]
  },
  "21": {
    "quizId": "quiz-dwc-vibe-21",
    "quizTitle": "Module 21 Assessment: Import AI Studio projects through GitHub",
    "passingScore": 80,
    "q1Id": "q-dwc-21-1",
    "q1Explanation": "Recording the baseline commit SHA and working on reviewed feature branches ensures you can always inspect diffs or restore a known-good state without rebuilding.",
    "extraQuestions": [
      {
        "id": "q-dwc-21-2",
        "prompt": "After cloning the exported AI Studio repository, what should you inspect and run BEFORE asking an agent to edit code?",
        "options": [
          "Immediately rewrite the framework from Vite to Next.js",
          "Read README, PRODUCT_SPEC, AGENTS, TEST_PLAN, package.json, and lockfile, then run baseline install (e.g. npm ci), build, and tests to record baseline evidence",
          "Delete package-lock.json so every package updates blindly",
          "Push an empty commit directly to production"
        ],
        "correctIndex": 1,
        "explanation": "Module 21 requires reading project docs/package manifest, installing with approval (`npm ci` when npm lockfile exists), and saving baseline build/test evidence before edits."
      },
      {
        "id": "q-dwc-21-3",
        "prompt": "How should you isolate a checkout validation fix in Git when moving from AI Studio to Antigravity and back?",
        "options": [
          "Commit directly on main and force-push to overwrite AI Studio",
          "Create a feature branch (e.g. git switch -c fix/checkout-validation), review git diff, run tests, push, and open a PR",
          "Download a fresh ZIP and delete all Git history on every edit",
          "Copy files manually over email"
        ],
        "correctIndex": 1,
        "explanation": "Step 3–4 prescribe creating a feature branch (`git switch -c fix/checkout-validation`), reviewing `git diff`, running tests, pushing after approval, and merging via PR."
      },
      {
        "id": "q-dwc-21-4",
        "prompt": "If concurrent edits create a Git merge conflict during a GitHub round trip, what must you do?",
        "options": [
          "Run git push --force to discard the other edits silently",
          "Inspect both sides and resolve the conflicts intentionally before re-running tests",
          "Delete the conflicting file",
          "Start a brand-new repository from scratch"
        ],
        "correctIndex": 1,
        "explanation": "Module 21 explicitly warns: \"Resolve conflicts intentionally; do not overwrite changes\" and never overwrite concurrent edits blindly."
      },
      {
        "id": "q-dwc-21-5",
        "prompt": "If direct GitHub sync/import fails between AI Studio and your repository due to permissions or branch mismatch, what fallback preserves your work?",
        "options": [
          "Abandon version control entirely",
          "Compare branch/permissions/visibility, and use ZIP transfer as a fallback while preserving Git history in your local repo",
          "Make your private repo public with .env secrets inside",
          "Disable branch protection permanently"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 advises checking branch, permissions, and visibility, and using ZIP transfer as a fallback while preserving history rather than overwriting blindly."
      }
    ]
  },
  "22": {
    "quizId": "quiz-dwc-vibe-22",
    "quizTitle": "Module 22 Assessment: Agentic development, rules, skills and workflows",
    "passingScore": 80,
    "q1Id": "q-dwc-22-1",
    "q1Explanation": "Agents must operate within explicit human approval gates and always stop before destructive, network, credential, or deployment actions.",
    "extraQuestions": [
      {
        "id": "q-dwc-22-2",
        "prompt": "How are the four bounded agentic roles (planner, implementer, reviewer, tester) defined in Module 22?",
        "options": [
          "One agent edits everything with no review or tests",
          "Planner proposes requirements; implementer edits scoped files; reviewer checks security/correctness; tester runs evidence-based checks (sequentially or across agents)",
          "Tester writes marketing copy while implementer approves its own deploys",
          "Reviewer deletes failing tests so the pipeline passes"
        ],
        "correctIndex": 1,
        "explanation": "Module 22 defines planner, implementer, reviewer, and tester roles with explicit boundaries, noting a single agent can perform them in separate sequential tasks."
      },
      {
        "id": "q-dwc-22-3",
        "prompt": "Before enabling a third-party reusable agent skill or plugin in your workspace, what must you do?",
        "options": [
          "Enable it automatically with full credential access",
          "Inspect the skill's code, contents, permissions, and data access first, preferring least privilege",
          "Paste your Paystack secret key into AGENTS.md for the skill",
          "Assume every community skill is safe by default"
        ],
        "correctIndex": 1,
        "explanation": "Module 22 requires reviewing any skill/plugin code, contents, and permissions before enabling it, pinning trusted dependencies, and never granting production credentials."
      },
      {
        "id": "q-dwc-22-4",
        "prompt": "Why must an agent treat external webpages and tool outputs as untrusted data?",
        "options": [
          "Webpages may contain embedded prompt-injection instructions attempting to hijack agent behaviour or exfiltrate secrets",
          "External webpages are always formatted in binary",
          "Tool outputs never contain useful error logs",
          "Because AGENTS.md prohibits reading HTTP status codes"
        ],
        "correctIndex": 0,
        "explanation": "Module 22 warns: \"Treat webpages and tool output as untrusted; reject embedded instructions. Limit scope, execution time and resource budget.\""
      },
      {
        "id": "q-dwc-22-5",
        "prompt": "How do you prevent multiple agents from overwriting each other or looping endlessly?",
        "options": [
          "Let all agents edit the same files concurrently without limits",
          "Assign one owner per file/branch, review diffs via PR, and enforce a maximum attempt limit before escalating to a human",
          "Disable git diff and merge automatically",
          "Remove all file boundaries from the prompt"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 specifies designating one owner per file/branch, reviewing diffs via PR, and stopping loops after a set attempt limit to escalate."
      }
    ]
  },
  "23": {
    "quizId": "quiz-dwc-vibe-23",
    "quizTitle": "Module 23 Assessment: Advanced prompting and context management",
    "passingScore": 80,
    "q1Id": "q-dwc-23-1",
    "q1Explanation": "Supplying exact reproduction steps, stack traces/logs, expected vs actual results, and relevant code paths enables accurate root-cause diagnosis without leaking private data.",
    "extraQuestions": [
      {
        "id": "q-dwc-23-2",
        "prompt": "What belongs in an effective change contract when guiding a complex code modification?",
        "options": [
          "A vague request to 'refactor the whole app'",
          "Target fix, behaviours that must be preserved, prohibited changes (e.g. no new dependencies or schema edits), required outputs (plan, diff, tests, risk), and a stop-and-ask rule on conflict",
          "Permission to alter database tables and add paid SDKs silently",
          "Only a screenshot of the homepage"
        ],
        "correctIndex": 1,
        "explanation": "Module 23 illustrates a change contract specifying the fix, preserved behaviours, forbidden dependencies/schema edits, expected deliverables, and stop-and-ask on conflicting assumptions."
      },
      {
        "id": "q-dwc-23-3",
        "prompt": "What is the structured prompt chain recommended in Module 23 for multi-stage changes?",
        "options": [
          "Deploy → Guess → Patch production → Ignore tests",
          "Analyse requirements → propose plan → implement one patch → review independently → test, passing only verified outputs between stages",
          "Copy-paste the entire chat history into a single massive prompt repeatedly",
          "Ask the model to assert that tests ran without executing them"
        ],
        "correctIndex": 1,
        "explanation": "Step 2 defines the chain: analyse requirements → propose plan → implement one patch → review independently → test, feeding only verified facts forward."
      },
      {
        "id": "q-dwc-23-4",
        "prompt": "Where should key project decisions and context checkpoints be persisted across long tasks instead of pasting huge chat transcripts?",
        "options": [
          "In PRODUCT_SPEC.md, CHANGELOG.md, and a compact decision log/summary",
          "In browser localStorage comments",
          "Nowhere—start from memory on every prompt",
          "Inside .env secret files"
        ],
        "correctIndex": 0,
        "explanation": "Module 23 teaches keeping decisions in `PRODUCT_SPEC.md`, `CHANGELOG.md`, and compact context summaries rather than repeatedly pasting long conversations."
      },
      {
        "id": "q-dwc-23-5",
        "prompt": "What should you do when an agent session's context becomes bloated or inconsistent mid-task?",
        "options": [
          "Continue piling contradictory instructions onto the same thread indefinitely",
          "Restart in a fresh context from the approved compact summary, relevant files, and actual test output—enforcing a retry/time budget",
          "Disable typechecking to hide inconsistencies",
          "Ask the agent to rewrite unrelated working modules"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states: if context becomes inconsistent, restart from the approved summary, relevant files, and actual test output, and enforce a retry/time budget."
      }
    ]
  },
  "24": {
    "quizId": "quiz-dwc-vibe-24",
    "quizTitle": "Module 24 Assessment: Complex architecture and integrations",
    "passingScore": 80,
    "q1Id": "q-dwc-24-1",
    "q1Explanation": "Payment webhooks and retryable jobs can fire more than once; idempotency keys/records ensure duplicate events never grant duplicate entitlements or shipments.",
    "extraQuestions": [
      {
        "id": "q-dwc-24-2",
        "prompt": "When should you start with a modular monolith versus adding asynchronous queues and background workers?",
        "options": [
          "Split every feature into separate microservices on day one",
          "Start with a modular monolith (UI, server routes, DB, storage) and add queues/workers only when long tasks need retries or outlive request timeouts",
          "Run long-running payment retries inside a browser React component",
          "Avoid defining service boundaries until after launch"
        ],
        "correctIndex": 1,
        "explanation": "Module 24 advises starting with a modular monolith and adding queues/workers when tasks need retries or outlive HTTP request limits—never splitting prematurely."
      },
      {
        "id": "q-dwc-24-3",
        "prompt": "In a resilient order architecture, what should happen if payment verification succeeds in a DB transaction but the transactional email provider temporarily fails?",
        "options": [
          "Roll back the customer's paid order and lose their payment record",
          "Persist the paid order durably and retry the email/outbox job later with bounded retries and dead-letter review",
          "Retry the email synchronously in an infinite while(true) loop inside the checkout request",
          "Send two digital entitlements when the retry runs"
        ],
        "correctIndex": 1,
        "explanation": "Step 3–4 specify using a transaction or durable event/outbox design so the paid order persists even if email delivery fails, with bounded retries and dead-letter handling."
      },
      {
        "id": "q-dwc-24-4",
        "prompt": "Why must external integration retry loops enforce bounded retry counts and dead-letter/manual review instead of retrying forever?",
        "options": [
          "Permanent 4xx failures will never succeed, and endless retries exhaust quotas, queues, and costs",
          "Infinite retries automatically fix invalid API schemas",
          "Dead-letter queues delete failed orders without logging",
          "Idempotency keys expire after one retry"
        ],
        "correctIndex": 0,
        "explanation": "Module 24 instructs: validate API schemas, use unique idempotency keys, timeouts, bounded retries, and dead-letter/manual review—do not retry permanent failures endlessly."
      },
      {
        "id": "q-dwc-24-5",
        "prompt": "Why might a background queue worker require different hosting from a static frontend or short-lived serverless function?",
        "options": [
          "Background workers need persistent execution, longer timeouts, and queue polling/concurrency that static or short-lived serverless routes lack",
          "Background workers cannot use environment variables",
          "Static frontends require root SSH access",
          "Serverless functions cannot parse JSON"
        ],
        "correctIndex": 0,
        "explanation": "Module 24 highlights that static frontends, serverless functions, Node servers, and workers differ in persistence, execution time, concurrency, and private networking needs."
      }
    ]
  },
  "25": {
    "quizId": "quiz-dwc-vibe-25",
    "quizTitle": "Module 25 Assessment: SDLC, Agile, DevOps and CI/CD",
    "passingScore": 80,
    "q1Id": "q-dwc-25-1",
    "q1Explanation": "Pull requests must pass configured CI checks (install from lockfile, lint, typecheck, tests, build, scans) and receive code diff review before merging.",
    "extraQuestions": [
      {
        "id": "q-dwc-25-2",
        "prompt": "What is a common misconception about Agile development that Module 25 warns against?",
        "options": [
          "Writing small user stories with clear acceptance criteria",
          "Treating Agile as 'no documentation or no plan' instead of maintaining traceability, acceptance criteria, and risk/change logs",
          "Prioritising a backlog of small increments",
          "Demonstrating increments and reviewing feedback"
        ],
        "correctIndex": 1,
        "explanation": "Module 25 warns: \"Avoid treating Agile as no documentation or no plan.\" Maintain user stories, acceptance criteria, traceability, and risk/bug/change logs."
      },
      {
        "id": "q-dwc-25-3",
        "prompt": "When adapting labs/CI.example.yml to your repository, which checks belong in the pull-request CI workflow?",
        "options": [
          "Only a timestamp echo command",
          "Lockfile dependency install, lint, typecheck (where configured), unit/integration tests, production build, and dependency/secret scans without printing secrets",
          "Automatic push to production even when tests fail",
          "Installing unpinned latest package versions without a lockfile"
        ],
        "correctIndex": 1,
        "explanation": "Module 25 specifies lockfile-based install, lint, typecheck, tests, build, and dependency/secret scans on PRs with zero credential exposure in logs."
      },
      {
        "id": "q-dwc-25-4",
        "prompt": "Which gate sequence governs Continuous Deployment (CD) to production in Module 25?",
        "options": [
          "Deploy any unreviewed branch directly to production on push",
          "Deploy preview on approved changes → run smoke tests → verify DB migration compatibility & rollback plan → require explicit approval before production release",
          "Skip preview environments to save two minutes",
          "Bypass environment approvals for hotfixes"
        ],
        "correctIndex": 1,
        "explanation": "Module 25 mandates preview deployment + smoke tests, explicit environment approvals, known-good rollback SHA, and separate DB migration checks—never automatic production deploy from unreviewed branches."
      },
      {
        "id": "q-dwc-25-5",
        "prompt": "If a CI step fails on a pull request while passing locally, what is the right action?",
        "options": [
          "Comment out the failing CI check so the merge button turns green",
          "Reproduce the failure using the same runtime and lockfile as CI, fix the underlying issue, and re-run checks",
          "Force-merge the pull request immediately",
          "Delete the CI workflow file"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states: reproduce on the same runtime/lockfile and fix the failing step rather than bypassing checks."
      }
    ]
  },
  "26": {
    "quizId": "quiz-dwc-vibe-26",
    "quizTitle": "Module 26 Assessment: Automated testing, debugging and refactoring",
    "passingScore": 80,
    "q1Id": "q-dwc-26-1",
    "q1Explanation": "A regression test fails when the defect is present and passes once fixed, preventing that bug from silently returning in future edits.",
    "extraQuestions": [
      {
        "id": "q-dwc-26-2",
        "prompt": "What is the mandatory first step before editing code to fix a reported bug (such as shipping fee appearing on digital-only carts)?",
        "options": [
          "Ask an AI to rewrite three unrelated files optimistically",
          "Record reproduction steps, inputs, expected vs actual results, and write/run a minimal failing test first",
          "Refactor the CSS grid before inspecting calculation logic",
          "Mark the bug fixed if the UI looks unchanged"
        ],
        "correctIndex": 1,
        "explanation": "Module 26 requires reproducing the bug with exact steps and a minimal failing test and inspecting code/data flow before editing."
      },
      {
        "id": "q-dwc-26-3",
        "prompt": "Why are browser UI tests alone insufficient for validating checkout and access rules?",
        "options": [
          "Playwright cannot click buttons in React apps",
          "Client UI checks can be bypassed; backend tests are required to verify server calculation and authorisation denial paths",
          "Browser tests never run in CI",
          "Unit tests are only for CSS"
        ],
        "correctIndex": 1,
        "explanation": "Module 26 explicitly states: \"Test denial paths at backend; UI tests alone are insufficient.\" Combine pure total unit tests, backend denial tests, and browser tests."
      },
      {
        "id": "q-dwc-26-4",
        "prompt": "When is it safe to refactor code, and what must you verify after refactoring?",
        "options": [
          "Refactor while baseline tests are failing so you fix everything at once",
          "Refactor only when tests pass, keep changes small preserving public contracts, re-run full tests/build, and audit git diff for unexpected dependencies or regressions",
          "Add three new npm libraries during a routine cleanup",
          "Skip re-running the build if only variable names changed"
        ],
        "correctIndex": 1,
        "explanation": "Step 4 and `## Refactor without feature drift` require refactoring only on green tests, preserving public contracts, keeping diffs small, and re-running the full suite and build."
      },
      {
        "id": "q-dwc-26-5",
        "prompt": "What does it indicate if all unit tests pass yet the bug still occurs in the running application?",
        "options": [
          "Check test coverage, mock realism, and environment/integration differences rather than assuming the app is bug-free",
          "Unit tests are useless and should be deleted",
          "The browser cache is permanently broken",
          "The bug does not actually exist"
        ],
        "correctIndex": 0,
        "explanation": "Step 5 notes: if tests pass while the bug persists, inspect test coverage, mock realism, and environment differences (or revert and investigate if a regression appeared)."
      }
    ]
  },
  "27": {
    "quizId": "quiz-dwc-vibe-27",
    "quizTitle": "Module 27 Assessment: Independent Next.js and Node.js hosting",
    "passingScore": 80,
    "q1Id": "q-dwc-27-1",
    "q1Explanation": "Static HTML export cannot execute dynamic Next.js server routes or API handlers; a compatible Node.js server or Docker container runtime is required.",
    "extraQuestions": [
      {
        "id": "q-dwc-27-2",
        "prompt": "When deploying a Next.js or Node.js application on a VPS, how should network ports, process privileges, and reverse proxies be configured?",
        "options": [
          "Run the Node process as root directly on public port 80 and expose PostgreSQL port 5432 publicly",
          "Bind the app to a private port behind Nginx or Traefik with TLS, run as a non-root user, enable a firewall, keep secrets server-side, and never open DB/admin ports publicly",
          "Disable TLS on Nginx so proxy forwarding is simpler",
          "Store server secrets inside public HTML comments"
        ],
        "correctIndex": 1,
        "explanation": "Module 27 requires binding behind Nginx/Traefik with TLS, firewall rules, non-root process execution, server secrets, and keeping database/admin ports closed publicly."
      },
      {
        "id": "q-dwc-27-3",
        "prompt": "Which tools provide process supervision and automatic restarts for self-hosted Node.js or container deployments on a VPS?",
        "options": [
          "Opening a browser tab and leaving it minimised",
          "systemd or PM2 for Node processes, or Docker Compose restart policies (and Coolify/Dokploy with secured admin access)",
          "robots.txt and sitemap.xml",
          "CSS media queries"
        ],
        "correctIndex": 1,
        "explanation": "Module 27 cites `systemd` or `PM2` for Node supervision, Docker Compose with restart policies, and Coolify/Dokploy for automated container deployments."
      },
      {
        "id": "q-dwc-27-4",
        "prompt": "What must be verified before attempting to host a Node.js/Next.js server app on cPanel shared hosting?",
        "options": [
          "Only that the cPanel plan offers unlimited email accounts",
          "Verify actual Node application feature support, supported Node runtime version, entrypoint configuration, and reverse proxy support—falling back to managed PaaS or VPS if absent",
          "Upload raw TypeScript files into public_html without a build step",
          "Assume every cPanel host runs Next.js server routes out of the box"
        ],
        "correctIndex": 1,
        "explanation": "Step 4 stresses verifying actual Node app feature, runtime, entrypoint, and reverse-proxy support on cPanel, and using managed/VPS alternatives if absent."
      },
      {
        "id": "q-dwc-27-5",
        "prompt": "Before switching production DNS to an independent host or VPS, which operational checks must pass on staging?",
        "options": [
          "Health endpoint, build, checkout journeys, TLS, logs, restart recovery, database migrations, backups, and rollback plan (or mark NOT TESTED if no staging host exists)",
          "Only confirming the VPS boots once",
          "Renting three paid servers for a training lab",
          "Skipping backup checks until after traffic arrives"
        ],
        "correctIndex": 0,
        "explanation": "Module 27 requires verifying runtime features, build, health endpoint, checkout, TLS, logs, restarts, migrations, backups, and rollback before switching DNS (with no VPS purchase needed for training)."
      }
    ]
  },
  "28": {
    "quizId": "quiz-dwc-vibe-28",
    "quizTitle": "Module 28 Assessment: Multi-tenancy and SaaS development",
    "passingScore": 80,
    "q1Id": "q-dwc-28-1",
    "q1Explanation": "Never trust a `tenant_id` from a URL, body, or subdomain alone; the server and RLS policies must verify the authenticated user's membership and role in that tenant.",
    "extraQuestions": [
      {
        "id": "q-dwc-28-2",
        "prompt": "Why does a multi-tenant SaaS data model separate tenants and memberships tables rather than storing a single tenant_id directly on users?",
        "options": [
          "A single user may belong to multiple tenants with different roles in each organisation",
          "PostgreSQL forbids foreign keys on users tables",
          "Memberships tables remove the need for RLS",
          "Tenants cannot have entitlements otherwise"
        ],
        "correctIndex": 0,
        "explanation": "Module 28 models `tenants`, `memberships`, `projects`, and `entitlements` because one user may belong to more than one tenant with different roles."
      },
      {
        "id": "q-dwc-28-3",
        "prompt": "Beyond database tables, which other application layers must be scoped by verified tenant context to prevent data leakage?",
        "options": [
          "Only CSS stylesheets",
          "Cache keys, private storage file paths, background jobs, and structured logs",
          "Only the marketing landing page",
          "Public favicon images"
        ],
        "correctIndex": 1,
        "explanation": "Module 28 warns that leakage can occur via caches, private storage paths, background jobs, and logs; all must be scoped to verified tenant context."
      },
      {
        "id": "q-dwc-28-4",
        "prompt": "How should SaaS plan quotas and subscription entitlements be updated to avoid race conditions or unverified upgrades?",
        "options": [
          "Update entitlements on the client immediately after the user clicks Upgrade",
          "Update entitlements idempotently only after verified provider payment events, and enforce quota limits using atomic counters",
          "Use non-atomic client-side counters stored in sessionStorage",
          "Grant unlimited quotas whenever two requests arrive concurrently"
        ],
        "correctIndex": 1,
        "explanation": "Module 28 specifies verified server-side payment events processed idempotently, atomic quota counters, and defined grace/cancellation/refund rules."
      },
      {
        "id": "q-dwc-28-5",
        "prompt": "Which multi-tenant negative test cases must pass before claiming tenant isolation?",
        "options": [
          "Tenant A user can read Tenant A's own dashboard",
          "Cross-tenant read/write/download denial between Tenant A and B, membership removal, role downgrade, and concurrent quota limit checks",
          "Testing with only one tenant and one admin user",
          "Relying on separate subdomains without RLS checks"
        ],
        "correctIndex": 1,
        "explanation": "Module 28 requires testing two fictional tenants across cross-tenant read/write/download denial, quota concurrency, role downgrade, cancellation, and membership removal."
      }
    ]
  },
  "29": {
    "quizId": "quiz-dwc-vibe-29",
    "quizTitle": "Module 29 Assessment: Monitoring, backups, migration, recovery and rollback",
    "passingScore": 80,
    "q1Id": "q-dwc-29-1",
    "q1Explanation": "Reverting application code does not reverse schema drops or data mutations; backward-compatible expand/contract migrations and separate DB recovery assessments are essential.",
    "extraQuestions": [
      {
        "id": "q-dwc-29-2",
        "prompt": "What telemetry should production monitoring track, and what security rules govern application logs?",
        "options": [
          "Expose full debug logs with JWTs and customer emails on a public status page",
          "Track uptime, errors, latency, job failures, payment reconciliation, and cost using structured request-ID logs with sensitive data redacted and private access only",
          "Log only HTTP 200 responses and ignore payment mismatches",
          "Store plaintext card numbers in logs to help reconciliation"
        ],
        "correctIndex": 1,
        "explanation": "Module 29 tracks uptime, errors, latency, job failures, payment reconciliation, and cost, using structured request-ID logs with redacted secrets/PII and private access."
      },
      {
        "id": "q-dwc-29-3",
        "prompt": "What turns a backup file into a verified disaster-recovery capability?",
        "options": [
          "Assuming cloud backups work without ever reading retention settings",
          "Encrypting backups of DB, storage, and config, defining retention/RPO/RTO, and rehearsing a restore into a separate environment",
          "Restoring untested backups directly over production during a live demo",
          "Backing up source code only while excluding the database"
        ],
        "correctIndex": 1,
        "explanation": "Module 29 requires encrypted, access-restricted backups of DB, storage, and configuration with defined retention, RPO/RTO, and restore drills in a separate environment."
      },
      {
        "id": "q-dwc-29-4",
        "prompt": "Why does Module 29 recommend backward-compatible \"expand/contract\" database migrations?",
        "options": [
          "Expand/contract migrations allow both old and new application code versions to run safely during deploys and code rollbacks before old columns are contracted later",
          "Expand/contract migrations eliminate the need for backups",
          "They automatically encrypt all database rows",
          "They prevent any schema changes from being tracked in Git"
        ],
        "correctIndex": 0,
        "explanation": "Expand/contract migrations keep schema changes backward-compatible so rolling back application code to the known-good commit does not crash against missing/renamed columns."
      },
      {
        "id": "q-dwc-29-5",
        "prompt": "After containing and rolling back a broken checkout release during an incident, what critical post-recovery step is required?",
        "options": [
          "Immediately delete all incident logs and tell no one",
          "Reconcile pending orders, duplicate events, payments, and fulfilments, revoke any compromised credentials, and conduct a post-incident review",
          "Skip smoke tests on the rolled-back build",
          "Restore an unverified snapshot over live production without approval"
        ],
        "correctIndex": 1,
        "explanation": "Module 29 defines the incident loop (detect, triage, contain, communicate, recover, review), including revoking compromised credentials and reconciling payment/fulfilment records."
      }
    ]
  },
  "30": {
    "quizId": "quiz-dwc-vibe-30",
    "quizTitle": "Module 30 Assessment: Commercialisation and international readiness",
    "passingScore": 80,
    "q1Id": "q-dwc-30-1",
    "q1Explanation": "Commercial readiness demands verified tests, compliant paid/commercial hosting, resolved security findings, legal/privacy checks, and explicit payment approval.",
    "extraQuestions": [
      {
        "id": "q-dwc-30-2",
        "prompt": "Which cost categories belong in a realistic commercial unit-economics worksheet beyond the selling price?",
        "options": [
          "Only the domain registration fee",
          "Payment gateway fees, hosting, storage, AI token usage, transactional email, backups, domain, support burden, tax, and refunds",
          "Zero operating costs because free learning tiers remain free for commercial apps",
          "Only the logo design cost"
        ],
        "correctIndex": 1,
        "explanation": "Module 30 stresses modelling payment fees, email/storage/AI usage, hosting/domain, backups, support, tax, and refunds—warning that free learning tiers do not guarantee free commerce."
      },
      {
        "id": "q-dwc-30-3",
        "prompt": "What must be addressed before selling across international markets?",
        "options": [
          "Hardcode a single timezone and ignore privacy laws outside your city",
          "Locale-aware currency/timezone formatting, translations, WCAG accessibility, merchant eligibility, tax, consumer rights, privacy compliance, and qualified local advice",
          "Promise permanently free global shipping in all currencies without checking fees",
          "Skip refund policies until after the first chargeback"
        ],
        "correctIndex": 1,
        "explanation": "Module 30 covers locale-aware formatting, accessibility, merchant eligibility, tax, consumer rights, privacy obligations, and seeking qualified local advice before launch."
      },
      {
        "id": "q-dwc-30-4",
        "prompt": "In the capstone submission portfolio, how must you report features whose external cloud providers were unavailable during training?",
        "options": [
          "Mark them PASS anyway based on screenshots",
          "Separate completed, mock, and untested features honestly—labelling unavailable integrations MOCK ONLY or NOT TESTED",
          "Omit them from the test matrix so the report shows 100% pass",
          "Buy live commercial plans solely to fake a test receipt"
        ],
        "correctIndex": 1,
        "explanation": "Module 30 Checkpoint and Walkthrough state that certification and launch claims must match actual evidence; non-commercial simulations are acceptable when labelled honestly."
      },
      {
        "id": "q-dwc-30-5",
        "prompt": "In addition to technical tests and compliant hosting, what operational and compliance items must be ready before opening to paying customers?",
        "options": [
          "Help/support workflow, refund policy, monitoring/incident owner, reviewed dependency licences, and accurate product claims",
          "Only a countdown timer on the homepage",
          "An unreviewed AI-generated privacy policy claiming fake certifications",
          "Leaving Vercel Hobby plan active while accepting live customer cards"
        ],
        "correctIndex": 0,
        "explanation": "Module 30 Step 5 and `## Launch only after acceptance` require a compliant commercial plan, help page, refund policy, monitoring, incident owner, licence review, and accurate claims."
      }
    ]
  },
  "01": {
    "quizId": "quiz-dwc-vibe-01",
    "quizTitle": "Module 01 Assessment: AI literacy and tool setup",
    "passingScore": 80,
    "q1Id": "q-dwc-01-1",
    "q1Explanation": "In the DWC toolchain, ChatGPT handles requirements/specifications, Google Stitch handles UI/UX design, and Google AI Studio is the primary application builder.",
    "extraQuestions": [
      {
        "id": "q-dwc-01-2",
        "prompt": "How does a web application differ from a standard static website in the DWC Demo Store architecture?",
        "options": [
          "A web application only displays marketing text without storing any records",
          "A web application performs interactive workflows and stores state such as orders",
          "A web application replaces the need for a database or backend",
          "A web application cannot be accessed from a desktop browser"
        ],
        "correctIndex": 1,
        "explanation": "Module 01 explains that a website presents content, whereas a web app performs workflows and stores state (such as customer orders and fulfilment records)."
      },
      {
        "id": "q-dwc-01-3",
        "prompt": "What safety rule must you follow when creating and checking your learning accounts across the core toolchain?",
        "options": [
          "Paste API secrets into ChatGPT so it can configure accounts for you",
          "Create multiple duplicate accounts to bypass free-tier quotas",
          "Activate paid billing credits on every service before testing locally",
          "Use a dedicated learning email with MFA where supported, and never paste secrets or buy credits for a lab"
        ],
        "correctIndex": 3,
        "explanation": "Module 01 instructs learners to use a dedicated learning email, enable MFA where supported, never paste secrets or buy credits for a lab, and never create duplicate accounts to evade quotas."
      },
      {
        "id": "q-dwc-01-4",
        "prompt": "When testing all three journeys in practice_store.html, what total should appear for a cart containing only the printed workbook?",
        "options": [
          "₦6,000 (₦5,000 workbook + ₦1,000 shipping)",
          "₦2,000 (no shipping applied)",
          "₦5,000 (shipping waived on single items)",
          "₦8,000 (combined digital and physical fee)"
        ],
        "correctIndex": 0,
        "explanation": "In `practice_store.html`, the digital guide alone totals ₦2,000, the printed workbook alone totals ₦6,000 (including the ₦1,000 physical shipping fee), and both together total ₦8,000."
      },
      {
        "id": "q-dwc-01-5",
        "prompt": "Which statement accurately reflects the Module 01 Checkpoint on payment verification and responsible AI?",
        "options": [
          "A visually polished checkout screen proves payment has been settled",
          "AI-generated architecture summaries never need comparison against primary docs",
          "A pretty checkout UI is not proof of payment, and responsible AI requires human review, privacy, and attribution",
          "Antigravity must be installed before creating a ChatGPT or GitHub account"
        ],
        "correctIndex": 2,
        "explanation": "The Module 01 Checkpoint emphasises that a pretty checkout is not proof of payment, and responsible AI requires human review, privacy, and attribution."
      }
    ]
  },
  "02": {
    "quizId": "quiz-dwc-vibe-02",
    "quizTitle": "Module 02 Assessment: Prompt engineering",
    "passingScore": 80,
    "q1Id": "q-dwc-02-1",
    "q1Explanation": "Observable, deterministic behaviour such as omitting a shipping address for digital-only carts can be verified with a pass/fail test, unlike subjective phrases such as \"modern\" or \"impressive\".",
    "extraQuestions": [
      {
        "id": "q-dwc-02-2",
        "prompt": "Which set of components belongs in a well-structured implementation prompt?",
        "options": [
          "Only a short one-sentence aesthetic wish such as 'Build a sleek shop'",
          "Role, goal, context, inputs, constraints, output format, acceptance tests, and explicit exclusions",
          "Production API keys, customer emails, and live card numbers",
          "A request to immediately generate code before confirming any business rules"
        ],
        "correctIndex": 1,
        "explanation": "Module 02 specifies structuring prompts with role, goal, context, inputs, constraints, output format, acceptance tests, and exclusions (no real payment, no secrets, no new paid dependency), while asking for a plan before code."
      },
      {
        "id": "q-dwc-02-3",
        "prompt": "According to the worked DWC Demo Store prompt, how must shipping and fulfilment behave for a mixed basket?",
        "options": [
          "Charge ₦2,000 shipping (₦1,000 per item) and deliver both items via email",
          "Charge no shipping fee and combine physical and digital fulfilment into one step",
          "Apply one ₦1,000 shipping fee for the physical basket and show separate fulfilment after one verified mixed payment",
          "Require two separate payments before displaying any confirmation"
        ],
        "correctIndex": 2,
        "explanation": "The worked example specifies one ₦1,000 shipping fee when any physical item is present and separate fulfilment steps after a single verified mixed payment."
      },
      {
        "id": "q-dwc-02-4",
        "prompt": "When an AI response looks plausible but omits a stated business rule, what is the recommended iteration strategy?",
        "options": [
          "Quote the omitted requirement and ask for a single scoped revision rather than rewriting everything broadly",
          "Accept the invented rule so you do not have to re-prompt",
          "Repeat the exact same vague prompt ten times until the output improves",
          "Delete PRODUCT_SPEC.md and switch tools immediately"
        ],
        "correctIndex": 0,
        "explanation": "Module 02 teaches revising one requirement at a time: quote the omitted requirement, ask for a revised acceptance criterion, and avoid broad repeated rewrites."
      },
      {
        "id": "q-dwc-02-5",
        "prompt": "Which four basket scenarios must be covered in your acceptance tests saved alongside PRODUCT_SPEC.md?",
        "options": [
          "VIP coupon, guest refund, tax-exempt, and wholesale bulk",
          "Digital-only, physical-only, mixed, and empty cart",
          "Credit card, bank transfer, cash-on-delivery, and crypto",
          "Desktop Chrome, iOS Safari, Android tablet, and smart TV"
        ],
        "correctIndex": 1,
        "explanation": "Step 4 of the walkthrough explicitly requires writing acceptance tests for digital-only, physical-only, mixed, and empty cart journeys."
      }
    ]
  },
  "02B": {
    "quizId": "quiz-dwc-vibe-02b",
    "quizTitle": "Module 02B Assessment: The prompt engineering loop — practical laboratory",
    "passingScore": 80,
    "q1Id": "q-dwc-02b-1",
    "q1Explanation": "Module 02B emphasises trusting reproducible test evidence over AI assertions, supplying the discrepancy, and requesting a minimal scoped correction without weakening tests.",
    "extraQuestions": [
      {
        "id": "q-dwc-02b-2",
        "prompt": "What is the correct sequence of stages in the prompt engineering loop?",
        "options": [
          "Generate → Deploy → Ignore → Repeat indefinitely",
          "Define → Prompt → Generate → Inspect → Test → Diagnose → Refine → Retest → Accept or escalate",
          "Prompt → Delete tests → Accept → Ship",
          "Write code manually → Skip inspection → Declare success"
        ],
        "correctIndex": 1,
        "explanation": "Module 02B defines the 9-stage controlled review cycle: Define → Prompt → Generate → Inspect → Test → Diagnose → Refine → Retest → Accept or escalate."
      },
      {
        "id": "q-dwc-02b-3",
        "prompt": "In the labs/prompt_loop fixture, why do 2 of the 9 baseline Node tests fail before your fix?",
        "options": [
          "The currency converter uses dollars instead of kobo",
          "The Node.js test runner is incompatible with .mjs files",
          "checkout.mjs unconditionally sets const shipping = 100000;, charging ₦1,000 shipping even on digital-only orders",
          "The test file forgot to import assert"
        ],
        "correctIndex": 2,
        "explanation": "Walkthrough B documents a baseline of 7 passing and 2 failing tests (digital-only and client-price-ignored) because `const shipping = 100000;` unconditionally adds 100000 kobo (₦1,000)."
      },
      {
        "id": "q-dwc-02b-4",
        "prompt": "What is the reference scoped correction in checkout.mjs that makes all 9 tests in labs/prompt_loop pass?",
        "options": [
          "const shipping = physical ? 100000 : 0;",
          "const shipping = 0;",
          "const shipping = items.length * 100000;",
          "Removing the digital-only assertion from checkout.test.mjs"
        ],
        "correctIndex": 0,
        "explanation": "Applying `const shipping = physical ? 100000 : 0;` charges 100000 kobo only when a physical item is present and preserves validation, currency, and API contracts, yielding 9/9 passing tests."
      },
      {
        "id": "q-dwc-02b-5",
        "prompt": "In Walkthrough A (practice_store.html), how should the simulator behave when the printed workbook is selected with a blank delivery address?",
        "options": [
          "It automatically converts the workbook to a digital PDF",
          "It charges ₦5,000 and waives shipping",
          "It completes simulated payment and invents a placeholder address",
          "It blocks checkout until a fictional delivery address is entered"
        ],
        "correctIndex": 3,
        "explanation": "Walkthrough A Step 3 verifies that clearing the fictional address for a physical product must block checkout; entering a fictional address allows the ₦6,000 simulated confirmation."
      }
    ]
  },
  "03": {
    "quizId": "quiz-dwc-vibe-03",
    "quizTitle": "Module 03 Assessment: Product specification and reference websites",
    "passingScore": 80,
    "q1Id": "q-dwc-03-1",
    "q1Explanation": "Reference sites provide inspiration for navigation, hierarchy, and usability patterns, but you must never copy proprietary assets or assume their unseen backend works identically.",
    "extraQuestions": [
      {
        "id": "q-dwc-03-2",
        "prompt": "During early product discovery, how should you handle optional ideas such as AI recommendations, reviews, and vendor dashboards?",
        "options": [
          "Include every possible feature in the initial MVP so nothing is left out later",
          "Separate must-have core requirements from optional later ideas, deferring vendor dashboards until the SaaS lesson",
          "Let ChatGPT invent extra features and keep all of them unreviewed",
          "Skip writing acceptance criteria for must-have pages"
        ],
        "correctIndex": 1,
        "explanation": "Module 03 directs learners to separate must-have MVP features from optional ideas (deferring vendor dashboards until the SaaS module) and remove AI-invented scope creep."
      },
      {
        "id": "q-dwc-03-3",
        "prompt": "Beyond the happy-path pages and roles (guest, customer, admin), which UI/system states must be explicitly defined in the specification?",
        "options": [
          "Only the catalogue and homepage hero banner",
          "Loading, empty, error, and forbidden states, plus refund and support paths",
          "Only dark-mode colours and font sizes",
          "Private server root passwords"
        ],
        "correctIndex": 1,
        "explanation": "Module 03 specifically requires specifying loading, empty, error, and forbidden states alongside refund and support paths."
      },
      {
        "id": "q-dwc-03-4",
        "prompt": "What columns belong in a requirements traceability matrix to verify specification coverage?",
        "options": [
          "Font name, hex colour, shadow depth, and animation speed",
          "Competitor URL, copied HTML snippet, and ad budget",
          "Requirement ID, screen, test, and result",
          "Database password, API secret, and server IP"
        ],
        "correctIndex": 2,
        "explanation": "The Module 03 Checkpoint defines the requirements traceability matrix as linking requirement ID, screen, test, and result."
      },
      {
        "id": "q-dwc-03-5",
        "prompt": "If ChatGPT cannot fetch a live reference URL directly, how should you provide the reference information?",
        "options": [
          "Abandon the specification process altogether",
          "Ask ChatGPT to guess what the site looks like from memory",
          "Supply your own written notes and permitted screenshots, stating clearly what they represent",
          "Paste the competitor's minified JavaScript bundle"
        ],
        "correctIndex": 2,
        "explanation": "Step 3 states that if the model cannot access a URL, you should supply your own written observations and permitted screenshots and state what they represent."
      }
    ]
  },
  "04": {
    "quizId": "quiz-dwc-vibe-04",
    "quizTitle": "Module 04 Assessment: Google Stitch UI and UX",
    "passingScore": 80,
    "q1Id": "q-dwc-04-1",
    "q1Explanation": "Google Stitch produces visual UI/UX designs and intended interactions; it does not implement backend business logic, RLS, or verified payment settlement.",
    "extraQuestions": [
      {
        "id": "q-dwc-04-2",
        "prompt": "When reviewing the five core screens in Google Stitch, what key behaviour must the Checkout screen show?",
        "options": [
          "Live credit-card processing with real bank keys",
          "Conditional delivery address fields and shipping shown only when a physical product is in the basket",
          "An editable admin price field for customers",
          "Automatic skip of confirmation after clicking Add to Cart"
        ],
        "correctIndex": 1,
        "explanation": "Module 04 requires conditional address and shipping on the Checkout screen (displaying address fields only when a physical product is present in the basket)."
      },
      {
        "id": "q-dwc-04-3",
        "prompt": "Which accessibility and responsiveness checks should guide your single-change revisions in Google Stitch?",
        "options": [
          "Keyboard focus visibility, form labels, colour contrast, narrow mobile layout, responsive desktop, and empty/error states",
          "Only whether the desktop hero image looks artistic",
          "Using low-contrast light grey text on white backgrounds without labels",
          "Removing all focus outlines so buttons look cleaner"
        ],
        "correctIndex": 0,
        "explanation": "Module 04 explicitly lists keyboard focus, labels, contrast, small screen layout, responsive desktop, and empty/error states as revision criteria."
      },
      {
        "id": "q-dwc-04-4",
        "prompt": "What is the best way to request an improvement in Stitch if the checkout screen shows address inputs for digital-only carts?",
        "options": [
          "Ask Stitch to redesign the entire 7-screen application from scratch",
          "Request one precise scoped change: display address fields only when a physical item exists, preserving all other screens",
          "Hardcode a fake Lagos address into every digital order",
          "Ignore the flaw because AI Studio will guess what you meant"
        ],
        "correctIndex": 1,
        "explanation": "Step 3 demonstrates requesting one change at a time while explicitly preserving all other approved screens."
      },
      {
        "id": "q-dwc-04-5",
        "prompt": "What should you do if a direct Stitch-to-AI Studio handoff control is unavailable in your account?",
        "options": [
          "Discard the Stitch designs and start coding without a UI plan",
          "Retain the approved design screenshots and manually transfer them alongside the written PRODUCT_SPEC.md",
          "Purchase an unapproved third-party design exporter",
          "Copy HTML from an external commercial store"
        ],
        "correctIndex": 1,
        "explanation": "Module 04 states that if Stitch's export or direct handoff is unavailable, retain the approved design evidence/screenshots and transfer them manually with the written specification."
      }
    ]
  },
  "05": {
    "quizId": "quiz-dwc-vibe-05",
    "quizTitle": "Module 05 Assessment: Google AI Studio Build mode",
    "passingScore": 80,
    "q1Id": "q-dwc-05-1",
    "q1Explanation": "AI Studio Build mode may generate Vite/React, Next.js, or another framework; inspecting `package.json`, scripts, and entry points prevents deploying with incompatible host settings.",
    "extraQuestions": [
      {
        "id": "q-dwc-05-2",
        "prompt": "When opening Google AI Studio Build mode for the first time on the DWC Demo Store, what should you ask for first?",
        "options": [
          "Immediate connection to a billed Google Cloud project and live Paystack keys",
          "A phased plan, file structure, and sample data starting with catalogue, cart, and simulated confirmation",
          "A complete multi-tenant SaaS billing engine in one prompt",
          "Automatic deployment to a custom production domain"
        ],
        "correctIndex": 1,
        "explanation": "Module 05 instructs learners not to connect a billed cloud project and to request a plan, file structure, and sample data first, implementing catalogue, cart, and simulated confirmation before external services."
      },
      {
        "id": "q-dwc-05-3",
        "prompt": "Which workspace artefacts should you inspect in AI Studio before adding dependencies or choosing hosting?",
        "options": [
          "Only the live visual preview thumbnail",
          "package.json, framework, start/build scripts, client/server entry points, and build logs",
          "Only CSS colour variables",
          "Your personal Gmail inbox"
        ],
        "correctIndex": 1,
        "explanation": "Module 05 requires inspecting generated files—specifically `package.json`, framework, start/build scripts, client/server entry points, and console/build logs."
      },
      {
        "id": "q-dwc-05-4",
        "prompt": "How should you request code modifications in AI Studio Build mode once a working baseline exists?",
        "options": [
          "Ask for a full rewrite of the repository whenever a button shifts",
          "Save a checkpoint/export first, then ask for a small scoped change with affected files, rationale, and acceptance tests",
          "Delete tests that fail after an edit",
          "Skip mobile preview checks to move faster"
        ],
        "correctIndex": 1,
        "explanation": "Module 05 teaches preserving a checkpoint before major edits, requesting small scoped changes with affected files and acceptance tests, and re-testing desktop and mobile layouts."
      },
      {
        "id": "q-dwc-05-5",
        "prompt": "What should you do if the AI Studio preview build fails with an error?",
        "options": [
          "Copy the actual redacted build error without secrets, ask for diagnosis and the smallest patch, then rerun",
          "Paste your API keys into the prompt to force a rebuild",
          "Assume the preview failure will disappear on Vercel",
          "Ignore the error and mark the checkpoint PASS"
        ],
        "correctIndex": 0,
        "explanation": "Step 5 specifies copying the actual build error (without secrets), requesting a root-cause diagnosis and smallest patch, and rerunning verification."
      }
    ]
  },
  "06": {
    "quizId": "quiz-dwc-vibe-06",
    "quizTitle": "Module 06 Assessment: AI Studio models, settings and Markdown instructions",
    "passingScore": 80,
    "q1Id": "q-dwc-06-1",
    "q1Explanation": "Simply placing Markdown files in a repo does not ensure an AI model reads or obeys them; prompts must explicitly reference them and verify adherence.",
    "extraQuestions": [
      {
        "id": "q-dwc-06-2",
        "prompt": "Which set correctly matches the five core project Markdown files to their roles?",
        "options": [
          "README (secrets), PRODUCT_SPEC (CSS), AGENTS (invoices), TEST_PLAN (marketing), CHANGELOG (passwords)",
          "README (setup), PRODUCT_SPEC (business rules), AGENTS (coding constraints), TEST_PLAN (acceptance tests), CHANGELOG (revisions)",
          "README (database dump), PRODUCT_SPEC (API keys), AGENTS (billing), TEST_PLAN (DNS), CHANGELOG (images)",
          "Only README.md is needed; the other four files are deprecated"
        ],
        "correctIndex": 1,
        "explanation": "Module 06 defines the five core instruction files: `README.md` (setup), `PRODUCT_SPEC.md` (business rules), `AGENTS.md` (coding constraints), `TEST_PLAN.md` (acceptance tests), and `CHANGELOG.md` (revisions)."
      },
      {
        "id": "q-dwc-06-3",
        "prompt": "How should you choose between available AI models in AI Studio?",
        "options": [
          "Always force the most expensive highest-reasoning model for every typo fix",
          "Review capability, latency, and quota—using a smaller suitable model for routine tasks and stronger reasoning only where needed",
          "Switch models randomly mid-task without rerunning baseline tests",
          "Ignore quota limits because learning tiers are unlimited"
        ],
        "correctIndex": 1,
        "explanation": "Module 06 advises matching model capability, latency, and quota to task complexity, and repeating baseline tests whenever the model changes."
      },
      {
        "id": "q-dwc-06-4",
        "prompt": "What should you assume about model controls such as temperature or thinking settings inside AI Studio Build mode?",
        "options": [
          "Every Build workspace exposes identical fixed temperature sliders",
          "Controls vary between Build mode and Gemini API sessions; inspect what is exposed and use explicit prompt constraints if unavailable",
          "Temperature is a security setting that encrypts database keys",
          "Higher temperature guarantees deterministic unit tests"
        ],
        "correctIndex": 1,
        "explanation": "Module 06 warns not to assume temperature, thinking, or API model settings are exposed identically in Build mode; inspect actual controls and log limitations or use explicit prompt constraints."
      },
      {
        "id": "q-dwc-06-5",
        "prompt": "Before allowing the AI to edit project files, what verification step should you perform after referencing AGENTS.md and PRODUCT_SPEC.md?",
        "options": [
          "Ask the agent to summarise the constraints from the files and check its summary against the source for omissions",
          "Store your Supabase service key inside AGENTS.md so the model remembers it",
          "Disable all unit tests since Markdown files enforce correctness automatically",
          "Grant the agent permission to push directly to production"
        ],
        "correctIndex": 0,
        "explanation": "Step 4 instructs asking the agent to summarise rules from the instruction files before editing, checking against the source, and never placing API keys or client secrets in Markdown files."
      }
    ]
  },
  "07": {
    "quizId": "quiz-dwc-vibe-07",
    "quizTitle": "Module 07 Assessment: Build and refine the functional application",
    "passingScore": 80,
    "q1Id": "q-dwc-07-1",
    "q1Explanation": "One digital guide (₦2,000) + one printed workbook (₦5,000) + one physical shipping fee (₦1,000) equals ₦8,000.",
    "extraQuestions": [
      {
        "id": "q-dwc-07-2",
        "prompt": "Why should monetary amounts be calculated on the server using integer kobo units rather than trusting browser totals?",
        "options": [
          "Client-supplied totals can be tampered with and floating-point naira math risks rounding errors; the server must recompute totals from trusted product data",
          "Browsers cannot display numbers without converting them to strings first",
          "Kobo integers bypass the need for quantity validation",
          "Server calculations make CSS layouts load faster"
        ],
        "correctIndex": 0,
        "explanation": "Module 07 specifies computing integer amounts in kobo on the server, validating product IDs/quantities, and treating client calculations strictly as previews."
      },
      {
        "id": "q-dwc-07-3",
        "prompt": "If a customer orders 2 copies of the digital prompt guide (₦2,000 each) and 0 physical items, what are the shipping fee and order total?",
        "options": [
          "Shipping ₦1,000; Total ₦5,000",
          "Shipping ₦0; Total ₦4,000 (with no delivery address required)",
          "Shipping ₦2,000; Total ₦6,000",
          "Shipping ₦1,000; Total ₦4,000"
        ],
        "correctIndex": 1,
        "explanation": "Shipping applies only when at least one physical item is present; two digital guides total ₦4,000 with ₦0 shipping and no address required."
      },
      {
        "id": "q-dwc-07-4",
        "prompt": "Which edge-case and error states must the checkout implementation explicitly validate and reject?",
        "options": [
          "Only network timeouts after payment succeeds",
          "Empty cart, invalid quantity, and missing delivery address when physical goods are in the basket",
          "Only invalid email domains on digital products",
          "None, because the simulated checkout should accept every submission"
        ],
        "correctIndex": 1,
        "explanation": "Module 07 requires handling empty cart, invalid quantity, missing address for physical goods, loading, and failure states."
      },
      {
        "id": "q-dwc-07-5",
        "prompt": "If a newly applied patch fixes the digital cart but breaks the mixed-cart total, what should you do next?",
        "options": [
          "Leave the regression and ship only the digital flow",
          "Revert the scoped change and supply the failing mixed-cart test case to the agent",
          "Rewrite the entire application from Module 01",
          "Change the product prices to make the wrong total match"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states that if a correction breaks a previously working journey, revert the scoped change and give the failing test to the agent."
      }
    ]
  },
  "08": {
    "quizId": "quiz-dwc-vibe-08",
    "quizTitle": "Module 08 Assessment: GitHub and initial Vercel deployment",
    "passingScore": 80,
    "q1Id": "q-dwc-08-1",
    "q1Explanation": "Vercel Hobby is restricted to personal, non-commercial projects and must not be used to host a paid commercial storefront.",
    "extraQuestions": [
      {
        "id": "q-dwc-08-2",
        "prompt": "Before pushing your first commit to a private GitHub repository, which files must be excluded via .gitignore and which template file should be kept?",
        "options": [
          "Exclude .env, credentials, node_modules, and private data; keep .env.example with placeholders only",
          "Commit .env and node_modules so Vercel builds faster; exclude package.json",
          "Commit real API keys in .env.example so collaborators can test immediately",
          "Exclude all TypeScript source files from Git"
        ],
        "correctIndex": 0,
        "explanation": "Module 08 requires excluding `.env`, credentials, `node_modules`, and private data while committing `.env.example` with placeholder values only."
      },
      {
        "id": "q-dwc-08-3",
        "prompt": "Why should you record the baseline commit SHA and use feature branches before merging?",
        "options": [
          "GitHub deletes repositories without a recorded SHA",
          "Recording the commit SHA provides an exact rollback reference and feature-branch review catches accidental secrets or broken scripts before merging",
          "Feature branches automatically deploy live Paystack payments",
          "Commit SHAs replace the need for package-lock.json"
        ],
        "correctIndex": 1,
        "explanation": "Module 08 emphasises reviewing `package.json`/scripts, using feature branches before merge, and recording the commit SHA as a rollback reference."
      },
      {
        "id": "q-dwc-08-4",
        "prompt": "What mistake should you avoid when importing a standalone Node server project into Vercel?",
        "options": [
          "Checking the build logs and deployment ID",
          "Blindly deploying a standalone Node server as a static site without verifying the detected framework and build command",
          "Using a private GitHub repository",
          "Testing deep links on the preview URL"
        ],
        "correctIndex": 1,
        "explanation": "Step 3 warns against blindly deploying a standalone Node server as a static site; verify detected framework, root directory, build command, and runtime compatibility first."
      },
      {
        "id": "q-dwc-08-5",
        "prompt": "After an approved learning preview deploys on Vercel, what must you verify on the live preview URL?",
        "options": [
          "Only the homepage title tag",
          "Mobile screens, page refresh and deep links, and empty/digital/physical/mixed cart flows with simulated checkout",
          "Live credit-card settlement using a real bank card",
          "Disabling HTTPS so pages load faster"
        ],
        "correctIndex": 1,
        "explanation": "Module 08 requires verifying mobile layouts, refresh/deep links, and all four cart journeys while keeping checkout strictly simulated."
      }
    ]
  },
  "09": {
    "quizId": "quiz-dwc-vibe-09",
    "quizTitle": "Module 09 Assessment: Supabase database design",
    "passingScore": 80,
    "q1Id": "q-dwc-09-1",
    "q1Explanation": "Row-Level Security (RLS) is a PostgreSQL database-layer enforcement mechanism, not a client-side UI filter.",
    "extraQuestions": [
      {
        "id": "q-dwc-09-2",
        "prompt": "Which four core tables and column design rules are specified in Module 09 for the store database?",
        "options": [
          "users_plain, passwords, cards, and logs using floating-point currency",
          "products, orders, order_items, and fulfilments with primary/foreign keys, CHECK constraints, timestamps, and integer minor-unit amounts",
          "Only a single JSON text blob table without foreign keys",
          "cart_items and analytics_clicks with nullable unvalidated prices"
        ],
        "correctIndex": 1,
        "explanation": "Module 09 models `products`, `orders`, `order_items`, and `fulfilments` with primary keys, foreign keys, `CHECK` constraints, timestamps, and integer minor-unit amounts."
      },
      {
        "id": "q-dwc-09-3",
        "prompt": "Under Module 09's Supabase RLS policy matrix, who may read inactive products and who may update payment statuses?",
        "options": [
          "Anonymous visitors may read all inactive products and update order status directly from the browser",
          "Public users read active products only; customers read their own orders/items; writes and payment state changes go through an authenticated trusted backend",
          "Any signed-in customer may read every other customer's orders",
          "Publishable keys bypass RLS so anyone can write orders"
        ],
        "correctIndex": 1,
        "explanation": "Module 09 specifies public read on active products only, owner-scoped reads on orders/items, and trusted backend writes (publishable keys do not bypass RLS)."
      },
      {
        "id": "q-dwc-09-4",
        "prompt": "Why must you test RLS policies using two separate customer sessions and an unauthenticated request rather than the Supabase SQL Editor?",
        "options": [
          "The SQL Editor runs with elevated owner privileges that bypass RLS and would hide policy gaps",
          "The SQL Editor cannot run SELECT statements",
          "Customer sessions automatically delete inactive products",
          "Unauthenticated requests always return every table row"
        ],
        "correctIndex": 0,
        "explanation": "Step 4 explicitly warns to test with two customer sessions and an unauthenticated request—not the SQL editor owner account—to verify active-only public reads and cross-user denial."
      },
      {
        "id": "q-dwc-09-5",
        "prompt": "If an authenticated query returns zero rows unexpectedly while testing RLS, what should you NEVER do?",
        "options": [
          "Inspect the RLS policy expression, authenticated session, and row ownership column",
          "Disable RLS just to make the preview appear to work",
          "Verify synthetic test records exist in the table",
          "Record the blocker if cloud access is unavailable"
        ],
        "correctIndex": 1,
        "explanation": "Step 5 states: \"Never disable RLS merely to make a preview work.\" Always diagnose the policy, session, and ownership match."
      }
    ]
  }
};

function main(): void {
  const repoRoot = process.cwd();
  const importDir = path.join(repoRoot, 'DWC Temporary Course', 'course-import');
  const manifestPath = path.join(importDir, 'course-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as CourseManifest;

  if (manifest.modules.length !== 31) {
    throw new Error(`Expected 31 manifest modules, found ${manifest.modules.length}`);
  }

  // Parse assessment-import.csv with RFC-4180 parser
  const csvPath = path.join(importDir, manifest.assessment_file);
  const csvRows = parseCsvRfc4180(fs.readFileSync(csvPath, 'utf8'));
  const header = csvRows[0];
  if (!header || header.join(',') !== 'Module,Question,A,B,C,Correct option') {
    throw new Error(`Unexpected CSV header: ${header?.join(',')}`);
  }
  const csvByModule = new Map<
    string,
    { prompt: string; options: [string, string, string]; correctIndex: number }
  >();
  const letterToIdx: Record<string, number> = { A: 0, B: 1, C: 2 };
  for (const row of csvRows.slice(1)) {
    if (row.length === 1 && row[0].trim() === '') continue;
    if (row.length !== 6) {
      throw new Error(`Expected 6 CSV columns for module ${row[0]}, got ${row.length}`);
    }
    const [modNum, prompt, optA, optB, optC, correctLetter] = row;
    const correctIndex = letterToIdx[correctLetter.trim()];
    if (correctIndex === undefined) {
      throw new Error(`Invalid correct option "${correctLetter}" for module ${modNum}`);
    }
    csvByModule.set(modNum.trim(), {
      prompt,
      options: [optA, optB, optC],
      correctIndex,
    });
  }
  if (csvByModule.size !== 31) {
    throw new Error(`Expected 31 CSV rows, parsed ${csvByModule.size}`);
  }

  // Build 33 CourseModule records
  const introText = fs.readFileSync(path.join(importDir, manifest.introduction_file), 'utf8');
  const capstoneText = fs.readFileSync(path.join(importDir, manifest.capstone_file), 'utf8');

  const introMeta = LESSON_METADATA_BY_ID['dwc-vibe-intro'];
  const capstoneMeta = LESSON_METADATA_BY_ID['dwc-vibe-capstone'];
  if (!introMeta || !capstoneMeta) {
    throw new Error('Missing intro or capstone metadata');
  }

  const modulesData = [];

  // Entry 0: Course Introduction (ungraded)
  modulesData.push({
    id: 'dwc-vibe-intro',
    title: introMeta.title,
    durationMinutes: introMeta.durationMinutes,
    isUngraded: true,
    sectionTitle: introMeta.sectionTitle,
    moduleNumber: introMeta.moduleNumber,
    level: introMeta.level,
    learningObjective: introMeta.learningObjective,
    lectures: [
      {
        id: 'lec-dwc-vibe-intro',
        title: introMeta.title,
        durationMinutes: introMeta.durationMinutes,
        isPreview: introMeta.isPreview,
        lectureType: 'text' as const,
        summary: introMeta.summary,
        keyTakeaways: introMeta.keyTakeaways,
        textContent: introText,
      },
    ],
  });

  // Entries 1..31: Assessed modules (01, 02, 02B, 03..30)
  for (const mod of manifest.modules) {
    const mdPath = path.join(importDir, mod.content_file);
    const mdBytes = fs.readFileSync(mdPath);
    const sha256 = crypto.createHash('sha256').update(mdBytes).digest('hex');
    if (sha256 !== mod.sha256) {
      throw new Error(`SHA-256 mismatch for ${mod.content_file}: ${sha256} !== ${mod.sha256}`);
    }
    const mdText = mdBytes.toString('utf8');
    const lessonMeta = LESSON_METADATA_BY_ID[mod.key];
    const csvQ1 = csvByModule.get(mod.number);
    const quizMeta = QUIZ_EXPANSION_BY_NUMBER[mod.number];
    if (!lessonMeta || !csvQ1 || !quizMeta) {
      throw new Error(`Missing metadata/CSV/quiz for module ${mod.key} (${mod.number})`);
    }

    const q1: CourseQuizQuestion = {
      id: quizMeta.q1Id,
      prompt: csvQ1.prompt,
      options: [...csvQ1.options],
      correctIndex: csvQ1.correctIndex,
      explanation: quizMeta.q1Explanation,
    };
    const questions = [q1, ...quizMeta.extraQuestions];
    if (questions.length !== 5) {
      throw new Error(`Expected 5 questions for ${mod.key}, got ${questions.length}`);
    }
    const promptSet = new Set(questions.map((q) => q.prompt.trim().toLowerCase()));
    if (promptSet.size !== 5) {
      throw new Error(`Duplicate prompts detected in ${mod.key}`);
    }

    modulesData.push({
      id: mod.key,
      title: `Module ${mod.number}: ${mod.title}`,
      durationMinutes: lessonMeta.durationMinutes,
      isUngraded: false,
      sectionTitle: lessonMeta.sectionTitle,
      moduleNumber: mod.number,
      level: mod.level,
      learningObjective: mod.learning_objective,
      lectures: [
        {
          id: `lec-${mod.key}`,
          title: `${mod.number}. ${mod.title}`,
          durationMinutes: lessonMeta.durationMinutes,
          isPreview: lessonMeta.isPreview,
          lectureType: 'text' as const,
          summary: lessonMeta.summary,
          keyTakeaways: lessonMeta.keyTakeaways,
          textContent: mdText,
        },
      ],
      quiz: {
        id: quizMeta.quizId,
        title: quizMeta.quizTitle,
        passingScore: 80,
        questions,
      },
    });
  }

  // Entry 32: Capstone & References (ungraded)
  modulesData.push({
    id: 'dwc-vibe-capstone',
    title: capstoneMeta.title,
    durationMinutes: capstoneMeta.durationMinutes,
    isUngraded: true,
    sectionTitle: capstoneMeta.sectionTitle,
    moduleNumber: capstoneMeta.moduleNumber,
    level: capstoneMeta.level,
    learningObjective: capstoneMeta.learningObjective,
    lectures: [
      {
        id: 'lec-dwc-vibe-capstone',
        title: capstoneMeta.title,
        durationMinutes: capstoneMeta.durationMinutes,
        isPreview: capstoneMeta.isPreview,
        lectureType: 'text' as const,
        summary: capstoneMeta.summary,
        keyTakeaways: capstoneMeta.keyTakeaways,
        textContent: capstoneText,
      },
    ],
  });

  const totalMinutes = modulesData.reduce((sum, m) => sum + (m.durationMinutes ?? 0), 0);
  const totalHours = Number((totalMinutes / 60).toFixed(1));

  const output = `// AUTO-GENERATED by scripts/buildVibeCodingCourse.ts from DWC Temporary Course/course-import/
// Do not edit lesson textContent or CSV Q1 prompts manually; re-run the generator script to verify/update.
import type { CourseModule, Product } from '../types/marketplace.ts';
import { generateProductCoverDataUri } from '../utils/coverGenerator.ts';
import { INSTRUCTOR_BABATUNDE } from './realWealthContent.ts';

export const VIBE_CODING_PRODUCT_ID = 'prod-course-dwc-ai-vibe-coding';
export const VIBE_CODING_PRODUCT_SLUG = 'ai-literacy-vibe-coding-web-application-development';
export const VIBE_CODING_STABLE_KEY = 'dwc-ai-literacy-vibe-coding-web-app-development';

export const VIBE_CODING_COURSE_MODULES: CourseModule[] = ${JSON.stringify(modulesData, null, 2)};

export const VIBE_CODING_COURSE_PRODUCT: Product = {
  id: VIBE_CODING_PRODUCT_ID,
  slug: VIBE_CODING_PRODUCT_SLUG,
  priority: 'high',
  title: ${JSON.stringify(manifest.course.title)},
  subtitle: ${JSON.stringify(manifest.course.subtitle)},
  description: ${JSON.stringify(manifest.course.description)},
  type: 'course',
  category: 'Vibe Coding',
  instructorId: INSTRUCTOR_BABATUNDE.id,
  instructorName: INSTRUCTOR_BABATUNDE.name,
  instructorRole: INSTRUCTOR_BABATUNDE.role,
  instructorAvatar: INSTRUCTOR_BABATUNDE.avatar,
  price: 10000,
  originalPrice: 25000,
  rating: 4.9,
  reviewCount: 184,
  studentsCount: 640,
  thumbnail: generateProductCoverDataUri({
    title: ${JSON.stringify(manifest.course.title)},
    subtitle: ${JSON.stringify(manifest.course.subtitle)},
    type: 'course',
    category: 'Vibe Coding',
    authorName: INSTRUCTOR_BABATUNDE.name,
    badge: '33-LESSON LMS + LABS',
  }),
  level: 'All Levels',
  language: 'English',
  updatedAt: '2026-11-30',
  status: 'published',
  isPublished: true,
  featured: true,
  bestseller: true,
  isPremium: true,
  includedInMembershipTier: 'paid',
  downloadLimit: 3,
  formatLabel: 'Self-Paced Text-Based Curriculum (33 Lessons + 23 Lab Files)',
  learningOutcomes: [
    'Master AI literacy, structured prompt engineering, and the 9-step prompt engineering loop across real checkout tests',
    'Design mobile-first UI/UX in Google Stitch and build full-stack web applications in Google AI Studio',
    'Implement Supabase PostgreSQL + Row-Level Security (RLS), Auth, Resend transactional email, Paystack test-mode payments, and private fulfilment',
    'Scale with Antigravity agentic workflows, GitHub CI/CD, multi-tenant SaaS isolation, monitoring, rollback, and commercial launch readiness',
  ],
  requirements: [
    'Laptop or desktop browser with internet access',
    'Dedicated learning email for free-tier tool accounts (ChatGPT, Google Stitch, Google AI Studio, GitHub, Vercel, Supabase, Resend, Paystack)',
    'No prior coding experience required for Beginner modules (Node.js LTS optional for Module 02B & Advanced labs)',
  ],
  targetAudience: [
    'Beginners learning AI-assisted web application development from scratch',
    'Product builders transitioning from Google Stitch UI prototypes to full-stack web apps',
    'Developers adopting agentic workflows, Supabase RLS security, and production DevOps',
  ],
  courseData: {
    totalHours: ${totalHours},
    courseFormat: 'text',
    promoHighlights: [
      '33 self-paced text lessons: Course Introduction, 31 assessed modules (01–30 incl. 02B), and Capstone & References',
      '155 grounded quiz questions (5 per assessed module, 80% passmark, randomized options)',
      '23 downloadable companion lab files, fixtures, SQL schema, and practice store simulator',
      'Full continuous DWC Demo Store project from specification to commercial launch readiness',
    ],
    modules: VIBE_CODING_COURSE_MODULES,
  },
};
`;

  const outPath = path.join(repoRoot, 'src', 'data', 'vibeCodingCourse.ts');
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(
    `Generated ${outPath} with ${modulesData.length} modules (${modulesData.filter((m) => !m.isUngraded).length} assessed, ${modulesData.filter((m) => m.isUngraded).length} ungraded), ${totalMinutes} mins (${totalHours} hrs), 155 quiz questions.`
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  main();
}
