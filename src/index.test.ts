import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PADDING,
  createBars,
  createLinearScale,
  createPlotArea,
  createTicks,
  extentOf,
  niceStep,
  padDomain,
  projectPoints,
  resolvePadding,
  toLinePath,
} from './index.ts';

describe('resolvePadding', () => {
  it('falls back to defaults', () => {
    expect(resolvePadding()).toEqual(DEFAULT_PADDING);
  });

  it('overrides only supplied sides', () => {
    expect(resolvePadding({ left: 8 })).toEqual({
      ...DEFAULT_PADDING,
      left: 8,
    });
  });
});

describe('createPlotArea', () => {
  it('subtracts padding from the outer box', () => {
    expect(createPlotArea({ width: 200, height: 120 })).toEqual({
      x: 40,
      y: 16,
      width: 144,
      height: 72,
    });
  });

  it('never returns negative dimensions', () => {
    const area = createPlotArea({ width: 10, height: 10 });

    expect(area.width).toBe(0);
    expect(area.height).toBe(0);
  });
});

describe('extentOf', () => {
  it('returns min and max', () => {
    expect(extentOf([3, -1, 7])).toEqual({ min: -1, max: 7 });
  });

  it('ignores non-finite values', () => {
    expect(extentOf([1, Number.NaN, 5, Number.POSITIVE_INFINITY])).toEqual({
      min: 1,
      max: 5,
    });
  });

  it('falls back to a unit domain when empty', () => {
    expect(extentOf([])).toEqual({ min: 0, max: 1 });
  });
});

describe('padDomain', () => {
  it('widens a zero-width domain', () => {
    expect(padDomain({ min: 4, max: 4 })).toEqual({ min: 2, max: 6 });
  });

  it('widens a zero domain around zero', () => {
    expect(padDomain({ min: 0, max: 0 })).toEqual({ min: -0.5, max: 0.5 });
  });

  it('applies a ratio to a real domain', () => {
    expect(padDomain({ min: 0, max: 10 }, 0.1)).toEqual({ min: -1, max: 11 });
  });
});

describe('createLinearScale', () => {
  it('maps domain onto range', () => {
    const scale = createLinearScale({ min: 0, max: 10 }, 0, 100);

    expect(scale.scale(0)).toBe(0);
    expect(scale.scale(5)).toBe(50);
    expect(scale.scale(10)).toBe(100);
  });

  it('supports inverted ranges for screen coordinates', () => {
    const scale = createLinearScale({ min: 0, max: 10 }, 100, 0);

    expect(scale.scale(10)).toBe(0);
    expect(scale.scale(0)).toBe(100);
  });

  it('round-trips through invert', () => {
    const scale = createLinearScale({ min: -5, max: 5 }, 0, 200);

    expect(scale.invert(scale.scale(2.5))).toBeCloseTo(2.5);
  });

  it('inverts to the domain minimum for a collapsed range', () => {
    const scale = createLinearScale({ min: 2, max: 8 }, 50, 50);

    expect(scale.invert(50)).toBe(2);
  });
});

describe('niceStep', () => {
  it('rounds up to friendly increments', () => {
    expect(niceStep(0.9)).toBe(1);
    expect(niceStep(1.4)).toBe(2);
    expect(niceStep(2.2)).toBe(2.5);
    expect(niceStep(3)).toBe(5);
    expect(niceStep(7)).toBe(10);
  });

  it('guards invalid input', () => {
    expect(niceStep(0)).toBe(1);
    expect(niceStep(Number.NaN)).toBe(1);
  });
});

describe('createTicks', () => {
  it('produces evenly spaced ticks inside the domain', () => {
    expect(createTicks({ min: 0, max: 10 }, 5)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('handles negative domains', () => {
    expect(createTicks({ min: -4, max: 4 }, 4)).toEqual([-4, -2, 0, 2, 4]);
  });

  it('returns nothing for a non-positive count', () => {
    expect(createTicks({ min: 0, max: 1 }, 0)).toEqual([]);
  });
});

describe('projectPoints', () => {
  it('projects into pixel space', () => {
    const xScale = createLinearScale({ min: 0, max: 2 }, 0, 100);
    const yScale = createLinearScale({ min: 0, max: 10 }, 100, 0);

    expect(projectPoints([{ x: 1, y: 5 }], xScale, yScale)).toEqual([
      { x: 50, y: 50 },
    ]);
  });
});

describe('toLinePath', () => {
  it('builds an SVG path', () => {
    expect(
      toLinePath([
        { x: 0, y: 0 },
        { x: 10, y: 20 },
      ])
    ).toBe('M0.00,0.00 L10.00,20.00');
  });

  it('returns an empty path for no points', () => {
    expect(toLinePath([])).toBe('');
  });
});

describe('createBars', () => {
  const plotArea = { x: 0, y: 0, width: 100, height: 100 };

  it('splits the plot area evenly', () => {
    const yScale = createLinearScale({ min: 0, max: 10 }, 100, 0);
    const bars = createBars([5, 10], plotArea, yScale, 0);

    expect(bars).toHaveLength(2);
    expect(bars[0]).toMatchObject({ x: 0, width: 50, value: 5 });
    expect(bars[1]).toMatchObject({ x: 50, width: 50, value: 10 });
  });

  it('applies the gap ratio', () => {
    const yScale = createLinearScale({ min: 0, max: 10 }, 100, 0);
    const [bar] = createBars([5], plotArea, yScale, 0.2);

    expect(bar?.width).toBe(80);
    expect(bar?.x).toBe(10);
  });

  it('grows downward for negative values', () => {
    const yScale = createLinearScale({ min: -10, max: 10 }, 100, 0);
    const [bar] = createBars([-10], plotArea, yScale, 0);

    expect(bar?.y).toBe(50);
    expect(bar?.height).toBe(50);
  });

  it('returns nothing for empty input', () => {
    const yScale = createLinearScale({ min: 0, max: 1 }, 100, 0);

    expect(createBars([], plotArea, yScale)).toEqual([]);
  });
});
