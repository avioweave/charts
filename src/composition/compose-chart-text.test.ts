import { describe, expect, it } from 'vitest';
import { DEFAULT_CHAR_WIDTH } from '../legend/index.ts';
import { composeChartText, normalizeChartText } from './compose-chart-text.ts';

const measure = (text: string) => text.length * DEFAULT_CHAR_WIDTH;

describe('normalizeChartText', () => {
  it('accepts a bare string', () => {
    expect(normalizeChartText('Revenue')).toEqual({ text: 'Revenue' });
  });

  it('drops empty and missing text', () => {
    expect(normalizeChartText('')).toBeUndefined();
    expect(normalizeChartText({ text: '' })).toBeUndefined();
    expect(normalizeChartText(undefined)).toBeUndefined();
  });

  it('passes options through untouched', () => {
    const options = { text: 'a', maxLines: 2 };

    expect(normalizeChartText(options)).toBe(options);
  });
});

describe('composeChartText', () => {
  it('keeps a fitting title on one line', () => {
    const region = composeChartText(
      { text: 'Revenue' },
      10,
      20,
      200,
      20,
      measure
    );

    expect(region).toEqual({
      x: 10,
      y: 20,
      width: 200,
      height: 20,
      lines: ['Revenue'],
      truncated: false,
    });
  });

  it('wraps by default and grows the block', () => {
    const region = composeChartText(
      { text: 'quarterly revenue by region' },
      0,
      0,
      70,
      20,
      measure
    );

    expect(region.lines.length).toBeGreaterThan(1);
    expect(region.height).toBe(region.lines.length * 20);
    expect(region.truncated).toBe(false);
  });

  it('caps wrapped lines and reports truncation', () => {
    const region = composeChartText(
      { text: 'quarterly revenue by region', maxLines: 1 },
      0,
      0,
      70,
      20,
      measure
    );

    expect(region.lines).toHaveLength(1);
    expect(region.truncated).toBe(true);
  });

  it('supports single-line ellipsis overflow', () => {
    const region = composeChartText(
      { text: 'quarterly revenue by region', overflow: 'ellipsis-end' },
      0,
      0,
      70,
      20,
      measure
    );

    expect(region.lines).toHaveLength(1);
    expect(region.lines[0]?.endsWith('…')).toBe(true);
    expect(region.truncated).toBe(true);
  });

  it('collapses to zero height when no line fits', () => {
    const region = composeChartText(
      { text: 'Revenue', maxLines: 0 },
      0,
      0,
      70,
      20,
      measure
    );

    expect(region.lines).toEqual([]);
    expect(region.height).toBe(0);
    expect(region.truncated).toBe(true);
  });
});
