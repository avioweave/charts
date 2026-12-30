import { describe, expect, it } from 'vitest';
import {
  CHART_SERIES_PALETTE,
  pickSeriesColor,
} from './chart-series-colors.ts';

describe('pickSeriesColor', () => {
  it('repeats the cycle past the end of the palette', () => {
    const palette = ['a', 'b', 'c'];
    expect(pickSeriesColor(palette, 0)).toBe('a');
    expect(pickSeriesColor(palette, 3)).toBe('a');
    expect(pickSeriesColor(palette, 4)).toBe('b');
  });

  it('handles negative indexes and an empty palette', () => {
    expect(pickSeriesColor(['a', 'b'], -1)).toBe('b');
    expect(pickSeriesColor([], 2)).toBe(CHART_SERIES_PALETTE[0]);
  });
});
