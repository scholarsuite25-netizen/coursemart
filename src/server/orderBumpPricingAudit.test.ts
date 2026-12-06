import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

// The cart displays admin-configured order-bump and post-purchase-upsell
// prices, but /api/paystack/initialize recomputes every amount server-side.
// These tests prove the recomputation honours the same admin-configured
// discount prices the buyer saw — never a client-supplied amount.
describe('Order bump & post-purchase upsell server-side pricing', () => {
  const isolator = createRuntimeStoreIsolator();
  let server: Server;
  let baseUrl = '';
  const prevPaystackKey = process.env.PAYSTACK_SECRET_KEY;

  before(async () => {
    delete process.env.PAYSTACK_SECRET_KEY; // Ensure zero live Paystack requests
    isolator.reset({
      products: [
        {
          id: 'prod-bump-parent',
          type: 'course',
          title: 'Parent Course With Bump',
          price: 10000,
          status: 'published',
          orderBumpProductId: 'prod-bump-offer',
          orderBumpPriceNgn: 2000,
          orderBumpHeadline: 'Add the toolkit for ₦2,000 more',
        },
        {
          id: 'prod-bump-offer',
          type: 'resource',
          title: 'Bump Toolkit',
          price: 5000,
          status: 'published',
        },
        {
          id: 'prod-upsell-parent',
          type: 'course',
          title: 'Parent Course With Upsell',
          price: 10000,
          status: 'published',
          postPurchaseUpsellProductId: 'prod-upsell-offer',
          postPurchaseUpsellPriceNgn: 7000,
          postPurchaseUpsellHeadline: 'One-time offer',
        },
        {
          id: 'prod-upsell-default-parent',
          type: 'course',
          title: 'Parent Course With Default Upsell',
          price: 10000,
          status: 'published',
          postPurchaseUpsellProductId: 'prod-upsell-default-offer',
        },
        {
          id: 'prod-upsell-offer',
          type: 'resource',
          title: 'Upsell Bonus Pack',
          price: 5000,
          status: 'published',
        },
        {
          id: 'prod-upsell-default-offer',
          type: 'resource',
          title: 'Default Upsell Pack',
          price: 5000,
          status: 'published',
        },
      ],
    });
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
    if (prevPaystackKey !== undefined) {
      process.env.PAYSTACK_SECRET_KEY = prevPaystackKey;
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    isolator.restore();
  });

  async function initializeAndGetAuditedAmount(
    body: Record<string, unknown>
  ): Promise<number> {
    const res = await fetch(`${baseUrl}/api/paystack/initialize`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { mode?: string };
    assert.equal(data.mode, 'unconfigured');
    const raw = isolator.readRaw().payment_audit_logs;
    const logs = Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : [];
    const entry = logs.find((l) => l && l.stage === 'initialize');
    assert.ok(entry, 'expected a payment audit log entry for initialize');
    const amount = entry.amountNgn;
    assert.equal(typeof amount, 'number');
    return amount as number;
  }

  test('bills the order bump at the admin-configured discount when the parent offer is in the cart', async () => {
    const amount = await initializeAndGetAuditedAmount({
      email: 'bump-learner@example.test',
      amountNgn: 1, // tampered client amount must be ignored
      metadata: {
        items: [
          { productId: 'prod-bump-parent', quantity: 1 },
          { productId: 'prod-bump-offer', quantity: 1 },
        ],
      },
    });
    // Flat course price (10,000) + configured bump price (2,000) — the exact
    // total the cart displayed — not the bump product's catalog price (5,000).
    assert.equal(amount, 12000);
  });

  test('charges the catalog price when the parent offer is not in the cart', async () => {
    const amount = await initializeAndGetAuditedAmount({
      email: 'no-parent-learner@example.test',
      amountNgn: 1,
      metadata: {
        items: [{ productId: 'prod-bump-offer', quantity: 1 }],
      },
    });
    // Without the parent, no discount applies: flat resource price 5,000.
    assert.equal(amount, 5000);
  });

  test('bills the post-purchase upsell at its configured price', async () => {
    const amount = await initializeAndGetAuditedAmount({
      email: 'upsell-learner@example.test',
      amountNgn: 1,
      metadata: {
        upsellParentProductId: 'prod-upsell-parent',
        items: [{ productId: 'prod-upsell-offer', quantity: 1 }],
      },
    });
    assert.equal(amount, 7000);
  });

  test('defaults the post-purchase upsell to 30% off when no price is configured', async () => {
    const amount = await initializeAndGetAuditedAmount({
      email: 'upsell-default-learner@example.test',
      amountNgn: 1,
      metadata: {
        upsellParentProductId: 'prod-upsell-default-parent',
        items: [{ productId: 'prod-upsell-default-offer', quantity: 1 }],
      },
    });
    // Mirrors the cart default: 70% of the flat resource price (5,000) = 3,500.
    assert.equal(amount, 3500);
  });

  test('a mismatched parent product id does not unlock the upsell discount', async () => {
    const amount = await initializeAndGetAuditedAmount({
      email: 'upsell-mismatch-learner@example.test',
      amountNgn: 1,
      metadata: {
        upsellParentProductId: 'prod-bump-parent', // does not configure this upsell
        items: [{ productId: 'prod-upsell-offer', quantity: 1 }],
      },
    });
    assert.equal(amount, 5000);
  });
});
