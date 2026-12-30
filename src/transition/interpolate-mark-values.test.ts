import { describe, expect, it } from 'vitest';

import { interpolateMarkValues, lerp } from './interpolate-mark-values.ts';

describe('lerp', () => {
  it('hits both endpoints exactly', () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
  });

  it('interpolates through negatives', () => {
    expect(lerp(-10, 10, 0.5)).toBeCloseTo(0, 10);
  });
});

describe('interpolateMarkValues', () => {
  it('interpolates shared keys', () => {
    expect(
      interpolateMarkValues({ x: 0, y: 10 }, { x: 100, y: 0 }, 0.25)
    ).toEqual({ x: 25, y: 7.5 });
  });

  it('returns the union of both key sets', () => {
    const values = interpolateMarkValues({ a: 1 }, { b: 2 }, 0.5);

    expect(Object.keys(values).sort()).toEqual(['a', 'b']);
  });

  it('holds a key that only the target has', () => {
    expect(interpolateMarkValues({}, { radius: 4 }, 0.5)).toEqual({
      radius: 4,
    });
  });

  it('holds a key that only the source has', () => {
    expect(interpolateMarkValues({ radius: 4 }, {}, 0.5)).toEqual({
      radius: 4,
    });
  });

  it('does not read inherited keys as a starting value', () => {
    expect(interpolateMarkValues({}, { toString: 8 }, 0.5)).toEqual({
      toString: 8,
    });
  });

  it('returns a fresh object rather than mutating an endpoint', () => {
    const from = { x: 0 };
    const to = { x: 10 };

    const values = interpolateMarkValues(from, to, 0.5);
    values.x = 999;

    expect(from.x).toBe(0);
    expect(to.x).toBe(10);
  });

  it('handles empty records', () => {
    expect(interpolateMarkValues({}, {}, 0.5)).toEqual({});
  });
});
