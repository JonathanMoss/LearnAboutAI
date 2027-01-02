import { Pause, Play, RefreshCw, StepForward } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePageVisible } from '../../hooks/useAnimationControl';
import { setupHiDpiCanvas } from '../../utils/canvasSetup';
import {
  LOGIC_TASKS,
  type LogicTask,
  type NetWeights,
  computeTaskLoss,
  createRandomNet,
  forward,
  trainBatch,
} from '../../utils/neuralNetEngine';
import { drawNeuralNetSurface } from './neuralNetRenderer';

interface TrainState {
  net: NetWeights;
  epochs: number;
  lossHistory: number[];
}

function makeInitialTrainState(task: LogicTask): TrainState {
  const net = createRandomNet();
  return {
    net,
    epochs: 0,
    lossHistory: [computeTaskLoss(net, task)],
  };
}

export function NeuralNetLab() {
  const surfaceRef = useRef<HTMLCanvasElement | null>(null);
  const [task, setTask] = useState<LogicTask>('XOR');
  const [trainState, setTrainState] = useState<TrainState>(() => makeInitialTrainState('XOR'));
  const [learningRate, setLearningRate] = useState(2.2);
  const isPageVisible = usePageVisible();
  const [running, setRunning] = useState(false);
  const [probe, setProbe] = useState<{ x1: number; x2: number }>({ x1: 0, x2: 1 });

  const { net, epochs, lossHistory } = trainState;

  const stepTrain = useCallback(
    (count: number) => {
      setTrainState((prev) => {
        const { next, loss } = trainBatch(prev.net, task, learningRate, count);
        return {
          net: next,
          epochs: prev.epochs + count,
          lossHistory: [...prev.lossHistory.slice(-59), loss],
        };
      });
    },
    [task, learningRate]
  );

  useEffect(() => {
    if (!running || !isPageVisible) return;
    const id = window.setInterval(() => {
      stepTrain(25);
    }, 60);
    return () => window.clearInterval(id);
  }, [running, isPageVisible, stepTrain]);

  const resetNet = (nextTask: LogicTask = task) => {
    setRunning(false);
    setTask(nextTask);
    setTrainState(makeInitialTrainState(nextTask));
  };

  useEffect(() => {
    const canvas = surfaceRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, 200, 200);
    if (!ctx) return;
    drawNeuralNetSurface(ctx, 200, 200, net, task);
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
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setRunning((r) => !r)}
            >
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
            <svg
              viewBox="0 0 320 210"
              className="nn-svg"
              aria-label="Live neural network activations"
            >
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
                  <text
                    x={52}
                    y={n.y - 4}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="10"
                    fontWeight="700"
                  >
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
                  <text
                    x={160}
                    y={46 + j * 63}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="10"
                    fontWeight="700"
                  >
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
                <text
                  x={268}
                  y={115}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="12"
                  fontWeight="700"
                >
                  {probeResult.out.toFixed(2)}
                </text>
              </g>
            </svg>
            <div className="lab-legend compact">
              <span>
                <i className="dot emerald" /> Positive Weight
              </span>
              <span>
                <i className="dot coral" /> Negative Weight
              </span>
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
            {LOGIC_TASKS[task].map((s) => (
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
            <strong className={currentLoss < 0.03 ? 'text-good' : ''}>
              {currentLoss.toFixed(4)}
            </strong>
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
                  const y = 62 - (Math.min(0.4, val) / 0.4) * 54;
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
