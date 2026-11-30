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

