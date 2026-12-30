import type { ResolvedGlow } from './effect-types.ts';

export function applyGlow(
  ctx: CanvasRenderingContext2D,
  glows: readonly ResolvedGlow[],
  drawFn: () => void
): void {
  if (glows.length === 0) {
    drawFn();
    return;
  }

  ctx.save();
  for (const glow of glows) {
    for (let pass = 0; pass < glow.passes; pass++) {
      ctx.shadowBlur = glow.blur;
      ctx.shadowColor = glow.color;
      drawFn();
    }
  }
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.restore();
}
