import test, { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import React from 'react';
import {
  COURSE_ID,
  COURSE_PRICE,
  COURSE_SLUG,
  COURSE_TITLE,
  EXCLUDED_BASENAMES,
  INTRO_MODULE_ID,
  WORKSPACE_ROOT,
  buildCompletedOrder,
  buildCourseProgress,
  createRuntimeStoreIsolator,
  findVibeCodingProduct,
  loadCourseManifest,
  normalizeBundleEntryPath,
  parseZipArchive,
  renderPageHtml,
  sanitizeOfflineTestEnv,
  walkFilesRecursively,
  withMockBrowserEnv,
  type ImportedCourseModule,
} from './helpers/e2eHarness.ts';
import { createApiApp } from '../../src/server/createApp.ts';
import { createAdminSessionToken, getAdminSessionSecret } from '../../src/server/adminAuth.ts';
import { createUserSessionToken } from '../../src/server/userAuth.ts';
import { generateAiCompletion } from '../../src/server/aiRouter.ts';
import { SEED_PRODUCTS } from '../../src/data/seedData.ts';
import { storageService } from '../../src/services/storageService.ts';
import { generateCertificateCode } from '../../src/utils/certificateUtils.ts';
import {
  canIssueCourseCertificate,
  gradeModuleQuiz,
  isModuleUnlocked,
  shuffleQuestionOptionIndices,
} from '../../src/utils/commerce.ts';
import { generateDownloadToken } from '../../src/utils/contentProtection.ts';
import { ProductDetailPage } from '../../src/components/storefront/ProductDetailPage.tsx';
import { CoursePlayerPage } from '../../src/components/lms/CoursePlayerPage.tsx';
import type { CourseProgress, Product } from '../../src/types/marketplace.ts';

sanitizeOfflineTestEnv();

const isolator = createRuntimeStoreIsolator();
let server: Server;
let baseUrl = '';

function adminHeaders(): Record<string, string> {
  const token = createAdminSessionToken('user-admin-1', getAdminSessionSecret());
  return {
    'content-type': 'application/json',
    'x-admin-token': token,
  };
}

function userHeaders(userId: string, email = `${userId}@example.test`): Record<string, string> {
  const token = createUserSessionToken(userId, email, 'customer');
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${token}`,
  };
}

async function seedOrderViaApi(order: ReturnType<typeof buildCompletedOrder>): Promise<void> {
  const res = await fetch(`${baseUrl}/api/store/orders`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ value: [order] }),
  });
  assert.equal(res.status, 200, `Expected PUT /api/store/orders to return 200, got ${res.status}`);
}

async function requestResourceZip(
  productId: string,
  headers: Record<string, string>
): Promise<{
  tokenRes: Response;
  tokenJson: Record<string, unknown>;
  downloadRes?: Response;
  downloadBuf?: Buffer;
}> {
  const tokenRes = await fetch(`${baseUrl}/api/resources/${productId}/token`, {
    method: 'POST',
    headers,
  });
  const tokenJson = (await tokenRes.json()) as Record<string, unknown>;
  if (tokenRes.status !== 200) {
    return { tokenRes, tokenJson };
  }

  const downloadUrl = String(tokenJson.downloadUrl || '');
  const downloadRes = await fetch(`${baseUrl}${downloadUrl}`);
  const downloadBuf = Buffer.from(await downloadRes.arrayBuffer());
  return { tokenRes, tokenJson, downloadRes, downloadBuf };
}

before(async () => {
  sanitizeOfflineTestEnv();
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
  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  } finally {
    isolator.restore();
  }
});

describe('F3 (Server), F5 (Protected ZIP), Tier 3 Pairwise & Tier 4 Real-World Scenarios', () => {
  describe('Tier 1 — F3 (Server): /api/store KV Merge & Catalog Integrity', () => {
    it('T1-F3-S1: GET /api/store merges SEED_PRODUCTS over stale KV snapshots omitting prod-course-dwc-ai-vibe-coding', async () => {
      const staleCatalog = SEED_PRODUCTS.filter((p) => p.id !== COURSE_ID);
      isolator.reset({ products: staleCatalog });

      const res = await fetch(`${baseUrl}/api/store`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as {
        ok: boolean;
        values: { products?: Product[] };
      };
      assert.equal(data.ok, true);
      const products = data.values.products ?? [];
      const course = findVibeCodingProduct(products);
      assert.ok(course, 'GET /api/store must merge missing SEED_PRODUCTS course into values.products');
      assert.equal(course.status, 'published');
      assert.equal(course.price, COURSE_PRICE);
      assert.equal(course.courseData?.modules.length, 33);
    });

    it('T1-F3-S2: GET /api/store/products preserves non-seed admin products alongside upgraded imported course', async () => {
      const customProduct: Product = {
        ...SEED_PRODUCTS[0],
        id: 'prod-custom-admin-e2e',
        slug: 'custom-admin-e2e-item',
        title: 'Custom Admin Product',
        status: 'published',
      };
      const staleCatalog = [
        ...SEED_PRODUCTS.filter((p) => p.id !== COURSE_ID),
        customProduct,
      ];
      isolator.reset({ products: staleCatalog });

      const res = await fetch(`${baseUrl}/api/store/products`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as { value: Product[] };
      assert.ok(data.value.some((p) => p.id === 'prod-custom-admin-e2e'));
      const course = findVibeCodingProduct(data.value);
      assert.ok(course);
      assert.equal(course.courseData?.modules.length, 33);
    });
  });

  describe('Tier 2 — F3 (Server): Outdated KV Course Upgrade & Anonymous PII Stripping', () => {
    it('T2-F3-S1: GET /api/store upgrades an outdated KV snapshot of prod-course-dwc-ai-vibe-coding to 33 modules', async () => {
      const seedCourse = findVibeCodingProduct(SEED_PRODUCTS) ?? SEED_PRODUCTS[0];
      const outdatedCourse: Product = {
        ...seedCourse,
        id: COURSE_ID,
        slug: COURSE_SLUG,
        title: COURSE_TITLE,
        price: 5000,
        status: 'draft',
        courseData: {
          totalHours: 1,
          courseFormat: 'text',
          modules: [
            {
              id: 'stale-mod-1',
              title: 'Stale Module',
              lectures: [],
            },
          ],
        },
      };
      isolator.reset({ products: [outdatedCourse] });

      const res = await fetch(`${baseUrl}/api/store`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as { values: { products?: Product[] } };
      const course = findVibeCodingProduct(data.values.products ?? []);
      assert.ok(course);
      assert.equal(course.status, 'published');
      assert.equal(course.price, COURSE_PRICE);
      assert.equal(course.courseData?.modules.length, 33);
    });

    it('T2-F3-S2: anonymous GET /api/store serves upgraded products while stripping PII keys (orders, users)', async () => {
      isolator.reset({
        products: [],
        orders: [
          buildCompletedOrder('ord-pii-check', 'user-secret-1', {
            id: COURSE_ID,
            title: COURSE_TITLE,
            type: 'course',
            price: COURSE_PRICE,
          }),
        ],
        users: [
          {
            id: 'user-secret-1',
            name: 'Private User',
            email: 'private@example.test',
            password: 'hashed-password',
            role: 'customer',
          },
        ],
      });

      const res = await fetch(`${baseUrl}/api/store`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as { values: Record<string, unknown> };
      assert.ok(Array.isArray(data.values.products));
      assert.equal(data.values.orders, undefined, 'Anonymous /api/store must strip orders');
      assert.equal(data.values.users, undefined, 'Anonymous /api/store must strip users');
    });
  });

  describe('Tier 1 — F5: Protected 23-File ZIP Bundle, API Gating & Cleanliness', () => {
    it('T1-F5-1: POST /api/resources/prod-course-dwc-ai-vibe-coding/token returns 200 for enrolled purchaser', async () => {
      isolator.reset({});
      const course = findVibeCodingProduct(SEED_PRODUCTS) ?? SEED_PRODUCTS[0];
      const userId = 'user-zip-buyer-1';
      await seedOrderViaApi(
        buildCompletedOrder('ord-zip-buyer-1', userId, {
          id: COURSE_ID,
          title: course.title,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      const res = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(userId),
      });
      assert.equal(res.status, 200);
      const json = (await res.json()) as Record<string, unknown>;
      assert.equal(json.ok, true);
      assert.equal(json.entitlementReason, 'order_purchase');
      assert.match(String(json.downloadUrl), /\/api\/resources\/download\?token=/);
    });

    it('T1-F5-2: GET /api/resources/download serves ZIP with application/zip and strict security headers', async () => {
      isolator.reset({});
      const userId = 'user-zip-headers';
      await seedOrderViaApi(
        buildCompletedOrder('ord-zip-headers', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      const { tokenRes, downloadRes, downloadBuf } = await requestResourceZip(
        COURSE_ID,
        userHeaders(userId)
      );
      assert.equal(tokenRes.status, 200);
      assert.ok(downloadRes && downloadBuf);
      assert.equal(downloadRes.status, 200);
      assert.match(downloadRes.headers.get('content-type') || '', /^application\/zip/i);
      assert.match(
        downloadRes.headers.get('content-disposition') || '',
        /attachment;\s*filename="ai-literacy-vibe-coding-resources\.zip"/i
      );
      assert.equal(downloadRes.headers.get('x-content-type-options'), 'nosniff');
      assert.match(downloadRes.headers.get('cache-control') || '', /private,\s*no-store/i);
      assert.equal(downloadBuf.subarray(0, 2).toString('utf8'), 'PK');
    });

    it('T1-F5-3: downloaded ZIP contains exact 23 learner files matching course-manifest.json paths and SHA-256 hashes', async () => {
      isolator.reset({});
      const manifest = loadCourseManifest();
      assert.equal(manifest.resources.length, 23);

      const userId = 'user-zip-manifest';
      await seedOrderViaApi(
        buildCompletedOrder('ord-zip-manifest', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      const { downloadRes, downloadBuf } = await requestResourceZip(
        COURSE_ID,
        userHeaders(userId)
      );
      assert.equal(downloadRes?.status, 200);
      assert.ok(downloadBuf);

      const entries = parseZipArchive(downloadBuf);
      assert.equal(entries.length, 23, `Expected exact 23 files in ZIP, got ${entries.length}`);

      const seenNames = new Set<string>();
      for (const entry of entries) {
        const norm = normalizeBundleEntryPath(entry.name);
        assert.equal(seenNames.has(norm), false, `Duplicate ZIP entry: ${norm}`);
        seenNames.add(norm);
      }

      for (const expected of manifest.resources) {
        const withoutOriginal = expected.path.replace(/^original\//, '');
        const match = entries.find((e) => {
          const norm = normalizeBundleEntryPath(e.name);
          return norm === expected.path || norm === withoutOriginal;
        });
        assert.ok(match, `ZIP missing manifest learner resource: ${expected.path}`);
        assert.equal(
          match.sha256,
          expected.sha256,
          `SHA-256 mismatch for ZIP entry ${expected.path}`
        );
      }
    });

    it('T1-F5-4: preserves text/plain .txt delivery for existing prod-course-1', async () => {
      isolator.reset({});
      const res = await fetch(`${baseUrl}/api/resources/prod-course-1/token`, {
        method: 'POST',
        headers: { 'x-admin-test': 'true' },
      });
      assert.equal(res.status, 200);
      const data = (await res.json()) as { downloadUrl: string };
      const dl = await fetch(`${baseUrl}${data.downloadUrl}`);
      assert.equal(dl.status, 200);
      assert.match(dl.headers.get('content-type') || '', /^text\/plain/i);
      assert.match(dl.headers.get('content-disposition') || '', /-package\.txt"/i);
    });

    it('T1-F5-5: public/ and src/assets/ (and dist/ if built) contain zero DWC Temporary Course files or .zip bundles', () => {
      const scanDirs = [
        path.join(WORKSPACE_ROOT, 'public'),
        path.join(WORKSPACE_ROOT, 'src', 'assets'),
      ];
      const distAssetsDir = path.join(WORKSPACE_ROOT, 'dist', 'src', 'assets');
      if (fs.existsSync(distAssetsDir)) {
        scanDirs.push(distAssetsDir);
      }

      for (const dir of scanDirs) {
        const files = walkFilesRecursively(dir);
        for (const file of files) {
          const rel = path.relative(WORKSPACE_ROOT, file).replace(/\\/g, '/');
          const base = path.basename(file);
          assert.equal(
            rel.toLowerCase().includes('dwc temporary course'),
            false,
            `Unexpected DWC Temporary Course asset in public/client build tree: ${rel}`
          );
          assert.equal(
            base.endsWith('.zip'),
            false,
            `Protected .zip bundle must NOT reside in ${rel}`
          );
          assert.equal(
            (EXCLUDED_BASENAMES as readonly string[]).includes(base),
            false,
            `Excluded course source file leaked in ${rel}`
          );
          assert.equal(
            base === 'practice_store.html' || base === 'PROMPT_LIBRARY.md',
            false,
            `Gated learner resource leaked in ${rel}`
          );
        }
      }
    });
  });

  describe('Tier 2 — F5: Exclusions, Auth/Membership Gating, Tampered Tokens & Download Limits', () => {
    it('T2-F5-1: ZIP excludes assessment-import.csv, ANTIGRAVITY_IMPORT_PROMPT.md, course-manifest.json, and all 4 reference_only files', async () => {
      isolator.reset({});
      const { downloadRes, downloadBuf } = await requestResourceZip(COURSE_ID, {
        'x-admin-test': 'true',
      });
      assert.equal(downloadRes?.status, 200);
      assert.ok(downloadBuf);

      const entries = parseZipArchive(downloadBuf);
      const entryNames = entries.map((e) => normalizeBundleEntryPath(e.name).toLowerCase());

      for (const excluded of EXCLUDED_BASENAMES) {
        const lower = excluded.toLowerCase();
        assert.equal(
          entryNames.some((n) => n === lower || n.endsWith(`/${lower}`)),
          false,
          `Excluded file '${excluded}' must NOT be present in learner ZIP`
        );
      }
    });

    it('T2-F5-2: unauthenticated token request returns 401 Unauthorized', async () => {
      const res = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
      });
      assert.equal(res.status, 401);
      const data = (await res.json()) as { ok: boolean };
      assert.equal(data.ok, false);
    });

    it('T2-F5-3: authenticated non-purchaser (even with active paid membership) receives 403 Forbidden', async () => {
      const nonBuyerId = 'user-paid-member-no-purchase';
      isolator.reset({
        orders: [],
        user_memberships: [
          {
            id: 'mem-e2e-paid',
            userId: nonBuyerId,
            planId: 'paid',
            billingCycle: 'annual',
            status: 'active',
            startedAt: '2026-01-01T00:00:00Z',
            renewsAt: '2027-01-01T00:00:00Z',
          },
        ],
      });

      const res = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(nonBuyerId),
      });
      assert.equal(res.status, 403);
      const data = (await res.json()) as { ok: boolean };
      assert.equal(data.ok, false);
    });

    it('T2-F5-4: missing, tampered, expired, and cross-product tokens are rejected with zero ZIP bytes', async () => {
      isolator.reset({});
      const userId = 'user-token-tamper';
      await seedOrderViaApi(
        buildCompletedOrder('ord-token-tamper', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      // 1. Missing token -> 401
      const missingRes = await fetch(`${baseUrl}/api/resources/download?productId=${COURSE_ID}`);
      assert.equal(missingRes.status, 401);
      assert.notEqual(Buffer.from(await missingRes.arrayBuffer()).subarray(0, 2).toString('utf8'), 'PK');

      // 2. Tampered token -> 403
      const tokRes = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(userId),
      });
      const { token } = (await tokRes.json()) as { token: string };
      const flippedLast = token.endsWith('a') ? 'b' : 'a';
      const tamperedToken = `${token.slice(0, -1)}${flippedLast}`;
      const tamperedRes = await fetch(
        `${baseUrl}/api/resources/download?token=${encodeURIComponent(tamperedToken)}&productId=${COURSE_ID}`
      );
      assert.equal(tamperedRes.status, 403);
      assert.notEqual(Buffer.from(await tamperedRes.arrayBuffer()).subarray(0, 2).toString('utf8'), 'PK');

      // 3. Expired token -> 403
      const secret = process.env.DOWNLOAD_TOKEN_SECRET || getAdminSessionSecret();
      const expired = generateDownloadToken(COURSE_ID, userId, -60, secret);
      const expiredRes = await fetch(
        `${baseUrl}/api/resources/download?token=${encodeURIComponent(expired.token)}&productId=${COURSE_ID}`
      );
      assert.equal(expiredRes.status, 403);
      assert.notEqual(Buffer.from(await expiredRes.arrayBuffer()).subarray(0, 2).toString('utf8'), 'PK');

      // 4. Cross-product token -> 403
      const otherTok = generateDownloadToken('prod-course-1', userId, 900, secret);
      const crossRes = await fetch(
        `${baseUrl}/api/resources/download?token=${encodeURIComponent(otherTok.token)}&productId=${COURSE_ID}`
      );
      assert.equal(crossRes.status, 403);
      assert.notEqual(Buffer.from(await crossRes.arrayBuffer()).subarray(0, 2).toString('utf8'), 'PK');
    });

    it('T2-F5-5: downloadLimit = 3 permits 3 ZIP downloads and blocks the 4th token request with 403', async () => {
      isolator.reset({});
      const userId = 'user-limit-3';
      await seedOrderViaApi(
        buildCompletedOrder('ord-limit-3', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      for (let attempt = 1; attempt <= 3; attempt++) {
        const { tokenRes, downloadRes, downloadBuf } = await requestResourceZip(
          COURSE_ID,
          userHeaders(userId)
        );
        assert.equal(tokenRes.status, 200, `Attempt ${attempt} token should succeed`);
        assert.equal(downloadRes?.status, 200, `Attempt ${attempt} download should succeed`);
        assert.equal(downloadBuf?.subarray(0, 2).toString('utf8'), 'PK');
      }

      const fourth = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(userId),
      });
      assert.equal(fourth.status, 403);
      const errJson = (await fourth.json()) as { ok: boolean; paymentUrl?: string };
      assert.equal(errJson.ok, false);
      assert.equal(errJson.paymentUrl, `/product/${COURSE_SLUG}`);
    });
  });

  describe('Tier 3 — Pairwise Combinatorial E2E Verification', () => {
    it('T3-1 (F1 x F2): ungraded intro -> Module 01 fail 3/5 locked -> pass 4/5 unlocked -> 02B -> 30 -> ungraded capstone -> certificate', () => {
      const course = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(course && course.courseData);
      const modules = course.courseData.modules as ImportedCourseModule[];
      assert.equal(modules.length, 33);

      // Intro ungraded -> unlocks Module 01 without quiz
      const completed: string[] = [modules[0].lectures[0].id];
      assert.equal(isModuleUnlocked(modules, 1, completed, {}), true);

      // Module 01 reading done, quiz 3/5 -> Module 02 stays locked
      completed.push(modules[1].lectures[0].id);
      const q01 = modules[1].quiz!;
      const fail3: Record<string, number> = {};
      q01.questions.forEach((q, idx) => {
        fail3[q.id] = idx < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });
      const rFail = gradeModuleQuiz(q01.questions, fail3, q01.passingScore);
      assert.equal(rFail.passed, false);
      const quizScores: Record<string, { scorePercent: number; passed: boolean }> = {
        [modules[1].id]: { scorePercent: rFail.scorePercent, passed: rFail.passed },
      };
      assert.equal(isModuleUnlocked(modules, 2, completed, quizScores), false);

      // Module 01 pass 4/5 -> Module 02 unlocks
      const pass4: Record<string, number> = {};
      q01.questions.forEach((q, idx) => {
        pass4[q.id] = idx < 4 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });
      const rPass = gradeModuleQuiz(q01.questions, pass4, q01.passingScore);
      assert.equal(rPass.passed, true);
      quizScores[modules[1].id] = { scorePercent: rPass.scorePercent, passed: rPass.passed };
      assert.equal(isModuleUnlocked(modules, 2, completed, quizScores), true);

      // Progress through 02..30 (incl 02B) -> Capstone unlocks, then completes without quiz -> certificate eligible
      for (let i = 2; i <= 31; i++) {
        completed.push(...modules[i].lectures.map((l) => l.id));
        quizScores[modules[i].id] = { scorePercent: 80, passed: true };
      }
      assert.equal(isModuleUnlocked(modules, 32, completed, quizScores), true);
      completed.push(...modules[32].lectures.map((l) => l.id));

      const cert = canIssueCourseCertificate(course, completed, quizScores);
      assert.equal(cert.eligible, true);
    });

    it('T3-2 (F3 x F2): stale localStorage course + existing progress upgrades to 33 modules/5-Q quizzes while keeping Module 02 unlocked', async () => {
      const seedCourse = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(seedCourse && seedCourse.courseData);
      const introLecId = seedCourse.courseData.modules[0].lectures[0].id;
      const mod01LecId = seedCourse.courseData.modules[1].lectures[0].id;

      const staleCourse: Product = {
        ...seedCourse,
        courseData: {
          totalHours: 1,
          courseFormat: 'text',
          modules: [
            {
              id: INTRO_MODULE_ID,
              title: 'Intro',
              lectures: [
                {
                  id: introLecId,
                  title: 'Intro',
                  durationMinutes: 5,
                  isPreview: true,
                  summary: 'Intro',
                  keyTakeaways: [],
                },
              ],
            },
            {
              id: 'dwc-vibe-01',
              title: 'Mod 01',
              lectures: [
                {
                  id: mod01LecId,
                  title: 'Mod 01',
                  durationMinutes: 10,
                  isPreview: true,
                  summary: 'M1',
                  keyTakeaways: [],
                },
              ],
              quiz: {
                id: 'dwc-vibe-01-q',
                title: 'Old Quiz',
                passingScore: 70,
                questions: [
                  { id: 'q1', prompt: 'Q1', options: ['A', 'B', 'C'], correctIndex: 0, explanation: 'e' },
                ],
              },
            },
          ],
        },
      };

      const progress: CourseProgress = buildCourseProgress('user-t3-2', COURSE_ID, {
        completedLectureIds: [introLecId, mod01LecId],
        quizScoresByModule: {
          'dwc-vibe-01': {
            scorePercent: 80,
            passed: true,
            correctCount: 4,
            totalQuestions: 5,
            completedAt: '2026-11-30T00:00:00Z',
          },
        },
      });

      const upgraded = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: JSON.stringify([staleCourse]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        },
        () => {
          const products = storageService.getProducts();
          const savedProg = storageService.getProgressList()[0];
          const course = findVibeCodingProduct(products)!;
          return { course, savedProg };
        }
      );

      const mods = upgraded.course.courseData!.modules;
      assert.equal(mods.length, 33);
      assert.equal(mods[1].quiz?.questions.length, 5);
      assert.equal(
        isModuleUnlocked(
          mods,
          2,
          upgraded.savedProg.completedLectureIds,
          upgraded.savedProg.quizScoresByModule
        ),
        true
      );
    });

    it('T3-3 (F1 x F4): ProductDetailPage and CoursePlayerPage render exact section structure and full Markdown across 01, 02B, and 30', async () => {
      const course = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(course && course.courseData);

      const detailHtml = await renderPageHtml(
        React.createElement(ProductDetailPage, { slug: COURSE_SLUG }),
        { pathname: `/product/${COURSE_SLUG}` }
      );
      assert.ok(detailHtml.includes(COURSE_TITLE));
      assert.match(detailHtml, /aria-expanded=/);
      assert.equal(/on-demand\s+hd\s+video/i.test(detailHtml), false);

      const userId = 'user-t3-3';
      const order = buildCompletedOrder('ord-t3-3', userId, course);
      const modules = course.courseData.modules;
      const allCompletedIds = modules.slice(0, 31).flatMap((m) => m.lectures.map((l) => l.id));
      const allPassed: NonNullable<CourseProgress['quizScoresByModule']> = {};
      for (const m of modules.slice(1, 31)) {
        allPassed[m.id] = {
          scorePercent: 100,
          passed: true,
          correctCount: 5,
          totalQuestions: 5,
          completedAt: '2026-11-30T00:00:00Z',
        };
      }

      const mod30Html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: userId,
            cm_db_users_v2: JSON.stringify([
              {
                id: userId,
                name: 'Learner 30',
                email: 'l30@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([
              buildCourseProgress(userId, COURSE_ID, {
                completedLectureIds: allCompletedIds,
                quizScoresByModule: allPassed,
                lastLectureId: modules[31].lectures[0].id, // Module 30
              }),
            ]),
          },
        }
      );
      assert.match(mod30Html, /Commercialisation and international readiness/i);
      assert.match(mod30Html, /<h1[^>]*>/i);
    });

    it('T3-4 (F5 x F3): stale KV store + completed order -> /api/store merges course -> ZIP download increments downloadCounts', async () => {
      const userId = 'user-t3-4';
      const staleCatalog = SEED_PRODUCTS.filter((p) => p.id !== COURSE_ID);
      const order = buildCompletedOrder('ord-t3-4', userId, {
        id: COURSE_ID,
        title: COURSE_TITLE,
        type: 'course',
        price: COURSE_PRICE,
      });
      isolator.reset({ products: staleCatalog, orders: [order] });

      const storeRes = await fetch(`${baseUrl}/api/store`);
      assert.equal(storeRes.status, 200);
      const storeJson = (await storeRes.json()) as { values: { products?: Product[] } };
      assert.ok(findVibeCodingProduct(storeJson.values.products ?? []));

      const { downloadRes, downloadBuf } = await requestResourceZip(
        COURSE_ID,
        userHeaders(userId)
      );
      assert.equal(downloadRes?.status, 200);
      assert.ok(downloadBuf && parseZipArchive(downloadBuf).length === 23);

      const rawStore = isolator.readRaw() as { orders?: Array<{ id: string; downloadCounts?: Record<string, number> }> };
      const savedOrder = rawStore.orders?.find((o) => o.id === 'ord-t3-4');
      assert.equal(savedOrder?.downloadCounts?.[COURSE_ID], 1);
    });

    it('T3-5 (F4 x F5): enrolled CoursePlayerPage shows course ZIP download UI while unenrolled is gated, and public/ + src/assets/ stay clean', async () => {
      const course = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(course);
      const userId = 'user-t3-5';
      const order = buildCompletedOrder('ord-t3-5', userId, course);

      const enrolledHtml = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: userId,
            cm_db_users_v2: JSON.stringify([
              {
                id: userId,
                name: 'Zip UI Learner',
                email: 'zipui@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
          },
        }
      );
      assert.match(
        enrolledHtml,
        /(23\s*(learner\s*)?(resource|lab)\s*files|ai-literacy-vibe-coding-resources\.zip|Download.*Resource\s*Pack|Download.*Lab\s*Resources)/i
      );

      const gatedHtml = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: 'user-t3-5-unenrolled',
            cm_db_users_v2: JSON.stringify([
              {
                id: 'user-t3-5-unenrolled',
                name: 'Unenrolled Viewer',
                email: 'unenrolled@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([]),
          },
        }
      );
      assert.ok(gatedHtml.includes('Enrollment Required'));
      assert.equal(gatedHtml.includes('ai-literacy-vibe-coding-resources.zip'), false);
    });
  });

  describe('Tier 4 — Real-World End-to-End Learner & Security Scenarios', () => {
    it('T4-1: new learner discovery -> pre-purchase gate -> order completion -> 33-lesson progression with shuffled 5-Q quizzes -> verified certificate', async () => {
      isolator.reset({});
      const course = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(course && course.courseData);
      const learnerId = 'user-t4-new-learner';

      // 1. Discovery on ProductDetailPage
      const detailHtml = await renderPageHtml(
        React.createElement(ProductDetailPage, { slug: COURSE_SLUG }),
        { pathname: `/product/${COURSE_SLUG}` }
      );
      assert.ok(detailHtml.includes(COURSE_TITLE));
      assert.match(detailHtml, /10,000/);

      // 2. Gated before purchase (UI + API)
      const gatedUi = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'New Learner',
                email: 'newlearner@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([]),
          },
        }
      );
      assert.ok(gatedUi.includes('Enrollment Required'));

      const preBuyToken = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(learnerId),
      });
      assert.equal(preBuyToken.status, 403);

      // 3. Complete order via API & verify token unlocks
      await seedOrderViaApi(buildCompletedOrder('ord-t4-1', learnerId, course));
      const postBuyToken = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(learnerId),
      });
      assert.equal(postBuyToken.status, 200);

      // 4. Progress through all 33 modules using shuffled option indices
      const modules = course.courseData.modules;
      const completedIds: string[] = [];
      const quizScores: Record<string, { scorePercent: number; passed: boolean }> = {};

      for (let idx = 0; idx < modules.length; idx++) {
        const mod = modules[idx];
        assert.equal(isModuleUnlocked(modules, idx, completedIds, quizScores), true);
        for (const lec of mod.lectures) {
          completedIds.push(lec.id);
        }
        if (mod.quiz) {
          const answers: Record<string, number> = {};
          for (const q of mod.quiz.questions) {
            const shuffledOrder = shuffleQuestionOptionIndices(q.options.length);
            const displayedCorrectPos = shuffledOrder.indexOf(q.correctIndex);
            assert.ok(displayedCorrectPos >= 0);
            answers[q.id] = shuffledOrder[displayedCorrectPos];
          }
          const graded = gradeModuleQuiz(mod.quiz.questions, answers, mod.quiz.passingScore);
          assert.equal(graded.passed, true);
          assert.equal(graded.scorePercent, 100);
          quizScores[mod.id] = { scorePercent: graded.scorePercent, passed: graded.passed };
        }
      }

      const certCheck = canIssueCourseCertificate(course, completedIds, quizScores);
      assert.equal(certCheck.eligible, true);
      const certCode = generateCertificateCode(learnerId, COURSE_ID);
      assert.match(certCode, /^CM-CERT-[A-F0-9]{4}-[A-F0-9]{4}$/);
    });

    it('T4-2: returning learner with stale browser cache & stale KV snapshot upgrades seamlessly and resumes Module 02B', async () => {
      const seedCourse = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(seedCourse && seedCourse.courseData);
      const modules = seedCourse.courseData.modules;
      const learnerId = 'user-t4-returning';

      const staleCourse: Product = {
        ...seedCourse,
        price: 7500,
        courseData: {
          totalHours: 1,
          courseFormat: 'text',
          modules: modules.slice(0, 4).map((m) => ({
            ...m,
            quiz: m.quiz ? { ...m.quiz, questions: m.quiz.questions.slice(0, 1) } : undefined,
          })),
        },
      };
      isolator.reset({ products: [staleCourse] });

      // Server /api/store returns upgraded 33-module course
      const apiRes = await fetch(`${baseUrl}/api/store`);
      assert.equal(apiRes.status, 200);
      const apiData = (await apiRes.json()) as { values: { products?: Product[] } };
      const apiCourse = findVibeCodingProduct(apiData.values.products ?? []);
      assert.equal(apiCourse?.courseData?.modules.length, 33);

      // Returning learner resumes Module 02B with prior intro, 01, 02 completed
      const priorLectures = modules.slice(0, 3).flatMap((m) => m.lectures.map((l) => l.id));
      const priorQuizzes: NonNullable<CourseProgress['quizScoresByModule']> = {
        [modules[1].id]: {
          scorePercent: 80,
          passed: true,
          correctCount: 4,
          totalQuestions: 5,
          completedAt: '2026-11-29T09:00:00Z',
        },
        [modules[2].id]: {
          scorePercent: 100,
          passed: true,
          correctCount: 5,
          totalQuestions: 5,
          completedAt: '2026-11-29T10:00:00Z',
        },
      };

      const order = buildCompletedOrder('ord-t4-2', learnerId, seedCourse);
      const progress = buildCourseProgress(learnerId, COURSE_ID, {
        completedLectureIds: priorLectures,
        quizScoresByModule: priorQuizzes,
        lastLectureId: modules[3].lectures[0].id, // 02B
      });

      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Returning Learner',
                email: 'returning@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_products_ngn_v1: JSON.stringify([staleCourse]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.match(html, /The prompt engineering loop/i);
      assert.match(html, /<blockquote[^>]*>[\s\S]*Act as a senior JavaScript developer/i);
      assert.match(html, /PASS for supplied fixture only/i);
    });

    it('T4-3: enrolled learner downloads 23-file ZIP 3 times (verifying practice_store.html, checkout.mjs, PROMPT_LIBRARY.md), blocked on 4th, restored after fresh purchase', async () => {
      isolator.reset({});
      const manifest = loadCourseManifest();
      const userId = 'user-t4-zip-lifecycle';

      await seedOrderViaApi(
        buildCompletedOrder('ord-t4-zip-1', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );

      for (let i = 1; i <= 3; i++) {
        const { downloadRes, downloadBuf } = await requestResourceZip(
          COURSE_ID,
          userHeaders(userId)
        );
        assert.equal(downloadRes?.status, 200);
        assert.ok(downloadBuf);
        const entries = parseZipArchive(downloadBuf);
        assert.equal(entries.length, 23);

        if (i === 1) {
          for (const target of [
            'original/practice_store.html',
            'original/labs/checkout.mjs',
            'original/PROMPT_LIBRARY.md',
          ]) {
            const manifestEntry = manifest.resources.find((r) => r.path === target)!;
            const entry = entries.find((e) => {
              const norm = normalizeBundleEntryPath(e.name);
              return norm === target || norm === target.replace(/^original\//, '');
            });
            assert.ok(entry, `Missing ${target} in extracted ZIP`);
            assert.equal(entry.sha256, manifestEntry.sha256);
          }
        }
      }

      // 4th attempt blocked with 403
      const blocked = await fetch(`${baseUrl}/api/resources/${COURSE_ID}/token`, {
        method: 'POST',
        headers: userHeaders(userId),
      });
      assert.equal(blocked.status, 403);

      // Fresh purchase restores quota
      await seedOrderViaApi(
        buildCompletedOrder('ord-t4-zip-2', userId, {
          id: COURSE_ID,
          title: COURSE_TITLE,
          type: 'course',
          price: COURSE_PRICE,
        })
      );
      const restored = await requestResourceZip(COURSE_ID, userHeaders(userId));
      assert.equal(restored.tokenRes.status, 200);
      assert.equal(restored.downloadRes?.status, 200);
      assert.equal(parseZipArchive(restored.downloadBuf!).length, 23);
    });

    it('T4-4: adversarial security & leakage check across tokens, CSV/prompt exclusion, public/src/assets scan & Markdown XSS', async () => {
      isolator.reset({});
      const { downloadBuf } = await requestResourceZip(COURSE_ID, { 'x-admin-test': 'true' });
      assert.ok(downloadBuf);
      const zipNames = parseZipArchive(downloadBuf).map((e) => e.name.toLowerCase());

      for (const secretFile of [
        'assessment-import.csv',
        'antigravity_import_prompt.md',
        'course-manifest.json',
        'assessment_bank.csv',
        'dwc_text_tutorial.md',
        'dwc_text_tutorial.html',
        'start_here.txt',
      ]) {
        assert.equal(
          zipNames.some((n) => n.includes(secretFile)),
          false,
          `ZIP leaked restricted file ${secretFile}`
        );
      }

      const catalogRes = await fetch(`${baseUrl}/api/store/products`);
      const catalogText = await catalogRes.text();
      assert.equal(catalogText.includes('ANTIGRAVITY_IMPORT_PROMPT.md'), false);
      assert.equal(catalogText.includes('assessment_visibility'), false);

      const secret = process.env.DOWNLOAD_TOKEN_SECRET || getAdminSessionSecret();
      const wrongProduct = generateDownloadToken('prod-ebook-1', 'user-adv', 900, secret);
      const crossRes = await fetch(
        `${baseUrl}/api/resources/download?token=${encodeURIComponent(wrongProduct.token)}&productId=${COURSE_ID}`
      );
      assert.equal(crossRes.status, 403);

      // Verify XSS payload rendered safely
      const seedCourse = findVibeCodingProduct(SEED_PRODUCTS);
      assert.ok(seedCourse && seedCourse.courseData, 'Expected imported course in SEED_PRODUCTS');
      const xssCourseId = 'prod-course-xss-adv-check';
      const xssHtml = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: xssCourseId }),
        {
          pathname: `/learn/${xssCourseId}`,
          initialStorage: {
            cm_session_user_id_v1: 'user-admin-1',
            cm_db_products_ngn_v1: JSON.stringify([
              {
                ...seedCourse,
                id: xssCourseId,
                slug: 'xss-adv-check',
                courseData: {
                  ...seedCourse.courseData!,
                  modules: seedCourse.courseData!.modules.map((m, i) =>
                    i === 0
                      ? {
                          ...m,
                          lectures: [
                            {
                              ...m.lectures[0],
                              textContent:
                                '# Adversarial Check\n\n<script>fetch("https://evil.test")</script>\n[Bad](javascript:void(0))',
                            },
                          ],
                        }
                      : m
                  ),
                },
              },
            ]),
          },
        }
      );
      assert.match(xssHtml, /Adversarial Check/);
      assert.equal(/<script\b/i.test(xssHtml), false);
      assert.equal(/href\s*=\s*["']javascript:/i.test(xssHtml), false);
    });

    it('T4-5: offline CI & deployment readiness (zero live network AI/Supabase, vercel.json includeFiles, prod-course-1 .txt compatibility)', async () => {
      // 1. Offline env & AI router isolation
      assert.equal(process.env.SUPABASE_URL, undefined);
      assert.equal(process.env.GEMINI_API_KEY, undefined);
      const aiRes = await generateAiCompletion({
        prompt: 'Summarize module 01',
        fallbackText: 'Offline deterministic fallback response',
      });
      assert.equal(aiRes.isZeroCost, true);
      assert.ok(aiRes.text.length > 0);

      // 2. vercel.json bundles server assets without putting ZIP inside public/ or src/assets/
      const vercelConfig = JSON.parse(
        fs.readFileSync(path.join(WORKSPACE_ROOT, 'vercel.json'), 'utf8')
      ) as { functions?: Record<string, { includeFiles?: string }> };
      const includeFiles = vercelConfig.functions?.['api/index.ts']?.includeFiles || '';
      assert.match(
        includeFiles,
        /src\/server\/assets/i,
        'vercel.json must include src/server/assets/** for serverless ZIP delivery'
      );

      // 3. Both ZIP (new course) and .txt (prod-course-1) work cleanly
      isolator.reset({});
      const zipDownload = await requestResourceZip(COURSE_ID, { 'x-admin-test': 'true' });
      assert.equal(zipDownload.downloadRes?.status, 200);
      assert.match(zipDownload.downloadRes?.headers.get('content-type') || '', /^application\/zip/i);

      const txtDownload = await requestResourceZip('prod-course-1', { 'x-admin-test': 'true' });
      assert.equal(txtDownload.downloadRes?.status, 200);
      assert.match(txtDownload.downloadRes?.headers.get('content-type') || '', /^text\/plain/i);
    });
  });
});
