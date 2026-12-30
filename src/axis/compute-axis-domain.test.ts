import { describe, expect, it } from 'vitest';
import {
  computeCategoryDomain,
  computeLinearDomain,
  computeTimeDomain,
} from './compute-axis-domain.ts';

describe('computeLinearDomain', () => {
  it('returns extent of values', () => {
    const d = computeLinearDomain([1, 5, 3], {});
    expect(d).toEqual({ min: 1, max: 5 });
  });

  it('returns unit domain for empty input', () => {
    const d = computeLinearDomain([], {});
    expect(d).toEqual({ min: 0, max: 1 });
  });

  it('pads equal values', () => {
    const d = computeLinearDomain([3, 3, 3], {});
    expect(d.min).toBeLessThan(3);
    expect(d.max).toBeGreaterThan(3);
  });

  it('respects explicit min/max', () => {
    const d = computeLinearDomain([2, 4], { min: 0, max: 10 });
    expect(d).toEqual({ min: 0, max: 10 });
  });

  it('includes zero when requested', () => {
    const d = computeLinearDomain([5, 10], { includeZero: true });
    expect(d.min).toBe(0);
    expect(d.max).toBe(10);
  });

  it('includes zero for negative-only values', () => {
    const d = computeLinearDomain([-10, -5], { includeZero: true });
    expect(d.min).toBe(-10);
    expect(d.max).toBe(0);
  });

  it('ignores non-finite values', () => {
    const d = computeLinearDomain([1, NaN, Infinity, -Infinity, 5], {});
    expect(d).toEqual({ min: 1, max: 5 });
  });

  it('handles single value', () => {
    const d = computeLinearDomain([7], {});
    expect(d.min).toBeLessThan(7);
    expect(d.max).toBeGreaterThan(7);
  });

  it('handles mixed-sign values', () => {
    const d = computeLinearDomain([-3, 5], {});
    expect(d).toEqual({ min: -3, max: 5 });
  });

  it('negative-only without includeZero', () => {
    const d = computeLinearDomain([-10, -2], {});
    expect(d).toEqual({ min: -10, max: -2 });
  });
});

describe('computeCategoryDomain', () => {
  it('returns 0 to count-1', () => {
    const d = computeCategoryDomain(['a', 'b', 'c']);
    expect(d).toEqual({ min: 0, max: 2 });
  });

  it('returns unit domain for single category', () => {
    const d = computeCategoryDomain(['only']);
    expect(d).toEqual({ min: 0, max: 0 });
  });

  it('returns zero domain for empty categories', () => {
    const d = computeCategoryDomain([]);
    expect(d).toEqual({ min: 0, max: 0 });
  });
});

describe('computeTimeDomain', () => {
  it('returns extent of date timestamps', () => {
    const d1 = new Date('2024-01-01');
    const d2 = new Date('2024-06-01');
    const d = computeTimeDomain([d1, d2], {});
    expect(d.min).toBe(d1.getTime());
    expect(d.max).toBe(d2.getTime());
  });

  it('pads equal timestamps', () => {
    const d1 = new Date('2024-01-01');
    const d = computeTimeDomain([d1, d1], {});
    expect(d.min).toBeLessThan(d1.getTime());
    expect(d.max).toBeGreaterThan(d1.getTime());
  });

  it('returns unit domain for empty dates', () => {
    const d = computeTimeDomain([], {});
    expect(d).toEqual({ min: 0, max: 1 });
  });

  it('respects explicit min/max', () => {
    const d1 = new Date('2024-01-01');
    const d2 = new Date('2024-06-01');
    const d = computeTimeDomain([d1, d2], { min: 0, max: 2000000000000 });
    expect(d.min).toBe(0);
    expect(d.max).toBe(2000000000000);
  });
});
