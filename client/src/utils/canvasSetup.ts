/**
 * Configures a canvas backing store for HiDPI displays while preserving logical CSS coordinates.
 */
export function setupHiDpiCanvas(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number
): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
  const dpr = Math.max(1, Math.min(3, Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1));
  const targetWidth = Math.round(logicalWidth * dpr);
  const targetHeight = Math.round(logicalHeight * dpr);

  if (canvas.width !== targetWidth) canvas.width = targetWidth;
  if (canvas.height !== targetHeight) canvas.height = targetHeight;

  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return ctx;
}
