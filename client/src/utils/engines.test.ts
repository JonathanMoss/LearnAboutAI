import { describe, expect, it } from 'vitest';
import { CURRICULUM_MODULES, getAvatarEmoji, getVisibleModules } from '../data/curriculum';
import { buildModuleStudyGuide } from '../data/resources';
import type { Profile } from '../types/curriculum';
import { buildMasteryCertificateSvg, escapeXml } from './certificate';
import {
  calculateLocalLlmFit,
  HARDWARE_PRESETS,
  MODEL_CHOICES,
  QUANT_CHOICES,
} from './localLlmSizing';
import { escapeHtml, renderInlineMarkdown, renderMarkdownToHtml } from './markdown';
import { createMazeSimState, parseMaze, stepMazeSim } from './mazeMouseEngine';
import { computeTaskLoss, createRandomNet, forward, trainBatch, type NetWeights } from './neuralNetEngine';
import { MAX_INLINE_DEPTH, parseRichInlineTokens, stripRichInlineSyntax } from './richInlineParser';
import { hashSeed, shuffleQuizOptions } from './quizShuffle';
import {
  createRandomGenome,
  EPISODE_TICKS,
  evalBrain,
  evolveNextGeneration,
  spawnBot,
  stepBotPhysics,
} from './walkingBotsEngine';

