// Cell types: 0 = empty, 1 = wall, 2 = trap, 3 = cheese, 4 = start
export type CellType = 0 | 1 | 2 | 3 | 4;
export type MazePresetKey = 'starter' | 'complex' | 'gauntlet';

export const ROWS = 9;
export const COLS = 11;
export const MAX_EPISODE_STEPS = 180;

export const PRESET_MAZES: Record<MazePresetKey, string[]> = {
  starter: [
    'S..#......#',
    '##.#.####.#',
    '.....#....#',
    '.#####.##.#',
    '.....#..T.#',
    '####.##.#.#',
    '...T....#..',
    '.#.####.##.',
    '..........C',
  ],
  complex: [
    'S..#.....T#',
    '.#.#.###.##',
    '.#...#....#',
    '.###.#.##.#',
    '...T.#..#..',
    '##.####.##.',
    '#....#....#',
    '#.##.#.##.#',
    '#..T.....#C',
  ],
  gauntlet: [
    'S....#...T#',
    '###..#.#.##',
    '..T..#.#..#',
    '.###...##.#',
    '...#.##...#',
    '##.#..T.#.#',
    '#..####.#..',
    '#.....#.##.',
    '###.T.....C',
  ],
};

// Actions: 0=Up, 1=Right, 2=Down, 3=Left
export const DIRS: Array<[number, number]> = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export interface MazeSimState {
  grid: CellType[][];
  start: [number, number];
  q: number[][][];
  mouseR: number;
  mouseC: number;
  stepsInEp: number;
  trail: Array<[number, number]>;
  episodes: number;
  wins: number;
  bestSteps: number | null;
  lastSteps: number;
  eps: number;
  historySteps: number[];
}

export interface MazeStepParams {
  alpha: number;
  gamma: number;
  autoDecay: boolean;
}

export function parseMaze(rows: string[]): { grid: CellType[][]; start: [number, number] } {
  let start: [number, number] = [0, 0];
  const grid: CellType[][] = rows.map((line, r) =>
    line.split('').map((ch, c) => {
      if (ch === '#') return 1;
      if (ch === 'T') return 2;
      if (ch === 'C') return 3;
      if (ch === 'S') {
        start = [r, c];
        return 4;
      }
      return 0;
    })
  );
  return { grid, start };
}

export function createQTable(): number[][][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => [0, 0, 0, 0])
  );
}

export function createMazeSimState(preset: MazePresetKey, initialEpsilon = 0.55): MazeSimState {
  const parsed = parseMaze(PRESET_MAZES[preset]);
  return {
    ...parsed,
    q: createQTable(),
    mouseR: parsed.start[0],
    mouseC: parsed.start[1],
    stepsInEp: 0,
    trail: [parsed.start],
    episodes: 0,
    wins: 0,
    bestSteps: null,
    lastSteps: 0,
    eps: initialEpsilon,
    historySteps: [],
  };
}

function chooseEpsilonGreedyAction(qValues: number[], eps: number, rng: () => number): number {
  if (rng() < eps) {
    return Math.floor(rng() * 4);
  }
  const maxQ = Math.max(...qValues);
  const bestActions = [0, 1, 2, 3].filter((a) => Math.abs(qValues[a] - maxQ) < 1e-6);
  return bestActions[Math.floor(rng() * bestActions.length)];
}

export function stepMazeSim(
  s: MazeSimState,
  params: MazeStepParams,
  rng: () => number = Math.random
): void {
  const r = s.mouseR;
  const c = s.mouseC;
  const action = chooseEpsilonGreedyAction(s.q[r][c], s.eps, rng);

  const [dr, dc] = DIRS[action];
  const nr = r + dr;
  const nc = c + dc;

  let nextR = r;
  let nextC = c;
  let reward = -1;
  let done = false;
  let won = false;

  if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || s.grid[nr][nc] === 1) {
    reward = -5;
  } else {
    nextR = nr;
    nextC = nc;
    const tile = s.grid[nextR][nextC];
    if (tile === 3) {
      reward = 100;
      done = true;
      won = true;
    } else if (tile === 2) {
      reward = -60;
      done = true;
    }
  }

  const nextMaxQ = done ? 0 : Math.max(...s.q[nextR][nextC]);
  s.q[r][c][action] += params.alpha * (reward + params.gamma * nextMaxQ - s.q[r][c][action]);

  s.mouseR = nextR;
  s.mouseC = nextC;
  s.stepsInEp += 1;
  s.trail.push([nextR, nextC]);
  if (s.trail.length > 45) s.trail.shift();

  if (done || s.stepsInEp >= MAX_EPISODE_STEPS) {
    s.episodes += 1;
    s.lastSteps = s.stepsInEp;
    if (won) {
      s.wins += 1;
      if (s.bestSteps === null || s.stepsInEp < s.bestSteps) {
        s.bestSteps = s.stepsInEp;
      }
    }
    s.historySteps.push(s.stepsInEp);
    if (s.historySteps.length > 50) s.historySteps.shift();
    if (params.autoDecay) {
      s.eps = Math.max(0.04, s.eps * 0.985);
    }
    s.mouseR = s.start[0];
    s.mouseC = s.start[1];
    s.stepsInEp = 0;
    s.trail = [[s.start[0], s.start[1]]];
  }
}
