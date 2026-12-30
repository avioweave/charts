import { describe, expect, it } from 'vitest';
import {
  normalizeChartSeries,
  toSeriesValues,
} from './normalize-chart-series.ts';
import type {
  CategoryChartSeries,
  ChartSeries,
  SlicePoint,
} from './chart-series-types.ts';

function slices(
  id: string,
  values: (number | null)[]
): ChartSeries<SlicePoint> {
  return {
    id,
    points: values.map((value, index) => ({ id: `${id}:${index}`, value })),
  };
}

describe('normalizeChartSeries', () => {
  it('returns nothing for no series', () => {
    const result = normalizeChartSeries([]);

    expect(result.series).toEqual([]);
    expect(result.duplicateSeriesIds).toEqual([]);
    expect(result.duplicatePointIds).toEqual([]);
  });

  it('keeps a single-point series intact by reference', () => {
    const one = slices('a', [1]);
    const result = normalizeChartSeries([one]);

    expect(result.series).toHaveLength(1);
    expect(result.series[0]).toBe(one);
  });

  it('keeps multiple series in order', () => {
    const result = normalizeChartSeries([slices('a', [1]), slices('b', [2])]);

    expect(result.series.map((series) => series.id)).toEqual(['a', 'b']);
  });

  it('drops hidden series by default', () => {
    const hidden = { ...slices('b', [2]), visible: false };
    const result = normalizeChartSeries([slices('a', [1]), hidden]);

    expect(result.series.map((series) => series.id)).toEqual(['a']);
  });

  it('keeps hidden series when asked', () => {
    const hidden = { ...slices('b', [2]), visible: false };
    const result = normalizeChartSeries([hidden], { includeHidden: true });

    expect(result.series).toHaveLength(1);
  });

  it('treats an omitted visible flag as visible', () => {
    expect(normalizeChartSeries([slices('a', [1])]).series).toHaveLength(1);
  });

  it('keeps the first of two series sharing an id and reports it', () => {
    const first = slices('a', [1]);
    const second = slices('a', [9]);
    const result = normalizeChartSeries([first, second]);

    expect(result.series).toEqual([first]);
    expect(result.duplicateSeriesIds).toEqual(['a']);
  });

  it('drops a duplicate series id even when the first copy is hidden', () => {
    const first = { ...slices('a', [1]), visible: false };
    const result = normalizeChartSeries([first, slices('a', [9])]);

    expect(result.series).toEqual([]);
    expect(result.duplicateSeriesIds).toEqual(['a']);
  });

  it('keeps the first of two points sharing an id and reports it', () => {
    const source: ChartSeries<SlicePoint> = {
      id: 'a',
      points: [
        { id: 'p', value: 1 },
        { id: 'p', value: 2 },
        { id: 'q', value: 3 },
      ],
    };
    const result = normalizeChartSeries([source]);

    expect(result.series[0]!.points.map((point) => point.value)).toEqual([
      1, 3,
    ]);
    expect(result.duplicatePointIds).toEqual(['a/p']);
  });

  it('does not mutate the source series or points', () => {
    const source: ChartSeries<SlicePoint> = {
      id: 'a',
      points: [
        { id: 'p', value: 1 },
        { id: 'p', value: 2 },
      ],
    };
    normalizeChartSeries([source]);

    expect(source.points).toHaveLength(2);
  });

  it('preserves null values rather than filling them', () => {
    const result = normalizeChartSeries([slices('a', [1, null, 3])]);

    expect(result.series[0]!.points.map((point) => point.value)).toEqual([
      1,
      null,
      3,
    ]);
  });
});

describe('toSeriesValues', () => {
  it('reads missing values as zero by default', () => {
    expect(toSeriesValues(slices('a', [1, null, 3]))).toEqual([1, 0, 3]);
  });

  it('drops missing values when asked to skip', () => {
    expect(toSeriesValues(slices('a', [1, null, 3]), 'skip')).toEqual([1, 3]);
  });

  it('keeps negative, zero, and extreme values', () => {
    const values = [-1e21, -0.5, 0, 1e-21, 1e21];

    expect(toSeriesValues(slices('a', values))).toEqual(values);
  });

  it('reads an empty series as no values', () => {
    expect(toSeriesValues(slices('a', []))).toEqual([]);
  });

  it('works on a category series', () => {
    const series: CategoryChartSeries = {
      id: 'a',
      points: [{ id: 'p', category: 'north', value: 4 }],
    };

    expect(toSeriesValues(series)).toEqual([4]);
  });
});
