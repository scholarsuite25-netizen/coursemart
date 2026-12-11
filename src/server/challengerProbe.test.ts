import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator, WORKSPACE_ROOT } from '../../tests/e2e/helpers/e2eHarness.ts';

interface CapturedFetch {
  url: string;
  body: Record<string, unknown>;
}

describe('Gate 2 Challenger Empirical Probes', () => {
  const isolator = createRuntimeStoreIsolator();
  const capturedFetches: CapturedFetch[] = [];
  const CRON_SECRET = 'probe-cron-secret-123';
  const ENV_KEYS = [
    'CRON_SECRET',
    'RESEND_API_KEY',
    'EMAILBUMP_API_KEY',
    'EMAILBUMB_API_KEY',
    'BREVO_API_KEY',
    'EMAIL_PROVIDER',
    'GOOGLE_SHEET_WEBHOOK_URL',
    'PAYSTACK_SECRET_KEY',
  ] as const;

  const prevEnv: Record<string, string | undefined> = {};
  const originalFetch = globalThis.fetch;
  let server: Server;
  let baseUrl = '';
  let emailBehavior: 'ok' | 'http500' | 'delay30ms' = 'ok';

  before(async () => {
    for (const key of ENV_KEYS) {
      prevEnv[key] = process.env[key];
    }
    process.env.CRON_SECRET = CRON_SECRET;
    process.env.RESEND_API_KEY = 're_test_offline_probe_key';
    process.env.EMAIL_PROVIDER = 'resend';
    delete process.env.EMAILBUMP_API_KEY;
    delete process.env.EMAILBUMB_API_KEY;
    delete process.env.BREVO_API_KEY;
    delete process.env.GOOGLE_SHEET_WEBHOOK_URL;
    delete process.env.PAYSTACK_SECRET_KEY;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('http://127.0.0.1:') || url.startsWith('http://localhost:')) {
        return originalFetch(input, init);
      }

      if (emailBehavior === 'delay30ms') {
        await new Promise((r) => setTimeout(r, 30));
      }

      let parsedBody: Record<string, unknown> = {};
      if (typeof init?.body === 'string') {
        try {
          parsedBody = JSON.parse(init.body) as Record<string, unknown>;
        } catch {
          parsedBody = {};
        }
      }
      capturedFetches.push({ url, body: parsedBody });

      if (url.startsWith('https://api.paystack.co/')) {
        return new Response(
          JSON.stringify({
            status: true,
            data: {
              authorization_url: 'https://checkout.paystack.com/probe-ref',
              reference: 'PSK-PROBE-1',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (emailBehavior === 'http500') {
        return new Response(JSON.stringify({ message: 'Simulated Resend 500 error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ id: `probe-msg-${capturedFetches.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    isolator.snapshotAndReset({});
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    globalThis.fetch = originalFetch;
    for (const key of ENV_KEYS) {
      if (prevEnv[key] !== undefined) process.env[key] = prevEnv[key];
      else delete process.env[key];
    }
    isolator.restore();
  });

  test('BUG 1: Email delivery failure (HTTP 500) permanently records Day 1 in sentStages and skips future retries', async () => {
    capturedFetches.length = 0;
    emailBehavior = 'http500';

    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-fail-retry',
          name: 'Retry Test Lead',
          email: 'retry@example.test',
          registeredAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });

    const failRun = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(failRun.status, 200);
    const failJson = (await failRun.json()) as {
      ok: boolean;
      dispatched: number;
      logsAdded: Array<{ stage: string; emailSent: boolean }>;
    };
    assert.equal(failJson.logsAdded[0]?.emailSent, false);

    // Recover Resend and re-run cron: Day 1 should be retried
    emailBehavior = 'ok';
    const retryRun = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(retryRun.status, 200);
    const retryJson = (await retryRun.json()) as {
      ok: boolean;
      dispatched: number;
      logsAdded: Array<{ stage: string; emailSent: boolean }>;
    };
    assert.equal(
      retryJson.dispatched,
      1,
      'Day 1 must be retried when prior sendViaEmailService failed (emailSent: false)'
    );
    assert.equal(retryJson.logsAdded[0]?.emailSent, true);
  });

  test('BUG 2: Malformed KV record (missing sentStages or missing name) crashes valid leads in batch with HTTP 500', async () => {
    capturedFetches.length = 0;
    emailBehavior = 'ok';

    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-malformed',
          email: 'malformed@example.test',
          registeredAt: new Date(Date.now() - 30 * 3600_000).toISOString(),
          converted: false,
        },
        {
          id: 'mcl-valid',
          name: 'Valid Lead',
          email: 'valid@example.test',
          registeredAt: new Date(Date.now() - 30 * 3600_000).toISOString(),
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });

    const res = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(res.status, 200, 'Malformed record must not crash the entire batch with HTTP 500');
    const json = (await res.json()) as { ok: boolean; dispatched: number };
    assert.equal(json.ok, true);
    assert.ok(json.dispatched >= 1, 'Valid lead should still be processed');
  });

  test('BUG 3: Concurrent follow-up invocations send duplicate Day 1 emails (non-atomic read-send-write)', async () => {
    capturedFetches.length = 0;
    emailBehavior = 'delay30ms';

    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-concurrent',
          name: 'Concurrent Lead',
          email: 'concurrent@example.test',
          registeredAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });

    const [res1, res2] = await Promise.all([
      fetch(`${baseUrl}/api/masterclass-followup/process`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${CRON_SECRET}` },
      }),
      fetch(`${baseUrl}/api/masterclass-followup/process`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${CRON_SECRET}` },
      }),
    ]);

    assert.equal(res1.status, 200);
    assert.equal(res2.status, 200);
    assert.equal(
      capturedFetches.length,
      1,
      `Expected exactly 1 Day 1 email across concurrent invocations, got ${capturedFetches.length}`
    );
  });

  test('PASS CHECK: Follow-up boundary cases (empty KV, malformed registeredAt, missing email, dryRun variants, Bearer auth)', async () => {
    capturedFetches.length = 0;
    emailBehavior = 'ok';

    // Empty KV
    isolator.reset({});
    const emptyRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(await emptyRes.json(), {
      ok: true,
      dryRun: false,
      checked: 0,
      dispatched: 0,
      logsAdded: [],
    });

    // Malformed Authorization headers -> 401
    for (const authHeader of [
      `Bearer  ${CRON_SECRET}`,
      `bearer ${CRON_SECRET}`,
      'Bearer',
      'Basic dXNlcjpwYXNz',
    ]) {
      const r = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
        method: 'POST',
        headers: { Authorization: authHeader },
      });
      assert.equal(r.status, 401, `Expected 401 for Authorization: ${JSON.stringify(authHeader)}`);
    }

    // dryRun=TRUE vs dryRun=false
    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-dry-variants',
          name: 'Dry Variant',
          email: 'dryvariant@example.test',
          registeredAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });

    const dryTrue = await fetch(`${baseUrl}/api/masterclass-followup/process?dryRun=TRUE`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal((await dryTrue.json() as { dryRun: boolean; dispatched: number }).dryRun, true);
    assert.equal(capturedFetches.length, 0);

    const dryFalse = await fetch(`${baseUrl}/api/masterclass-followup/process?dryRun=false`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    const dryFalseJson = (await dryFalse.json()) as { dryRun: boolean; dispatched: number };
    assert.equal(dryFalseJson.dryRun, false);
    assert.equal(dryFalseJson.dispatched, 1);

    // Malformed registeredAt with sentStages: ['day0'] -> elapsedHours is NaN, does NOT send day1/day2
    capturedFetches.length = 0;
    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-baddate',
          name: 'Bad Date',
          email: 'baddate@example.test',
          registeredAt: 'not-a-valid-iso-date',
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });
    const badDateRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(badDateRes.status, 200);
    assert.equal((await badDateRes.json() as { dispatched: number }).dispatched, 0);

    // Missing email on lead: Resend returns 500 or rejects; process completes 200 with emailSent: false
    capturedFetches.length = 0;
    emailBehavior = 'http500';
    isolator.reset({
      masterclass_leads: [
        {
          id: 'mcl-noemail',
          name: 'No Email',
          email: '',
          registeredAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
          sentStages: ['day0'],
          converted: false,
        },
      ],
    });
    const noEmailRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(noEmailRes.status, 200);
    const noEmailJson = (await noEmailRes.json()) as {
      logsAdded: Array<{ emailSent: boolean }>;
    };
    assert.equal(noEmailJson.logsAdded[0]?.emailSent, false);
  });

  test('PASS CHECK: Domain checkout (/api/paystack/initialize) & USD Escrow offer (/api/domain-offer) for aibusinessprohub.com', async () => {
    capturedFetches.length = 0;
    emailBehavior = 'ok';
    isolator.reset({});
    process.env.PAYSTACK_SECRET_KEY = 'sk_test_probe_paystack';

    try {
      // Paystack initialize enforces server-side price for aibusinessprohub.com (ignores tampered amountNgn: 1)
      const payRes = await fetch(`${baseUrl}/api/paystack/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'buyer@example.test',
          amountNgn: 1,
          metadata: { domainName: 'aibusinessprohub.com', customerName: 'Domain Buyer' },
        }),
      });
      assert.equal(payRes.status, 200);
      const paystackCall = capturedFetches.find((f) => f.url.startsWith('https://api.paystack.co/'));
      assert.ok(paystackCall, 'Expected live Paystack initialize request');
      assert.equal(paystackCall.body.amount, 225000 * 100);
      assert.equal(paystackCall.body.currency, 'NGN');

      // Sold domain rejected
      const soldRes = await fetch(`${baseUrl}/api/paystack/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'buyer@example.test',
          amountNgn: 1000,
          metadata: { domainName: 'test-domain-for-sale.com' },
        }),
      });
      assert.equal(soldRes.status, 400);

      // USD Escrow offer via POST /api/domain-offer (as submitted by DomainDetailPage)
      capturedFetches.length = 0;
      const offerRes = await fetch(`${baseUrl}/api/domain-offer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'International Buyer',
          email: 'intl.buyer@example.test',
          whatsapp: '+12025550199',
          domainName: 'aibusinessprohub.com',
          offerAmount: '$150 USD (Escrow.com)',
          message: 'Please generate Escrow.com transaction link.',
        }),
      });
      assert.equal(offerRes.status, 200);
      const offerJson = (await offerRes.json()) as { success: boolean };
      assert.equal(offerJson.success, true);

      // Verify stored in sheet_submissions and Samuel notified via Resend
      const store = isolator.readRaw();
      const subs = store.sheet_submissions as Array<Record<string, unknown>>;
      assert.equal(subs.length, 1);
      assert.equal(subs[0].type, 'domain_offer');
      assert.equal(subs[0].domainName, 'aibusinessprohub.com');
      assert.equal(subs[0].offerAmount, '$150 USD (Escrow.com)');

      assert.equal(capturedFetches.length, 1);
      assert.equal(capturedFetches[0].url, 'https://api.resend.com/emails');
      assert.deepEqual(capturedFetches[0].body.to, ['samuel@digitalwealthcreators.org.ng']);
      assert.deepEqual(capturedFetches[0].body.bcc, ['sbomotoso@gmail.com']);
      assert.match(String(capturedFetches[0].body.subject), /domain_offer/);
      assert.match(String(capturedFetches[0].body.html), /\$150 USD \(Escrow\.com\)/);
      assert.match(String(capturedFetches[0].body.html), /aibusinessprohub\.com/);

      // Verify settings.json & domains.json alignment
      const domainsJson = JSON.parse(
        fs.readFileSync(path.join(WORKSPACE_ROOT, 'domains.json'), 'utf8')
      ) as { domains: Array<{ name: string; priceNGN: number; priceUSD: number; status: string }> };
      const aiHub = domainsJson.domains.find((d) => d.name === 'aibusinessprohub.com');
      assert.ok(aiHub);
      assert.equal(aiHub.priceNGN, 225000);
      assert.equal(aiHub.priceUSD, 150);
      assert.equal(aiHub.status, 'Available');
    } finally {
      delete process.env.PAYSTACK_SECRET_KEY;
    }
  });
});
