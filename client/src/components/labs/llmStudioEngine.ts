function hashToken(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return (Math.abs(h) % 49000) + 300;
}

export function tokenizeDemo(text: string): Array<{ text: string; id: number }> {
  if (!text) return [];
  const rawParts = text.match(/([A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]|\s+)/g) ?? [];
  const tokens: Array<{ text: string; id: number }> = [];
  for (const part of rawParts) {
    if (/^[A-Za-z]{8,}$/.test(part)) {
      const chunks = part.match(/.{1,4}/g) ?? [part];
      for (const ch of chunks) tokens.push({ text: ch, id: hashToken(ch) });
    } else if (/^\s+$/.test(part)) {
      if (tokens.length > 0) {
        tokens.push({ text: '␣', id: 220 });
      }
    } else {
      tokens.push({ text: part, id: hashToken(part) });
    }
  }
  return tokens;
}

export interface AttentionDemo {
  id: string;
  label: string;
  words: string[];
  focusIndex: number;
  weights: number[];
  insight: string;
}

export const ATTENTION_DEMOS: AttentionDemo[] = [
  {
    id: 'big',
    label: 'Trophy ("too BIG")',
    words: [
      'The',
      'trophy',
      "didn't",
      'fit',
      'in',
      'the',
      'suitcase',
      'because',
      'it',
      'was',
      'too',
      'BIG.',
    ],
    focusIndex: 8,
    weights: [0.02, 0.56, 0.04, 0.06, 0.02, 0.01, 0.08, 0.03, 0.04, 0.02, 0.03, 0.09],
    insight:
      'Seeing "BIG", Self-Attention shines a bright 56% spotlight from "it" directly onto "trophy"!',
  },
  {
    id: 'small',
    label: 'Suitcase ("too SMALL")',
    words: [
      'The',
      'trophy',
      "didn't",
      'fit',
      'in',
      'the',
      'suitcase',
      'because',
      'it',
      'was',
      'too',
      'SMALL.',
    ],
    focusIndex: 8,
    weights: [0.01, 0.09, 0.04, 0.05, 0.02, 0.02, 0.58, 0.03, 0.03, 0.02, 0.03, 0.08],
    insight:
      'Changing just ONE word ("SMALL") flips Self-Attention—now "it" attends 58% to "suitcase"!',
  },
  {
    id: 'bank',
    label: 'Context ("river bank")',
    words: ['We', 'sat', 'on', 'the', 'muddy', 'river', 'bank', 'watching', 'boats', 'pass.'],
    focusIndex: 6,
    weights: [0.02, 0.05, 0.03, 0.02, 0.24, 0.44, 0.05, 0.04, 0.09, 0.02],
    insight:
      '"Bank" attends heavily to "river" (44%) and "muddy" (24%), disambiguating nature vs. finance!',
  },
];

export interface NextTokenPrompt {
  prompt: string;
  candidates: Array<{ word: string; logit: number }>;
}

export const NEXT_TOKEN_PROMPTS: NextTokenPrompt[] = [
  {
    prompt: 'The quick brown fox jumps over the',
    candidates: [
      { word: 'lazy', logit: 5.4 },
      { word: 'wooden', logit: 3.1 },
      { word: 'sleeping', logit: 2.7 },
      { word: 'garden', logit: 1.9 },
      { word: 'quantum', logit: 0.4 },
      { word: 'pineapple', logit: -0.4 },
    ],
  },
  {
    prompt: 'To bake chocolate chip cookies, preheat the',
    candidates: [
      { word: 'oven', logit: 6.0 },
      { word: 'air-fryer', logit: 2.4 },
      { word: 'kitchen', logit: 1.6 },
      { word: 'pan', logit: 1.3 },
      { word: 'spaceship', logit: -0.3 },
      { word: 'keyboard', logit: -0.8 },
    ],
  },
];

export function computeSoftmax(candidates: Array<{ word: string; logit: number }>, temp: number) {
  const safeT = Math.max(0.05, temp);
  const scaled = candidates.map((c) => c.logit / safeT);
  const maxL = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - maxL));
  const sum = exps.reduce((a, b) => a + b, 0);
  return candidates.map((c, idx) => ({
    word: c.word,
    prob: exps[idx] / sum,
  }));
}
