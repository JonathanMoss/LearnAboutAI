import { RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { setupHiDpiCanvas } from '../../utils/canvasSetup';
import {
  type DatasetPreset,
  type ModelMode,
  type Point2D,
  drawClassifierCanvas,
  fitLinearModel,
  makeClassifierPreset,
} from './classifierEngine';

const CANVAS_WIDTH = 480;
const CANVAS_HEIGHT = 320;

export function ClassifierLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [preset, setPreset] = useState<DatasetPreset>('noisy');
  const [points, setPoints] = useState<Point2D[]>(() => makeClassifierPreset('noisy'));
  const [modelMode, setModelMode] = useState<ModelMode>('knn1');
  const [activeClass, setActiveClass] = useState<0 | 1>(0);
  const [showTestSet, setShowTestSet] = useState(true);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [announcement, setAnnouncement] = useState('');

  const trainPoints = useMemo(() => points.filter((p) => !p.isTest), [points]);
  const testPoints = useMemo(() => points.filter((p) => p.isTest), [points]);
  const linearWeights = useMemo(() => fitLinearModel(trainPoints), [trainPoints]);

  const predict = useMemo(() => {
    return (x: number, y: number): number => {
      if (trainPoints.length === 0) return 0.5;
      if (modelMode === 'linear') {
        const z = linearWeights.w1 * x + linearWeights.w2 * y + linearWeights.b;
        return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
      }
      const k = modelMode === 'knn1' ? 1 : Math.min(5, trainPoints.length);
      const sorted = trainPoints
        .map((p) => ({ d: (p.x - x) ** 2 + (p.y - y) ** 2, label: p.label }))
        .sort((a, b) => a.d - b.d)
        .slice(0, k);
      const sum = sorted.reduce((acc, s) => acc + s.label, 0);
      return sum / k;
    };
  }, [trainPoints, modelMode, linearWeights]);

  const metrics = useMemo(() => {
    const score = (list: Point2D[]) => {
      if (list.length === 0) return 0;
      const right = list.filter((p) => (predict(p.x, p.y) >= 0.5 ? 1 : 0) === p.label).length;
      return Math.round((right / list.length) * 100);
    };
    return {
      trainAcc: score(trainPoints),
      testAcc: score(testPoints),
    };
  }, [trainPoints, testPoints, predict]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!ctx) return;
    drawClassifierCanvas(
      ctx,
      CANVAS_WIDTH,
      CANVAS_HEIGHT,
      trainPoints,
      testPoints,
      predict,
      showTestSet
    );
  }, [trainPoints, testPoints, predict, showTestSet]);

  const addTrainingPoint = (x: number, y: number, announce = false) => {
    const clampedX = Math.max(0.03, Math.min(0.97, x));
    const clampedY = Math.max(0.03, Math.min(0.97, y));
    setPoints((prev) => [...prev, { x: clampedX, y: clampedY, label: activeClass, isTest: false }]);
    if (announce) {
      setAnnouncement(
        `Added ${activeClass === 0 ? 'blue' : 'amber'} point at ${Math.round(clampedX * 100)}%, ${Math.round(clampedY * 100)}%.`
      );
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    addTrainingPoint((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const step = 0.06;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCursor((prev) => ({ ...prev, x: Math.max(0.03, prev.x - step) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCursor((prev) => ({ ...prev, x: Math.min(0.97, prev.x + step) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((prev) => ({ ...prev, y: Math.max(0.03, prev.y - step) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((prev) => ({ ...prev, y: Math.min(0.97, prev.y + step) }));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      addTrainingPoint(cursor.x, cursor.y, true);
    }
  };

  const loadPreset = (next: DatasetPreset) => {
    setPreset(next);
    setPoints(makeClassifierPreset(next));
  };

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div className="lab-toolbar">
          <div className="btn-group" role="group" aria-label="Dataset preset">
            <button
              type="button"
              className={`chip-btn ${preset === 'linear' ? 'active' : ''}`}
              onClick={() => loadPreset('linear')}
            >
              Clean Split
            </button>
            <button
              type="button"
              className={`chip-btn ${preset === 'noisy' ? 'active' : ''}`}
              onClick={() => loadPreset('noisy')}
            >
              Noisy Outliers
            </button>
            <button
              type="button"
              className={`chip-btn ${preset === 'ring' ? 'active' : ''}`}
              onClick={() => loadPreset('ring')}
            >
              Curved Ring
            </button>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => loadPreset(preset)}>
            <RefreshCw size={14} /> Reset
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          tabIndex={0}
          className="lab-canvas clickable"
          onPointerDown={handleCanvasClick}
          onKeyDown={handleCanvasKeyDown}
          aria-label="Interactive pattern classifier canvas. Use arrow keys and Enter or Space to place points."
        />
        <span className="hint-text" aria-live="polite">
          {announcement ||
            'Tip: click or focus the canvas and press Arrow keys + Enter to add a point.'}
        </span>

        <div className="lab-legend">
          <span>
            <i className="dot indigo" /> Blue Class (Train)
          </span>
          <span>
            <i className="dot amber" /> Amber Class (Train)
          </span>
          <span>
            <i className="dot diamond" /> Unseen Test Set (Red rim = Mistake)
          </span>
        </div>
      </div>

      <div className="lab-controls">
        <div className="control-block">
          <span className="control-label">1. Choose Model Complexity</span>
          <div className="radio-stack">
            <button
              type="button"
              className={`mode-card ${modelMode === 'linear' ? 'active' : ''}`}
              onClick={() => setModelMode('linear')}
            >
              <strong>Straight Line (Linear)</strong>
              <span>Simple boundary; ignores single outliers, struggles on curved rings.</span>
            </button>
            <button
              type="button"
              className={`mode-card ${modelMode === 'knn1' ? 'active' : ''}`}
              onClick={() => setModelMode('knn1')}
            >
              <strong>K=1 Nearest Neighbor</strong>
              <span>Memorizes every training dot—watch tiny overfitting islands form!</span>
            </button>
            <button
              type="button"
              className={`mode-card ${modelMode === 'knn5' ? 'active' : ''}`}
              onClick={() => setModelMode('knn5')}
            >
              <strong>K=5 Nearest Neighbors</strong>
              <span>Majority vote of 5 neighbors: smooths noise AND bends around rings.</span>
            </button>
          </div>
        </div>

        <div className="control-block">
          <span className="control-label">2. Click Canvas to Add Training Dots</span>
          <div className="btn-group">
            <button
              type="button"
              className={`chip-btn ${activeClass === 0 ? 'active' : ''}`}
              onClick={() => setActiveClass(0)}
            >
              <i className="dot indigo" /> Place Blue
            </button>
            <button
              type="button"
              className={`chip-btn ${activeClass === 1 ? 'active' : ''}`}
              onClick={() => setActiveClass(1)}
            >
              <i className="dot amber" /> Place Amber
            </button>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={showTestSet}
              onChange={(e) => setShowTestSet(e.target.checked)}
            />
            <span>Show held-out unseen Test diamonds</span>
          </label>
        </div>

        <div className="metrics-pair">
          <div className="metric-box">
            <span>Training Accuracy</span>
            <strong>{metrics.trainAcc}%</strong>
          </div>
          <div className="metric-box">
            <span>Unseen Test Accuracy</span>
            <strong className={metrics.testAcc < metrics.trainAcc - 12 ? 'text-warn' : 'text-good'}>
              {metrics.testAcc}%
            </strong>
          </div>
        </div>

        <div className="lab-insight">
          <Sparkles size={16} />
          <p>
            {modelMode === 'knn1' && metrics.trainAcc === 100 && metrics.testAcc < 92
              ? 'Classic Overfitting! K=1 scored 100% on Training dots by memorizing stray outliers, hurting Test accuracy.'
              : modelMode === 'linear' && preset === 'ring'
                ? 'Classic Underfitting! A single straight line cannot separate the inner circle from the outer ring—try K=5!'
                : 'Great generalization! Notice how a balanced model keeps Training and Unseen Test accuracy close together.'}
          </p>
        </div>
      </div>
    </div>
  );
}
