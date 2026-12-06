import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

describe('Auth Flow Audit: Error Distinction, Password Reset & Google Check', () => {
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

  test('Unregistered email returns 404 with clear message; password reset updates password and allows login', async () => {
    isolator.reset({
      users: [
        {
          id: 'usr-reset-test',
          name: 'Test Student',
          email: 'student@coursemart.io',
          password: 'InitialPassword1',
          role: 'customer',
          joinedAt: new Date().toISOString(),
        },
      ],
    });

    // 1. Unregistered email
    const notFound = await fetch(`${baseUrl}/api/auth/user/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'nobody-registered@example.test', password: 'Password123' }),
    });
    assert.equal(notFound.status, 404);
    const notFoundJson = (await notFound.json()) as { code?: string; error?: string };
    assert.equal(notFoundJson.code, 'not_found');
    assert.match(notFoundJson.error || '', /No account found/i);

    // 2. Request password reset for seeded demo student
    const reqReset = await fetch(`${baseUrl}/api/auth/password-reset/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student@coursemart.io' }),
    });
    assert.equal(reqReset.status, 200);
    const reqJson = (await reqReset.json()) as { ok?: boolean; previewCode?: string };
    assert.equal(reqJson.ok, true);
    assert.ok(reqJson.previewCode && reqJson.previewCode.length === 6);

    // 3. Reject weak password on reset confirm
    const weakConfirm = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'student@coursemart.io',
        token: reqJson.previewCode,
        newPassword: 'weak',
      }),
    });
    assert.equal(weakConfirm.status, 400);

    // 4. Confirm reset with strong password
    const goodConfirm = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'student@coursemart.io',
        token: reqJson.previewCode,
        newPassword: 'NewStrongPass99',
      }),
    });
    assert.equal(goodConfirm.status, 200);

    // 5. Wrong password returns 401 with distinct message
    const wrongPass = await fetch(`${baseUrl}/api/auth/user/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student@coursemart.io', password: 'WrongPassword1' }),
    });
    assert.equal(wrongPass.status, 401);
    const wrongJson = (await wrongPass.json()) as { code?: string; error?: string };
    assert.equal(wrongJson.code, 'invalid_credentials');
    assert.match(wrongJson.error || '', /Incorrect password/i);

    // 6. Login succeeds with new password
    const loginOk = await fetch(`${baseUrl}/api/auth/user/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student@coursemart.io', password: 'NewStrongPass99' }),
    });
    assert.equal(loginOk.status, 200);
    const okJson = (await loginOk.json()) as { ok?: boolean };
    assert.equal(okJson.ok, true);
  });
});
