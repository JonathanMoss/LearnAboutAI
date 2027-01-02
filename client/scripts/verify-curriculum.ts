import assert from 'node:assert/strict';
import {
  CURRICULUM_MODULES,
  MODULE_REFERENCES,
  stripRichInlineSyntax,
} from '@learn-about-ai/shared';
import {
  DOWNLOADABLE_RESOURCES,
  buildModuleStudyGuide,
  renderMarkdownToHtml,
} from '../src/data/resources.ts';
import {
  HARDWARE_PRESETS,
  MODEL_CHOICES,
  QUANT_CHOICES,
  calculateLocalLlmFit,
} from '../src/utils/localLlmSizing.ts';
import { createMazeSimState, stepMazeSim } from '../src/utils/mazeMouseEngine.ts';
import { type NetWeights, trainBatch } from '../src/utils/neuralNetEngine.ts';

console.log('Running LearnAboutAI Accuracy & Curriculum Integrity Verification...\n');

// 1. Structural & Pedagogical Integrity across all 12 modules
assert.equal(CURRICULUM_MODULES.length, 12, 'Expected 12 curriculum modules');
const moduleIds = new Set(CURRICULUM_MODULES.map((m) => m.id));
let totalQuestions = 0;
let totalVariants = 0;
const answerIndexCounts = [0, 0, 0, 0];

for (const mod of CURRICULUM_MODULES) {
  assert.ok(mod.sections.length >= 4, `${mod.id} should have at least 4 walkthrough sections`);
  assert.ok(mod.quiz.length >= 5, `${mod.id} should have at least 5 mastery quiz questions`);
  assert.ok(
    typeof mod.lastReviewed === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(mod.lastReviewed),
    `${mod.id} must have an ISO lastReviewed date (YYYY-MM-DD)`
  );

  const sectionIds = new Set(mod.sections.map((s) => s.id));
  assert.equal(sectionIds.size, mod.sections.length, `${mod.id} has duplicate section IDs`);

  for (const prereq of mod.prerequisites) {
    assert.ok(moduleIds.has(prereq), `${mod.id} references unknown prerequisite ${prereq}`);
    assert.notEqual(prereq, mod.id, `${mod.id} cannot list itself as a prerequisite`);
  }

  for (const sec of mod.sections) {
    for (const lvl of ['explorer', 'standard', 'pro'] as const) {
      assert.ok(sec.body[lvl].trim().length > 80, `${sec.id} (${lvl}) body is too short`);
      assert.ok(
        sec.keyTakeaway[lvl].trim().length > 20,
        `${sec.id} (${lvl}) keyTakeaway is too short`
      );
    }
  }

  for (const q of mod.quiz) {
    totalQuestions += 1;
    assert.ok(
      sectionIds.has(q.sectionId),
      `${q.id} links to missing sectionId ${q.sectionId} in ${mod.id}`
    );
    assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `${q.id} correctIndex out of range`);
    answerIndexCounts[q.correctIndex] += 1;
    assert.equal(new Set(q.options).size, 4, `${q.id} has duplicate options`);
    assert.ok(q.explanation.trim().length > 20, `${q.id} needs a clear explanation`);

    if (q.retryVariant) {
      totalVariants += 1;
      assert.equal(q.retryVariant.options.length, 4, `${q.id} retryVariant must have 4 options`);
      assert.ok(
        q.retryVariant.correctIndex >= 0 && q.retryVariant.correctIndex < 4,
        `${q.id} retryVariant index invalid`
      );
      answerIndexCounts[q.retryVariant.correctIndex] += 1;
      assert.notEqual(
        q.retryVariant.prompt,
        q.prompt,
        `${q.id} retryVariant should differ from primary prompt`
      );
    }
  }

  const refs = mod.references ?? MODULE_REFERENCES[mod.id] ?? [];
  assert.ok(refs.length >= 1, `${mod.id} must have at least 1 verified primary-source reference`);
  for (const ref of refs) {
    assert.ok(/^https?:\/\//.test(ref.url), `${mod.id} reference URL invalid: ${ref.url}`);
  }

  const guide = buildModuleStudyGuide(mod, 'standard');
  assert.ok(
    guide.includes(mod.title) && guide.includes('Key Takeaway'),
    `Study guide failed for ${mod.id}`
  );

  // Verify zero unmatched/leaked raw markdown using the production RichInline parser
  const allTexts: Array<[string, string]> = [
    [`${mod.id}.subtitle`, mod.subtitle],
    [`${mod.id}.labGoal`, mod.labGoal],
    ...mod.sections.flatMap(
      (s): Array<[string, string]> => [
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
      ]
    ),
    ...mod.quiz.flatMap(
      (q): Array<[string, string]> => [
        [`${q.id}.prompt`, q.prompt],
        [`${q.id}.explanation`, q.explanation],
        ...q.options.map((o, idx): [string, string] => [`${q.id}.opt[${idx}]`, o]),
        ...(q.retryVariant
          ? [
              [`${q.id}.retry.prompt`, q.retryVariant.prompt] as [string, string],
              [`${q.id}.retry.explanation`, q.retryVariant.explanation] as [string, string],
              ...q.retryVariant.options.map((o, idx): [string, string] => [
                `${q.id}.retry.opt[${idx}]`,
                o,
              ]),
            ]
          : []),
      ]
    ),
  ];
  for (const [label, raw] of allTexts) {
    const plain = stripRichInlineSyntax(raw);
    assert.ok(
      !plain.includes('**'),
      `Leaked raw '**' after RichText parsing in ${label}: ${plain}`
    );
    assert.ok(
      !plain.includes('`'),
      `Leaked raw backtick after RichText parsing in ${label}: ${plain}`
    );
  }
}