function makeSeededRng(initial = 12345): () => number {
  let seed = initial;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

describe('richInlineParser', () => {
  it('parses bold, italic, inline code, and nested bold+code', () => {
    const tokens = parseRichInlineTokens('Use **`npm ci`** and *careful* `a*b` tests');
    expect(tokens.some((t) => t.kind === 'bold')).toBe(true);
    expect(tokens.some((t) => t.kind === 'italic')).toBe(true);
    expect(tokens.some((t) => t.kind === 'code' && t.value === 'a*b')).toBe(true);
    expect(stripRichInlineSyntax('Use **`npm ci`** and *careful*')).toBe('Use npm ci and careful');
  });

  it('bounds recursion depth cleanly and handles empty input', () => {
    expect(parseRichInlineTokens('')).toEqual([]);
    const deep = parseRichInlineTokens('**bold**', MAX_INLINE_DEPTH);
    expect(deep).toEqual([{ kind: 'text', value: '**bold**' }]);
  });
});

describe('markdown renderer & escaping', () => {
  it('escapes all HTML special characters including single quotes', () => {
    expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'
    );
  });

  it('renders inline links, bold, italic, and protects code spans', () => {
    const html = renderInlineMarkdown(
      'See [Docs](https://example.com) with `**not_bold**` and **bold** and *italic*'
    );
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">Docs</a>');
    expect(html).toContain('<code>**not_bold**</code>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
  });

  it('renders headings, code blocks, tables, task lists, sub-items, ordered lists, quotes, hr, and paragraphs', () => {
    const md = [
      '# Title',
      '## Sub',
      '---',
      '> Quoted line',
      '',
      '| Col A | Col B |',
      '|---|---|',
      '| 1 | 2 |',
      '',
      '- [x] Done task',
      '- [ ] Open task',
      '- Bullet',
      '  - Sub bullet',
      '',
      '1. First',
      '2. Second',
      '',
      '```ts',
      'const x = 1 < 2;',
      '```',
      '',
      'Plain paragraph line 1',
      'line 2',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<h2>Sub</h2>');
    expect(html).toContain('<hr />');
    expect(html).toContain('<blockquote>Quoted line</blockquote>');
    expect(html).toContain('<table><thead><tr><th>Col A</th><th>Col B</th></tr></thead>');
    expect(html).toContain('☑');
    expect(html).toContain('☐');
    expect(html).toContain('class="sub-item"');
    expect(html).toContain('<ol><li>First</li><li>Second</li></ol>');
    expect(html).toContain('<pre class="md-code" data-lang="ts"><code>const x = 1 &lt; 2;</code></pre>');
    expect(html).toContain('<p>Plain paragraph line 1 line 2</p>');
  });
});

describe('certificate generator & curriculum helpers', () => {
  const sampleProfile: Profile = {
    id: 'p1',
    name: `A & B's <Lab>`,
    avatar: 'fox',
    color: '#10b981',
    readingLevel: 'pro',
    includeCorporate: false,
    includeCoding: true,
    includeAntigravity: false,
    hasPin: false,
    createdAt: '2026-01-01T00:00:00Z',
  };

  it('XML-escapes profile names and formats 0, partial, and >6 badges', () => {
    expect(escapeXml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&apos;');

    const emptySvg = buildMasteryCertificateSvg(sampleProfile, [], 10, new Date('2026-06-15T12:00:00Z'));
    expect(emptySvg).toContain('A &amp; B&apos;s &lt;Lab&gt;');
    expect(emptySvg).toContain('AI Explorer In Progress');

    const manySvg = buildMasteryCertificateSvg(
      sampleProfile,
      CURRICULUM_MODULES.slice(0, 8),
      12,
      new Date('2026-06-15T12:00:00Z')
    );
    expect(manySvg).toContain('+ 2 more');
  });

  it('filters visible modules by profile tracks and resolves avatars', () => {
    expect(getVisibleModules(null)).toHaveLength(12);
    const filtered = getVisibleModules(sampleProfile);
    expect(filtered.some((m) => m.track === 'corporate')).toBe(false);
    expect(filtered.some((m) => m.track === 'antigravity')).toBe(false);
    expect(filtered.some((m) => m.track === 'coding')).toBe(true);
    expect(getAvatarEmoji('fox')).toBe('🦊');
    expect(getAvatarEmoji('unknown-avatar')).toBe('🚀');

    const guide = buildModuleStudyGuide(CURRICULUM_MODULES[0], 'explorer');
    expect(guide).toContain(CURRICULUM_MODULES[0].title);
  });
});

describe('neuralNetEngine', () => {
  it('converges on XOR, AND, and OR tasks', () => {
    const seedNet: NetWeights = {
      wIH: [
        [0.9, -0.7],
        [-0.8, 1.1],
        [0.6, 0.5],
      ],
      bH: [0.1, -0.2, 0.05],
      wHO: [0.8, -0.9, 0.4],
      bO: 0.0,
    };
    const xor = trainBatch(seedNet, 'XOR', 2.2, 1800);
    expect(xor.loss).toBeLessThan(0.02);
    expect(forward(xor.next, 0, 1).out).toBeGreaterThan(0.8);
    expect(forward(xor.next, 1, 1).out).toBeLessThan(0.2);

    const rnd = createRandomNet(makeSeededRng());
    expect(computeTaskLoss(rnd, 'AND')).toBeGreaterThan(0);
    const orRes = trainBatch(rnd, 'OR', 2.0, 500);
    expect(orRes.loss).toBeLessThan(0.05);
  });
});

describe('localLlmSizing', () => {
  const laptop = HARDWARE_PRESETS.find((h) => h.id === 'laptop')!;
  const rtx4070 = HARDWARE_PRESETS.find((h) => h.id === 'rtx4070')!;
  const mac48 = HARDWARE_PRESETS.find((h) => h.id === 'mac48')!;
  const m8b = MODEL_CHOICES.find((m) => m.id === '8b')!;
  const m14b = MODEL_CHOICES.find((m) => m.id === '14b')!;
  const m70b = MODEL_CHOICES.find((m) => m.id === '70b')!;
  const q4 = QUANT_CHOICES.find((q) => q.id === 'q4')!;
  const fp16 = QUANT_CHOICES.find((q) => q.id === 'fp16')!;

  it('classifies GPU fit, unified fit, CPU-only, partial offload, and OOM accurately', () => {
    expect(calculateLocalLlmFit(rtx4070, m14b, q4, 16).status).toBe('gpu');
    expect(calculateLocalLlmFit(mac48, m14b, q4, 32).status).toBe('gpu');
    expect(calculateLocalLlmFit(laptop, m8b, q4, 4).status).toBe('cpu');
    expect(calculateLocalLlmFit(rtx4070, m14b, q4, 128).status).toBe('offload');
    const oom = calculateLocalLlmFit(laptop, m70b, fp16, 128);
    expect(oom.status).toBe('oom');
    expect(oom.tokPerSec).toBe(0);
  });
});

describe('mazeMouseEngine', () => {
  it('parses maze presets and converges via Q-learning', () => {
    const parsed = parseMaze(['S.#', '.TC']);
    expect(parsed.start).toEqual([0, 0]);
    expect(parsed.grid[0][2]).toBe(1);
    expect(parsed.grid[1][1]).toBe(2);
    expect(parsed.grid[1][2]).toBe(3);

    const rng = makeSeededRng(42);
    const sim = createMazeSimState('starter', 0.55);
    let ticks = 0;
    while (sim.episodes < 220 && ticks < 50_000) {
      stepMazeSim(sim, { alpha: 0.25, gamma: 0.94, autoDecay: true }, rng);
      ticks += 1;
    }
    expect(sim.wins).toBeGreaterThan(20);
    expect(sim.bestSteps).not.toBeNull();
    expect(sim.bestSteps!).toBeLessThanOrEqual(32);
  });
});

describe('walkingBotsEngine', () => {
  it('evaluates neural network brains, simulates physics, and evolves generations', () => {
    const rng = makeSeededRng(99);
    const bots = Array.from({ length: 12 }, (_, i) => spawnBot(i, createRandomGenome(rng)));
    const brainOut = evalBrain(bots[0].genome, [0, 1, 0, 0, 1, -1]);
    expect(brainOut.hidden).toHaveLength(6);
    expect(brainOut.outputs).toHaveLength(4);

    for (let t = 0; t < EPISODE_TICKS; t++) {
      for (const bot of bots) {
        stepBotPhysics(bot, 0.42);
      }
    }

    const evolved = evolveNextGeneration(bots, 0.25, 0.4, rng);
    expect(evolved.nextBots).toHaveLength(12);
    expect(evolved.bestFit).toBeGreaterThanOrEqual(evolved.avgFit);
    expect(evolved.nextBots[0].genome.every((w) => w >= -3.5 && w <= 3.5)).toBe(true);
  });
});

describe('quizShuffle', () => {
  it('deterministically shuffles options and remaps correctIndex accurately', () => {
    const sample = {
      prompt: 'Which option is right?',
      options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
      correctIndex: 1,
      explanation: 'Beta is right.',
    };

    const first = shuffleQuizOptions(sample, 'p1:m1:q1:0');
    const replay = shuffleQuizOptions(sample, 'p1:m1:q1:0');
    expect(first).toEqual(replay);
    expect([...first.options].sort()).toEqual(['Alpha', 'Beta', 'Delta', 'Gamma']);
    expect(first.options[first.correctIndex]).toBe('Beta');

    const distinctPositions = new Set<number>();
    for (let i = 0; i < 40; i += 1) {
      const s = shuffleQuizOptions(sample, `p1:m1:q${i}:${i % 3}`);
      expect(s.options[s.correctIndex]).toBe('Beta');
      distinctPositions.add(s.correctIndex);
    }
    expect(distinctPositions.size).toBe(4);
    expect(hashSeed('a')).not.toBe(hashSeed('b'));

    const single = { prompt: 'Only?', options: ['Only'], correctIndex: 0, explanation: 'Only.' };
    expect(shuffleQuizOptions(single, 'seed')).toBe(single);
  });
});
