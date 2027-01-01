import assert from 'node:assert/strict';
import { CURRICULUM_MODULES } from '../src/data/curriculum.ts';
import { MODULE_REFERENCES } from '../src/data/references.ts';
import {
  DOWNLOADABLE_RESOURCES,
  buildModuleStudyGuide,
  renderMarkdownToHtml,
} from '../src/data/resources.ts';

console.log('Running LearnAboutAI Accuracy & Curriculum Integrity Verification...\n');

// 1. Structural & Pedagogical Integrity across all 12 modules
assert.equal(CURRICULUM_MODULES.length, 12, 'Expected 12 curriculum modules');
const moduleIds = new Set(CURRICULUM_MODULES.map((m) => m.id));
let totalQuestions = 0;
let totalVariants = 0;

for (const mod of CURRICULUM_MODULES) {
  assert.ok(mod.sections.length >= 4, `${mod.id} should have at least 4 walkthrough sections`);
  assert.ok(mod.quiz.length >= 5, `${mod.id} should have at least 5 mastery quiz questions`);

  const sectionIds = new Set(mod.sections.map((s) => s.id));
  assert.equal(sectionIds.size, mod.sections.length, `${mod.id} has duplicate section IDs`);

  for (const prereq of mod.prerequisites) {
    assert.ok(moduleIds.has(prereq), `${mod.id} references unknown prerequisite ${prereq}`);
    assert.notEqual(prereq, mod.id, `${mod.id} cannot list itself as a prerequisite`);
  }

  for (const sec of mod.sections) {
    for (const lvl of ['explorer', 'standard', 'pro'] as const) {
      assert.ok(sec.body[lvl].trim().length > 80, `${sec.id} (${lvl}) body is too short`);
      assert.ok(sec.keyTakeaway[lvl].trim().length > 20, `${sec.id} (${lvl}) keyTakeaway is too short`);
    }
  }

  for (const q of mod.quiz) {
    totalQuestions += 1;
    assert.ok(sectionIds.has(q.sectionId), `${q.id} links to missing sectionId ${q.sectionId} in ${mod.id}`);
    assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `${q.id} correctIndex out of range`);
    assert.equal(new Set(q.options).size, 4, `${q.id} has duplicate options`);
    assert.ok(q.explanation.trim().length > 20, `${q.id} needs a clear explanation`);

    if (q.retryVariant) {
      totalVariants += 1;
      assert.equal(q.retryVariant.options.length, 4, `${q.id} retryVariant must have 4 options`);
      assert.ok(q.retryVariant.correctIndex >= 0 && q.retryVariant.correctIndex < 4, `${q.id} retryVariant index invalid`);
      assert.notEqual(q.retryVariant.prompt, q.prompt, `${q.id} retryVariant should differ from primary prompt`);
    }
  }

  const refs = mod.references ?? MODULE_REFERENCES[mod.id] ?? [];
  assert.ok(refs.length >= 1, `${mod.id} must have at least 1 verified primary-source reference`);
  for (const ref of refs) {
    assert.ok(/^https?:\/\//.test(ref.url), `${mod.id} reference URL invalid: ${ref.url}`);
  }

  // Verify downloadable study guide generator & rendered HTML
  const guide = buildModuleStudyGuide(mod, 'standard');
  assert.ok(guide.includes(mod.title) && guide.includes('Key Takeaway'), `Study guide failed for ${mod.id}`);

  // Verify zero unmatched/leaked raw markdown (`**` or `` ` ``) in any curriculum text after RichInline parsing
  const stripParsed = (txt: string): string => {
    const tokenRe = /`([^`]+?)`|\*\*((?:(?!\*\*).)+?)\*\*|(?<![A-Za-z0-9\\])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![A-Za-z0-9])/g;
    return txt.replace(tokenRe, (_m, c, b, em) => (c ?? (b ? stripParsed(b) : em ? stripParsed(em) : '')));
  };
  const allTexts: Array<[string, string]> = [
    [`${mod.id}.subtitle`, mod.subtitle],
    [`${mod.id}.labGoal`, mod.labGoal],
    ...mod.sections.flatMap((s): Array<[string, string]> => [
      [`${s.id}.tagline`, s.tagline],
      [`${s.id}.body.explorer`, s.body.explorer],
      [`${s.id}.body.standard`, s.body.standard],
      [`${s.id}.body.pro`, s.body.pro],
      [`${s.id}.takeaway.explorer`, s.keyTakeaway.explorer],
      [`${s.id}.takeaway.standard`, s.keyTakeaway.standard],
      [`${s.id}.takeaway.pro`, s.keyTakeaway.pro],
      [`${s.id}.example`, s.realWorldExample],
      ...(s.callout ? [[`${s.id}.callout`, s.callout.text] as [string, string]] : []),
      ...(s.bullets ?? []).map((b, idx): [string, string] => [`${s.id}.bullet[${idx}]`, b]),
    ]),
    ...mod.quiz.flatMap((q): Array<[string, string]> => [
      [`${q.id}.prompt`, q.prompt],
      [`${q.id}.explanation`, q.explanation],
      ...q.options.map((o, idx): [string, string] => [`${q.id}.opt[${idx}]`, o]),
      ...(q.retryVariant
        ? [
            [`${q.id}.retry.prompt`, q.retryVariant.prompt] as [string, string],
            [`${q.id}.retry.explanation`, q.retryVariant.explanation] as [string, string],
            ...q.retryVariant.options.map((o, idx): [string, string] => [`${q.id}.retry.opt[${idx}]`, o]),
          ]
        : []),
    ]),
  ];
  for (const [label, raw] of allTexts) {
    const plain = stripParsed(raw);
    assert.ok(!plain.includes('**'), `Leaked raw '**' after RichText parsing in ${label}: ${plain}`);
    assert.ok(!plain.includes('`'), `Leaked raw backtick after RichText parsing in ${label}: ${plain}`);
  }
}

