import { EPISODE_TICKS, GROUND_Y, START_X, type WalkerBot } from '../../utils/walkingBotsEngine';

export interface WalkingBotsSimSnapshot {
  generation: number;
  tick: number;
  allTimeBest: number;
  bots: WalkerBot[];
  cameraX: number;
}

function drawTrackAndMarkers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: WalkingBotsSimSnapshot
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(1, '#1e293b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, GROUND_Y);

  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, GROUND_Y, w, 3);

  const startMark = Math.floor(s.cameraX / 56) * 56;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let wx = startMark; wx < s.cameraX + w + 60; wx += 56) {
    const sx = wx - s.cameraX + START_X;
    if (sx < -20 || sx > w + 20) continue;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, 24);
    ctx.lineTo(sx, GROUND_Y);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`${Math.round(wx / 28)}m`, sx, GROUND_Y + 19);
  }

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
}

function drawBot(
  ctx: CanvasRenderingContext2D,
  bot: WalkerBot,
  ox: number,
  isLeader: boolean
): void {
  const n = bot.nodes;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isLeader) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(n[1].x + ox, n[1].y);
    ctx.lineTo(n[2].x + ox, n[2].y);
    ctx.lineTo(n[3].x + ox, n[3].y);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(n[1].x + ox, n[1].y);
    ctx.lineTo(n[4].x + ox, n[4].y);
    ctx.lineTo(n[5].x + ox, n[5].y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(n[1].x + ox, n[1].y);
    ctx.lineTo(n[0].x + ox, n[0].y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(n[0].x + ox, n[0].y - 5, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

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
}

export function drawWalkingBotsCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: WalkingBotsSimSnapshot
): void {
  const leader = s.bots.reduce((best, b) => (b.fitness > best.fitness ? b : best), s.bots[0]);
  const targetCam = Math.max(0, leader.nodes[1].x - 170);
  s.cameraX += (targetCam - s.cameraX) * 0.12;

  drawTrackAndMarkers(ctx, w, h, s);

  const ox = -s.cameraX;
  for (const bot of s.bots) {
    if (bot !== leader) drawBot(ctx, bot, ox, false);
  }
  drawBot(ctx, leader, ox, true);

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
}
