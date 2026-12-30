import { describe, expect, it } from 'vitest';

import {
  MISSING_VALUE_TEXT,
  formatChartValue,
  formatChartX,
} from './format-chart-value.ts';

describe('formatChartValue', () => {
  it('keeps integers whole', () => {
    expect(formatChartValue(42)).toBe('42');
    expect(formatChartValue(-7)).toBe('-7');
    expect(formatChartValue(0)).toBe('0');
  });

  it('trims to three decimals without trailing zeros', () => {
    expect(formatChartValue(1.5)).toBe('1.5');
    expect(formatChartValue(1.23456)).toBe('1.235');
    expect(formatChartValue(1.5001)).toBe('1.5');
  });

  it('reports non-finite values as missing', () => {
    expect(formatChartValue(Number.NaN)).toBe(MISSING_VALUE_TEXT);
    expect(formatChartValue(Number.POSITIVE_INFINITY)).toBe(MISSING_VALUE_TEXT);
  });
});

describe('formatChartX', () => {
  it('renders a date as its UTC calendar day, not the local one', () => {
    expect(formatChartX(new Date('2026-01-15T00:00:00.000Z'))).toBe(
      '2026-01-15'
    );
  });

  it('passes categories through and formats numbers', () => {
    expect(formatChartX('Mon')).toBe('Mon');
    expect(formatChartX(2.25)).toBe('2.25');
  });

  it('reports an invalid date as missing', () => {
    expect(formatChartX(new Date(Number.NaN))).toBe(MISSING_VALUE_TEXT);
  });
});