console.log(
  `✓ Curriculum Integrity OK: ${CURRICULUM_MODULES.length} modules, ${totalQuestions} primary questions, ${totalVariants} retry variants, 0 broken section links.`
);

// 1b. Answer-position balance guard across all primary & retry questions
const totalGradedItems = totalQuestions + totalVariants;
const maxAllowedPerIndex = Math.floor(totalGradedItems * 0.45);
for (let idx = 0; idx < 4; idx += 1) {
  assert.ok(
    answerIndexCounts[idx] >= 15,
    `Answer index ${idx} appears only ${answerIndexCounts[idx]} times (minimum 15) — distribution: [${answerIndexCounts.join(', ')}]`
  );
  assert.ok(
    answerIndexCounts[idx] <= maxAllowedPerIndex,
    `Answer index ${idx} appears ${answerIndexCounts[idx]} times (max ${maxAllowedPerIndex}) — distribution: [${answerIndexCounts.join(', ')}]`
  );
}
console.log(
  `✓ Answer-Position Balance OK: [${answerIndexCounts.join(', ')}] across ${totalGradedItems} items.`
);

// 2. Downloadable Resources & Rendered PDF/Print HTML Audit
assert.ok(DOWNLOADABLE_RESOURCES.length >= 8, 'Expected at least 8 downloadable toolkit resources');
for (const r of DOWNLOADABLE_RESOURCES) {
  assert.ok(r.content.trim().length > 300, `Resource ${r.id} content looks unexpectedly short`);
  const rendered = renderMarkdownToHtml(r.content);
  assert.ok(rendered.includes('<h1>'), `Resource ${r.id} should render <h1> heading`);
  assert.ok(!/^##\s/m.test(rendered), `Resource ${r.id} leaked raw markdown heading`);
  assert.ok(!rendered.includes('|---|'), `Resource ${r.id} leaked raw markdown table separator`);
}
console.log(
  `✓ Downloadable Toolkit & Rendered Print/PDF HTML OK: ${DOWNLOADABLE_RESOURCES.length} guides/templates verified.`
);

// 3. Production Neural Network Engine Audit — XOR Backprop
{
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
  const { loss } = trainBatch(seedNet, 'XOR', 2.2, 1800);
  assert.ok(loss < 0.02, `XOR neural net should converge below 0.02 loss, got ${loss}`);
  console.log(
    `✓ Production Neural Network XOR Backprop OK: converged to MSE loss = ${loss.toFixed(4)}.`
  );
}

// 4. Production Local LLM Hardware Sizing Engine Audit
{
  const rtx4070 = HARDWARE_PRESETS.find((h) => h.id === 'rtx4070')!;
  const m8b = MODEL_CHOICES.find((m) => m.id === '8b')!;
  const m14b = MODEL_CHOICES.find((m) => m.id === '14b')!;
  const q4 = QUANT_CHOICES.find((q) => q.id === 'q4')!;
  const fp16 = QUANT_CHOICES.find((q) => q.id === 'fp16')!;

  const llm8bQ4 = calculateLocalLlmFit(rtx4070, m8b, q4, 8);
  const llm8bFp16 = calculateLocalLlmFit(rtx4070, m8b, fp16, 8);
  const llm14bQ4_16k = calculateLocalLlmFit(rtx4070, m14b, q4, 16);
  const llm14bQ4_128k = calculateLocalLlmFit(rtx4070, m14b, q4, 128);

  assert.ok(
    llm8bQ4.totalGb < 8 && llm8bQ4.status === 'gpu',
    `8B Q4_K_M @ 8K should fit in 8 GB VRAM (${llm8bQ4.totalGb.toFixed(1)} GB)`
  );
  assert.ok(
    llm8bFp16.totalGb > 16,
    `8B FP16 @ 8K should exceed 16 GB VRAM (${llm8bFp16.totalGb.toFixed(1)} GB)`
  );
  assert.ok(
    llm14bQ4_16k.totalGb <= 12 && llm14bQ4_16k.status === 'gpu',
    `14B Q4_K_M @ 16K should fit in 12 GB VRAM (${llm14bQ4_16k.totalGb.toFixed(1)} GB)`
  );
  assert.ok(
    llm14bQ4_128k.totalGb > 12 && llm14bQ4_128k.status === 'offload',
    `14B Q4_K_M @ 128K should offload on 12 GB VRAM (${llm14bQ4_128k.totalGb.toFixed(1)} GB)`
  );
  console.log(
    `✓ Production Local LLM VRAM & KV-Cache Math OK (8B Q4=${llm8bQ4.totalGb.toFixed(1)}GB, 14B Q4@16K=${llm14bQ4_16k.totalGb.toFixed(1)}GB, 14B Q4@128K=${llm14bQ4_128k.totalGb.toFixed(1)}GB).`
  );
}

// 5. Production Maze Mouse Q-Learning Engine Audit (seeded deterministic RNG)
{
  let seed = 42;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const sim = createMazeSimState('starter', 0.55);
  let ticks = 0;
  while (sim.episodes < 220 && ticks < 50_000) {
    stepMazeSim(sim, { alpha: 0.25, gamma: 0.94, autoDecay: true }, seededRng);
    ticks += 1;
  }
  assert.ok(
    sim.bestSteps !== null && sim.bestSteps <= 32,
    `Q-Learning mouse should solve starter maze in <=32 steps, best was ${sim.bestSteps}`
  );
  console.log(
    `✓ Production Maze Mouse Q-Learning Convergence OK: best learned path = ${sim.bestSteps} steps.`
  );
}

console.log('\nALL ACCURACY & INTEGRITY CHECKS PASSED!');
