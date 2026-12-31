import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RefreshCw, StepForward } from 'lucide-react';

type LogicTask = 'XOR' | 'AND' | 'OR';

interface NetWeights {
  // 2 inputs -> 3 hidden -> 1 output
  wIH: number[][]; // [3][2]
  bH: number[];    // [3]
  wHO: number[];   // [3]
  bO: number;
}

const TASKS: Record<LogicTask, Array<{ x1: number; x2: number; y: number }>> = {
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

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
}

function createRandomNet(): NetWeights {
  const r = () => (Math.random() * 2 - 1) * 1.4;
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

function forward(net: NetWeights, x1: number, x2: number) {
  const h = net.wIH.map((row, j) => sigmoid(row[0] * x1 + row[1] * x2 + net.bH[j]));
  const zO = h[0] * net.wHO[0] + h[1] * net.wHO[1] + h[2] * net.wHO[2] + net.bO;
  const out = sigmoid(zO);
  return { h, out };
}

function trainBatch(net: NetWeights, task: LogicTask, lr: number, steps: number): { next: NetWeights; loss: number } {
  const next: NetWeights = {
    wIH: net.wIH.map((r) => [...r]),
    bH: [...net.bH],
    wHO: [...net.wHO],
    bO: net.bO,
  };
  const data = TASKS[task];
  let loss = 0;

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

      // Cross-entropy / sigmoid simplified output delta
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

    const n = data.length;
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

export function NeuralNetLab() {
  const surfaceRef = useRef<HTMLCanvasElement | null>(null);
  const [task, setTask] = useState<LogicTask>('XOR');
  const [net, setNet] = useState<NetWeights>(() => createRandomNet());
  const [learningRate, setLearningRate] = useState(2.2);
  const [epochs, setEpochs] = useState(0);
  const [lossHistory, setLossHistory] = useState<number[]>([0.26]);
  const [running, setRunning] = useState(false);
  const [probe, setProbe] = useState<{ x1: number; x2: number }>({ x1: 0, x2: 1 });

  const stepTrain = useCallback(
    (count: number) => {
      setNet((prev) => {
        const { next, loss } = trainBatch(prev, task, learningRate, count);
        setEpochs((e) => e + count);
        setLossHistory((hist) => [...hist.slice(-59), loss]);
        return next;
      });
    },
    [task, learningRate]
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      stepTrain(25);
    }, 60);
    return () => window.clearInterval(id);
  }, [running, stepTrain]);

  const resetNet = (nextTask: LogicTask = task) => {
    setRunning(false);
    setTask(nextTask);
    const fresh = createRandomNet();
    const initialLoss =
      TASKS[nextTask].reduce((acc, s) => {
        const { out } = forward(fresh, s.x1, s.x2);
        return acc + (out - s.y) ** 2;
      }, 0) / 4;
    setNet(fresh);
    setEpochs(0);
    setLossHistory([initialLoss]);
  };

  // Draw 2D decision surface
  useEffect(() => {
    const canvas = surfaceRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const step = 6;
    for (let x = 0; x < w; x += step) {
      for (let y = 0; y < h; y += step) {
        const nx = x / w;
        const ny = 1 - y / h;
        const { out } = forward(net, nx, ny);
        const r = Math.round(99 + (16 - 99) * out);
        const g = Math.round(102 + (185 - 102) * out);
        const b = Math.round(241 + (129 - 241) * out);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.78)`;
        ctx.fillRect(x, y, step, step);
      }
    }

    // Plot the 4 truth-table targets
    for (const sample of TASKS[task]) {
      const px = 22 + sample.x1 * (w - 44);
      const py = h - 22 - sample.x2 * (h - 44);
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fillStyle = sample.y === 1 ? '#10b981' : '#4f46e5';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sample.y), px, py);
    }
  }, [net, task]);

  const probeResult = forward(net, probe.x1, probe.x2);
  const currentLoss = lossHistory[lossHistory.length - 1] ?? 0;

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div className="lab-toolbar">
          <div className="btn-group">
            {(['XOR', 'AND', 'OR'] as LogicTask[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`chip-btn ${task === t ? 'active' : ''}`}
                onClick={() => resetNet(t)}
              >
                {t} Puzzle
              </button>
            ))}
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : 'Auto-Train'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => stepTrain(20)}>
              <StepForward size={14} /> +20 Epochs
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => resetNet(task)}>
              <RefreshCw size={14} /> Reset
            </button>
          </div>
        </div>

        <div className="nn-visual-split">
          {/* Network Diagram SVG */}
          <div className="nn-diagram-card">
            <span className="mini-caption">Live Activations (Input → Hidden → Output)</span>
            <svg viewBox="0 0 320 210" className="nn-svg" aria-label="Live neural network activations">
              {/* Edges Input -> Hidden */}
              {[0, 1].map((i) =>
                [0, 1, 2].map((j) => {
                  const weight = net.wIH[j][i];
                  const thickness = Math.min(5, Math.max(0.8, Math.abs(weight) * 1.1));
                  const stroke = weight >= 0 ? '#10b981' : '#f43f5e';
                  return (
                    <line
                      key={`ih-${i}-${j}`}
                      x1={52}
                      y1={i === 0 ? 68 : 142}
                      x2={160}
                      y2={42 + j * 63}
                      stroke={stroke}
                      strokeWidth={thickness}
                      strokeOpacity={0.75}
                    />
                  );
                })
              )}
              {/* Edges Hidden -> Output */}
              {[0, 1, 2].map((j) => {
                const weight = net.wHO[j];
                const thickness = Math.min(5, Math.max(0.8, Math.abs(weight) * 1.1));
                const stroke = weight >= 0 ? '#10b981' : '#f43f5e';
                return (
                  <line
                    key={`ho-${j}`}
                    x1={160}
                    y1={42 + j * 63}
                    x2={268}
                    y2={105}
                    stroke={stroke}
                    strokeWidth={thickness}
                    strokeOpacity={0.82}
                  />
                );
              })}

              {/* Input Nodes */}
              {[
                { label: 'X1', val: probe.x1, y: 68 },
                { label: 'X2', val: probe.x2, y: 142 },
              ].map((n) => (
                <g key={n.label}>
                  <circle
                    cx={52}
                    cy={n.y}
                    r={20}
                    fill={n.val > 0.5 ? '#10b981' : '#4f46e5'}
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                  <text x={52} y={n.y - 4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
                    {n.label}
                  </text>
                  <text x={52} y={n.y + 10} textAnchor="middle" fill="#fff" fontSize="11">
                    {n.val}
                  </text>
                </g>
              ))}

              {/* Hidden Nodes */}
              {probeResult.h.map((val, j) => (
                <g key={`h-${j}`}>
                  <circle
                    cx={160}
                    cy={42 + j * 63}
                    r={18}
                    fill={`rgba(139, 92, 246, ${0.25 + val * 0.75})`}
                    stroke="#c4b5fd"
                    strokeWidth={2}
                  />
                  <text x={160} y={46 + j * 63} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
                    {val.toFixed(2)}
                  </text>
                </g>
              ))}

              {/* Output Node */}
              <g>
                <circle
                  cx={268}
                  cy={105}
                  r={24}
                  fill={probeResult.out >= 0.5 ? '#10b981' : '#4f46e5'}
                  stroke="#ffffff"
                  strokeWidth={2.5}
                />
                <text x={268} y={101} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">
                  OUT
                </text>
                <text x={268} y={115} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">
                  {probeResult.out.toFixed(2)}
                </text>
              </g>
            </svg>
            <div className="lab-legend compact">
              <span><i className="dot emerald" /> Positive Weight</span>
              <span><i className="dot coral" /> Negative Weight</span>
            </div>
          </div>

          {/* Decision Surface */}
          <div className="nn-surface-card">
            <span className="mini-caption">2D Output Landscape (0=Indigo, 1=Emerald)</span>
            <canvas ref={surfaceRef} width={200} height={200} className="lab-canvas square" />
          </div>
        </div>
      </div>

      <div className="lab-controls">
        <div className="control-block">
          <div className="slider-header">
            <label htmlFor="nn-lr">Learning Rate</label>
            <strong>{learningRate.toFixed(2)}</strong>
          </div>
          <input
            id="nn-lr"
            type="range"
            min={0.1}
            max={6.0}
            step={0.1}
            value={learningRate}
            onChange={(e) => setLearningRate(Number(e.target.value))}
          />
          <span className="hint-text">Try 0.2 (slow), 2.2 (sweet spot), or 6.0 (wild!)</span>
        </div>

        <div className="control-block">
          <span className="control-label">Test Input Signals (Forward Pass)</span>
          <div className="btn-group">
            {TASKS[task].map((s) => (
              <button
                key={`${s.x1}-${s.x2}`}
                type="button"
                className={`chip-btn ${probe.x1 === s.x1 && probe.x2 === s.x2 ? 'active' : ''}`}
                onClick={() => setProbe({ x1: s.x1, x2: s.x2 })}
              >
                ({s.x1}, {s.x2}) → {s.y}
              </button>
            ))}
          </div>
        </div>

        <div className="metrics-pair">
          <div className="metric-box">
            <span>Epochs Trained</span>
            <strong>{epochs}</strong>
          </div>
          <div className="metric-box">
            <span>Mean Squared Loss</span>
            <strong className={currentLoss < 0.03 ? 'text-good' : ''}>{currentLoss.toFixed(4)}</strong>
          </div>
        </div>

        {/* Loss Curve Sparkline */}
        <div className="chart-box">
          <span className="mini-caption">Loss Curve (Lower = Smarter)</span>
          <svg viewBox="0 0 260 68" className="sparkline-svg">
            <polyline
              fill="none"
              stroke="#8b5cf6"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={lossHistory
                .map((val, idx) => {
                  const x = (idx / Math.max(1, lossHistory.length - 1)) * 252 + 4;
                  const y = 62 - Math.min(0.4, val) / 0.4 * 54;
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ')}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
