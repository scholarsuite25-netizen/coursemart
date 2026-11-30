# Resend, APIs and payments — integration exercises
**All examples are contracts/pseudocode until integrated in your actual AI Studio project. No credentials or live calls included.**

## Resend (Module 14)
1. Create account only under acceptable terms; inspect quota. Add an owned sending subdomain. Copy provider-specific DNS SPF/DKIM verification records exactly. Plan DMARC alignment/reporting; do not create multiple conflicting SPF records. Keep existing MX records for unrelated inbound mail. Verify domain status before sending.
2. Create scoped API key, place `RESEND_API_KEY` in server-only secrets. Use supported Resend SDK/API on server. Build HTML + text receipt with order reference and minimal information. For signup/reset use provider's supported auth email/SMTP mechanism; avoid reinventing password reset.
3. Server contract: `sendReceipt(verifiedOrder)` verifies paid status and a unique `receipt:<order-id>` event in a durable outbox. Then call `resend.emails.send({from: verifiedSender,to: approvedRecipient,subject,html,text})` using server-side credentials. Handle transient failure with limited retries and provider idempotency support; record provider message ID, not secret or sensitive message body. Review current SDK and dedupe semantics. No sending in mock mode.
4. Mock: render order confirmation in local app; simulate duplicate event and transient error. Record expected/actual results. Live sender verification and email delivery require approved account/domain.

## API rate limits (Module 13)
Choose public API, check terms and data licence; no assumption that "open" means commercial-free. For Gemini check model-specific free limits. Validate JSON and use explicit timeout; cap requests, cache permitted responses, debounce, and use limited retries on transient failures; respect Retry-After. Never use arbitrary user-supplied URLs as server proxy targets. Use `api_payment_fixtures.json` before network tests. Review keys in production host separately.

## Paystack (Module 15)
1. Use test mode. Compute server totals from trusted catalogue, create pending order and unique reference. Initialize using server-held test secret. Browser receives permitted checkout URL/reference. Do not pass private key into client.
2. Verify server-to-provider using the official verify endpoint. Compare successful status, expected reference, amount in minor units, currency and order mapping. Webhook: validate provider signature over raw body using current documentation and safe comparison. Persist event/settlement transactionally; one order entitlement per item/type; duplicates do not re-deliver. `verifyFixture` in `checkout.mjs` is deliberately a pure learning fixture, not a real verifier or settlement service.
3. Test declined/abandoned, tampered amount, currency mismatch, reference mismatch, duplicates and retry. A browser success screen does not establish payment. Use eligible provider alternatives (Stripe, PayPal, Flutterwave) and check market rules. Live credentials, merchant activation and real money require approval.

## Private storage (Module 12)
Create private bucket and use least-privilege storage policies. On request verify session, order owner and paid entitlement server-side, then issue short-lived signed URL for exact authorised object. Do not log the URL. Test expiry, unpaid and wrong-user requests. Signed URLs are bearer access until expiry, not automatically one-use.
