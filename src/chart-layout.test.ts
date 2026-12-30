import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PADDING,
  createPlotArea,
  createTicks,
  resolvePadding,
} from './chart-layout.ts';

describe('resolvePadding', () => {
  it('fills every side from the defaults when nothing is supplied', () => {
    expect(resolvePadding()).toEqual(DEFAULT_PADDING);
    expect(resolvePadding({})).toEqual(DEFAULT_PADDING);
  });

  // Each side is asserted on its own: a shared all-zero fixture is satisfied by
  // three correct sides and one that fell back, so it cannot say which is held.
  it.each([
    ['top', DEFAULT_PADDING.top],
    ['right', DEFAULT_PADDING.right],
    ['bottom', DEFAULT_PADDING.bottom],
    ['left', DEFAULT_PADDING.left],
  ] as const)('reads %s: 0 as a value, not as an absence', (side, fallback) => {
    expect(resolvePadding({ [side]: 0 })[side]).toBe(0);
    expect(fallback).toBeGreaterThan(0);
  });

  it('keeps a supplied side and defaults the rest', () => {
    expect(resolvePadding({ left: 4 })).toEqual({
      ...DEFAULT_PADDING,
      left: 4,
    });
  });
});

describe('createPlotArea', () => {
  it('spends the whole canvas when every side is zero', () => {
    expect(
      createPlotArea({
        width: 100,
        height: 100,
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
      })
    ).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });

  it('insets by the resolved padding', () => {
    expect(createPlotArea({ width: 400, height: 300 })).toEqual({
      x: DEFAULT_PADDING.left,
      y: DEFAULT_PADDING.top,
      width: 400 - DEFAULT_PADDING.left - DEFAULT_PADDING.right,
      height: 300 - DEFAULT_PADDING.top - DEFAULT_PADDING.bottom,
    });
  });

  it('clamps to zero rather than going negative when padding exceeds the size', () => {
    expect(createPlotArea({ width: 10, height: 10 })).toMatchObject({
      width: 0,
      height: 0,
    });
  });
});

describe('createTicks', () => {
  it('covers the domain at the default count', () => {
    expect(createTicks({ min: 0, max: 10 })).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('accepts a count of 1 as a coarse axis rather than no axis', () => {
    expect(createTicks({ min: 0, max: 10 }, 1)).toEqual([0, 10]);
  });

  it('returns nothing below a count of 1', () => {
    expect(createTicks({ min: 0, max: 10 }, 0)).toEqual([]);
  });

  // 0 + 0.1 + 0.1 + 0.1 is 0.30000000000000004, so the final tick clears `max`
  // by a float and only the epsilon in the loop bound keeps it. A domain that
  // does not overshoot — 0..10 above — passes with or without it.
  it('keeps a final tick that accumulation pushes just past the domain max', () => {
    expect(createTicks({ min: 0, max: 0.3 }, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});
