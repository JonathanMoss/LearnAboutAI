import { FastForward, Pause, Play, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePageVisible, useReducedMotion } from '../../hooks/useAnimationControl';
import { setupHiDpiCanvas } from '../../utils/canvasSetup';
import {
  COLS,
  type MazePresetKey,
  ROWS,
  createMazeSimState,
  createQTable,
  stepMazeSim,
} from '../../utils/mazeMouseEngine';
import { MazeControlsPanel } from './MazeControlsPanel';
import { drawMazeCanvas } from './mazeMouseRenderer';

const CANVAS_WIDTH = 550;
const CANVAS_HEIGHT = 405;

type BrushTool = 'wall' | 'trap' | 'cheese' | 'start' | 'erase';

export function MazeMouseLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isPageVisible = usePageVisible();
  const [preset, setPreset] = useState<MazePresetKey>('complex');
  const [brush, setBrush] = useState<BrushTool>('wall');
  const [running, setRunning] = useState(() => !prefersReducedMotion);
  const [cursor, setCursor] = useState<[number, number]>([1, 1]);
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
  const simRef = useRef(createMazeSimState('complex', 0.55));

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
    stepMazeSim(simRef.current, paramsRef.current);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!ctx) return;
    drawMazeCanvas(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, simRef.current, showHeatmap);
  }, [showHeatmap]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!running || !isPageVisible) return;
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
  }, [running, isPageVisible, stepOne, draw, syncStats]);

  const loadPreset = (key: MazePresetKey) => {
    setPreset(key);
    simRef.current = createMazeSimState(key, epsilon);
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

  const paintTileAt = (r: number, c: number) => {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;

    const s = simRef.current;
    if (brush === 'start') {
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

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    paintTileAt(r, c);
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const [r, c] = cursor;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCursor([r, Math.max(0, c - 1)]);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCursor([r, Math.min(COLS - 1, c + 1)]);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor([Math.max(0, r - 1), c]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor([Math.min(ROWS - 1, r + 1), c]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      paintTileAt(r, c);
    }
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
                {key === 'starter'
                  ? 'Starter Maze'
                  : key === 'complex'
                    ? 'Complex Lab'
                    : 'Trap Gauntlet'}
              </button>
            ))}
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setRunning((r) => !r)}
            >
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
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          tabIndex={0}
          className="lab-canvas clickable"
          onPointerDown={handleCanvasClick}
          onKeyDown={handleCanvasKeyDown}
          aria-label="Interactive Reinforcement Learning Maze Mouse simulation. Use arrow keys and Enter or Space to paint tiles."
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

      <MazeControlsPanel
        stats={stats}
        winRate={winRate}
        speed={speed}
        alpha={alpha}
        gamma={gamma}
        autoDecay={autoDecay}
        showHeatmap={showHeatmap}
        onSpeedChange={setSpeed}
        onEpsilonChange={handleEpsilonSlider}
        onAlphaChange={setAlpha}
        onGammaChange={setGamma}
        onAutoDecayChange={setAutoDecay}
        onShowHeatmapChange={setShowHeatmap}
      />
    </div>
  );
}
