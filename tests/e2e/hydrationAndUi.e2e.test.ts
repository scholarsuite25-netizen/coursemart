import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { SEED_PRODUCTS } from '../../src/data/seedData.ts';
import { storageService } from '../../src/services/storageService.ts';
import { ProductDetailPage } from '../../src/components/storefront/ProductDetailPage.tsx';
import { CoursePlayerPage } from '../../src/components/lms/CoursePlayerPage.tsx';
import type { CourseProgress, Product } from '../../src/types/marketplace.ts';
import {
  CAPSTONE_MODULE_ID,
  COURSE_ID,
  COURSE_SLUG,
  COURSE_TITLE,
  INTRO_MODULE_ID,
  buildCompletedOrder,
  buildCourseProgress,
  findVibeCodingProduct,
  renderPageHtml,
  withMockBrowserEnv,
  type ImportedCourseModule,
} from './helpers/e2eHarness.ts';

function getSeedCourse(): Product {
  const course = findVibeCodingProduct(SEED_PRODUCTS);
  assert.ok(course, `Expected '${COURSE_ID}' in SEED_PRODUCTS.`);
  return course;
}

function buildPriorCompletedProgress(
  course: Product,
  userId: string,
  targetModuleIndex: number
): CourseProgress {
  const modules = course.courseData?.modules ?? [];
  const completedLectureIds: string[] = [];
  const quizScoresByModule: NonNullable<CourseProgress['quizScoresByModule']> = {};

  for (let i = 0; i < targetModuleIndex && i < modules.length; i++) {
    const mod = modules[i];
    for (const lec of mod.lectures) {
      completedLectureIds.push(lec.id);
    }
    if (mod.quiz && mod.quiz.questions.length > 0) {
      quizScoresByModule[mod.id] = {
        scorePercent: 80,
        passed: true,
        correctCount: 4,
        totalQuestions: mod.quiz.questions.length,
        completedAt: '2026-11-30T06:00:00Z',
      };
    }
  }

  const targetLecId = modules[targetModuleIndex]?.lectures[0]?.id;
  return buildCourseProgress(userId, course.id, {
    completedLectureIds,
    quizScoresByModule,
    lastLectureId: targetLecId,
  });
}

