export interface Point2D {
  x: number;
  y: number;
  label: 0 | 1;
  isTest?: boolean;
}

export type ModelMode = 'linear' | 'knn1' | 'knn5';
export type DatasetPreset = 'linear' | 'noisy' | 'ring';

export function makeClassifierPreset(preset: DatasetPreset): Point2D[] {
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

export function fitLinearModel(trainPts: Point2D[]): { w1: number; w2: number; b: number } {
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

export function drawClassifierCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  trainPoints: Point2D[],
  testPoints: Point2D[],
  predict: (x: number, y: number) => number,
  showTestSet: boolean
): void {
  ctx.clearRect(0, 0, w, h);

  const cell = 8;
  for (let gx = 0; gx < w; gx += cell) {
    for (let gy = 0; gy < h; gy += cell) {
      const prob = predict((gx + cell / 2) / w, (gy + cell / 2) / h);
      const alpha = 0.16 + Math.abs(prob - 0.5) * 0.44;
      ctx.fillStyle = prob >= 0.5 ? `rgba(245, 158, 11, ${alpha})` : `rgba(99, 102, 241, ${alpha})`;
      ctx.fillRect(gx, gy, cell, cell);
    }
  }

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

  for (const p of trainPoints) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = p.label === 0 ? '#6366f1' : '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  if (showTestSet) {
    for (const p of testPoints) {
      const cx = p.x * w;
      const cy = p.y * h;
      const wrong = (predict(p.x, p.y) >= 0.5 ? 1 : 0) !== p.label;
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
}
