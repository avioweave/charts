import type { EffectTone } from './effect-types.ts';
import { TONE_COLORS } from './resolve-effects.ts';

export function drawChangeFeedback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  tone: EffectTone,
  scale: number
): void {
  ctx.save();
  const color = TONE_COLORS[tone];
  const fontSize = Math.round(14 * scale);

  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = color;
  ctx.fillText(label, x, y - 4);
  ctx.restore();
}
