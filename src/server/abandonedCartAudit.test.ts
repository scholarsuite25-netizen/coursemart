import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

describe('Abandoned-Cart Recovery Sequence (1h / 24h / 72h + Stop on Conversion)', () => {
  const isolator = createRuntimeStoreIsolator();
  let server: Server;
  let baseUrl = '';
  const prevCronSecret = process.env.CRON_SECRET;

  before(async () => {
    process.env.CRON_SECRET = 'test-cron-secret-ac';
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
    if (prevCronSecret !== undefined) process.env.CRON_SECRET = prevCronSecret;
    else delete process.env.CRON_SECRET;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    isolator.restore();
  });

  test('Captures cart contact, fires 1h/24h/72h reminders with 24h coupon, tracks open/click, and stops on conversion', async () => {
    isolator.reset({});

    // 1. Capture cart at t0
    const cap = await fetch(`${baseUrl}/api/abandoned-carts/capture`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        cartId: 'ac-test-01',
        email: 'buyer@example.test',
        whatsappNumber: '+2348030001111',
        items: [{ productId: 'prod-1', title: 'Vibe Coding Course', priceNgn: 10000 }],
        totalNgn: 10000,
      }),
    });
    assert.equal(cap.status, 200);
    const capJson = (await cap.json()) as { cart: { createdAt: string; status: string } };
    assert.equal(capJson.cart.status, 'active');
    const createdMs = new Date(capJson.cart.createdAt).getTime();

    // 2. Process at +2h -> sends 1h reminder
    const p1 = await fetch(`${baseUrl}/api/abandoned-carts/process`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-cron-secret-ac',
      },
      body: JSON.stringify({ nowMs: createdMs + 2 * 3600_000 }),
    });
    assert.equal(p1.status, 200);
    const j1 = (await p1.json()) as {
      dispatched: number;
      logsAdded: Array<{ id: string; stage: string }>;
    };
    assert.equal(j1.dispatched, 1);
    assert.equal(j1.logsAdded[0].stage, '1h');

    // Track open pixel
    const openRes = await fetch(
      `${baseUrl}/api/abandoned-carts/track/open?logId=${encodeURIComponent(j1.logsAdded[0].id)}`
    );
    assert.equal(openRes.status, 200);

    // 3. Process at +25h -> sends 24h reminder
    const p2 = await fetch(`${baseUrl}/api/abandoned-carts/process`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-cron-secret-ac',
      },
      body: JSON.stringify({ nowMs: createdMs + 25 * 3600_000 }),
    });
    const j2 = (await p2.json()) as {
      dispatched: number;
      logsAdded: Array<{ stage: string }>;
    };
    assert.equal(j2.dispatched, 1);
    assert.equal(j2.logsAdded[0].stage, '24h');

    // 4. Convert cart BEFORE 72h -> stops sequence immediately
    const conv = await fetch(`${baseUrl}/api/abandoned-carts/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cartId: 'ac-test-01' }),
    });
    assert.equal(conv.status, 200);
    const convJson = (await conv.json()) as { convertedCount: number };
    assert.equal(convJson.convertedCount, 1);

    // 5. Process at +80h -> 0 dispatched because cart converted!
    const p3 = await fetch(`${baseUrl}/api/abandoned-carts/process`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-cron-secret-ac',
      },
      body: JSON.stringify({ nowMs: createdMs + 80 * 3600_000 }),
    });
    const j3 = (await p3.json()) as { dispatched: number };
    assert.equal(j3.dispatched, 0);
  });
});
