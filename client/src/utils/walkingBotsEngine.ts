// Compact Feedforward Neural Net: 6 inputs -> 6 hidden -> 4 joint motor outputs (70 weights)
export const IN_SIZE = 6;
export const HIDDEN_SIZE = 6;
export const OUT_SIZE = 4;
export const GENOME_LEN = IN_SIZE * HIDDEN_SIZE + HIDDEN_SIZE + HIDDEN_SIZE * OUT_SIZE + OUT_SIZE;

export const START_X = 70;
export const GROUND_Y = 232;
export const EPISODE_TICKS = 340;

export interface JointNode {
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface WalkerBot {
  id: number;
  genome: Float32Array;
  nodes: JointNode[];
  phase: number;
  uprightTicks: number;
  maxX: number;
  fitness: number;
  fallen: boolean;
  lastInputs: number[];
  lastHidden: number[];
  lastOutputs: number[];
}

export function createRandomGenome(rng: () => number = Math.random): Float32Array {
  const g = new Float32Array(GENOME_LEN);
  for (let i = 0; i < GENOME_LEN; i++) {
    g[i] = (rng() * 2 - 1) * 1.35;
  }
  return g;
}

export function evalBrain(genome: Float32Array, inputs: number[]) {
  let idx = 0;
  const hidden = new Array<number>(HIDDEN_SIZE);
  for (let h = 0; h < HIDDEN_SIZE; h++) {
    let sum = 0;
    for (let i = 0; i < IN_SIZE; i++) {
      sum += inputs[i] * genome[idx++];
    }
    sum += genome[idx++];
    hidden[h] = Math.tanh(sum);
  }
  const outputs = new Array<number>(OUT_SIZE);
  for (let o = 0; o < OUT_SIZE; o++) {
    let sum = 0;
    for (let h = 0; h < HIDDEN_SIZE; h++) {
      sum += hidden[h] * genome[idx++];
    }
    sum += genome[idx++];
    outputs[o] = Math.tanh(sum);
  }
  return { hidden, outputs };
}

export function spawnBot(id: number, genome: Float32Array): WalkerBot {
  const hipY = GROUND_Y - 56;
  const makeNode = (x: number, y: number): JointNode => ({ x, y, px: x, py: y });
  return {
    id,
    genome,
    nodes: [
      makeNode(START_X, hipY - 34),
      makeNode(START_X, hipY),
      makeNode(START_X - 8, hipY + 28),
      makeNode(START_X - 10, hipY + 56),
      makeNode(START_X + 8, hipY + 28),
      makeNode(START_X + 10, hipY + 56),
    ],
    phase: 0,
    uprightTicks: 0,
    maxX: START_X,
    fitness: 0,
    fallen: false,
    lastInputs: [0, 0, 0, 0, 0, 0],
    lastHidden: [0, 0, 0, 0, 0, 0],
    lastOutputs: [0, 0, 0, 0],
  };
}

function solveDistance(a: JointNode, b: JointNode, targetLen: number, stiffness = 0.72): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const diff = ((dist - targetLen) / dist) * 0.5 * stiffness;
  const ox = dx * diff;
  const oy = dy * diff;
  a.x += ox;
  a.y += oy;
  b.x -= ox;
  b.y -= oy;
}

function applyBotConstraints(n: JointNode[], outputs: number[]): void {
  const leftHipMuscleLen = 58 + outputs[0] * 18;
  const rightHipMuscleLen = 58 + outputs[1] * 18;
  const leftLegStrideLen = 52 + outputs[2] * 16;
  const rightLegStrideLen = 52 + outputs[3] * 16;
  const footSpreadLen = 30 + (outputs[0] - outputs[1]) * 19;

  for (let iter = 0; iter < 5; iter++) {
    solveDistance(n[0], n[1], 34, 0.92);
    solveDistance(n[1], n[2], 29, 0.92);
    solveDistance(n[2], n[3], 29, 0.92);
    solveDistance(n[1], n[4], 29, 0.92);
    solveDistance(n[4], n[5], 29, 0.92);

    solveDistance(n[0], n[2], leftHipMuscleLen, 0.16);
    solveDistance(n[0], n[4], rightHipMuscleLen, 0.16);
    solveDistance(n[1], n[3], leftLegStrideLen, 0.22);
    solveDistance(n[1], n[5], rightLegStrideLen, 0.22);
    solveDistance(n[3], n[5], Math.max(12, footSpreadLen), 0.14);

    if (n[3].y >= GROUND_Y - 1.5) n[1].x += outputs[0] * 0.16;
    if (n[5].y >= GROUND_Y - 1.5) n[1].x += outputs[1] * 0.16;

    for (let i = 0; i < n.length; i++) {
      const node = n[i];
      if (node.y > GROUND_Y) {
        node.y = GROUND_Y;
        const dx = node.x - node.px;
        const grip = i === 3 || i === 5 ? 0.22 : 0.65;
        node.px = node.x - dx * grip;
      }
      if (node.x < 24) node.x = 24;
    }
  }
}

