import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_PRODUCTS } from '../../src/data/seedData.ts';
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
} from '../../src/utils/commerce.ts';
import {
  CAPSTONE_MODULE_ID,
  COURSE_ID,
  COURSE_PRICE,
  COURSE_SLUG,
  COURSE_SUBTITLE,
  COURSE_TITLE,
  INTRO_MODULE_ID,
  WORKSPACE_ROOT,
  findVibeCodingProduct,
  loadAssessmentCsv,
  loadCourseManifest,
  loadCourseMarkdownFile,
  type ImportedCourseModule,
} from './helpers/e2eHarness.ts';

function normalizeMarkdown(md: string): string {
  return md.replace(/\r\n/g, '\n').trim();
}

function getImportedCourseOrFail() {
  const course = findVibeCodingProduct(SEED_PRODUCTS);
  assert.ok(
    course,
    `Expected SEED_PRODUCTS to include '${COURSE_ID}' (${COURSE_SLUG}).`
  );
  assert.ok(course.courseData, 'Course must define courseData.');
  return course;
}

describe('F1 & F2 — Course Import, Identity, 33-Lesson Structure, 5-Q Quizzes & Sequential Locking', () => {
  describe('Tier 1 — F1: Course Import, Identity, Cover, Avatar & 33-Lesson Structure', () => {
    it('T1-F1-1: publishes prod-course-dwc-ai-vibe-coding at NGN 10,000 with text courseFormat', () => {
      const course = getImportedCourseOrFail();
      assert.equal(course.id, COURSE_ID);
      assert.equal(course.slug, COURSE_SLUG);
      assert.equal(course.title, COURSE_TITLE);
      assert.equal(course.subtitle, COURSE_SUBTITLE);
      assert.equal(course.type, 'course');
      assert.equal(course.status, 'published');
      assert.equal(course.price, COURSE_PRICE);
      assert.equal(course.courseData?.courseFormat, 'text');
      assert.ok(
        course.formatLabel && course.formatLabel.trim().length > 0,
        'Course must define a descriptive formatLabel.'
      );
    });

    it('T1-F1-2: uses a bespoke SVG cover data URI and an African instructor avatar on disk', () => {
      const course = getImportedCourseOrFail();
      assert.ok(
        course.thumbnail.startsWith('data:image/svg+xml'),
        `Expected bespoke SVG data URI cover, got: ${course.thumbnail.slice(0, 60)}`
      );
      assert.match(
        course.instructorAvatar,
        /^\/images\/avatars\/.+\.(jpg|jpeg|png|webp|svg)$/i,
        `Expected local African instructor avatar under /images/avatars/, got: ${course.instructorAvatar}`
      );
      const avatarDiskPath = path.join(
        WORKSPACE_ROOT,
        'public',
        course.instructorAvatar.replace(/^\//, '')
      );
      assert.ok(
        fs.existsSync(avatarDiskPath),
        `Instructor avatar asset missing on disk: ${avatarDiskPath}`
      );
    });

    it('T1-F1-3: imports 33 lessons in exact order (ungraded intro, 31 numbered modules 01..30 incl 02B, ungraded capstone)', () => {
      const course = getImportedCourseOrFail();
      const manifest = loadCourseManifest();
      const modules = (course.courseData?.modules ?? []) as ImportedCourseModule[];

      assert.equal(modules.length, 33, `Expected 33 modules (intro + 31 + capstone), got ${modules.length}`);

      const intro = modules[0];
      assert.equal(intro.id, INTRO_MODULE_ID);
      assert.equal(intro.isUngraded, true, 'Intro module must be marked isUngraded: true');
      assert.equal(intro.quiz, undefined, 'Intro module must not have a quiz');

      const capstone = modules[32];
      assert.equal(capstone.id, CAPSTONE_MODULE_ID);
      assert.equal(capstone.isUngraded, true, 'Capstone module must be marked isUngraded: true');
      assert.equal(capstone.quiz, undefined, 'Capstone module must not have a quiz');

      manifest.modules.forEach((mEntry, idx) => {
        const mod = modules[idx + 1];
        assert.equal(
          mod.id,
          mEntry.key,
          `Module at index ${idx + 1} must match manifest key ${mEntry.key}`
        );
        assert.notEqual(
          mod.isUngraded,
          true,
          `Numbered module ${mEntry.number} must be assessed (not ungraded)`
        );
      });
    });

    it('T1-F1-4: preserves full Markdown text from all 33 DWC Temporary Course source files', () => {
      const course = getImportedCourseOrFail();
      const manifest = loadCourseManifest();
      const modules = course.courseData?.modules ?? [];
      assert.equal(modules.length, 33);

      const expectedIntro = normalizeMarkdown(loadCourseMarkdownFile(manifest.introduction_file));
      const actualIntro = normalizeMarkdown(modules[0].lectures[0]?.textContent ?? '');
      assert.equal(actualIntro, expectedIntro, 'Course introduction Markdown mismatch');

      manifest.modules.forEach((mEntry, idx) => {
        const mod = modules[idx + 1];
        assert.ok(mod.lectures.length >= 1, `Module ${mEntry.number} must have a reading lecture`);
        assert.equal(mod.lectures[0].lectureType, 'text');
        const expectedMd = normalizeMarkdown(loadCourseMarkdownFile(mEntry.content_file));
        const actualMd = normalizeMarkdown(mod.lectures[0]?.textContent ?? '');
        assert.equal(
          actualMd,
          expectedMd,
          `Full Markdown mismatch for module ${mEntry.number} (${mEntry.content_file})`
        );
      });

      const expectedCapstone = normalizeMarkdown(loadCourseMarkdownFile(manifest.capstone_file));
      const actualCapstone = normalizeMarkdown(modules[32].lectures[0]?.textContent ?? '');
      assert.equal(actualCapstone, expectedCapstone, 'Capstone & references Markdown mismatch');
    });

    it('T1-F1-5: validateCourseCurriculum accepts the 33-module imported course cleanly', () => {
      const course = getImportedCourseOrFail();
      const validation = validateCourseCurriculum(course.courseData!.modules);
      assert.equal(
        validation.valid,
        true,
        `validateCourseCurriculum failed: ${validation.errors.join('; ')}`
      );
      assert.deepEqual(validation.errors, []);
    });
  });

  describe('Tier 1 — F2: Expanded 5-Q Quizzes, Passmark, Shuffling & Sequential Locking', () => {
    it('T1-F2-1: assigns 5 questions (155 total) at >=80% passmark to all 31 assessed modules and 0 quizzes to intro/capstone', () => {
      const course = getImportedCourseOrFail();
      const modules = (course.courseData?.modules ?? []) as ImportedCourseModule[];
      assert.equal(modules.length, 33);

      let totalQuestions = 0;
      for (const mod of modules) {
        if (mod.id === INTRO_MODULE_ID || mod.id === CAPSTONE_MODULE_ID) {
          assert.equal(mod.quiz, undefined);
          assert.equal(mod.isUngraded, true);
        } else {
          assert.ok(mod.quiz, `Assessed module ${mod.id} must have a quiz`);
          assert.equal(
            mod.quiz.questions.length,
            5,
            `Assessed module ${mod.id} must have exactly 5 questions`
          );
          assert.ok(
            mod.quiz.passingScore >= CERTIFICATE_PASS_MARK,
            `Assessed module ${mod.id} passingScore must be >= ${CERTIFICATE_PASS_MARK}`
          );
          totalQuestions += mod.quiz.questions.length;
        }
      }
      assert.equal(totalQuestions, 155);
    });

    it('T1-F2-2: preserves all 31 assessment-import.csv questions and exact correct answer text', () => {
      const course = getImportedCourseOrFail();
      const manifest = loadCourseManifest();
      const csvRows = loadAssessmentCsv();
      assert.equal(csvRows.length, 31);

      const modules = course.courseData?.modules ?? [];
      assert.equal(modules.length, 33);

      csvRows.forEach((row, idx) => {
        const mod = modules[idx + 1];
        const manifestEntry = manifest.modules[idx];
        assert.equal(manifestEntry.number, row.moduleNumber);
        assert.ok(mod.quiz, `Module ${row.moduleNumber} must have a quiz`);

        const matched = mod.quiz.questions.find(
          (q) => q.prompt.trim().toLowerCase() === row.question.trim().toLowerCase()
        );
        assert.ok(
          matched,
          `Module ${row.moduleNumber} quiz is missing CSV question: "${row.question}"`
        );
        assert.equal(
          matched.options[matched.correctIndex]?.trim(),
          row.correctText.trim(),
          `Module ${row.moduleNumber} preserved CSV question has wrong correct answer text`
        );
      });
    });

    it('T1-F2-3: gradeModuleQuiz scores 4/5 as 80% PASS and 5/5 as 100% PASS on imported modules', () => {
      const course = getImportedCourseOrFail();
      const mod01 = course.courseData!.modules[1];
      assert.ok(mod01.quiz && mod01.quiz.questions.length === 5);

      const fourCorrect: Record<string, number> = {};
      const fiveCorrect: Record<string, number> = {};
      mod01.quiz.questions.forEach((q, idx) => {
        fiveCorrect[q.id] = q.correctIndex;
        fourCorrect[q.id] =
          idx < 4 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });

      const pass4 = gradeModuleQuiz(mod01.quiz.questions, fourCorrect, mod01.quiz.passingScore);
      assert.equal(pass4.correctCount, 4);
      assert.equal(pass4.totalQuestions, 5);
      assert.equal(pass4.scorePercent, 80);
      assert.equal(pass4.passed, true);

      const pass5 = gradeModuleQuiz(mod01.quiz.questions, fiveCorrect, mod01.quiz.passingScore);
      assert.equal(pass5.scorePercent, 100);
      assert.equal(pass5.passed, true);
    });

    it('T1-F2-4: sequential locking gates on assessed quizzes only and never blocks on ungraded intro/capstone', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      assert.equal(modules.length, 33);

      const intro = modules[0];
      const mod01 = modules[1];

      // Initially intro AND Module 01 are unlocked (ungraded intro never blocks Module 01),
      // while Module 02 is locked until Module 01 reading + 80% quiz pass.
      assert.equal(isModuleUnlocked(modules, 0, [], {}), true);
      assert.equal(isModuleUnlocked(modules, 1, [], {}), true);
      assert.equal(isModuleUnlocked(modules, 2, [], {}), false);

      // Completing intro reading alone keeps Module 01 unlocked and Module 02 locked
      const introLecIds = intro.lectures.map((l) => l.id);
      assert.equal(isModuleCompleted(intro, introLecIds, {}), true);
      assert.equal(isModuleUnlocked(modules, 1, introLecIds, {}), true);
      assert.equal(isLectureUnlocked(modules, mod01.lectures[0].id, introLecIds, {}), true);
      assert.equal(isModuleUnlocked(modules, 2, introLecIds, {}), false);

      // Completing Module 01 lecture unlocks Module 01 quiz, NOT Module 02 yet
      const afterMod01Lec = [...introLecIds, ...mod01.lectures.map((l) => l.id)];
      assert.equal(isModuleQuizUnlocked(modules, 1, afterMod01Lec, {}), true);
      assert.equal(isModuleUnlocked(modules, 2, afterMod01Lec, {}), false);

      // Completing all 31 assessed modules + lectures unlocks Capstone (index 32)
      const allPriorLectures = modules.slice(0, 32).flatMap((m) => m.lectures.map((l) => l.id));
      const allQuizScores: Record<string, { scorePercent: number; passed: boolean }> = {};
      for (const m of modules.slice(1, 32)) {
        allQuizScores[m.id] = { scorePercent: 80, passed: true };
      }
      assert.equal(isModuleUnlocked(modules, 32, allPriorLectures, allQuizScores), true);
    });

    it('T1-F2-5: shuffleQuestionOptionIndices returns valid bijective permutations for every question', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      const assessed = modules.slice(1, 32);
      assert.equal(assessed.length, 31);

      for (const mod of assessed) {
        assert.ok(mod.quiz);
        for (const q of mod.quiz.questions) {
          const perm = shuffleQuestionOptionIndices(q.options.length);
          assert.equal(perm.length, q.options.length);
          const sorted = [...perm].sort((a, b) => a - b);
          assert.deepEqual(
            sorted,
            Array.from({ length: q.options.length }, (_, i) => i)
          );
        }
      }
    });
  });

  describe('Tier 2 — F1: Curriculum Ordering, Membership Boundary, Uniqueness & Validation Rejects', () => {
    it('T2-F1-1: places Module 02B strictly between 02 and 03 with sectionTitle grouping metadata', () => {
      const course = getImportedCourseOrFail();
      const modules = (course.courseData?.modules ?? []) as ImportedCourseModule[];
      assert.equal(modules.length, 33);

      const idx02 = modules.findIndex((m) => m.id === 'dwc-vibe-02');
      const idx02b = modules.findIndex((m) => m.id === 'dwc-vibe-02b');
      const idx03 = modules.findIndex((m) => m.id === 'dwc-vibe-03');

      assert.equal(idx02, 2);
      assert.equal(idx02b, 3);
      assert.equal(idx03, 4);

      for (const mod of modules) {
        assert.ok(
          typeof mod.sectionTitle === 'string' && mod.sectionTitle.trim().length > 0,
          `Module ${mod.id} must define sectionTitle for Udemy-style grouping`
        );
      }
    });

    it('T2-F1-2: isUnlockedByMembership does not free-bypass NGN 10,000 course for free or paid members', () => {
      const course = getImportedCourseOrFail();
      const freeMember = {
        id: 'mem-free',
        userId: 'u-free',
        planId: 'free' as const,
        billingCycle: 'annual' as const,
        status: 'active' as const,
        startedAt: '2026-01-01T00:00:00Z',
        renewsAt: '2027-01-01T00:00:00Z',
      };
      const paidMember = {
        ...freeMember,
        id: 'mem-paid',
        userId: 'u-paid',
        planId: 'paid' as const,
      };

      assert.equal(isUnlockedByMembership(course, null), false);
      assert.equal(isUnlockedByMembership(course, freeMember), false);
      assert.equal(isUnlockedByMembership(course, paidMember), false);
    });

    it('T2-F1-3: enforces unique module, lecture, and quiz IDs plus positive durations across all 33 modules', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      assert.equal(modules.length, 33);

      const modIds = new Set<string>();
      const lecIds = new Set<string>();
      const quizIds = new Set<string>();

      for (const mod of modules) {
        assert.equal(modIds.has(mod.id), false, `Duplicate module ID: ${mod.id}`);
        modIds.add(mod.id);

        for (const lec of mod.lectures) {
          assert.equal(lecIds.has(lec.id), false, `Duplicate lecture ID: ${lec.id}`);
          lecIds.add(lec.id);
          assert.ok(lec.durationMinutes > 0, `Lecture ${lec.id} must have durationMinutes > 0`);
        }

        if (mod.quiz) {
          assert.equal(quizIds.has(mod.quiz.id), false, `Duplicate quiz ID: ${mod.quiz.id}`);
          quizIds.add(mod.quiz.id);
        }
      }
    });

    it('T2-F1-4: keeps bespoke SVG cover unique across all SEED_PRODUCTS', () => {
      const course = getImportedCourseOrFail();
      const othersWithSameThumb = SEED_PRODUCTS.filter(
        (p) => p.id !== course.id && p.thumbnail === course.thumbnail
      );
      assert.deepEqual(othersWithSameThumb, []);
      assert.ok(course.thumbnail.includes('svg'));
    });

    it('T2-F1-5: validateCourseCurriculum rejects <5 questions or <80% passmark on assessed modules', () => {
      const course = getImportedCourseOrFail();
      const baseModules = course.courseData!.modules as ImportedCourseModule[];
      assert.equal(baseModules.length, 33);

      // Clone Module 01 with only 4 questions -> must fail validation
      const fewerQuestions = baseModules.map((m, idx) =>
        idx === 1 && m.quiz
          ? { ...m, quiz: { ...m.quiz, questions: m.quiz.questions.slice(0, 4) } }
          : m
      );
      const resFew = validateCourseCurriculum(fewerQuestions);
      assert.equal(resFew.valid, false);
      assert.ok(resFew.errors.length >= 1);

      // Clone Module 01 with passingScore: 60 -> must fail validation
      const lowPass = baseModules.map((m, idx) =>
        idx === 1 && m.quiz ? { ...m, quiz: { ...m.quiz, passingScore: 60 } } : m
      );
      const resLow = validateCourseCurriculum(lowPass);
      assert.equal(resLow.valid, false);
      assert.ok(resLow.errors.length >= 1);

      // Fewer than MIN_COURSE_SECTIONS -> must fail validation
      const tooShort = validateCourseCurriculum(baseModules.slice(0, 3));
      assert.equal(tooShort.valid, false);
    });
  });

  describe('Tier 2 — F2: Quiz Boundaries, Tampered Passmark Floor, Certificate Gating & Integrity', () => {
    it('T2-F2-1: scoring 3/5 (60%) fails Module 01 and keeps Module 02 locked', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      const mod01 = modules[1];
      assert.ok(mod01.quiz && mod01.quiz.questions.length === 5);

      const threeCorrect: Record<string, number> = {};
      mod01.quiz.questions.forEach((q, idx) => {
        threeCorrect[q.id] =
          idx < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });

      const result = gradeModuleQuiz(mod01.quiz.questions, threeCorrect, mod01.quiz.passingScore);
      assert.equal(result.scorePercent, 60);
      assert.equal(result.passed, false);

      const completedLectures = [
        ...modules[0].lectures.map((l) => l.id),
        ...mod01.lectures.map((l) => l.id),
      ];
      const quizScores = {
        [mod01.id]: { scorePercent: result.scorePercent, passed: result.passed },
      };

      assert.equal(isModuleUnlocked(modules, 2, completedLectures, quizScores), false);
      assert.equal(
        isLectureUnlocked(modules, modules[2].lectures[0].id, completedLectures, quizScores),
        false
      );
    });

    it('T2-F2-2: scoring 4/5 (80%) after Module 01 reading unlocks Module 02 and its first lecture', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      const mod01 = modules[1];
      assert.ok(mod01.quiz && mod01.quiz.questions.length === 5);

      const fourCorrect: Record<string, number> = {};
      mod01.quiz.questions.forEach((q, idx) => {
        fourCorrect[q.id] =
          idx < 4 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });

      const result = gradeModuleQuiz(mod01.quiz.questions, fourCorrect, mod01.quiz.passingScore);
      assert.equal(result.scorePercent, 80);
      assert.equal(result.passed, true);

      const completedLectures = [
        ...modules[0].lectures.map((l) => l.id),
        ...mod01.lectures.map((l) => l.id),
      ];
      const quizScores = {
        [mod01.id]: { scorePercent: result.scorePercent, passed: result.passed },
      };

      assert.equal(isModuleUnlocked(modules, 2, completedLectures, quizScores), true);
      assert.equal(
        isLectureUnlocked(modules, modules[2].lectures[0].id, completedLectures, quizScores),
        true
      );
    });

    it('T2-F2-3: tampered passingScore (50%) cannot bypass the 80% CERTIFICATE_PASS_MARK floor', () => {
      const course = getImportedCourseOrFail();
      const mod01 = course.courseData!.modules[1];
      assert.ok(mod01.quiz && mod01.quiz.questions.length === 5);

      const threeCorrect: Record<string, number> = {};
      mod01.quiz.questions.forEach((q, idx) => {
        threeCorrect[q.id] =
          idx < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      });

      const tampered = gradeModuleQuiz(mod01.quiz.questions, threeCorrect, 50);
      assert.equal(tampered.scorePercent, 60);
      assert.equal(tampered.passed, false);
    });

    it('T2-F2-4: canIssueCourseCertificate requires 33/33 lectures and 31/31 quizzes (ungraded intro/capstone do not block)', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      assert.equal(modules.length, 33);

      const allLectures = modules.flatMap((m) => m.lectures.map((l) => l.id));
      const thirtyPassed: Record<string, { scorePercent: number; passed: boolean }> = {};
      for (const mod of modules.slice(1, 31)) {
        thirtyPassed[mod.id] = { scorePercent: 80, passed: true };
      }

      const missingOneQuiz = canIssueCourseCertificate(course, allLectures, thirtyPassed);
      assert.equal(missingOneQuiz.eligible, false);
      assert.equal(missingOneQuiz.unpassedQuizModules.length, 1);

      const all31Passed = {
        ...thirtyPassed,
        [modules[31].id]: { scorePercent: 80, passed: true },
      };
      const eligibleRes = canIssueCourseCertificate(course, allLectures, all31Passed);
      assert.equal(eligibleRes.eligible, true);
      assert.equal(eligibleRes.completionPercent, 100);
      assert.deepEqual(eligibleRes.unpassedQuizModules, []);
    });

    it('T2-F2-5: all 155 quiz questions have unique IDs, valid correctIndex, explanations, and distinct options', () => {
      const course = getImportedCourseOrFail();
      const modules = course.courseData!.modules;
      const assessed = modules.slice(1, 32);
      assert.equal(assessed.length, 31);

      const qIds = new Set<string>();
      for (const mod of assessed) {
        assert.ok(mod.quiz);
        for (const q of mod.quiz.questions) {
          assert.equal(qIds.has(q.id), false, `Duplicate question ID: ${q.id}`);
          qIds.add(q.id);
          assert.ok(q.prompt.trim().length > 0, `Empty prompt in ${q.id}`);
          assert.ok(q.explanation.trim().length > 0, `Empty explanation in ${q.id}`);
          assert.ok(q.options.length >= 3, `Question ${q.id} must have at least 3 options`);
          assert.ok(
            Number.isInteger(q.correctIndex) &&
              q.correctIndex >= 0 &&
              q.correctIndex < q.options.length,
            `Invalid correctIndex ${q.correctIndex} on ${q.id}`
          );
          const trimmedOpts = q.options.map((o) => o.trim());
          assert.equal(
            new Set(trimmedOpts).size,
            trimmedOpts.length,
            `Duplicate options in ${q.id}`
          );
          assert.ok(
            trimmedOpts.every((o) => o.length > 0),
            `Blank option in ${q.id}`
          );
        }
      }
      assert.equal(qIds.size, 155);
    });
  });
});
