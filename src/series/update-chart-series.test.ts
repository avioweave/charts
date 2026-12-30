import { describe, expect, it } from 'vitest';
import {
  setChartSeriesVisibility,
  updateChartPoint,
  updateChartSeries,
  upsertChartSeries,
} from './update-chart-series.ts';
import type { ChartSeries, SlicePoint } from './chart-series-types.ts';

const a: ChartSeries<SlicePoint> = {
  id: 'a',
  points: [
    { id: 'p', value: 1 },
    { id: 'q', value: 2 },
  ],
};
const b: ChartSeries<SlicePoint> = { id: 'b', points: [{ id: 'r', value: 3 }] };

describe('updateChartSeries', () => {
  it('replaces only the matching series', () => {
    const next = updateChartSeries([a, b], 'a', (series) => ({
      ...series,
      name: 'renamed',
    }));

    expect(next[0]!.name).toBe('renamed');
    expect(next[1]).toBe(b);
  });

  it('returns the same array when the id is unknown', () => {
    const source = [a, b];

    expect(updateChartSeries(source, 'missing', (s) => s)).toBe(source);
  });

  it('returns the same array when the updater is a no-op', () => {
    const source = [a, b];

    expect(updateChartSeries(source, 'a', (series) => series)).toBe(source);
  });

  it('does not mutate the source array', () => {
    const source = [a, b];
    updateChartSeries(source, 'a', (series) => ({ ...series, name: 'x' }));

    expect(source[0]).toBe(a);
  });
});

describe('updateChartPoint', () => {
  it('replaces only the matching point', () => {
    const next = updateChartPoint(a, 'q', (point) => ({ ...point, value: 9 }));

    expect(next.points.map((point) => point.value)).toEqual([1, 9]);
    expect(next.points[0]).toBe(a.points[0]);
  });

  it('returns the same series when the point id is unknown', () => {
    expect(updateChartPoint(a, 'zzz', (point) => point)).toBe(a);
  });

  it('returns the same series when the updater is a no-op', () => {
    expect(updateChartPoint(a, 'p', (point) => point)).toBe(a);
  });
});

describe('upsertChartSeries', () => {
  it('appends an unknown series', () => {
    expect(upsertChartSeries([a], b).map((series) => series.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('replaces a known series in place', () => {
    const replacement: ChartSeries<SlicePoint> = { id: 'a', points: [] };
    const next = upsertChartSeries([a, b], replacement);

    expect(next[0]).toBe(replacement);
    expect(next[1]).toBe(b);
  });
});

describe('setChartSeriesVisibility', () => {
  it('sets the flag', () => {
    expect(setChartSeriesVisibility([a, b], 'b', false)[1]!.visible).toBe(
      false
    );
  });

  it('is a no-op when already at the requested value', () => {
    const source = [{ ...a, visible: false }];

    expect(setChartSeriesVisibility(source, 'a', false)).toBe(source);
  });
});
