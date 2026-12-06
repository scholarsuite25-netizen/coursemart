import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { sanitizePlainText } from '../utils/sanitize.ts';

describe('Security Audit: HTTPS/CSP, CSRF, Signup Rate Limiting & Sanitization', () => {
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
  });

  test('Security headers include upgrade-insecure-requests and CSRF blocks cross-site Origin POSTs', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.headers.get('content-security-policy'), 'upgrade-insecure-requests');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');

    const csrfBlocked = await fetch(`${baseUrl}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://evil.attacker.test',
      },
      body: JSON.stringify({ event: 'homepage_view' }),
    });
    assert.equal(csrfBlocked.status, 403);
  });

  test('Signup OTP endpoint enforces rate limiting and sanitizePlainText strips XSS payloads', async () => {
    assert.equal(
      sanitizePlainText('<script>alert(1)</script><b>Ada</b> javascript:void(0)'),
      'Ada void(0)'
    );

    let lastStatus = 200;
    for (let i = 0; i < 8; i++) {
      const r = await fetch(`${baseUrl}/api/auth/otp/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: `ratelimit-${i}@example.test`, name: 'Test' }),
      });
      lastStatus = r.status;
      if (lastStatus === 429) break;
    }
    assert.equal(lastStatus, 429);
  });
});
