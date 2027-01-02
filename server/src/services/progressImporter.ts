import { isValidModuleId, isValidSectionId } from '@learn-about-ai/shared';

const MAX_MODULES = 20;
const MAX_SECTIONS_PER_MODULE = 30;
const MAX_SCORE = 50;
const MAX_ATTEMPTS = 1000;

export interface ImportedModuleState {
  moduleId: string;
  mastered: boolean;
  masteredAt: string | null;
  bestScore: number;
  totalQuestions: number;
  attempts: number;
  pendingReviewSections: string[];
  lastMissedQuestionIds: string[];
}

export interface ValidatedProgressImport {
  completedSections: Record<string, string[]>;
  modules: ImportedModuleState[];
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseBoundedInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number | null {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    return null;
  }
  return value;
}

function parseSectionArray(moduleId: string, raw: unknown): string[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_SECTIONS_PER_MODULE) return null;
  const out = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || !isValidSectionId(moduleId, item)) {
      return null;
    }
    out.add(item);
  }
  return Array.from(out);
}

/**
 * Validates an exported LearnAboutAI progress JSON payload (supports either the full
 * `{ progress: { ... } }` envelope or a direct `{ completedSections, modules }` object).
 */
export function validateProgressImport(
  body: unknown
): { ok: true; data: ValidatedProgressImport } | { ok: false; error: string } {
  if (!isPlainRecord(body)) {
    return { ok: false, error: 'Import payload must be a JSON object.' };
  }

  const root = isPlainRecord(body.progress) ? body.progress : body;
  const rawCompleted = root.completedSections;
  const rawModules = root.modules;

  if (!isPlainRecord(rawCompleted) || !isPlainRecord(rawModules)) {
    return {
      ok: false,
      error: 'Import payload must include completedSections and modules objects.',
    };
  }

  const completedEntries = Object.entries(rawCompleted);
  if (completedEntries.length > MAX_MODULES) {
    return { ok: false, error: 'Too many modules in completedSections.' };
  }
  const completedSections: Record<string, string[]> = {};
  for (const [moduleId, rawList] of completedEntries) {
    if (!isValidModuleId(moduleId)) {
      return { ok: false, error: `Unknown moduleId in completedSections: ${moduleId}` };
    }
    const parsed = parseSectionArray(moduleId, rawList);
    if (!parsed) {
      return { ok: false, error: `Invalid section list for module ${moduleId}.` };
    }
    completedSections[moduleId] = parsed;
  }

  const moduleEntries = Object.entries(rawModules);
  if (moduleEntries.length > MAX_MODULES) {
    return { ok: false, error: 'Too many entries in modules.' };
  }
  const modules: ImportedModuleState[] = [];
  for (const [moduleId, rawState] of moduleEntries) {
    if (!isValidModuleId(moduleId) || !isPlainRecord(rawState)) {
      return { ok: false, error: `Invalid module state entry: ${moduleId}` };
    }
    const totalQuestions = parseBoundedInt(rawState.totalQuestions, 1, MAX_SCORE, 5);
    const bestScore =
      totalQuestions !== null ? parseBoundedInt(rawState.bestScore, 0, totalQuestions, 0) : null;
    const attempts = parseBoundedInt(rawState.attempts, 0, MAX_ATTEMPTS, 0);
    const pendingReviewSections = parseSectionArray(moduleId, rawState.pendingReviewSections);
    if (
      totalQuestions === null ||
      bestScore === null ||
      attempts === null ||
      !pendingReviewSections
    ) {
      return { ok: false, error: `Invalid numeric or section values for module ${moduleId}.` };
    }
    const lastMissedRaw = Array.isArray(rawState.lastMissedQuestionIds)
      ? rawState.lastMissedQuestionIds
          .filter((v): v is string => typeof v === 'string')
          .slice(0, MAX_SCORE)
      : [];
    const mastered = Boolean(rawState.mastered);
    const masteredAt = typeof rawState.masteredAt === 'string' ? rawState.masteredAt : null;
    modules.push({
      moduleId,
      mastered,
      masteredAt,
      bestScore,
      totalQuestions,
      attempts,
      pendingReviewSections,
      lastMissedQuestionIds: lastMissedRaw,
    });
  }

  return { ok: true, data: { completedSections, modules } };
}
