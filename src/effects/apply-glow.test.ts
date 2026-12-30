import { describe, expect, it, vi } from 'vitest';
import type { ResolvedGlow } from './effect-types.ts';
import { applyGlow } from './apply-glow.ts';

function createMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    shadowBlur: 0,
    shadowColor: '',
  } as unknown as CanvasRenderingContext2D;
}

describe('applyGlow', () => {
  it('calls drawFn once with no glows', () => {
    const ctx = createMockCtx();
    const draw = vi.fn();
    applyGlow(ctx, [], draw);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(
      (ctx as unknown as { save: ReturnType<typeof vi.fn> }).save
    ).not.toHaveBeenCalled();
  });

  it('sets shadow and calls drawFn per pass', () => {
    const ctx = createMockCtx();
    const draw = vi.fn();
    const glow: ResolvedGlow = { blur: 8, color: '#ff0000', passes: 2 };
    applyGlow(ctx, [glow], draw);
    expect(draw).toHaveBeenCalledTimes(2);
    expect(
      (ctx as unknown as { save: ReturnType<typeof vi.fn> }).save
    ).toHaveBeenCalledTimes(1);
    expect(
      (ctx as unknown as { restore: ReturnType<typeof vi.fn> }).restore
    ).toHaveBeenCalledTimes(1);
  });

  it('resets shadow after drawing', () => {
    const ctx = createMockCtx();
    const noop = vi.fn();
    applyGlow(ctx, [{ blur: 4, color: '#00ff00', passes: 1 }], noop);
    expect(ctx.shadowBlur).toBe(0);
    expect(ctx.shadowColor).toBe('transparent');
  });

  it('handles multiple glows', () => {
    const ctx = createMockCtx();
    const draw = vi.fn();
    const glows: ResolvedGlow[] = [
      { blur: 4, color: '#f00', passes: 1 },
      { blur: 8, color: '#0f0', passes: 2 },
    ];
    applyGlow(ctx, glows, draw);
    expect(draw).toHaveBeenCalledTimes(3);
  });
});
