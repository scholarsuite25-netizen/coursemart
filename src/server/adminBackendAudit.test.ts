import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

describe('Admin Backend Audit: Certificate Registry & Refund Processing', () => {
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

  test('Certificate verification queries real issued_certificates registry and rejects unknown codes', async () => {
    isolator.reset({
      issued_certificates: [
        {
          certificateCode: 'DWC-2026-REAL-001',
          userId: 'usr-1',
          studentName: 'Adaeze Okafor',
          productId: 'prod-course-dwc-ai-vibe-coding',
          courseTitle: 'AI Literacy, Vibe Coding and Web Application Development',
          instructorName: 'Babatunde Adeyemi',
          completionPercent: 100,
          issuedAt: '2026-12-01T10:00:00Z',
        },
      ],
    });

    const missing = await fetch(`${baseUrl}/api/certificates/verify?code=DWC-UNKNOWN-999`);
    assert.equal(missing.status, 200);
    const missingJson = (await missing.json()) as { valid?: boolean };
    assert.equal(missingJson.valid, false);

    const found = await fetch(`${baseUrl}/api/certificates/verify?code=DWC-2026-REAL-001`);
    assert.equal(found.status, 200);
    const foundJson = (await found.json()) as {
      valid?: boolean;
      certificate?: { studentName?: string; completionPercent?: number };
    };
    assert.equal(foundJson.valid, true);
    assert.equal(foundJson.certificate?.studentName, 'Adaeze Okafor');
    assert.equal(foundJson.certificate?.completionPercent, 100);
  });

  test('Admin refund endpoint enforces admin auth and blocks unauthenticated calls', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/orders/ord-123/refund`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ decision: 'approved' }),
    });
    assert.equal(unauth.status, 401);
  });
});
