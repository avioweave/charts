// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  CHART_SERIES_PALETTE,
  CHART_SERIES_VARIANTS,
  pickSeriesColor,
  resolveChartSeriesPalette,
} from './chart-series-colors.ts';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('resolveChartSeriesPalette', () => {
  it('falls back to the built-in palette without a theme', () => {
    expect(resolveChartSeriesPalette(null)).toBe(CHART_SERIES_PALETTE);
    expect(resolveChartSeriesPalette(document.createElement('canvas'))).toBe(
      CHART_SERIES_PALETTE
    );
  });

  it('reads variant tokens from the nearest theme', () => {
    const theme = document.createElement('div');
    theme.className = 'kglab-theme';
    theme.style.setProperty('--kglab-color-primary', '#111111');
    const canvas = document.createElement('canvas');
    theme.append(canvas);
    document.body.append(theme);

    const palette = resolveChartSeriesPalette(canvas);
    expect(palette).toHaveLength(CHART_SERIES_VARIANTS.length);
    expect(palette[0]).toBe('#111111');
    // Unset tokens keep their built-in color.
    expect(palette[1]).toBe(CHART_SERIES_PALETTE[1]);
  });
});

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
