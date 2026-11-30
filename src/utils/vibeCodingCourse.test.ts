import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VIBE_CODING_COURSE_MODULES,
  VIBE_CODING_COURSE_PRODUCT,
  VIBE_CODING_PRODUCT_ID,
  VIBE_CODING_PRODUCT_SLUG,
} from '../data/vibeCodingCourse.ts';
import { ensureFullCourseCurriculum } from '../data/fullCourseCurricula.ts';
import { SEED_PRODUCTS } from '../data/seedData.ts';
import { storageService } from '../services/storageService.ts';
import { parseCsvRfc4180 } from '../../scripts/buildVibeCodingCourse.ts';
import {
  CERTIFICATE_PASS_MARK,
  canIssueCourseCertificate,
  gradeModuleQuiz,
  isLectureUnlocked,
  isModuleCompleted,
  isModuleQuizUnlocked,
  isModuleUnlocked,
  isUnlockedByMembership,
  shuffleQuestionOptionIndices,
  validateCourseCurriculum,
} from './commerce.ts';
import type { CourseModule, CourseProgress, Product, UserMembership } from '../types/marketplace.ts';

describe('M1: AI Literacy, Vibe Coding & Web Application Development Course', () => {
  test('Product metadata, pricing, cover, avatar, and membership entitlement follow platform contracts', () => {
    const seeded = SEED_PRODUCTS.find((p) => p.id === VIBE_CODING_PRODUCT_ID);
    assert.ok(seeded, 'VIBE_CODING_COURSE_PRODUCT must be registered in SEED_PRODUCTS');
    assert.equal(seeded.slug, VIBE_CODING_PRODUCT_SLUG);
    assert.equal(seeded.title, 'AI Literacy, Vibe Coding and Web Application Development');
    assert.equal(seeded.subtitle, 'A Practical & Comprehensive Approach');
    assert.equal(seeded.type, 'course');
    assert.equal(seeded.category, 'Vibe Coding');
    assert.equal(seeded.price, 10000);
    assert.equal(seeded.originalPrice, 25000);
    assert.equal(seeded.status, 'published');
    assert.equal(seeded.isPublished, true);
    assert.equal(seeded.isPremium, true);
    assert.equal(seeded.includedInMembershipTier, 'paid');
    assert.equal(seeded.downloadLimit, 3);
    assert.equal(seeded.instructorAvatar, '/images/avatars/babatunde-adeyemi.jpg');
    assert.ok(seeded.thumbnail.startsWith('data:image/svg+xml;utf8,'));
    assert.equal(seeded.courseData?.courseFormat, 'text');
    assert.equal(seeded.courseData?.modules.length, 33);

    // Ensure paid membership cannot bypass checkout for free on this premium course
    const paidMembership: UserMembership = {
      id: 'mem-paid-1',
      userId: 'user-paid-1',
      planId: 'paid',
      billingCycle: 'monthly',
      status: 'active',
      startedAt: '2026-01-01T00:00:00Z',
      renewsAt: '2027-01-01T00:00:00Z',
    };
    assert.equal(isUnlockedByMembership(seeded, paidMembership), false);

    // ensureFullCourseCurriculum must preserve the 33-module text course without overwriting
    const preserved = ensureFullCourseCurriculum(VIBE_CODING_COURSE_PRODUCT);
    assert.equal(preserved.courseData?.modules.length, 33);
    assert.equal(preserved.courseData?.courseFormat, 'text');
    assert.equal(preserved.status, 'published');
  });

  test('Curriculum has exact 33-module sequence (ungraded intro + 31 assessed incl. 02B + ungraded capstone)', () => {
    assert.equal(VIBE_CODING_COURSE_MODULES.length, 33);

    const intro = VIBE_CODING_COURSE_MODULES[0];
    assert.equal(intro.id, 'dwc-vibe-intro');
    assert.equal(intro.isUngraded, true);
    assert.equal(intro.sectionTitle, 'Course Orientation');
    assert.equal(intro.quiz, undefined);
    assert.equal(intro.lectures.length, 1);
    assert.equal(intro.lectures[0].lectureType, 'text');
    assert.equal(intro.lectures[0].isPreview, true);
    assert.ok(intro.lectures[0].textContent?.includes('₦2,000'));
    assert.ok(intro.lectures[0].textContent?.includes('→'));

    const expectedNumbers = [
      '01', '02', '02B', '03', '04', '05', '06', '07', '08', '09', '10',
      '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21',
      '22', '23', '24', '25', '26', '27', '28', '29', '30',
    ];
    const assessed = VIBE_CODING_COURSE_MODULES.slice(1, 32);
    assert.equal(assessed.length, 31);
    assessed.forEach((mod, idx) => {
      const num = expectedNumbers[idx];
      const expectedId = `dwc-vibe-${num.toLowerCase()}`;
      assert.equal(mod.id, expectedId);
      assert.equal(mod.moduleNumber, num);
      assert.equal(mod.isUngraded, false);
      assert.ok(mod.sectionTitle && mod.sectionTitle.startsWith('Part '));
      assert.equal(mod.lectures.length, 1);
      assert.equal(mod.lectures[0].lectureType, 'text');
      assert.equal(mod.lectures[0].isPreview, num === '01');
      assert.ok((mod.lectures[0].textContent?.length ?? 0) >= 2000);
    });

    const capstone = VIBE_CODING_COURSE_MODULES[32];
    assert.equal(capstone.id, 'dwc-vibe-capstone');
    assert.equal(capstone.isUngraded, true);
    assert.equal(capstone.sectionTitle, 'Capstone & Official References');
    assert.equal(capstone.quiz, undefined);
    assert.equal(capstone.lectures.length, 1);
    assert.equal(capstone.lectures[0].lectureType, 'text');
    assert.ok(capstone.lectures[0].textContent?.includes('practice_store.html'));
  });

  test('All 31 assessed modules have 5 grounded quiz questions (155 total), 80% passmark, and valid bounds', () => {
    const assessed = VIBE_CODING_COURSE_MODULES.filter((m) => !m.isUngraded);
    assert.equal(assessed.length, 31);

    let totalQuestions = 0;
    for (const mod of assessed) {
      assert.ok(mod.quiz, `${mod.id} must have a quiz`);
      assert.equal(mod.quiz.passingScore, CERTIFICATE_PASS_MARK);
      assert.equal(mod.quiz.questions.length, 5, `${mod.id} must have 5 questions`);

      const prompts = new Set<string>();
      mod.quiz.questions.forEach((q, qIdx) => {
        totalQuestions++;
        assert.ok(q.prompt.trim().length > 0, `${q.id} prompt must be non-empty`);
        assert.ok(!prompts.has(q.prompt), `${mod.id} has duplicate prompt: ${q.prompt}`);
        prompts.add(q.prompt);

        if (qIdx === 0) {
          assert.equal(q.options.length, 3, `${q.id} (CSV Q1) must preserve 3 options`);
        } else {
          assert.equal(q.options.length, 4, `${q.id} (Q2-Q5) must have 4 options`);
        }
        assert.equal(new Set(q.options).size, q.options.length, `${q.id} options must be unique`);
        assert.ok(
          q.correctIndex >= 0 && q.correctIndex < q.options.length,
          `${q.id} correctIndex out of bounds`
        );
        assert.ok(q.explanation.trim().length >= 20, `${q.id} must have a grounded explanation`);
      });
    }
    assert.equal(totalQuestions, 155);
  });

  test('RFC-4180 CSV parser handles quoted commas and matches source files verbatim when import dir exists', () => {
    const sampleCsv =
      'Module,Question,A,B,C,Correct option\r\n' +
      '07,What is the mixed cart total for one of each product?,"NGN 7,000","NGN 6,000","NGN 8,000",C\r\n';
    const parsed = parseCsvRfc4180(sampleCsv);
    assert.equal(parsed[1].length, 6);
    assert.deepEqual(parsed[1], [
      '07',
      'What is the mixed cart total for one of each product?',
      'NGN 7,000',
      'NGN 6,000',
      'NGN 8,000',
      'C',
    ]);

    const importDir = path.join(process.cwd(), 'DWC Temporary Course', 'course-import');
    if (fs.existsSync(path.join(importDir, 'course-manifest.json'))) {
      const manifest = JSON.parse(fs.readFileSync(path.join(importDir, 'course-manifest.json'), 'utf8'));
      const introRaw = fs.readFileSync(path.join(importDir, manifest.introduction_file), 'utf8');
      const capstoneRaw = fs.readFileSync(path.join(importDir, manifest.capstone_file), 'utf8');
      assert.equal(VIBE_CODING_COURSE_MODULES[0].lectures[0].textContent, introRaw);
      assert.equal(VIBE_CODING_COURSE_MODULES[32].lectures[0].textContent, capstoneRaw);

      const csvRows = parseCsvRfc4180(
        fs.readFileSync(path.join(importDir, manifest.assessment_file), 'utf8')
      ).slice(1);
      const letterToIdx: Record<string, number> = { A: 0, B: 1, C: 2 };

      manifest.modules.forEach((m: { key: string; number: string; content_file: string }, idx: number) => {
        const mod = VIBE_CODING_COURSE_MODULES[idx + 1];
        assert.equal(mod.id, m.key);
        const mdRaw = fs.readFileSync(path.join(importDir, m.content_file), 'utf8');
        assert.equal(mod.lectures[0].textContent, mdRaw, `Verbatim mismatch in ${m.content_file}`);

        const csvRow = csvRows.find((r) => r[0] === m.number);
        assert.ok(csvRow, `Missing CSV row for ${m.number}`);
        const q1 = mod.quiz!.questions[0];
        assert.equal(q1.prompt, csvRow[1]);
        assert.deepEqual(q1.options, [csvRow[2], csvRow[3], csvRow[4]]);
        assert.equal(q1.correctIndex, letterToIdx[csvRow[5].trim()]);
      });
    }
  });

  test('validateCourseCurriculum accepts 33-module text+ungraded course while still rejecting incomplete stub courses', () => {
    const validResult = validateCourseCurriculum(VIBE_CODING_COURSE_MODULES);
    assert.equal(validResult.valid, true, validResult.errors.join('; '));
    assert.equal(validResult.errors.length, 0);

    // Preserve admin builder safeguard: 7 modules with 1 non-text stub lecture must still fail
    const stubModules: CourseModule[] = Array.from({ length: 7 }, (_, i) => ({
      id: `stub-${i}`,
      title: `Stub ${i + 1}`,
      lectures: [
        {
          id: `stub-l-${i}`,
          title: 'Stub Lecture',
          durationMinutes: 5,
          isPreview: i === 0,
          summary: '',
          keyTakeaways: [],
        },
      ],
      quiz: {
        id: `stub-q-${i}`,
        title: 'Stub Quiz',
        passingScore: 80,
        questions: Array.from({ length: 5 }, (_, qi) => ({
          id: `sq-${i}-${qi}`,
          prompt: `Q${qi}`,
          options: ['A', 'B', 'C', 'D'],
          correctIndex: 0,
          explanation: 'Test',
        })),
      },
    }));
    const stubValidation = validateCourseCurriculum(stubModules);
    assert.equal(stubValidation.valid, false);
    assert.ok(stubValidation.errors.some((e) => e.includes('at least 2 full lessons')));
  });

  test('Sequential locking gates on the 31 quizzes (80% = 4/5) without blocking on ungraded intro or capstone', () => {
    const mods = VIBE_CODING_COURSE_MODULES;

    // Intro (0) and Module 01 (1) are BOTH unlocked at start (intro is ungraded so it does not block Module 01)
    assert.equal(isModuleUnlocked(mods, 0, []), true);
    assert.equal(isModuleUnlocked(mods, 1, []), true);
    assert.equal(isLectureUnlocked(mods, 'lec-dwc-vibe-intro', []), true);
    assert.equal(isLectureUnlocked(mods, 'lec-dwc-vibe-01', []), true);
    assert.equal(isModuleQuizUnlocked(mods, 0, ['lec-dwc-vibe-intro']), false);
    assert.equal(isModuleQuizUnlocked(mods, 1, []), false);

    // Module 02 (idx 2) stays locked until Module 01 lecture is done AND quiz passes >= 80%
    assert.equal(isModuleUnlocked(mods, 2, ['lec-dwc-vibe-01']), false);
    assert.equal(isModuleQuizUnlocked(mods, 1, ['lec-dwc-vibe-01']), true);

    const m1Questions = mods[1].quiz!.questions;
    const failAnswers: Record<string, number> = {};
    m1Questions.forEach((q, i) => {
      failAnswers[q.id] = i < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
    });
    const failResult = gradeModuleQuiz(m1Questions, failAnswers, 80);
    assert.equal(failResult.correctCount, 3);
    assert.equal(failResult.scorePercent, 60);
    assert.equal(failResult.passed, false);
    assert.equal(isModuleUnlocked(mods, 2, ['lec-dwc-vibe-01'], { 'dwc-vibe-01': failResult }), false);

    const passAnswers: Record<string, number> = {};
    m1Questions.forEach((q, i) => {
      passAnswers[q.id] = i < 4 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
    });
    const passResult = gradeModuleQuiz(m1Questions, passAnswers, 80);
    assert.equal(passResult.correctCount, 4);
    assert.equal(passResult.scorePercent, 80);
    assert.equal(passResult.passed, true);
    assert.equal(isModuleUnlocked(mods, 2, ['lec-dwc-vibe-01'], { 'dwc-vibe-01': passResult }), true);
    assert.equal(isLectureUnlocked(mods, 'lec-dwc-vibe-02', ['lec-dwc-vibe-01'], { 'dwc-vibe-01': passResult }), true);

    // Option permutation works for both 3-option CSV Q1 and 4-option Q2-Q5
    const perm3 = shuffleQuestionOptionIndices(3);
    assert.deepEqual([...perm3].sort((a, b) => a - b), [0, 1, 2]);
    const perm4 = shuffleQuestionOptionIndices(4);
    assert.deepEqual([...perm4].sort((a, b) => a - b), [0, 1, 2, 3]);

    // Certificate requires all 33 lectures completed and all 31 assessed quizzes passed (never blocked by ungraded intro/capstone quiz)
    const allLectureIds = mods.flatMap((m) => m.lectures.map((l) => l.id));
    const allPassedScores: Record<string, { scorePercent: number; passed: boolean }> = {};
    for (const m of mods) {
      if (!m.isUngraded) {
        allPassedScores[m.id] = { scorePercent: 80, passed: true };
      }
    }
    assert.equal(isModuleCompleted(mods[0], ['lec-dwc-vibe-intro']), true);
    assert.equal(isModuleCompleted(mods[32], ['lec-dwc-vibe-capstone']), true);
    assert.equal(
      canIssueCourseCertificate(VIBE_CODING_COURSE_PRODUCT, allLectureIds, allPassedScores).eligible,
      true
    );

    // Missing one assessed quiz blocks certificate
    const missingOneScore = { ...allPassedScores };
    delete missingOneScore['dwc-vibe-30'];
    const certBlocked = canIssueCourseCertificate(VIBE_CODING_COURSE_PRODUCT, allLectureIds, missingOneScore);
    assert.equal(certBlocked.eligible, false);
    assert.deepEqual(certBlocked.unpassedQuizModules, [mods[31].title]);
  });

  test('storageService.getProducts upgrades stale cached prod-course-dwc-ai-vibe-coding without corrupting other products or CourseProgress', () => {
    const store = new Map<string, string>();
    const mockLocalStorage = {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    };

    const originalWindow = (globalThis as any).window;
    const originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).window = { localStorage: mockLocalStorage };
    (globalThis as any).localStorage = mockLocalStorage;

    try {
      const otherProduct: Product = {
        ...SEED_PRODUCTS.find((p) => p.id === 'prod-course-ai-agency')!,
        title: 'Custom Preserved Agency Course Title',
      };
      const staleVibeCourse: Product = {
        ...VIBE_CODING_COURSE_PRODUCT,
        status: 'draft',
        price: 0,
        isPremium: false,
        thumbnail: 'https://stale.example.com/old.jpg',
        instructorAvatar: '/images/avatars/avatar_instructor_elena.jpg',
        courseData: {
          totalHours: 1,
          courseFormat: 'video',
          modules: VIBE_CODING_COURSE_MODULES.slice(1, 8).map((m) => ({
            ...m,
            quiz: m.quiz
              ? { ...m.quiz, passingScore: 60, questions: m.quiz.questions.slice(0, 1) }
              : undefined,
          })),
        },
      };
      const savedProgress: CourseProgress[] = [
        {
          userId: 'user-learner-1',
          productId: VIBE_CODING_PRODUCT_ID,
          completedLectureIds: ['lec-dwc-vibe-01'],
          quizScoresByModule: {
            'dwc-vibe-01': {
              scorePercent: 100,
              passed: true,
              correctCount: 5,
              totalQuestions: 5,
              completedAt: '2026-11-30T00:00:00Z',
            },
          },
          notesByLecture: { 'lec-dwc-vibe-01': 'Reviewed tool setup.' },
          questions: [],
          updatedAt: '2026-11-30T00:00:00Z',
        },
      ];

      store.set('cm_db_products_ngn_v1', JSON.stringify([staleVibeCourse, otherProduct]));
      store.set('cm_db_progress_v2', JSON.stringify(savedProgress));

      const hydrated = storageService.getProducts();
      const upgradedVibe = hydrated.find((p) => p.id === VIBE_CODING_PRODUCT_ID);
      const preservedOther = hydrated.find((p) => p.id === 'prod-course-ai-agency');

      assert.ok(upgradedVibe);
      assert.equal(upgradedVibe.status, 'published');
      assert.equal(upgradedVibe.price, 10000);
      assert.equal(upgradedVibe.isPremium, true);
      assert.equal(upgradedVibe.includedInMembershipTier, 'paid');
      assert.equal(upgradedVibe.thumbnail, VIBE_CODING_COURSE_PRODUCT.thumbnail);
      assert.equal(upgradedVibe.instructorAvatar, '/images/avatars/babatunde-adeyemi.jpg');
      assert.equal(upgradedVibe.courseData?.courseFormat, 'text');
      assert.equal(upgradedVibe.courseData?.modules.length, 33);
      assert.equal(upgradedVibe.courseData?.modules[0].id, 'dwc-vibe-intro');
      assert.equal(upgradedVibe.courseData?.modules[0].isUngraded, true);
      assert.equal(upgradedVibe.courseData?.modules[1].id, 'dwc-vibe-01');
      assert.equal(upgradedVibe.courseData?.modules[1].quiz?.questions.length, 5);
      assert.equal(upgradedVibe.courseData?.modules[32].id, 'dwc-vibe-capstone');
      assert.equal(upgradedVibe.courseData?.modules[32].isUngraded, true);

      assert.equal(preservedOther?.title, 'Custom Preserved Agency Course Title');

      const progressAfter = storageService.getProgressList();
      assert.equal(progressAfter.length, 1);
      assert.deepEqual(progressAfter[0].completedLectureIds, ['lec-dwc-vibe-01']);
      assert.equal(progressAfter[0].quizScoresByModule?.['dwc-vibe-01']?.passed, true);
      assert.equal(progressAfter[0].notesByLecture['lec-dwc-vibe-01'], 'Reviewed tool setup.');

      // Also test missing course in legacy cache gets hydrated cleanly
      store.set('cm_db_products_ngn_v1', JSON.stringify([otherProduct]));
      const hydratedMissing = storageService.getProducts();
      const addedVibe = hydratedMissing.find((p) => p.id === VIBE_CODING_PRODUCT_ID);
      assert.ok(addedVibe);
      assert.equal(addedVibe.courseData?.modules.length, 33);
      assert.equal(addedVibe.price, 10000);
      assert.equal(addedVibe.status, 'published');
    } finally {
      (globalThis as any).window = originalWindow;
      (globalThis as any).localStorage = originalLocalStorage;
    }
  });
});
