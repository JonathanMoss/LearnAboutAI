export type LogicTask = 'XOR' | 'AND' | 'OR';

export interface NetWeights {
  // 2 inputs -> 3 hidden -> 1 output
  wIH: number[][]; // [3][2]
  bH: number[];    // [3]
  wHO: number[];   // [3]
  bO: number;
}

export interface LogicSample {
  x1: number;
  x2: number;
  y: number;
}

export const LOGIC_TASKS: Record<LogicTask, LogicSample[]> = {
  XOR: [
    { x1: 0, x2: 0, y: 0 },
    { x1: 0, x2: 1, y: 1 },
    { x1: 1, x2: 0, y: 1 },
    { x1: 1, x2: 1, y: 0 },
  ],
  AND: [
    { x1: 0, x2: 0, y: 0 },
    { x1: 0, x2: 1, y: 0 },
    { x1: 1, x2: 0, y: 0 },
    { x1: 1, x2: 1, y: 1 },
  ],
  OR: [
    { x1: 0, x2: 0, y: 0 },
    { x1: 0, x2: 1, y: 1 },
    { x1: 1, x2: 0, y: 1 },
    { x1: 1, x2: 1, y: 1 },
  ],
};

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
}

export function createRandomNet(rng: () => number = Math.random): NetWeights {
  const r = () => (rng() * 2 - 1) * 1.4;
  return {
    wIH: [
      [r(), r()],
      [r(), r()],
      [r(), r()],
    ],
    bH: [r() * 0.5, r() * 0.5, r() * 0.5],
    wHO: [r(), r(), r()],
    bO: r() * 0.4,
  };
}

export function forward(net: NetWeights, x1: number, x2: number): { h: number[]; out: number } {
  const h = net.wIH.map((row, j) => sigmoid(row[0] * x1 + row[1] * x2 + net.bH[j]));
  const zO = h[0] * net.wHO[0] + h[1] * net.wHO[1] + h[2] * net.wHO[2] + net.bO;
  const out = sigmoid(zO);
  return { h, out };
}

export function computeTaskLoss(net: NetWeights, task: LogicTask): number {
  const data = LOGIC_TASKS[task];
  const total = data.reduce((acc, s) => {
    const { out } = forward(net, s.x1, s.x2);
    return acc + (out - s.y) ** 2;
  }, 0);
  return total / data.length;
}

export function trainBatch(
  net: NetWeights,
  task: LogicTask,
  lr: number,
  steps: number
): { next: NetWeights; loss: number } {
  const next: NetWeights = {
    wIH: net.wIH.map((r) => [...r]),
    bH: [...net.bH],
    wHO: [...net.wHO],
    bO: net.bO,
  };
  const data = LOGIC_TASKS[task];
  const n = data.length;
  let loss = computeTaskLoss(next, task);

  for (let s = 0; s < steps; s++) {
    const dwIH = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    const dbH = [0, 0, 0];
    const dwHO = [0, 0, 0];
    let dbO = 0;
    loss = 0;

    for (const sample of data) {
      const { h, out } = forward(next, sample.x1, sample.x2);
      const err = out - sample.y;
      loss += err * err;

      const dOut = err * out * (1 - out) * 2;
      for (let j = 0; j < 3; j++) {
        dwHO[j] += dOut * h[j];
        const dH = dOut * next.wHO[j] * h[j] * (1 - h[j]);
        dwIH[j][0] += dH * sample.x1;
        dwIH[j][1] += dH * sample.x2;
        dbH[j] += dH;
      }
      dbO += dOut;
    }

    for (let j = 0; j < 3; j++) {
      next.wHO[j] -= (lr * dwHO[j]) / n;
      next.wIH[j][0] -= (lr * dwIH[j][0]) / n;
      next.wIH[j][1] -= (lr * dwIH[j][1]) / n;
      next.bH[j] -= (lr * dbH[j]) / n;
    }
    next.bO -= (lr * dbO) / n;
    loss /= n;
  }

  return { next, loss };
}
