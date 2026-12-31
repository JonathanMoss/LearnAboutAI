import { useCallback, useEffect, useRef, useState } from 'react';
import { Dna, FastForward, Pause, Play, RefreshCw } from 'lucide-react';

// Compact Feedforward Neural Net: 6 inputs -> 6 hidden -> 4 joint motor outputs (70 weights)
const IN_SIZE = 6;
const HIDDEN_SIZE = 6;
const OUT_SIZE = 4;
const GENOME_LEN = IN_SIZE * HIDDEN_SIZE + HIDDEN_SIZE + HIDDEN_SIZE * OUT_SIZE + OUT_SIZE;

interface JointNode {
  x: number;
  y: number;
  px: number;
  py: number;
}

interface WalkerBot {
  id: number;
  genome: Float32Array;
  // 5 body nodes: 0=Head/TopTorso, 1=Hip, 2=LeftKnee, 3=LeftFoot, 4=RightKnee, 5=RightFoot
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

const START_X = 70;
const GROUND_Y = 232;
const EPISODE_TICKS = 340; // ~5.6 seconds of simulated walking per generation

function createRandomGenome(): Float32Array {
  const g = new Float32Array(GENOME_LEN);
  for (let i = 0; i < GENOME_LEN; i++) {
    g[i] = (Math.random() * 2 - 1) * 1.35;
  }
  return g;
}

function evalBrain(genome: Float32Array, inputs: number[]) {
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

function spawnBot(id: number, genome: Float32Array): WalkerBot {
  const hipY = GROUND_Y - 56;
  const makeNode = (x: number, y: number): JointNode => ({ x, y, px: x, py: y });
  return {
    id,
    genome,
    nodes: [
      makeNode(START_X, hipY - 34),        // 0: head / top torso
      makeNode(START_X, hipY),             // 1: hip
      makeNode(START_X - 8, hipY + 28),    // 2: left knee
      makeNode(START_X - 10, hipY + 56),   // 3: left foot
      makeNode(START_X + 8, hipY + 28),    // 4: right knee
      makeNode(START_X + 10, hipY + 56),   // 5: right foot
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

function solveDistance(a: JointNode, b: JointNode, targetLen: number, stiffness = 0.72) {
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

function stepBotPhysics(bot: WalkerBot, gravity: number) {
  const n = bot.nodes;
  bot.phase += 0.14;

  // Sensor inputs
  const torsoDx = n[0].x - n[1].x;
  const torsoDy = n[0].y - n[1].y;
  const torsoTilt = Math.atan2(torsoDx, -torsoDy); // 0 = perfectly upright
  const hipHeight = Math.max(0, Math.min(1, (GROUND_Y - n[1].y) / 70));
  const leftFootGround = n[3].y >= GROUND_Y - 2 ? 1 : -1;
  const rightFootGround = n[5].y >= GROUND_Y - 2 ? 1 : -1;

  const inputs = [
    Math.sin(bot.phase),
    Math.cos(bot.phase),
    Math.max(-1, Math.min(1, torsoTilt)),
    hipHeight * 2 - 1,
    leftFootGround,
    rightFootGround,
  ];
  const { hidden, outputs } = evalBrain(bot.genome, inputs);
  bot.lastInputs = inputs;
  bot.lastHidden = hidden;
  bot.lastOutputs = outputs;

  // Verlet integration
  for (let i = 0; i < n.length; i++) {
    const node = n[i];
    const vx = (node.x - node.px) * 0.965;
    const vy = (node.y - node.py) * 0.965;
    node.px = node.x;
    node.py = node.y;
    node.x += vx;
    node.y += vy + gravity;
  }

  // Neural-net controlled muscle contractions!
  // Outputs 0,1 swing knees relative to head/hip (virtual muscle lengths between head & knees)
  const leftHipMuscleLen = 58 + outputs[0] * 18;
  const rightHipMuscleLen = 58 + outputs[1] * 18;
  // Outputs 2,3 flex/extend feet relative to hip (virtual stride/kick muscles)
  const leftLegStrideLen = 52 + outputs[2] * 16;
  const rightLegStrideLen = 52 + outputs[3] * 16;
  // Cross-leg scissor actuator drives alternating forward/backward push
  const footSpreadLen = 30 + (outputs[0] - outputs[1]) * 19;

  // Subtle torso self-righting gyro torque (models inner ear balance)
  n[0].x += Math.max(-0.45, Math.min(0.45, -torsoTilt * 0.35));

  // Iterative constraint solver
  for (let iter = 0; iter < 5; iter++) {
    // Rigid skeleton bones
    solveDistance(n[0], n[1], 34, 0.92); // torso
    solveDistance(n[1], n[2], 29, 0.92); // left thigh
    solveDistance(n[2], n[3], 29, 0.92); // left shin
    solveDistance(n[1], n[4], 29, 0.92); // right thigh
    solveDistance(n[4], n[5], 29, 0.92); // right shin

    // Muscle actuators driven by neural net outputs
    solveDistance(n[0], n[2], leftHipMuscleLen, 0.16);
    solveDistance(n[0], n[4], rightHipMuscleLen, 0.16);
    solveDistance(n[1], n[3], leftLegStrideLen, 0.22);
    solveDistance(n[1], n[5], rightLegStrideLen, 0.22);
    solveDistance(n[3], n[5], Math.max(12, footSpreadLen), 0.14);

    // Directional foot push when planted on ground + swinging back
    if (n[3].y >= GROUND_Y - 1.5) {
      n[1].x += outputs[0] * 0.16;
    }
    if (n[5].y >= GROUND_Y - 1.5) {
      n[1].x += outputs[1] * 0.16;
    }

    // Ground collision + realistic static/kinetic friction for feet
    for (let i = 0; i < n.length; i++) {
      const node = n[i];
      if (node.y > GROUND_Y) {
        node.y = GROUND_Y;
        const dx = node.x - node.px;
        // High foot grip lets pushing off the floor propel the torso forward
        const grip = i === 3 || i === 5 ? 0.22 : 0.65;
        node.px = node.x - dx * grip;
      }
      if (node.x < 24) {
        node.x = 24;
      }
    }
  }

  // Update fitness metrics
  const distMeters = Math.max(0, (n[1].x - START_X) / 28);
  if (n[1].x > bot.maxX) bot.maxX = n[1].x;
  const isUpright = n[0].y < GROUND_Y - 46 && n[1].y < GROUND_Y - 26;
  if (isUpright) {
    bot.uprightTicks += 1;
  } else if (n[0].y > GROUND_Y - 16) {
    bot.fallen = true;
  }

  const maxDistMeters = Math.max(0, (bot.maxX - START_X) / 28);
  const uprightScore = (bot.uprightTicks / EPISODE_TICKS) * 3.5;
  bot.fitness = Math.max(0, maxDistMeters * 2.2 + distMeters * 0.8 + uprightScore - (bot.fallen ? 1.2 : 0));
}

function evolveNextGeneration(
  bots: WalkerBot[],
  mutationRate: number,
  mutationStrength: number
): { nextBots: WalkerBot[]; bestFit: number; avgFit: number } {
  const sorted = [...bots].sort((a, b) => b.fitness - a.fitness);
  const bestFit = sorted[0]?.fitness ?? 0;
  const avgFit = sorted.reduce((acc, b) => acc + b.fitness, 0) / Math.max(1, sorted.length);

  const popSize = bots.length;
  const nextBots: WalkerBot[] = [];

  // Elitism: preserve top 2 champions unchanged
  for (let e = 0; e < Math.min(2, sorted.length); e++) {
    nextBots.push(spawnBot(e, new Float32Array(sorted[e].genome)));
  }

  const pickParent = () => {
    // Tournament selection (top half biased)
    const pool = Math.max(4, Math.floor(sorted.length * 0.45));
    const a = sorted[Math.floor(Math.random() * pool)];
    const b = sorted[Math.floor(Math.random() * pool)];
    return a.fitness >= b.fitness ? a : b;
  };

  while (nextBots.length < popSize) {
    const p1 = pickParent();
    const p2 = pickParent();
    const child = new Float32Array(GENOME_LEN);
    for (let i = 0; i < GENOME_LEN; i++) {
      let gene = Math.random() < 0.5 ? p1.genome[i] : p2.genome[i];
      if (Math.random() < mutationRate) {
        // Approximate Gaussian noise via sum of uniforms
        const gauss = (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
        gene += gauss * mutationStrength;
      }
      child[i] = Math.max(-3.5, Math.min(3.5, gene));
    }
    nextBots.push(spawnBot(nextBots.length, child));
  }

  return { nextBots, bestFit, avgFit };
}

export function WalkingBotsLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(true);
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

  const getGravity = () =>
    cfgRef.current.gravityPreset === 'moon' ? 0.14 : cfgRef.current.gravityPreset === 'mars' ? 0.24 : 0.36;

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
      const bestMeters = Math.max(
        ...s.bots.map((b) => Math.max(0, (b.maxX - START_X) / 28))
      );
      if (bestMeters > s.allTimeBest) s.allTimeBest = bestMeters;
      s.history.push({ gen: s.generation, best: bestFit, avg: avgFit });
      if (s.history.length > 35) s.history.shift();
      s.generation += 1;
      s.tick = 0;
      s.cameraX = 0;
      s.bots = nextBots;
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

    const leader = s.bots.reduce((best, b) => (b.fitness > best.fitness ? b : best), s.bots[0]);
    const targetCam = Math.max(0, leader.nodes[1].x - 170);
    s.cameraX += (targetCam - s.cameraX) * 0.12;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#1e293b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, GROUND_Y);

    // Ground
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, GROUND_Y, w, 3);

    // Distance markers every 2 meters (56px)
    const startMark = Math.floor(s.cameraX / 56) * 56;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let wx = startMark; wx < s.cameraX + w + 60; wx += 56) {
      const sx = wx - s.cameraX + START_X;
      if (sx < -20 || sx > w + 20) continue;
      const meters = Math.round(wx / 28);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, 24);
      ctx.lineTo(sx, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${meters}m`, sx, GROUND_Y + 19);
    }

    // Best record flag
    if (s.allTimeBest > 0.5) {
      const flagX = START_X + s.allTimeBest * 28 - s.cameraX;
      if (flagX > 0 && flagX < w) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(flagX, GROUND_Y - 95);
        ctx.lineTo(flagX, GROUND_Y);
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(flagX, GROUND_Y - 95, 58, 18);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`BEST ${s.allTimeBest.toFixed(1)}m`, flagX + 4, GROUND_Y - 82);
      }
    }

    const drawBot = (bot: WalkerBot, isLeader: boolean) => {
      const n = bot.nodes;
      const ox = -s.cameraX;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isLeader) {
        ctx.globalAlpha = 1;
        // Left leg (back)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(n[1].x + ox, n[1].y);
        ctx.lineTo(n[2].x + ox, n[2].y);
        ctx.lineTo(n[3].x + ox, n[3].y);
        ctx.stroke();

        // Right leg (front)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(n[1].x + ox, n[1].y);
        ctx.lineTo(n[4].x + ox, n[4].y);
        ctx.lineTo(n[5].x + ox, n[5].y);
        ctx.stroke();

        // Torso
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(n[1].x + ox, n[1].y);
        ctx.lineTo(n[0].x + ox, n[0].y);
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(n[0].x + ox, n[0].y - 5, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Leader badge
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ LEADER', n[0].x + ox, n[0].y - 20);
      } else {
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(n[0].x + ox, n[0].y);
        ctx.lineTo(n[1].x + ox, n[1].y);
        ctx.lineTo(n[2].x + ox, n[2].y);
        ctx.lineTo(n[3].x + ox, n[3].y);
        ctx.moveTo(n[1].x + ox, n[1].y);
        ctx.lineTo(n[4].x + ox, n[4].y);
        ctx.lineTo(n[5].x + ox, n[5].y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(n[0].x + ox, n[0].y - 4, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    for (const bot of s.bots) {
      if (bot !== leader) drawBot(bot, false);
    }
    drawBot(leader, true);

    // Top HUD bar inside canvas
    const pct = Math.min(1, s.tick / EPISODE_TICKS);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(10, 10, 195, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Gen #${s.generation} • Population: ${s.bots.length} bots`, 18, 25);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(w - 130, 17, 118, 8);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(w - 130, 17, 118 * pct, 8);
  }, []);

  useEffect(() => {
    if (!running) {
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
  }, [running, advanceTick, draw, syncUi]);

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
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : 'Evolve'}
            </button>
            <button type="button" className="btn btn-accent btn-sm" onClick={() => fastForwardGens(5)}>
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
          <span><i className="dot amber" /> Current Leader (Top Neural Brain)</span>
          <span><i className="dot slate" /> Sibling Population (23 other bots competing)</span>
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
          <span className="hint-text">Try 0% (evolution stalls), 16% (balanced), or 55% (chaotic!)</span>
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
          <span className="mini-caption">Fitness Across Generations (Gold = Best, Slate = Avg)</span>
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
            Click <strong>+5 Generations</strong> twice to jump ahead and watch random flopping evolve into rhythmic strides!
          </p>
        </div>
      </div>
    </div>
  );
}
