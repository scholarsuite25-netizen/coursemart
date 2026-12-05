import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createAdminSessionToken, getAdminSessionSecret } from './adminAuth.ts';
import { createUserSessionToken } from './userAuth.ts';
import { SEED_PRODUCTS } from '../data/seedData.ts';
import { createRuntimeStoreIsolator } from '../../tests/e2e/helpers/e2eHarness.ts';

const isolator = createRuntimeStoreIsolator();
let server: Server;
let baseUrl = '';

function adminHeaders(): Record<string, string> {
  const token = createAdminSessionToken('user-admin-1', getAdminSessionSecret());
  return { 'content-type': 'application/json', 'x-admin-token': token };
}

function userHeaders(userId: string, role: 'customer' | 'instructor' = 'customer'): Record<string, string> {
  const token = createUserSessionToken(userId, `${userId}@example.test`, role);
  return { 'content-type': 'application/json', authorization: `Bearer ${token}` };
}

describe('Server-Side Course Access Gating & Assignment Submissions', () => {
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

  test('Unauthenticated GET /access and POST /submissions return 401', async () => {
    isolator.reset({});
    const accessRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/access`);
    assert.equal(accessRes.status, 401);

    const subRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/submissions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Test', notes: 'Notes' }),
    });
    assert.equal(subRes.status, 401);
  });

  test('Non-enrolled user (even with paid membership on premium course) is blocked with 403', async () => {
    isolator.reset({
      user_memberships: [
        {
          id: 'mem-sub-1',
          userId: 'user-non-buyer',
          planId: 'paid',
          billingCycle: 'annual',
          status: 'active',
          startedAt: '2026-11-01T00:00:00Z',
          renewsAt: '2027-11-01T00:00:00Z',
        },
      ],
    });
    const accessRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/access`, {
      headers: userHeaders('user-non-buyer'),
    });
    assert.equal(accessRes.status, 403);

    // Non-premium course IS unlocked by active paid membership
    const standardCourse = SEED_PRODUCTS.find((p) => p.type === 'course' && !p.isPremium);
    if (standardCourse) {
      const stdRes = await fetch(`${baseUrl}/api/courses/${standardCourse.id}/access`, {
        headers: userHeaders('user-non-buyer'),
      });
      assert.equal(stdRes.status, 200);
    }
  });

  test('Enrolled learner submits assignment, cannot self-review (403), instructor reviews (200)', async () => {
    isolator.reset({
      orders: [
        {
          id: 'ord-sub-1',
          userId: 'user-enrolled-1',
          customerName: 'Adaeze',
          customerEmail: 'adaeze@example.test',
          items: [
            {
              productId: 'prod-course-dwc-ai-vibe-coding',
              title: 'AI Literacy, Vibe Coding and Web Application Development',
              type: 'course',
              unitPrice: 10000,
              quantity: 1,
            },
          ],
          subtotal: 10000,
          discount: 0,
          total: 10000,
          status: 'completed',
          paymentMethod: 'paystack',
          createdAt: '2026-11-20T00:00:00Z',
        },
      ],
    });

    const accessRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/access`, {
      headers: userHeaders('user-enrolled-1'),
    });
    assert.equal(accessRes.status, 200);

    const postRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/submissions`, {
      method: 'POST',
      headers: userHeaders('user-enrolled-1'),
      body: JSON.stringify({
        title: 'Module 02B Checkout Fix',
        submissionUrl: 'https://github.com/adaeze/dwc-demo-store',
        notes: 'Fixed mixed cart shipping calculation; all 5 tests pass.',
        userName: 'Adaeze',
      }),
    });
    assert.equal(postRes.status, 201);
    const postData = (await postRes.json()) as { submission: { id: string; status: string } };
    assert.equal(postData.submission.status, 'submitted');

    // Learner cannot approve their own submission
    const selfReviewRes = await fetch(
      `${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/submissions/${postData.submission.id}`,
      {
        method: 'PATCH',
        headers: userHeaders('user-enrolled-1'),
        body: JSON.stringify({ status: 'reviewed', instructorFeedback: 'Self approved' }),
      }
    );
    assert.equal(selfReviewRes.status, 403);

    // Instructor/Admin can review and attach feedback
    const reviewRes = await fetch(
      `${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/submissions/${postData.submission.id}`,
      {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({
          status: 'reviewed',
          instructorFeedback: 'Clean implementation and thorough test evidence.',
          reviewedBy: 'Babatunde Adeyemi',
        }),
      }
    );
    assert.equal(reviewRes.status, 200);

    const listRes = await fetch(`${baseUrl}/api/courses/prod-course-dwc-ai-vibe-coding/submissions`, {
      headers: userHeaders('user-enrolled-1'),
    });
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as {
      submissions: Array<{ id: string; status: string; instructorFeedback?: string }>;
    };
    assert.equal(listData.submissions.length, 1);
    assert.equal(listData.submissions[0].status, 'reviewed');
    assert.equal(
      listData.submissions[0].instructorFeedback,
      'Clean implementation and thorough test evidence.'
    );
  });
});
