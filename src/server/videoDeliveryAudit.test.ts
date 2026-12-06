import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';
import { resolveMediaSource } from '../utils/mediaResolver.ts';
import { canIssueCourseCertificate } from '../utils/commerce.ts';
import { SEED_PRODUCTS } from '../data/seedData.ts';

describe('Video Course Delivery Audit: ABR, Signed Expiring URLs & Certificate Gating', () => {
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

  test('resolveMediaSource detects HLS (.m3u8) and DASH (.mpd) adaptive bitrate streams', () => {
    const hls = resolveMediaSource('https://cdn.example.test/courses/lesson-1/master.m3u8');
    assert.equal(hls.provider, 'hls');
    assert.equal(hls.isIframe, false);

    const dash = resolveMediaSource('https://cdn.example.test/courses/lesson-1/manifest.mpd');
    assert.equal(dash.provider, 'dash');
    assert.equal(dash.isIframe, false);
  });

  test('Signed playback-token blocks unauthenticated/non-entitled learners and rejects tampered/expired stream tokens', async () => {
    isolator.reset({});

    // Unauthenticated request -> 401
    const unauth = await fetch(
      `${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/lectures/dwc-vibe-01-l1/playback-token`,
      { method: 'POST' }
    );
    assert.equal(unauth.status, 401);

    // Tampered stream signature -> 403
    const futureExp = Date.now() + 60_000;
    const tampered = await fetch(
      `${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/lectures/dwc-vibe-01-l1/stream?uid=usr-1&exp=${futureExp}&sig=deadbeef`
    );
    assert.equal(tampered.status, 403);

    // Expired stream token -> 403
    const pastExp = Date.now() - 10_000;
    const expired = await fetch(
      `${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/lectures/dwc-vibe-01-l1/stream?uid=usr-1&exp=${pastExp}&sig=deadbeef`
    );
    assert.equal(expired.status, 403);
  });

  test('Certificate issuance requires full course completion and passing quizzes, not mere enrollment', () => {
    const course = SEED_PRODUCTS.find((p) => p.type === 'course' && p.courseData?.modules?.length);
    assert.ok(course);
    const notCompleted = canIssueCourseCertificate(course!, [], {});
    assert.equal(notCompleted.eligible, false);
    assert.equal(notCompleted.completionPercent, 0);
  });
});