describe('F3 (Client) & F4 — Storage Hydration, Udemy-Style UI & Full Markdown Rendering', () => {
  describe('Tier 1 — F3 (Client): storageService.getProducts() Hydration & Upgrade', () => {
    it('T1-F3-C1: clean-cache storageService.getProducts() seeds prod-course-dwc-ai-vibe-coding with 33 modules', async () => {
      const products = await withMockBrowserEnv({}, () => storageService.getProducts());
      const course = findVibeCodingProduct(products);
      assert.ok(course, 'Expected imported course in clean-cache storageService.getProducts()');
      assert.equal(course.status, 'published');
      assert.equal(course.price, 10000);
      assert.equal(course.courseData?.modules.length, 33);
    });

    it('T1-F3-C2: legacy cache missing prod-course-dwc-ai-vibe-coding hydrates the imported course', async () => {
      const legacyCatalog = SEED_PRODUCTS.filter((p) => p.id !== COURSE_ID);
      const products = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: JSON.stringify(legacyCatalog),
          },
        },
        () => storageService.getProducts()
      );

      const course = findVibeCodingProduct(products);
      assert.ok(course, 'Legacy cache must receive missing imported course on hydration');
      assert.equal(course.courseData?.modules.length, 33);
    });

    it('T1-F3-C3: stale cached course upgrades to 33 modules and 5-Q quizzes while preserving learner progress', async () => {
      const seedCourse = getSeedCourse();
      const staleCourse: Product = {
        ...seedCourse,
        status: 'draft',
        price: 5000,
        courseData: {
          totalHours: 2,
          courseFormat: 'text',
          modules: [
            {
              id: INTRO_MODULE_ID,
              title: 'Old Intro',
              lectures: [
                {
                  id: `${INTRO_MODULE_ID}-l1`,
                  title: 'Old Intro Lecture',
                  durationMinutes: 5,
                  isPreview: true,
                  summary: 'Old',
                  keyTakeaways: [],
                  textContent: '# Old Intro',
                },
              ],
            },
            {
              id: 'dwc-vibe-01',
              title: 'Old Module 01',
              lectures: [
                {
                  id: 'dwc-vibe-01-l1',
                  title: 'Old Module 01 Lecture',
                  durationMinutes: 10,
                  isPreview: false,
                  summary: 'Old',
                  keyTakeaways: [],
                  textContent: '# Old Module 01',
                },
              ],
              quiz: {
                id: 'dwc-vibe-01-q',
                title: 'Old Quiz',
                passingScore: 60,
                questions: [
                  {
                    id: 'old-q1',
                    prompt: 'Old Q',
                    options: ['A', 'B', 'C'],
                    correctIndex: 0,
                    explanation: 'Old',
                  },
                ],
              },
            },
          ],
        },
      };

      const existingProgress = buildCourseProgress('user-student-1', COURSE_ID, {
        completedLectureIds: [
          seedCourse.courseData?.modules[0]?.lectures[0]?.id || `${INTRO_MODULE_ID}-l1`,
        ],
        quizScoresByModule: {
          'dwc-vibe-01': {
            scorePercent: 80,
            passed: true,
            correctCount: 4,
            totalQuestions: 5,
            completedAt: '2026-11-29T12:00:00Z',
          },
        },
        lastLectureId: 'dwc-vibe-01-l1',
      });

      const { products, progressList } = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: JSON.stringify([staleCourse]),
            cm_db_progress_v2: JSON.stringify([existingProgress]),
          },
        },
        () => ({
          products: storageService.getProducts(),
          progressList: storageService.getProgressList(),
        })
      );

      const upgraded = findVibeCodingProduct(products);
      assert.ok(upgraded);
      assert.equal(upgraded.courseData?.modules.length, 33);
      assert.equal(upgraded.courseData?.modules[1]?.quiz?.questions.length, 5);
      assert.equal(upgraded.status, 'published');

      const savedProgress = progressList.find(
        (pr) => pr.userId === 'user-student-1' && pr.productId === COURSE_ID
      );
      assert.ok(savedProgress, 'Existing learner progress must be preserved across upgrade');
      assert.equal(savedProgress.completedLectureIds.length, 1);
      assert.equal(savedProgress.quizScoresByModule?.['dwc-vibe-01']?.passed, true);
    });
  });

  describe('Tier 2 — F3 (Client): Tombstones, Corrupted Cache & Ungraded Metadata Upgrade', () => {
    it('T2-F3-C1: storageService.getProducts() respects DELETED_CONTENT_IDS tombstone', async () => {
      const products = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: JSON.stringify([]),
            cm_db_deleted_content_ids_v1: JSON.stringify([COURSE_ID]),
          },
        },
        () => storageService.getProducts()
      );

      assert.equal(
        findVibeCodingProduct(products),
        undefined,
        'Deleted product ID must remain omitted when tombstoned'
      );
    });

    it('T2-F3-C2: corrupted non-array cm_db_products_ngn_v1 is handled safely without throwing', async () => {
      const products = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: '{"corrupt": true}',
          },
        },
        () => storageService.getProducts()
      );

      assert.ok(Array.isArray(products));
    });

    it('T2-F3-C3: stale cached course lacking isUngraded or sectionTitle upgrades to full metadata', async () => {
      const seedCourse = getSeedCourse();
      // Simulate an older 33-module cache snapshot created before sectionTitle / isUngraded existed
      const legacyModules = (seedCourse.courseData?.modules ?? []).map((m) => {
        const clone = { ...m } as Record<string, unknown>;
        delete clone.isUngraded;
        delete clone.sectionTitle;
        return clone;
      });
      const legacyCourse = {
        ...seedCourse,
        courseData: {
          ...seedCourse.courseData!,
          modules: legacyModules,
        },
      };

      const products = await withMockBrowserEnv(
        {
          initialStorage: {
            cm_db_products_ngn_v1: JSON.stringify([legacyCourse]),
          },
        },
        () => storageService.getProducts()
      );

      const upgraded = findVibeCodingProduct(products);
      assert.ok(upgraded);
      const mods = (upgraded.courseData?.modules ?? []) as ImportedCourseModule[];
      assert.equal(mods.length, 33);
      assert.equal(mods[0]?.isUngraded, true, 'Intro module must gain isUngraded: true on upgrade');
      assert.equal(mods[32]?.isUngraded, true, 'Capstone module must gain isUngraded: true on upgrade');
      assert.ok(
        typeof mods[1]?.sectionTitle === 'string' && mods[1].sectionTitle.length > 0,
        'Upgraded modules must retain sectionTitle metadata'
      );
    });
  });

  describe('Tier 1 — F4: Udemy-Style Course Display & Full Markdown Rendering (SSR)', () => {
    it('T1-F4-1: ProductDetailPage renders Udemy-style collapsible accordion, section counts, reading/quiz indicators, and no HD video claim', async () => {
      const html = await renderPageHtml(
        React.createElement(ProductDetailPage, { slug: COURSE_SLUG }),
        { pathname: `/product/${COURSE_SLUG}` }
      );

      assert.ok(html.includes(COURSE_TITLE), 'Page must display course title');
      assert.match(html, /10,000/, 'Page must display NGN 10,000 price');
      assert.match(html, /aria-expanded=/, 'Curriculum accordion must expose collapsible aria-expanded controls');
      assert.match(html, /33\s+(lessons?|lectures?|modules?)/i, 'Curriculum header must summarize 33 lessons/modules');
      assert.match(html, /31\s+(graded\s+)?quizzes/i, 'Curriculum header must show 31 quizzes');
      assert.match(html, /reading|text-based/i, 'Text course must show reading/text indicators');
      assert.equal(
        /on-demand\s+hd\s+video/i.test(html),
        false,
        'Text-based course must NOT display "on-demand HD video"'
      );
    });

    it('T1-F4-2: CoursePlayerPage renders Intro Markdown as HTML (H1, H2, 15-row GFM table, fenced JS code, links)', async () => {
      const course = getSeedCourse();
      const learnerId = 'user-e2e-learner-1';
      const order = buildCompletedOrder('ord-e2e-intro', learnerId, course);
      const progress = buildPriorCompletedProgress(course, learnerId, 0);

      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Adaeze Okafor',
                email: 'adaeze@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.equal(html.includes('Enrollment Required'), false, 'Enrolled learner must bypass gate');
      assert.match(html, /<h1[^>]*>[\s\S]*AI Literacy, Vibe Coding and Web Application Development/i);
      assert.match(html, /<h2[^>]*>[\s\S]*Account and tool preparation/i);
      assert.match(html, /<table[\s\S]*<th[\s\S]*Tool[\s\S]*<td[\s\S]*Google AI Studio/i);
      assert.match(html, /<pre[\s\S]*<code[\s\S]*for \(const item of items\)/i);
      assert.match(html, /<a[^>]+href="https:\/\/chatgpt\.com\/"/i);
      assert.match(html, /<a[^>]+href="https:\/\/aistudio\.google\.com\/"/i);
      assert.equal(html.includes('```js'), false, 'Raw fenced code markers must not leak in HTML');
    });

    it('T1-F4-3: CoursePlayerPage renders Module 02B Markdown (H3, blockquote, bash/js/text code blocks, iteration table)', async () => {
      const course = getSeedCourse();
      const learnerId = 'user-e2e-learner-02b';
      const order = buildCompletedOrder('ord-e2e-02b', learnerId, course);
      const progress = buildPriorCompletedProgress(course, learnerId, 3); // index 3 = 02B

      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Tunde Bakare',
                email: 'tunde@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.match(html, /<h3[^>]*>[\s\S]*Copy-ready diagnostic prompt/i);
      assert.match(html, /<blockquote[^>]*>[\s\S]*Act as a senior JavaScript developer/i);
      assert.match(html, /<pre[\s\S]*<code[\s\S]*node --test checkout\.test\.mjs/i);
      assert.match(html, /<pre[\s\S]*<code[\s\S]*const shipping = physical \? 100000 : 0;/i);
      assert.match(html, /<table[\s\S]*Iteration[\s\S]*PASS for supplied fixture only/i);
      assert.equal(html.includes('```bash'), false);
    });

    it('T1-F4-4: CoursePlayerPage renders Module 01 ordered walkthrough, prompt, knowledge check, <hr>, and bare https:// autolinks', async () => {
      const course = getSeedCourse();
      const learnerId = 'user-e2e-learner-01';
      const order = buildCompletedOrder('ord-e2e-01', learnerId, course);
      const progress = buildPriorCompletedProgress(course, learnerId, 1); // index 1 = Module 01

      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Chidi Eze',
                email: 'chidi@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.match(html, /<ol[^>]*>[\s\S]*dwc-demo-store/i);
      assert.match(html, /Act as a senior web application instructor/i);
      assert.match(html, /Which tool is the primary application builder in this course\?/i);
      assert.match(html, /<a[^>]+href="https:\/\/chatgpt\.com\/"/i);
      assert.match(html, /<a[^>]+href="https:\/\/supabase\.com\/"/i);
      assert.match(html, /<hr\b[^>]*>/i);
    });

    it('T1-F4-5: CoursePlayerPage renders Capstone links, bare autolink, and gated 23-file ZIP download UI', async () => {
      const course = getSeedCourse();
      const learnerId = 'user-e2e-learner-cap';
      const order = buildCompletedOrder('ord-e2e-cap', learnerId, course);
      const progress = buildPriorCompletedProgress(course, learnerId, 32); // index 32 = capstone

      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Ngozi Nwosu',
                email: 'ngozi@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.match(html, /Capstone assessment and references/i);
      assert.match(
        html,
        /<a[^>]+href="https:\/\/ai\.google\.dev\/gemini-api\/docs\/aistudio-build-mode"/i
      );
      assert.match(
        html,
        /<a[^>]+href="https:\/\/digitalwealthcreators\.org\.ng"/i
      );
      assert.match(
        html,
        /(23\s*(learner\s*)?(resource|lab)\s*files|ai-literacy-vibe-coding-resources\.zip|Download.*Resource\s*Pack|Download.*Lab\s*Resources)/i
      );
    });
  });

  describe('Tier 2 — F4: XSS Sanitization, Unenrolled Gating, Unknown Slug, Responsive Layout & Preview Bounds', () => {
    it('T2-F4-1: Markdown renderer strips XSS payloads (<script>, onerror=, javascript: links)', async () => {
      const seedCourse = getSeedCourse();
      const xssCourseId = 'prod-course-xss-check';
      const xssCourse: Product = {
        ...seedCourse,
        id: xssCourseId,
        slug: 'xss-sanitization-check',
        courseData: {
          ...seedCourse.courseData!,
          modules: seedCourse.courseData!.modules.map((mod, idx) =>
            idx === 0
              ? {
                  ...mod,
                  lectures: [
                    {
                      ...mod.lectures[0],
                      textContent: [
                        '# Safe Heading',
                        '',
                        '<script>alert("xss")</script>',
                        '',
                        '<img src="x" onerror="alert(1)" />',
                        '',
                        '[Malicious Link](javascript:alert(1))',
                        '',
                        '[Safe Link](https://digitalwealthcreators.org.ng)',
                      ].join('\n'),
                    },
                  ],
                }
              : mod
          ),
        },
      };

      const learnerId = 'user-admin-1';
      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: xssCourseId }),
        {
          pathname: `/learn/${xssCourseId}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_products_ngn_v1: JSON.stringify([xssCourse]),
          },
        }
      );

      assert.match(html, /<h1[^>]*>[\s\S]*Safe Heading/i);
      assert.match(html, /<a[^>]+href="https:\/\/digitalwealthcreators\.org\.ng"/i);
      assert.equal(/<script\b/i.test(html), false, 'Rendered HTML must never contain <script> tags');
      assert.equal(/onerror\s*=/i.test(html), false, 'Rendered HTML must never contain onerror= attributes');
      assert.equal(/href\s*=\s*["']javascript:/i.test(html), false, 'Rendered HTML must never contain javascript: hrefs');
    });

    it('T2-F4-2: unenrolled learner renders Enrollment Required gate with zero leaked Markdown body', async () => {
      const html = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: 'user-unenrolled-stranger',
            cm_db_users_v2: JSON.stringify([
              {
                id: 'user-unenrolled-stranger',
                name: 'Stranger',
                email: 'stranger@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([]),
          },
        }
      );

      assert.ok(html.includes('Enrollment Required'));
      assert.equal(html.includes('for (const item of items)'), false);
      assert.equal(html.includes('Copy-ready diagnostic prompt'), false);
    });

    it('T2-F4-3: unknown slug on ProductDetailPage renders Product not found cleanly', async () => {
      const html = await renderPageHtml(
        React.createElement(ProductDetailPage, { slug: 'does-not-exist-slug-999' }),
        { pathname: '/product/does-not-exist-slug-999' }
      );

      assert.ok(html.includes('Product not found'));
    });

    it('T2-F4-4: ProductDetailPage and CoursePlayerPage include responsive desktop/mobile and overflow-x-auto layout classes', async () => {
      const course = getSeedCourse();
      const learnerId = 'user-e2e-responsive';
      const order = buildCompletedOrder('ord-e2e-resp', learnerId, course);
      const progress = buildPriorCompletedProgress(course, learnerId, 0);

      const detailHtml = await renderPageHtml(
        React.createElement(ProductDetailPage, { slug: COURSE_SLUG }),
        { pathname: `/product/${COURSE_SLUG}` }
      );
      const playerHtml = await renderPageHtml(
        React.createElement(CoursePlayerPage, { productId: COURSE_ID }),
        {
          pathname: `/learn/${COURSE_ID}`,
          initialStorage: {
            cm_session_user_id_v1: learnerId,
            cm_db_users_v2: JSON.stringify([
              {
                id: learnerId,
                name: 'Responsive Tester',
                email: 'resp@example.test',
                password: 'pass',
                role: 'customer',
                joinedAt: '2026-11-01T00:00:00Z',
              },
            ]),
            cm_db_orders_ngn_v1: JSON.stringify([order]),
            cm_db_progress_v2: JSON.stringify([progress]),
          },
        }
      );

      assert.match(detailHtml, /lg:flex-row|lg:grid-cols-/);
      assert.match(playerHtml, /lg:flex-row|lg:grid-cols-/);
      assert.match(playerHtml, /overflow-x-auto/);
      assert.match(playerHtml, /sm:/);
    });

    it('T2-F4-5: restricts isPreview: true strictly to course introduction and Module 01', () => {
      const course = getSeedCourse();
      const modules = course.courseData?.modules ?? [];
      assert.equal(modules.length, 33);

      assert.equal(modules[0].lectures[0]?.isPreview, true, 'Intro lecture must allow free preview');
      assert.equal(modules[1].lectures[0]?.isPreview, true, 'Module 01 lecture must allow free preview');

      for (let i = 2; i < modules.length; i++) {
        for (const lec of modules[i].lectures) {
          assert.equal(
            lec.isPreview,
            false,
            `Module ${modules[i].id} lecture ${lec.id} must NOT be marked free preview`
          );
        }
      }
    });
  });
});