export function stepBotPhysics(bot: WalkerBot, gravity: number): void {
  const n = bot.nodes;
  bot.phase += 0.14;

  const torsoTilt = Math.atan2(n[0].x - n[1].x, -(n[0].y - n[1].y));
  const hipHeight = Math.max(0, Math.min(1, (GROUND_Y - n[1].y) / 70));
  const inputs = [
    Math.sin(bot.phase),
    Math.cos(bot.phase),
    Math.max(-1, Math.min(1, torsoTilt)),
    hipHeight * 2 - 1,
    n[3].y >= GROUND_Y - 2 ? 1 : -1,
    n[5].y >= GROUND_Y - 2 ? 1 : -1,
  ];
  const { hidden, outputs } = evalBrain(bot.genome, inputs);
  bot.lastInputs = inputs;
  bot.lastHidden = hidden;
  bot.lastOutputs = outputs;

  for (const node of n) {
    const vx = (node.x - node.px) * 0.965;
    const vy = (node.y - node.py) * 0.965;
    node.px = node.x;
    node.py = node.y;
    node.x += vx;
    node.y += vy + gravity;
  }

  n[0].x += Math.max(-0.45, Math.min(0.45, -torsoTilt * 0.35));
  applyBotConstraints(n, outputs);

  const distMeters = Math.max(0, (n[1].x - START_X) / 28);
  if (n[1].x > bot.maxX) bot.maxX = n[1].x;
  if (n[0].y < GROUND_Y - 46 && n[1].y < GROUND_Y - 26) {
    bot.uprightTicks += 1;
  } else if (n[0].y > GROUND_Y - 16) {
    bot.fallen = true;
  }

  const maxDistMeters = Math.max(0, (bot.maxX - START_X) / 28);
  const uprightScore = (bot.uprightTicks / EPISODE_TICKS) * 3.5;
  bot.fitness = Math.max(
    0,
    maxDistMeters * 2.2 + distMeters * 0.8 + uprightScore - (bot.fallen ? 1.2 : 0)
  );
}

export function evolveNextGeneration(
  bots: WalkerBot[],
  mutationRate: number,
  mutationStrength: number,
  rng: () => number = Math.random
): { nextBots: WalkerBot[]; bestFit: number; avgFit: number } {
  const sorted = [...bots].sort((a, b) => b.fitness - a.fitness);
  const bestFit = sorted[0]?.fitness ?? 0;
  const avgFit = sorted.reduce((acc, b) => acc + b.fitness, 0) / Math.max(1, sorted.length);

  const popSize = bots.length;
  const nextBots: WalkerBot[] = [];

  for (let e = 0; e < Math.min(2, sorted.length); e++) {
    nextBots.push(spawnBot(e, new Float32Array(sorted[e].genome)));
  }

  const pickParent = () => {
    const pool = Math.max(4, Math.floor(sorted.length * 0.45));
    const a = sorted[Math.floor(rng() * Math.min(pool, sorted.length))];
    const b = sorted[Math.floor(rng() * Math.min(pool, sorted.length))];
    return a.fitness >= b.fitness ? a : b;
  };

  while (nextBots.length < popSize) {
    const p1 = pickParent();
    const p2 = pickParent();
    const child = new Float32Array(GENOME_LEN);
    for (let i = 0; i < GENOME_LEN; i++) {
      let gene = rng() < 0.5 ? p1.genome[i] : p2.genome[i];
      if (rng() < mutationRate) {
        const gauss = (rng() + rng() + rng() - 1.5) * 1.15;
        gene += gauss * mutationStrength;
      }
      child[i] = Math.max(-3.5, Math.min(3.5, gene));
    }
    nextBots.push(spawnBot(nextBots.length, child));
  }

  return { nextBots, bestFit, avgFit };
}
