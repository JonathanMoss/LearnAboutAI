import type { QuizQuestionVariant } from '../types/curriculum.js';

export type ShuffledQuizQuestion<T extends QuizQuestionVariant> = T & {
  optionOrder: number[];
};

/**
 * Computes an unsigned 32-bit FNV-1a hash for deterministic per-attempt shuffling.
 */
export function hashSeed(seedKey: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(initialSeed: number): () => number {
  let state = initialSeed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * Deterministically Fisher-Yates shuffles a quiz question's options, remaps correctIndex,
 * and returns optionOrder mapping displayed index -> original option index.
 */
export function shuffleQuizOptions<T extends QuizQuestionVariant>(
  question: T,
  seedKey: string
): ShuffledQuizQuestion<T> {
  const count = question.options.length;
  if (count <= 1) {
    return {
      ...question,
      optionOrder: Array.from({ length: count }, (_, idx) => idx),
    };
  }

  const rng = createMulberry32(hashSeed(seedKey));
  const order = Array.from({ length: count }, (_, idx) => idx);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  const nextOptions = order.map((originalIdx) => question.options[originalIdx]);
  const nextCorrectIndex = order.indexOf(question.correctIndex);

  return {
    ...question,
    options: nextOptions,
    correctIndex: nextCorrectIndex,
    optionOrder: order,
  };
}
