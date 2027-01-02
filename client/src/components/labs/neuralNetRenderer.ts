import { LOGIC_TASKS, type LogicTask, type NetWeights, forward } from '../../utils/neuralNetEngine';

export function drawNeuralNetSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  net: NetWeights,
  task: LogicTask
): void {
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

  for (const sample of LOGIC_TASKS[task]) {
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
}
