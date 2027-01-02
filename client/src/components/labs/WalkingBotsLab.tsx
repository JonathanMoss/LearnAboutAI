import { Dna, FastForward, Pause, Play, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePageVisible, useReducedMotion } from '../../hooks/useAnimationControl';
import { setupHiDpiCanvas } from '../../utils/canvasSetup';
import {
  EPISODE_TICKS,
  START_X,
  createRandomGenome,
  evolveNextGeneration,
  spawnBot,
  stepBotPhysics,
} from '../../utils/walkingBotsEngine';
import { drawWalkingBotsCanvas } from './walkingBotsRenderer';

const CANVAS_WIDTH = 560;
const CANVAS_HEIGHT = 275;

export function WalkingBotsLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isPageVisible = usePageVisible();
  const [running, setRunning] = useState(() => !prefersReducedMotion);
  const [speed, setSpeed] = useState(2);
  const [mutationRate, setMutationRate] = useState(0.16);
  const [gravityPreset, setGravityPreset] = useState<'earth' | 'moon' | 'mars'>('earth');
  const [uiState, setUiState] = useState({
    generation: 1,
    tick: 0,
    bestDistance: 0,
    allTimeBest: 0,
    history: [] as Array<{ gen: number; best: number; avg: number }>,
    leaderHidden: [0, 0, 0, 0, 0, 0],
    leaderOutputs: [0, 0, 0, 0],
  });

  const simRef = useRef({
    generation: 1,
    tick: 0,
    allTimeBest: 0,
    bots: Array.from({ length: 24 }, (_, i) => spawnBot(i, createRandomGenome())),
    history: [] as Array<{ gen: number; best: number; avg: number }>,
    cameraX: 0,
  });

  const cfgRef = useRef({ speed, mutationRate, gravityPreset });
  cfgRef.current = { speed, mutationRate, gravityPreset };

  const getGravity = useCallback(
    () =>
      cfgRef.current.gravityPreset === 'moon'
        ? 0.14
        : cfgRef.current.gravityPreset === 'mars'
          ? 0.24
          : 0.36,
    []
  );

  const syncUi = useCallback(() => {
    const s = simRef.current;
    const leader = s.bots.reduce((best, b) => (b.fitness > best.fitness ? b : best), s.bots[0]);
    const bestDist = Math.max(0, (leader.maxX - START_X) / 28);
    setUiState({
      generation: s.generation,
      tick: s.tick,
      bestDistance: bestDist,
      allTimeBest: s.allTimeBest,
      history: [...s.history],
      leaderHidden: [...leader.lastHidden],
      leaderOutputs: [...leader.lastOutputs],
    });
  }, []);

  const advanceTick = useCallback(() => {
    const s = simRef.current;
    const g = getGravity();
    for (const bot of s.bots) {
      stepBotPhysics(bot, g);
    }
    s.tick += 1;

    if (s.tick >= EPISODE_TICKS) {
      const { nextBots, bestFit, avgFit } = evolveNextGeneration(
        s.bots,
        cfgRef.current.mutationRate,
        0.55
      );
      const bestMeters = Math.max(...s.bots.map((b) => Math.max(0, (b.maxX - START_X) / 28)));
      if (bestMeters > s.allTimeBest) s.allTimeBest = bestMeters;
      s.history.push({ gen: s.generation, best: bestFit, avg: avgFit });
      if (s.history.length > 35) s.history.shift();
      s.generation += 1;
      s.tick = 0;
      s.cameraX = 0;
      s.bots = nextBots;
    }
  }, [getGravity]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!ctx) return;
    drawWalkingBotsCanvas(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, simRef.current);
  }, []);

  useEffect(() => {
    if (!running || !isPageVisible) {
      draw();
      return;
    }
    let rafId = 0;
    let frame = 0;
    const loop = () => {
      const steps = cfgRef.current.speed;
      for (let i = 0; i < steps; i++) {
        advanceTick();
      }
      draw();
      frame += 1;
      if (frame % 5 === 0) syncUi();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [running, isPageVisible, advanceTick, draw, syncUi]);

  const fastForwardGens = (gens: number) => {
    const totalTicks = gens * EPISODE_TICKS;
    for (let i = 0; i < totalTicks; i++) {
      advanceTick();
    }
    syncUi();
    draw();
  };

  const resetEvolution = () => {
    simRef.current = {
      generation: 1,
      tick: 0,
      allTimeBest: 0,
      bots: Array.from({ length: 24 }, (_, i) => spawnBot(i, createRandomGenome())),
      history: [],
      cameraX: 0,
    };
    syncUi();
    draw();
  };

  const maxHistFit = Math.max(8, ...uiState.history.map((h) => h.best));

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div className="lab-toolbar">
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setRunning((r) => !r)}
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : 'Evolve'}
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={() => fastForwardGens(5)}
            >
              <FastForward size={14} /> +5 Generations
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetEvolution}>
              <RefreshCw size={14} /> Fresh Population
            </button>
          </div>
          <div className="btn-group">
            {(['earth', 'mars', 'moon'] as const).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip-btn ${gravityPreset === g ? 'active' : ''}`}
                onClick={() => setGravityPreset(g)}
              >
                {g === 'earth' ? '🌍 Earth' : g === 'mars' ? '🔴 Mars' : '🌙 Moon'}
              </button>
            ))}
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={560}
          height={275}
          className="lab-canvas"
          aria-label="Neuroevolution walking bots physics simulation"
        />

        <div className="lab-legend">
          <span>
            <i className="dot amber" /> Current Leader (Top Neural Brain)
          </span>
          <span>
            <i className="dot slate" /> Sibling Population (23 other bots competing)
          </span>
        </div>
      </div>

      <div className="lab-controls">
        <div className="metrics-grid-3">
          <div className="metric-box">
            <span>Generation</span>
            <strong>#{uiState.generation}</strong>
          </div>
          <div className="metric-box">
            <span>Current Best</span>
            <strong>{uiState.bestDistance.toFixed(1)}m</strong>
          </div>
          <div className="metric-box">
            <span>All-Time Record</span>
            <strong className="text-good">{uiState.allTimeBest.toFixed(1)}m</strong>
          </div>
        </div>

        <div className="control-block">
          <div className="slider-header">
            <label htmlFor="walk-speed">Playback Speed</label>
            <strong>{speed}x</strong>
          </div>
          <input
            id="walk-speed"
            type="range"
            min={1}
            max={6}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />

          <div className="slider-header">
            <label htmlFor="walk-mut">Mutation Rate</label>
            <strong>{Math.round(mutationRate * 100)}%</strong>
          </div>
          <input
            id="walk-mut"
            type="range"
            min={0}
            max={0.6}
            step={0.02}
            value={mutationRate}
            onChange={(e) => setMutationRate(Number(e.target.value))}
          />
          <span className="hint-text">
            Try 0% (evolution stalls), 16% (balanced), or 55% (chaotic!)
          </span>
        </div>

        {/* Mini live brain visualizer for the leader */}
        <div className="chart-box">
          <span className="mini-caption">Leader&apos;s Live Neural Net Motor Firing</span>
          <div className="motor-bars">
            {['L-Hip', 'R-Hip', 'L-Stride', 'R-Stride'].map((label, idx) => {
              const v = uiState.leaderOutputs[idx] ?? 0;
              const pct = ((v + 1) / 2) * 100;
              return (
                <div key={label} className="motor-row">
                  <span>{label}</span>
                  <div className="motor-track">
                    <div className="motor-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Generation Fitness History Graph */}
        <div className="chart-box">
          <span className="mini-caption">
            Fitness Across Generations (Gold = Best, Slate = Avg)
          </span>
          <svg viewBox="0 0 260 66" className="sparkline-svg">
            {uiState.history.length > 1 && (
              <>
                <polyline
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                  points={uiState.history
                    .map((h, idx) => {
                      const x = (idx / Math.max(1, uiState.history.length - 1)) * 252 + 4;
                      const y = 60 - (h.avg / maxHistFit) * 52;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  points={uiState.history
                    .map((h, idx) => {
                      const x = (idx / Math.max(1, uiState.history.length - 1)) * 252 + 4;
                      const y = 60 - (h.best / maxHistFit) * 52;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
              </>
            )}
          </svg>
        </div>

        <div className="lab-insight">
          <Dna size={16} />
          <p>
            Click <strong>+5 Generations</strong> twice to jump ahead and watch random flopping
            evolve into rhythmic strides!
          </p>
        </div>
      </div>
    </div>
  );
}
