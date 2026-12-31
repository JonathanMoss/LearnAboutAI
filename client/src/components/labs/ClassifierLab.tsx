import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';

interface Point2D {
  x: number; // 0..1
  y: number; // 0..1
  label: 0 | 1;
  isTest?: boolean;
}

type ModelMode = 'linear' | 'knn1' | 'knn5';

function makePreset(preset: 'linear' | 'noisy' | 'ring'): Point2D[] {
  const pts: Point2D[] = [];
  let seed = preset === 'linear' ? 11 : preset === 'noisy' ? 27 : 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  if (preset === 'linear') {
    for (let i = 0; i < 36; i++) {
      const x = 0.08 + rand() * 0.84;
      const y = 0.08 + rand() * 0.84;
      const label: 0 | 1 = x * 0.85 + y * 0.9 > 0.88 ? 1 : 0;
      pts.push({ x, y, label, isTest: i >= 26 });
    }
  } else if (preset === 'noisy') {
    for (let i = 0; i < 42; i++) {
      const x = 0.08 + rand() * 0.84;
      const y = 0.08 + rand() * 0.84;
      let label: 0 | 1 = x + 0.4 * y > 0.72 ? 1 : 0;
      // Inject 3 noisy training outliers to showcase overfitting on K=1
      if (i === 4 || i === 12 || i === 19) label = label === 1 ? 0 : 1;
      pts.push({ x, y, label, isTest: i >= 30 });
    }
  } else {
    for (let i = 0; i < 46; i++) {
      const x = 0.08 + rand() * 0.84;
      const y = 0.08 + rand() * 0.84;
      const d = Math.hypot(x - 0.5, y - 0.5);
      const label: 0 | 1 = d < 0.25 ? 0 : 1;
      pts.push({ x, y, label, isTest: i >= 34 });
    }
  }
  return pts;
}

function fitLinear(trainPts: Point2D[]): { w1: number; w2: number; b: number } {
  let w1 = 0.5;
  let w2 = 0.5;
  let b = -0.5;
  const lr = 0.8;
  for (let epoch = 0; epoch < 140; epoch++) {
    let dw1 = 0;
    let dw2 = 0;
    let db = 0;
    for (const p of trainPts) {
      const z = w1 * p.x + w2 * p.y + b;
      const pred = 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
      const err = pred - p.label;
      dw1 += err * p.x;
      dw2 += err * p.y;
      db += err;
    }
    const n = Math.max(1, trainPts.length);
    w1 -= (lr * dw1) / n;
    w2 -= (lr * dw2) / n;
    b -= (lr * db) / n;
  }
  return { w1, w2, b };
}

export function ClassifierLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [preset, setPreset] = useState<'linear' | 'noisy' | 'ring'>('noisy');
  const [points, setPoints] = useState<Point2D[]>(() => makePreset('noisy'));
  const [modelMode, setModelMode] = useState<ModelMode>('knn1');
  const [activeClass, setActiveClass] = useState<0 | 1>(0);
  const [showTestSet, setShowTestSet] = useState(true);

  const trainPoints = useMemo(() => points.filter((p) => !p.isTest), [points]);
  const testPoints = useMemo(() => points.filter((p) => p.isTest), [points]);
  const linearWeights = useMemo(() => fitLinear(trainPoints), [trainPoints]);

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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw decision region heatmap
    const cell = 8;
    for (let gx = 0; gx < w; gx += cell) {
      for (let gy = 0; gy < h; gy += cell) {
        const prob = predict((gx + cell / 2) / w, (gy + cell / 2) / h);
        const alpha = 0.16 + Math.abs(prob - 0.5) * 0.44;
        ctx.fillStyle = prob >= 0.5 ? `rgba(245, 158, 11, ${alpha})` : `rgba(99, 102, 241, ${alpha})`;
        ctx.fillRect(gx, gy, cell, cell);
      }
    }

    // Subtle grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo((w * i) / 5, 0);
      ctx.lineTo((w * i) / 5, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (h * i) / 5);
      ctx.lineTo(w, (h * i) / 5);
      ctx.stroke();
    }

    // Draw training points (circles)
    for (const p of trainPoints) {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = p.label === 0 ? '#6366f1' : '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }

    // Draw test points (diamonds)
    if (showTestSet) {
      for (const p of testPoints) {
        const cx = p.x * w;
        const cy = p.y * h;
        const predLabel = predict(p.x, p.y) >= 0.5 ? 1 : 0;
        const wrong = predLabel !== p.label;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = p.label === 0 ? '#6366f1' : '#f59e0b';
        ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.lineWidth = wrong ? 2.5 : 1.8;
        ctx.strokeStyle = wrong ? '#ef4444' : '#0f172a';
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [trainPoints, testPoints, predict, showTestSet]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.03, Math.min(0.97, (e.clientY - rect.top) / rect.height));
    setPoints((prev) => [...prev, { x, y, label: activeClass, isTest: false }]);
  };

  const loadPreset = (next: 'linear' | 'noisy' | 'ring') => {
    setPreset(next);
    setPoints(makePreset(next));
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
          width={480}
          height={320}
          className="lab-canvas clickable"
          onClick={handleCanvasClick}
          aria-label="Interactive pattern classifier canvas"
        />

        <div className="lab-legend">
          <span><i className="dot indigo" /> Blue Class (Train)</span>
          <span><i className="dot amber" /> Amber Class (Train)</span>
          <span><i className="dot diamond" /> Unseen Test Set (Red rim = Mistake)</span>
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
