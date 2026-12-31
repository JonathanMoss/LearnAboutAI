import { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, Pause, Play, RefreshCw, Sparkles } from 'lucide-react';

// Cell types: 0 = empty, 1 = wall, 2 = trap, 3 = cheese, 4 = start
type CellType = 0 | 1 | 2 | 3 | 4;
type BrushTool = 'wall' | 'trap' | 'cheese' | 'start' | 'erase';
type MazePresetKey = 'starter' | 'complex' | 'gauntlet';

const ROWS = 9;
const COLS = 11;

const PRESET_MAZES: Record<MazePresetKey, string[]> = {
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

function parseMaze(rows: string[]): { grid: CellType[][]; start: [number, number] } {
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

function createQTable(): number[][][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => [0, 0, 0, 0])
  );
}

// Actions: 0=Up, 1=Right, 2=Down, 3=Left
const DIRS: Array<[number, number]> = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export function MazeMouseLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [preset, setPreset] = useState<MazePresetKey>('complex');
  const [brush, setBrush] = useState<BrushTool>('wall');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(8);
  const [epsilon, setEpsilon] = useState(0.55);
  const [autoDecay, setAutoDecay] = useState(true);
  const [alpha, setAlpha] = useState(0.25);
  const [gamma, setGamma] = useState(0.94);
  const [showHeatmap, setShowHeatmap] = useState(true);

  const [stats, setStats] = useState({
    episodes: 0,
    wins: 0,
    bestSteps: null as number | null,
    lastSteps: 0,
    currentEpsilon: 0.55,
    historySteps: [] as number[],
  });

  // Mutable simulation state held in ref for buttery 60 FPS updates
  const simRef = useRef({
    ...parseMaze(PRESET_MAZES.complex),
    q: createQTable(),
    mouseR: 0,
    mouseC: 0,
    stepsInEp: 0,
    trail: [] as Array<[number, number]>,
    episodes: 0,
    wins: 0,
    bestSteps: null as number | null,
    lastSteps: 0,
    eps: 0.55,
    historySteps: [] as number[],
  });

  // Keep user sliders synced into ref
  const paramsRef = useRef({ alpha, gamma, autoDecay, speed, showHeatmap });
  paramsRef.current = { alpha, gamma, autoDecay, speed, showHeatmap };

  const syncStats = useCallback(() => {
    const s = simRef.current;
    setStats({
      episodes: s.episodes,
      wins: s.wins,
      bestSteps: s.bestSteps,
      lastSteps: s.lastSteps,
      currentEpsilon: s.eps,
      historySteps: [...s.historySteps],
    });
  }, []);

  const stepOne = useCallback(() => {
    const s = simRef.current;
    const { alpha: lr, gamma: disc, autoDecay: decay } = paramsRef.current;

    const r = s.mouseR;
    const c = s.mouseC;
    const qValues = s.q[r][c];

    // Epsilon-greedy action selection
    let action: number;
    if (Math.random() < s.eps) {
      action = Math.floor(Math.random() * 4);
    } else {
      const maxQ = Math.max(...qValues);
      const bestActions = [0, 1, 2, 3].filter((a) => Math.abs(qValues[a] - maxQ) < 1e-6);
      action = bestActions[Math.floor(Math.random() * bestActions.length)];
    }

    const [dr, dc] = DIRS[action];
    const nr = r + dr;
    const nc = c + dc;

    let nextR = r;
    let nextC = c;
    let reward = -1;
    let done = false;
    let won = false;

    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || s.grid[nr][nc] === 1) {
      reward = -5; // bumped wall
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

    // Q-Learning Bellman update
    const nextMaxQ = done ? 0 : Math.max(...s.q[nextR][nextC]);
    s.q[r][c][action] = s.q[r][c][action] + lr * (reward + disc * nextMaxQ - s.q[r][c][action]);

    s.mouseR = nextR;
    s.mouseC = nextC;
    s.stepsInEp += 1;
    s.trail.push([nextR, nextC]);
    if (s.trail.length > 45) s.trail.shift();

    if (done || s.stepsInEp >= 180) {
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
      if (decay) {
        s.eps = Math.max(0.04, s.eps * 0.985);
      }
      s.mouseR = s.start[0];
      s.mouseC = s.start[1];
      s.stepsInEp = 0;
      s.trail = [[s.start[0], s.start[1]]];
    }
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = simRef.current;
    const w = canvas.width;
    const h = canvas.height;
    const tileW = w / COLS;
    const tileH = h / ROWS;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * tileW;
        const y = r * tileH;
        const tile = s.grid[r][c];

        if (tile === 1) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 3, y + 3, tileW - 6, 4);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);

          // Q-Value heatmap & best policy arrow
          if (paramsRef.current.showHeatmap && tile !== 3 && tile !== 2) {
            const qv = s.q[r][c];
            const maxQ = Math.max(...qv);
            const minQ = Math.min(...qv);
            if (Math.abs(maxQ) > 0.05 || Math.abs(minQ) > 0.05) {
              const norm = Math.max(-1, Math.min(1, maxQ / 85));
              if (norm > 0) {
                ctx.fillStyle = `rgba(16, 185, 129, ${0.12 + norm * 0.52})`;
              } else {
                ctx.fillStyle = `rgba(239, 68, 68, ${0.1 + Math.abs(norm) * 0.42})`;
              }
              ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);

              // Policy arrow
              const bestA = qv.indexOf(maxQ);
              const [dr, dc] = DIRS[bestA];
              const cx = x + tileW / 2;
              const cy = y + tileH / 2;
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(cx - dc * 6, cy - dr * 6);
              ctx.lineTo(cx + dc * 8, cy + dr * 8);
              ctx.stroke();

              // Arrow head
              ctx.beginPath();
              ctx.arc(cx + dc * 8, cy + dr * 8, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = '#ffffff';
              ctx.fill();
            }
          }

          if (tile === 4) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
            ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
            ctx.fillStyle = '#a5b4fc';
            ctx.font = 'bold 10px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('START', x + tileW / 2, y + 12);
          } else if (tile === 3) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
            ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
            ctx.font = `${Math.round(tileH * 0.58)}px system-ui`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🧀', x + tileW / 2, y + tileH / 2 + 1);
          } else if (tile === 2) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
            ctx.font = `${Math.round(tileH * 0.52)}px system-ui`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', x + tileW / 2, y + tileH / 2 + 1);
          }
        }
      }
    }

    // Draw recent mouse trail
    if (s.trail.length > 1) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      s.trail.forEach(([tr, tc], idx) => {
        const px = tc * tileW + tileW / 2;
        const py = tr * tileH + tileH / 2;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Draw AI Mouse
    const mx = s.mouseC * tileW + tileW / 2;
    const my = s.mouseR * tileH + tileH / 2;
    ctx.beginPath();
    ctx.arc(mx, my, Math.min(tileW, tileH) * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.font = `${Math.round(tileH * 0.54)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐭', mx, my + 1);
  }, []);

  useEffect(() => {
    draw();
  }, [draw, showHeatmap]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let frameCount = 0;
    const tick = () => {
      const stepsPerFrame = paramsRef.current.speed;
      for (let i = 0; i < stepsPerFrame; i++) {
        stepOne();
      }
      draw();
      frameCount += 1;
      if (frameCount % 6 === 0) {
        syncStats();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [running, stepOne, draw, syncStats]);

  const loadPreset = (key: MazePresetKey) => {
    setPreset(key);
    const parsed = parseMaze(PRESET_MAZES[key]);
    simRef.current = {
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
      eps: epsilon,
      historySteps: [],
    };
    syncStats();
    draw();
  };

  const resetBrainOnly = () => {
    const s = simRef.current;
    s.q = createQTable();
    s.mouseR = s.start[0];
    s.mouseC = s.start[1];
    s.stepsInEp = 0;
    s.trail = [s.start];
    s.episodes = 0;
    s.wins = 0;
    s.bestSteps = null;
    s.eps = epsilon;
    s.historySteps = [];
    syncStats();
    draw();
  };

  const trainBurst = (episodeTarget: number) => {
    const s = simRef.current;
    const startEp = s.episodes;
    let guard = 0;
    while (s.episodes < startEp + episodeTarget && guard < episodeTarget * 220) {
      stepOne();
      guard += 1;
    }
    syncStats();
    draw();
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;

    const s = simRef.current;
    if (brush === 'start') {
      // Clear old start
      for (let rr = 0; rr < ROWS; rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          if (s.grid[rr][cc] === 4) s.grid[rr][cc] = 0;
        }
      }
      s.grid[r][c] = 4;
      s.start = [r, c];
      s.mouseR = r;
      s.mouseC = c;
    } else if (brush === 'wall') {
      if (s.grid[r][c] !== 4 && s.grid[r][c] !== 3) {
        s.grid[r][c] = s.grid[r][c] === 1 ? 0 : 1;
      }
    } else if (brush === 'trap') {
      if (s.grid[r][c] !== 4) s.grid[r][c] = s.grid[r][c] === 2 ? 0 : 2;
    } else if (brush === 'cheese') {
      if (s.grid[r][c] !== 4) s.grid[r][c] = 3;
    } else {
      if (s.grid[r][c] !== 4) s.grid[r][c] = 0;
    }
    draw();
  };

  const handleEpsilonSlider = (val: number) => {
    setEpsilon(val);
    simRef.current.eps = val;
    syncStats();
  };

  const winRate = stats.episodes > 0 ? Math.round((stats.wins / stats.episodes) * 100) : 0;

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div className="lab-toolbar">
          <div className="btn-group">
            {(['starter', 'complex', 'gauntlet'] as MazePresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`chip-btn ${preset === key ? 'active' : ''}`}
                onClick={() => loadPreset(key)}
              >
                {key === 'starter' ? 'Starter Maze' : key === 'complex' ? 'Complex Lab' : 'Trap Gauntlet'}
              </button>
            ))}
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : 'Train'}
            </button>
            <button type="button" className="btn btn-accent btn-sm" onClick={() => trainBurst(50)}>
              <FastForward size={14} /> +50 Episodes
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetBrainOnly}>
              <RefreshCw size={14} /> Reset Brain
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={550}
          height={405}
          className="lab-canvas clickable"
          onClick={handleCanvasClick}
          aria-label="Interactive Reinforcement Learning Maze Mouse simulation"
        />

        <div className="lab-toolbar bottom">
          <span className="control-inline-label">Edit Maze Live:</span>
          <div className="btn-group">
            {(
              [
                ['wall', '🧱 Wall'],
                ['trap', '⚡ Trap (-60)'],
                ['cheese', '🧀 Cheese (+100)'],
                ['start', '🚩 Start'],
                ['erase', '🧹 Erase'],
              ] as Array<[BrushTool, string]>
            ).map(([tool, label]) => (
              <button
                key={tool}
                type="button"
                className={`chip-btn ${brush === tool ? 'active' : ''}`}
                onClick={() => setBrush(tool)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lab-controls">
        <div className="metrics-grid-3">
          <div className="metric-box">
            <span>Episodes</span>
            <strong>{stats.episodes}</strong>
          </div>
          <div className="metric-box">
            <span>Best Path</span>
            <strong className="text-good">{stats.bestSteps ? `${stats.bestSteps} steps` : '—'}</strong>
          </div>
          <div className="metric-box">
            <span>Cheese Rate</span>
            <strong>{winRate}%</strong>
          </div>
        </div>

        <div className="control-block">
          <div className="slider-header">
            <label htmlFor="maze-speed">Simulation Speed</label>
            <strong>{speed}x</strong>
          </div>
          <input
            id="maze-speed"
            type="range"
            min={1}
            max={40}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />

          <div className="slider-header">
            <label htmlFor="maze-eps">Exploration (Epsilon ε)</label>
            <strong>{Math.round(stats.currentEpsilon * 100)}%</strong>
          </div>
          <input
            id="maze-eps"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={Number(stats.currentEpsilon.toFixed(2))}
            onChange={(e) => handleEpsilonSlider(Number(e.target.value))}
          />

          <div className="slider-header">
            <label htmlFor="maze-alpha">Learning Rate (α)</label>
            <strong>{alpha.toFixed(2)}</strong>
          </div>
          <input
            id="maze-alpha"
            type="range"
            min={0.05}
            max={0.8}
            step={0.05}
            value={alpha}
            onChange={(e) => setAlpha(Number(e.target.value))}
          />

          <div className="slider-header">
            <label htmlFor="maze-gamma">Future Focus (Discount γ)</label>
            <strong>{gamma.toFixed(2)}</strong>
          </div>
          <input
            id="maze-gamma"
            type="range"
            min={0.5}
            max={0.99}
            step={0.01}
            value={gamma}
            onChange={(e) => setGamma(Number(e.target.value))}
          />

          <label className="checkbox-row">
            <input type="checkbox" checked={autoDecay} onChange={(e) => setAutoDecay(e.target.checked)} />
            <span>Auto-decay Exploration as mouse learns</span>
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked={showHeatmap} onChange={(e) => setShowHeatmap(e.target.checked)} />
            <span>Show Q-Value Heatmap &amp; Policy Arrows</span>
          </label>
        </div>

        <div className="chart-box">
          <span className="mini-caption">Steps per Episode (Drops as Mouse Learns Shortcut)</span>
          <svg viewBox="0 0 260 66" className="sparkline-svg">
            {stats.historySteps.length > 1 && (
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={stats.historySteps
                  .map((stepsVal, idx) => {
                    const x = (idx / Math.max(1, stats.historySteps.length - 1)) * 252 + 4;
                    const y = 60 - (Math.min(180, stepsVal) / 180) * 52;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ')}
              />
            )}
          </svg>
        </div>

        <div className="lab-insight">
          <Sparkles size={16} />
          <p>
            Hit <strong>+50 Episodes</strong> to watch green Q-values ripple backward from the cheese, then drop a wall right onto the mouse&apos;s best path to watch it adapt!
          </p>
        </div>
      </div>
    </div>
  );
}
