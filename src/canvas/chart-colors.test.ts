import { describe, expect, it } from 'vitest';
import {
  CHART_BACKGROUND,
  CHART_POINT_FILL,
  FRAME_STROKE,
  GRID_STROKE,
  MARKER_STROKE,
  resolveChartColors,
} from './chart-colors.ts';

describe('chart color tokens', () => {
  it('exposes canvas paint styles', () => {
    for (const token of [
      CHART_BACKGROUND,
      GRID_STROKE,
      FRAME_STROKE,
      MARKER_STROKE,
      CHART_POINT_FILL,
    ]) {
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    }
  });

  it('falls back to defaults when no theme ancestor exists', () => {
    const colors = resolveChartColors(null);

    expect(colors.background).toBe(CHART_BACKGROUND);
    expect(colors.grid).toBe(GRID_STROKE);
    expect(colors.frame).toBe(FRAME_STROKE);
    expect(colors.marker).toBe(MARKER_STROKE);
    expect(colors.point).toBe(CHART_POINT_FILL);
  });
});
