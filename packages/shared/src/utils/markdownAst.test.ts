import { describe, expect, it } from 'vitest';
import {
  CURRICULUM_MODULES,
  getActiveQuizQuestions,
  getAvatarEmoji,
  getQuizVariantForAttempt,
  getVisibleModules,
  isValidModuleId,
  isValidSectionId,
} from '../data/curriculum.js';
import type { Profile } from '../types/curriculum.js';
import {
  MAX_INLINE_DEPTH,
  parseMarkdownBlocks,
  parseRichInlineTokens,
  stripRichInlineSyntax,
} from './markdownAst.js';
import { escapeHtml, renderInlineMarkdown, renderMarkdownToHtml } from './markdownHtml.js';
import { hashSeed, shuffleQuizOptions } from './quizShuffle.js';

describe('unified markdown AST & HTML renderer', () => {
  it('parses inline bold, italic, code, nested bold+code, and safe links', () => {
    const input =
      'See [Docs](https://example.com) with **`npm ci`**, *careful*, and `a*b` tests';
    const tokens = parseRichInlineTokens(input);
    expect(tokens.some((t) => t.kind === 'link' && t.href === 'https://example.com')).toBe(true);
    expect(tokens.some((t) => t.kind === 'bold')).toBe(true);
    expect(tokens.some((t) => t.kind === 'italic')).toBe(true);
    expect(tokens.some((t) => t.kind === 'code' && t.value === 'a*b')).toBe(true);
    expect(stripRichInlineSyntax(input)).toBe(
      'See Docs with npm ci, careful, and a*b tests'
    );
    expect(parseRichInlineTokens('')).toEqual([]);
    expect(parseRichInlineTokens('**bold**', MAX_INLINE_DEPTH)).toEqual([
      { kind: 'text', value: '**bold**' },
    ]);
  });

  it('escapes HTML special characters and protects code spans in inline HTML', () => {
    expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'
    );
    const html = renderInlineMarkdown(
      'See [Docs](https://example.com) with `**not_bold**` and **bold** and *italic*'
    );
    expect(html).toContain(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Docs</a>'
    );
    expect(html).toContain('<code>**not_bold**</code>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
  });

  it('parses all block types into AST and renders parity HTML', () => {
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

    const blocks = parseMarkdownBlocks(md);
    expect(blocks.map((b) => b.kind)).toEqual([
      'heading',
      'heading',
      'hr',
      'blockquote',
      'table',
      'ul',
      'ol',
      'codeBlock',
      'paragraph',
    ]);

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

describe('shared curriculum helpers & quiz shuffling', () => {
  const sampleProfile: Profile = {
    id: 'p1',
    name: 'Sam',
    avatar: 'fox',
    color: '#10b981',
    readingLevel: 'pro',
    includeCorporate: false,
    includeCoding: true,
    includeAntigravity: false,
    hasPin: false,
    createdAt: '2026-01-01T00:00:00Z',
  };

  it('validates module/section IDs, rotates quiz variants, and filters tracks', () => {
    expect(isValidModuleId('m1')).toBe(true);
    expect(isValidModuleId('__proto__')).toBe(false);
    expect(isValidModuleId('nope')).toBe(false);
    expect(isValidSectionId('m1', 'm1-s1')).toBe(true);
    expect(isValidSectionId('m1', 'missing')).toBe(false);
    expect(isValidSectionId('nope', 'm1-s1')).toBe(false);

    expect(getQuizVariantForAttempt(0)).toBe('primary');
    expect(getQuizVariantForAttempt(1)).toBe('retry');
    expect(getQuizVariantForAttempt(2)).toBe('primary');
    expect(getQuizVariantForAttempt(3)).toBe('retry');

    const mod = CURRICULUM_MODULES[0];
    expect(getActiveQuizQuestions(mod, 'primary')[0].prompt).toBe(mod.quiz[0].prompt);
    expect(getActiveQuizQuestions(mod, 'retry')[0].prompt).toBe(mod.quiz[0].retryVariant?.prompt);

    expect(getVisibleModules(null)).toHaveLength(12);
    const filtered = getVisibleModules(sampleProfile);
    expect(filtered.some((m) => m.track === 'corporate')).toBe(false);
    expect(filtered.some((m) => m.track === 'antigravity')).toBe(false);
    expect(filtered.some((m) => m.track === 'coding')).toBe(true);
    expect(getAvatarEmoji('fox')).toBe('🦊');
    expect(getAvatarEmoji('unknown')).toBe('🚀');
  });

  it('shuffles options deterministically and returns accurate optionOrder mapping', () => {
    const sample = {
      prompt: 'Which option is right?',
      options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
      correctIndex: 1,
      explanation: 'Beta is right.',
    };

    const first = shuffleQuizOptions(sample, 'p1:m1:q1:0');
    expect(first).toEqual(shuffleQuizOptions(sample, 'p1:m1:q1:0'));
    expect(first.optionOrder).toHaveLength(4);
    expect(first.optionOrder.map((i) => sample.options[i])).toEqual(first.options);
    expect(first.options[first.correctIndex]).toBe('Beta');
    expect(first.optionOrder[first.correctIndex]).toBe(sample.correctIndex);

    const distinct = new Set<number>();
    for (let i = 0; i < 40; i += 1) {
      const s = shuffleQuizOptions(sample, `p1:m1:q${i}:${i % 3}`);
      expect(s.options[s.correctIndex]).toBe('Beta');
      distinct.add(s.correctIndex);
    }
    expect(distinct.size).toBe(4);
    expect(hashSeed('a')).not.toBe(hashSeed('b'));

    const single = { prompt: 'Only?', options: ['Only'], correctIndex: 0, explanation: 'Only.' };
    expect(shuffleQuizOptions(single, 'seed').optionOrder).toEqual([0]);
  });
});
