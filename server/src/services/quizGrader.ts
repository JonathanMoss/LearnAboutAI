import {
  getActiveQuizQuestions,
  type GradedQuestionDetail,
  isValidModuleId,
  MODULE_MAP,
  type ModuleDefinition,
  type QuizVariantMode,
} from '@learn-about-ai/shared';

export interface ValidatedQuizSubmission {
  moduleId: string;
  module: ModuleDefinition;
  answers: Record<string, number>;
}

export interface GradedQuizOutcome {
  score: number;
  total: number;
  passed: boolean;
  variant: QuizVariantMode;
  missedSections: string[];
  missedQuestionIds: string[];
  details: GradedQuestionDetail[];
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates that a quiz submission references a real module and provides an integer
 * option index (0..3) for every question in that module (and no extra keys).
 */
export function validateQuizSubmission(
  body: unknown
): { ok: true; data: ValidatedQuizSubmission } | { ok: false; error: string } {
  if (!isPlainRecord(body)) {
    return { ok: false, error: 'Invalid quiz submission payload.' };
  }

  const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
  if (!isValidModuleId(moduleId)) {
    return { ok: false, error: 'Unknown moduleId.' };
  }

  const mod = MODULE_MAP[moduleId];
  if (!isPlainRecord(body.answers)) {
    return { ok: false, error: 'answers object is required for server-side grading.' };
  }

  const rawAnswers = body.answers;
  const expectedIds = new Set(mod.quiz.map((q) => q.id));
  const providedKeys = Object.keys(rawAnswers);
  if (providedKeys.length !== expectedIds.size) {
    return {
      ok: false,
      error: `Expected exactly ${expectedIds.size} question answers for module ${moduleId}.`,
    };
  }

  const answers: Record<string, number> = {};
  for (const q of mod.quiz) {
    if (!Object.prototype.hasOwnProperty.call(rawAnswers, q.id)) {
      return { ok: false, error: `Missing answer for question ${q.id}.` };
    }
    const picked = rawAnswers[q.id];
    if (typeof picked !== 'number' || !Number.isInteger(picked) || picked < 0 || picked >= 4) {
      return { ok: false, error: `Answer for ${q.id} must be an integer between 0 and 3.` };
    }
    answers[q.id] = picked;
  }

  return { ok: true, data: { moduleId, module: mod, answers } };
}

/**
 * Grades a learner's quiz answers authoritatively against the shared curriculum.
 */
export function gradeQuizSubmission(
  mod: ModuleDefinition,
  variant: QuizVariantMode,
  answers: Record<string, number>
): GradedQuizOutcome {
  const sectionTitles = new Map(mod.sections.map((s) => [s.id, s.title]));
  const activeQuestions = getActiveQuizQuestions(mod, variant);

  const details: GradedQuestionDetail[] = activeQuestions.map((q) => {
    const selectedIndex = answers[q.id];
    return {
      questionId: q.id,
      sectionId: q.sectionId,
      sectionTitle: sectionTitles.get(q.sectionId) ?? 'Lesson Section',
      prompt: q.prompt,
      selectedIndex,
      correctIndex: q.correctIndex,
      correct: selectedIndex === q.correctIndex,
      explanation: q.explanation,
    };
  });

  const missed = details.filter((d) => !d.correct);
  const score = details.length - missed.length;
  const total = details.length;

  return {
    score,
    total,
    passed: score === total,
    variant,
    missedSections: Array.from(new Set(missed.map((d) => d.sectionId))),
    missedQuestionIds: missed.map((d) => d.questionId),
    details,
  };
}
