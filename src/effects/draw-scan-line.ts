export function drawScanLine(
  ctx: CanvasRenderingContext2D,
  y: number,
  width: number,
  opacity: number
): void {
  if (opacity <= 0) return;

  ctx.save();
  const gradient = ctx.createLinearGradient(0, y - 4, 0, y + 4);
  gradient.addColorStop(0, `rgba(111, 194, 225, 0)`);
  gradient.addColorStop(0.5, `rgba(111, 194, 225, ${opacity})`);
  gradient.addColorStop(1, `rgba(111, 194, 225, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, y - 4, width, 8);
  ctx.restore();
}
