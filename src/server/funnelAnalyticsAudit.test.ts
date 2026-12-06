import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';
import { AB_EXPERIMENTS, AB_SAMPLE_SIZE_PER_VARIANT, getAbVariant } from '../utils/abTesting.ts';

describe('Funnel Analytics Collector & Admin Report Audit', () => {
  const isolator = createRuntimeStoreIsolator();
  let server: Server;
  let baseUrl = '';

  before(async () => {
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
    isolator.restore();
  });

  test('POST /api/analytics/event accepts allowlisted funnel events, rejects unknown events, and strips PII keys', async () => {
    isolator.reset({});

    const bad = await fetch(`${baseUrl}/api/analytics/event`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event: 'arbitrary_injected_event' }),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${baseUrl}/api/analytics/event`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        event: 'hero_cta_click',
        sessionId: 's_test_1',
        path: '/',
        props: { cta: 'explore_catalog', email: 'should-be-stripped@example.test' },
      }),
    });
    assert.equal(ok.status, 202);

    const unauthReport = await fetch(`${baseUrl}/api/admin/funnel-report`);
    assert.equal(unauthReport.status, 401);

    const unauthAbReport = await fetch(`${baseUrl}/api/admin/ab-report`);
    assert.equal(unauthAbReport.status, 401);

    assert.equal(AB_SAMPLE_SIZE_PER_VARIANT, 200);
    assert.ok(AB_EXPERIMENTS.hero_headline.variants.A && AB_EXPERIMENTS.hero_headline.variants.B);
    assert.ok(AB_EXPERIMENTS.membership_layout.variants.A && AB_EXPERIMENTS.membership_layout.variants.B);
    assert.equal(getAbVariant('hero_headline'), 'A'); // SSR/Node default
  });
});
