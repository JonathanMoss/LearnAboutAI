import type {
  ActiveQuizQuestion,
  ModuleDefinition,
  Profile,
  QuizVariantMode,
} from '../types/curriculum.js';
import { AGENTS_AND_MCP_MODULES } from './modules/agentsAndMcp.js';
import { ANTIGRAVITY_MODULES } from './modules/antigravity.js';
import { APPLIED_TRACK_MODULES } from './modules/appliedTracks.js';
import { FOUNDATION_MODULES } from './modules/foundations.js';
import { LLM_AND_LOCAL_MODULES } from './modules/llmsAndLocal.js';
import { REAL_WORLD_MODULES } from './modules/realWorld.js';
import { SIMULATION_MODULES } from './modules/simulations.js';

export const CURRICULUM_MODULES: ModuleDefinition[] = [
  ...FOUNDATION_MODULES,
  ...SIMULATION_MODULES,
  ...LLM_AND_LOCAL_MODULES,
  ...AGENTS_AND_MCP_MODULES,
  ...APPLIED_TRACK_MODULES,
  ...REAL_WORLD_MODULES,
  ...ANTIGRAVITY_MODULES,
].sort((a, b) => a.order - b.order);

export const MODULE_MAP: Record<string, ModuleDefinition> = Object.fromEntries(
  CURRICULUM_MODULES.map((m) => [m.id, m])
);

export function isValidModuleId(moduleId: string): boolean {
  return Object.prototype.hasOwnProperty.call(MODULE_MAP, moduleId);
}

export function isValidSectionId(moduleId: string, sectionId: string): boolean {
  const mod = isValidModuleId(moduleId) ? MODULE_MAP[moduleId] : undefined;
  if (!mod) return false;
  return mod.sections.some((s) => s.id === sectionId);
}

export function getQuizVariantForAttempt(attempts: number): QuizVariantMode {
  if (attempts <= 0) return 'primary';
  return attempts % 2 === 1 ? 'retry' : 'primary';
}

export function getActiveQuizQuestions(
  mod: ModuleDefinition,
  variant: QuizVariantMode
): ActiveQuizQuestion[] {
  return mod.quiz.map((q) => {
    if (variant === 'retry' && q.retryVariant) {
      return { id: q.id, sectionId: q.sectionId, ...q.retryVariant };
    }
    return {
      id: q.id,
      sectionId: q.sectionId,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    };
  });
}

export function getVisibleModules(profile: Profile | null): ModuleDefinition[] {
  if (!profile) return CURRICULUM_MODULES;
  return CURRICULUM_MODULES.filter((m) => {
    if (m.track === 'corporate' && !profile.includeCorporate) return false;
    if (m.track === 'coding' && !profile.includeCoding) return false;
    if (m.track === 'antigravity' && !profile.includeAntigravity) return false;
    return true;
  });
}

export const AVATAR_OPTIONS = [
  { id: 'rocket', label: 'Rocket', emoji: '🚀' },
  { id: 'robot', label: 'Bot', emoji: '🤖' },
  { id: 'owl', label: 'Owl', emoji: '🦉' },
  { id: 'fox', label: 'Fox', emoji: '🦊' },
  { id: 'brain', label: 'Brain', emoji: '🧠' },
  { id: 'astronaut', label: 'Explorer', emoji: '🧑‍🚀' },
  { id: 'cat', label: 'Cat', emoji: '🐱' },
  { id: 'lightning', label: 'Spark', emoji: '⚡' },
];

export const PROFILE_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6',
];

export function getAvatarEmoji(avatarId: string): string {
  return AVATAR_OPTIONS.find((a) => a.id === avatarId)?.emoji ?? '🚀';
}
