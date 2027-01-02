import { COLS, DIRS, ROWS, type MazeSimState } from '../../utils/mazeMouseEngine';

function drawMazeTile(
  ctx: CanvasRenderingContext2D,
  s: MazeSimState,
  r: number,
  c: number,
  tileW: number,
  tileH: number,
  showHeatmap: boolean
): void {
  const x = c * tileW;
  const y = r * tileH;
  const tile = s.grid[r][c];

  if (tile === 1) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 3, y + 3, tileW - 6, 4);
    return;
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);

  if (showHeatmap && tile !== 3 && tile !== 2) {
    const qv = s.q[r][c];
    const maxQ = Math.max(...qv);
    const minQ = Math.min(...qv);
    if (Math.abs(maxQ) > 0.05 || Math.abs(minQ) > 0.05) {
      const norm = Math.max(-1, Math.min(1, maxQ / 85));
      ctx.fillStyle =
        norm > 0
          ? `rgba(16, 185, 129, ${0.12 + norm * 0.52})`
          : `rgba(239, 68, 68, ${0.1 + Math.abs(norm) * 0.42})`;
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);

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

export function drawMazeCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: MazeSimState,
  showHeatmap: boolean
): void {
  const tileW = w / COLS;
  const tileH = h / ROWS;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      drawMazeTile(ctx, s, r, c, tileW, tileH, showHeatmap);
    }
  }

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
}
