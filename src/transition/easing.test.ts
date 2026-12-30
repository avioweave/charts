import { describe, expect, it } from 'vitest';

import { DEFAULT_EASING, EASING_FUNCTIONS, resolveEasing } from './easing.ts';
import type { EasingName } from './transition-types.ts';

const names = Object.keys(EASING_FUNCTIONS) as EasingName[];

describe('EASING_FUNCTIONS', () => {
  it.each(names)('%s is pinned at both ends', (name) => {
    const ease = EASING_FUNCTIONS[name];
    expect(ease(0)).toBeCloseTo(0, 10);
    expect(ease(1)).toBeCloseTo(1, 10);
  });

  it.each(names)('%s is monotonic across the unit interval', (name) => {
    const ease = EASING_FUNCTIONS[name];
    let previous = ease(0);

    for (let step = 1; step <= 20; step += 1) {
      const current = ease(step / 20);
      expect(current).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = current;
    }
  });

  it.each(names)('%s clamps out-of-range input', (name) => {
    const ease = EASING_FUNCTIONS[name];
    expect(ease(-5)).toBeCloseTo(0, 10);
    expect(ease(5)).toBeCloseTo(1, 10);
  });

  it('separates ease-in from ease-out at the midpoint', () => {
    expect(EASING_FUNCTIONS.easeInQuad(0.5)).toBeLessThan(0.5);
    expect(EASING_FUNCTIONS.easeOutQuad(0.5)).toBeGreaterThan(0.5);
    expect(EASING_FUNCTIONS.easeInOutQuad(0.5)).toBeCloseTo(0.5, 10);
    expect(EASING_FUNCTIONS.easeInOutCubic(0.5)).toBeCloseTo(0.5, 10);
  });
});

describe('resolveEasing', () => {
  it('returns a supplied function unchanged', () => {
    const custom = (t: number): number => t;
    expect(resolveEasing(custom)).toBe(custom);
  });

  it('resolves a known name', () => {
    expect(resolveEasing('linear')).toBe(EASING_FUNCTIONS.linear);
  });

  it('falls back to the default when omitted', () => {
    expect(resolveEasing()).toBe(EASING_FUNCTIONS[DEFAULT_EASING]);
  });

  it('falls back for an inherited object key rather than returning a method', () => {
    expect(resolveEasing('toString' as unknown as EasingName)).toBe(
      EASING_FUNCTIONS[DEFAULT_EASING]
    );
  });
});
