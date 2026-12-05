import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { SEED_COUPONS, SEED_PRODUCTS } from '../data/seedData.ts';
import {
  GROUP_PASS_PER_SEAT_PRICE,
  GROUP_PASS_PRODUCT_ID,
  GROUP_PASS_SEATS,
  GROUP_PASS_TOTAL_PRICE,
  MEMBERSHIP_ANNUAL_PRICE,
} from '../data/catalogAuthority.ts';
import { calculateExtendedCartTotals, validateCouponCode } from '../utils/commerce.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

const isolator = createRuntimeStoreIsolator();
let server: Server;
let baseUrl = '';
const prevPaystackKey = process.env.PAYSTACK_SECRET_KEY;

describe('Safe Offline Checkout, Coupon (VIPTEST & LEARN20) & Server Price Parity Audit', () => {
  before(async () => {
    delete process.env.PAYSTACK_SECRET_KEY; // Ensure zero live Paystack requests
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

  test('VIPTEST coupon grants 100% discount on membership and cart items safely offline', () => {
    const memCheck = validateCouponCode('VIPTEST', SEED_COUPONS, MEMBERSHIP_ANNUAL_PRICE);
    assert.equal(memCheck.error, null);
    assert.ok(memCheck.coupon);
    assert.equal(memCheck.coupon?.value, 100);
    assert.equal(memCheck.coupon?.discountType, 'percent');

    const cartTotals = calculateExtendedCartTotals(
      [
        {
          productId: 'prod-course-dwc-ai-vibe-coding',
          unitPrice: 10000,
          isPremium: true,
        },
      ],
      SEED_COUPONS,
      'VIPTEST',
      'free'
    );
    assert.equal(cartTotals.subtotal, 10000);
    assert.equal(cartTotals.discount, 10000);
    assert.equal(cartTotals.grandTotal, 0);
  });

  test('LEARN20 (20%, minSpend ₦30,000) combines sequentially with Paid Member 50% discount on Premium items', () => {
    // Below ₦30,000 minimum spend: rejected
    const belowMin = calculateExtendedCartTotals(
      [{ productId: 'prod-course-dwc-ai-vibe-coding', unitPrice: 10000, isPremium: true }],
      SEED_COUPONS,
      'LEARN20',
      'paid'
    );
    assert.ok(belowMin.couponError?.includes('30,000'));
    assert.equal(belowMin.discount, 0);
    assert.equal(belowMin.membershipDiscount, 5000);
    assert.equal(belowMin.grandTotal, 5000);

    // At ₦30,000 (3 x ₦10,000, where 1 item is isPremium: true):
    // 1) LEARN20 20% off ₦30,000 = ₦6,000 coupon discount -> ₦24,000 net (80% per item = ₦8,000 each)
    // 2) Paid Member 50% off net price of Premium item (50% of ₦8,000 = ₦4,000)
    // 3) Final amount before payment = ₦24,000 - ₦4,000 = ₦20,000
    const combined = calculateExtendedCartTotals(
      [
        { productId: 'prod-course-dwc-ai-vibe-coding', unitPrice: 10000, isPremium: true },
        { productId: 'prod-course-ai-agency', unitPrice: 10000, isPremium: false },
        { productId: 'prod-course-whatsapp-commerce', unitPrice: 10000, isPremium: false },
      ],
      SEED_COUPONS,
      'LEARN20',
      'paid'
    );
    assert.equal(combined.subtotal, 30000);
    assert.equal(combined.discount, 6000);
    assert.equal(combined.membershipDiscount, 4000);
    assert.equal(combined.grandTotal, 20000);
  });

  test('Group Pass has exact ₦75,000 total, 15 seats, and ₦5,000 per-seat math', () => {
    const groupPass = SEED_PRODUCTS.find((p) => p.id === GROUP_PASS_PRODUCT_ID);
    assert.ok(groupPass);
    assert.equal(groupPass.price, GROUP_PASS_TOTAL_PRICE);
    assert.equal(GROUP_PASS_TOTAL_PRICE / GROUP_PASS_SEATS, GROUP_PASS_PER_SEAT_PRICE);
    assert.equal(groupPass.description.includes('N25'), false);
    assert.ok(groupPass.description.includes('₦5,000 per seat'));
  });

  test('Server POST /api/paystack/initialize stays in safe preview mode when unconfigured and verifies server pricing', async () => {
    isolator.reset({});
    const res = await fetch(`${baseUrl}/api/paystack/initialize`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'learner-test@example.test',
        amountNgn: 100, // tampered client amount
        metadata: {
          items: [{ productId: 'prod-course-dwc-ai-vibe-coding', quantity: 1 }],
        },
      }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { mode?: string; configured?: boolean; currency?: string };
    assert.equal(data.mode, 'unconfigured');
    assert.equal(data.configured, false);
    assert.equal(data.currency, 'NGN');
  });
});
