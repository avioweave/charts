import { describe, expect, it } from 'vitest';
import {
  collectCategoryDomain,
  getChartXKind,
  resolveChartXKind,
  toChartXNumber,
} from './chart-x-values.ts';
import type { XYChartPoint } from './chart-series-types.ts';

describe('getChartXKind', () => {
  it('reads numbers', () => {
    expect(getChartXKind(3)).toBe('number');
  });

  it('reads dates', () => {
    expect(getChartXKind(new Date(0))).toBe('time');
  });

  it('reads strings as categories', () => {
    expect(getChartXKind('north')).toBe('category');
  });
});

describe('resolveChartXKind', () => {
  it('defaults an empty series to number', () => {
    expect(resolveChartXKind([])).toBe('number');
  });

  it('uses the first point', () => {
    const points: XYChartPoint<string>[] = [{ id: 'p', x: 'north', y: 1 }];

    expect(resolveChartXKind(points)).toBe('category');
  });
});

describe('collectCategoryDomain', () => {
  it('is empty for no points', () => {
    expect(collectCategoryDomain([])).toEqual([]);
  });

  it('keeps first-seen order across series without repeats', () => {
    const first: XYChartPoint<string>[] = [
      { id: '1', x: 'b', y: 1 },
      { id: '2', x: 'a', y: 2 },
    ];
    const second: XYChartPoint<string>[] = [
      { id: '3', x: 'a', y: 3 },
      { id: '4', x: 'c', y: 4 },
    ];

    expect(collectCategoryDomain([first, second])).toEqual(['b', 'a', 'c']);
  });
});

describe('toChartXNumber', () => {
  it('passes numbers through', () => {
    expect(toChartXNumber(-4.5)).toBe(-4.5);
  });

  it('rejects non-finite numbers', () => {
    expect(toChartXNumber(Number.NaN)).toBeNull();
    expect(toChartXNumber(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('reads a date as epoch milliseconds', () => {
    expect(toChartXNumber(new Date(1700000000000))).toBe(1700000000000);
  });

  it('rejects an invalid date', () => {
    expect(toChartXNumber(new Date('nope'))).toBeNull();
  });

  it('reads a category as its domain index', () => {
    expect(toChartXNumber('b', ['a', 'b'])).toBe(1);
  });

  it('rejects a category outside the domain', () => {
    expect(toChartXNumber('z', ['a', 'b'])).toBeNull();
  });
});