console.log(`✓ Curriculum Integrity OK: ${CURRICULUM_MODULES.length} modules, ${totalQuestions} primary questions, ${totalVariants} retry variants, 0 broken section links.`);

// 2. Downloadable Resources & Rendered PDF/Print HTML Audit
assert.ok(DOWNLOADABLE_RESOURCES.length >= 8, 'Expected at least 8 downloadable toolkit resources');
for (const r of DOWNLOADABLE_RESOURCES) {
  assert.ok(r.content.trim().length > 300, `Resource ${r.id} content looks unexpectedly short`);
  const rendered = renderMarkdownToHtml(r.content);
  assert.ok(rendered.includes('<h1>'), `Resource ${r.id} should render <h1> heading`);
  assert.ok(!/^##\s/m.test(rendered), `Resource ${r.id} leaked raw markdown heading`);
  assert.ok(!rendered.includes('|---|'), `Resource ${r.id} leaked raw markdown table separator`);
}
console.log(`✓ Downloadable Toolkit & Rendered Print/PDF HTML OK: ${DOWNLOADABLE_RESOURCES.length} guides/templates verified.`);

// 3. Mathematical Accuracy Audit — Neural Network Backprop on XOR
{
  const sigmoid = (x: number) => 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
  const xor = [
    { x1: 0, x2: 0, y: 0 },
    { x1: 0, x2: 1, y: 1 },
    { x1: 1, x2: 0, y: 1 },
    { x1: 1, x2: 1, y: 0 },
  ];
  // Deterministic seed weights
  const wIH = [
    [0.9, -0.7],
    [-0.8, 1.1],
    [0.6, 0.5],
  ];
  const bH = [0.1, -0.2, 0.05];
  const wHO = [0.8, -0.9, 0.4];
  let bO = 0.0;
  let loss = 1;

  for (let epoch = 0; epoch < 1800; epoch++) {
    const dwIH = [[0, 0], [0, 0], [0, 0]];
    const dbH = [0, 0, 0];
    const dwHO = [0, 0, 0];
    let dbO = 0;
    loss = 0;
    for (const s of xor) {
      const h = wIH.map((r, j) => sigmoid(r[0] * s.x1 + r[1] * s.x2 + bH[j]));
      const out = sigmoid(h[0] * wHO[0] + h[1] * wHO[1] + h[2] * wHO[2] + bO);
      const err = out - s.y;
      loss += err * err;
      const dOut = err * out * (1 - out) * 2;
      for (let j = 0; j < 3; j++) {
        dwHO[j] += dOut * h[j];
        const dH = dOut * wHO[j] * h[j] * (1 - h[j]);
        dwIH[j][0] += dH * s.x1;
        dwIH[j][1] += dH * s.x2;
        dbH[j] += dH;
      }
      dbO += dOut;
    }
    const lr = 2.2;
    for (let j = 0; j < 3; j++) {
      wHO[j] -= (lr * dwHO[j]) / 4;
      wIH[j][0] -= (lr * dwIH[j][0]) / 4;
      wIH[j][1] -= (lr * dwIH[j][1]) / 4;
      bH[j] -= (lr * dbH[j]) / 4;
    }
    bO -= (lr * dbO) / 4;
    loss /= 4;
  }
  assert.ok(loss < 0.02, `XOR neural net should converge below 0.02 loss, got ${loss}`);
  console.log(`✓ Neural Network XOR Backprop Math OK: converged to MSE loss = ${loss.toFixed(4)}.`);
}

// 4. Mathematical Accuracy Audit — Local LLM VRAM / Quantization Sizing
{
  const calcTotalGb = (paramsB: number, bytesPerParam: number, ctxK: number, kvPer8k: number) =>
    paramsB * bytesPerParam + (ctxK / 8) * kvPer8k + 0.9;

  const llm8bQ4 = calcTotalGb(8, 0.62, 8, 0.55);
  const llm8bFp16 = calcTotalGb(8, 2.0, 8, 0.55);
  const llm14bQ4_16k = calcTotalGb(14, 0.62, 16, 0.85);
  const llm14bQ4_128k = calcTotalGb(14, 0.62, 128, 0.85);

  assert.ok(llm8bQ4 < 8, `8B Q4_K_M @ 8K should fit in 8 GB VRAM (${llm8bQ4.toFixed(1)} GB)`);
  assert.ok(llm8bFp16 > 16, `8B FP16 @ 8K should exceed 16 GB VRAM (${llm8bFp16.toFixed(1)} GB)`);
  assert.ok(llm14bQ4_16k <= 12, `14B Q4_K_M @ 16K should fit in 12 GB VRAM (${llm14bQ4_16k.toFixed(1)} GB)`);
  assert.ok(llm14bQ4_128k > 12, `14B Q4_K_M @ 128K should exceed 12 GB VRAM due to KV cache (${llm14bQ4_128k.toFixed(1)} GB)`);
  console.log(`✓ Local LLM VRAM & KV-Cache Math OK (8B Q4=${llm8bQ4.toFixed(1)}GB, 14B Q4@16K=${llm14bQ4_16k.toFixed(1)}GB, 14B Q4@128K=${llm14bQ4_128k.toFixed(1)}GB).`);
}

// 5. Mathematical Accuracy Audit — Q-Learning Maze Mouse Convergence
{
  const maze = [
    'S..#......#',
    '##.#.####.#',
    '.....#....#',
    '.#####.##.#',
    '.....#..T.#',
    '####.##.#.#',
    '...T....#..',
    '.#.####.##.',
    '..........C',
  ];
  const R = maze.length;
  const C = maze[0].length;
  const dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const q = Array.from({ length: R }, () => Array.from({ length: C }, () => [0, 0, 0, 0]));
  let eps = 0.55;
  let bestSteps = 999;

  for (let ep = 0; ep < 220; ep++) {
    let r = 0;
    let c = 0;
    for (let step = 1; step <= 180; step++) {
      const qv = q[r][c];
      let a: number;
      if (Math.random() < eps) {
        a = Math.floor(Math.random() * 4);
      } else {
        const mx = Math.max(...qv);
        a = qv.indexOf(mx);
      }
      const nr = r + dirs[a][0];
      const nc = c + dirs[a][1];
      let nextR = r;
      let nextC = c;
      let reward = -1;
      let done = false;
      if (nr < 0 || nr >= R || nc < 0 || nc >= C || maze[nr][nc] === '#') {
        reward = -5;
      } else {
        nextR = nr;
        nextC = nc;
        if (maze[nextR][nextC] === 'C') {
          reward = 100;
          done = true;
          if (step < bestSteps) bestSteps = step;
        } else if (maze[nextR][nextC] === 'T') {
          reward = -60;
          done = true;
        }
      }
      const nextMax = done ? 0 : Math.max(...q[nextR][nextC]);
      q[r][c][a] += 0.25 * (reward + 0.94 * nextMax - q[r][c][a]);
      r = nextR;
      c = nextC;
      if (done) break;
    }
    eps = Math.max(0.04, eps * 0.985);
  }
  assert.ok(bestSteps <= 32, `Q-Learning mouse should solve starter maze in <=32 steps, best was ${bestSteps}`);
  console.log(`✓ Maze Mouse Q-Learning Convergence OK: best learned path = ${bestSteps} steps.`);
}

console.log('\nALL ACCURACY & INTEGRITY CHECKS PASSED!');
