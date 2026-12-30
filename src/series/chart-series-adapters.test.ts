import { describe, expect, it } from 'vitest';
import {
  toBarValues,
  toCategorySeries,
  toCategorySeriesList,
  toMatrixSeries,
  toMatrixValues,
  toPieChartLayer,
  toScatterPoints,
  toSliceSeries,
  toSliceSeriesList,
  toXYSeries,
  toXYSeriesList,
} from './chart-series-adapters.ts';
import type {
  CategoryChartSeries,
  MatrixChartSeries,
  SliceChartSeries,
  XYChartSeries,
} from './chart-series-types.ts';

describe('bar adapters', () => {
  it('turns bar values into a category series with index categories', () => {
    const series = toCategorySeries({ width: 10, height: 10, bars: [3, 4] });

    expect(series.points).toEqual([
      { id: 'bars:0', category: '0', value: 3 },
      { id: 'bars:1', category: '1', value: 4 },
    ]);
  });

  it('round-trips bar values', () => {
    const bars = [3, -1, 0, 4];

    expect(
      toBarValues(toCategorySeries({ width: 1, height: 1, bars }))
    ).toEqual(bars);
  });

  it('reads missing bar values as zero by default', () => {
    const series: CategoryChartSeries = {
      id: 'a',
      points: [{ id: 'p', category: 'n', value: null }],
    };

    expect(toBarValues(series)).toEqual([0]);
  });

  it('drops missing bar values when asked to skip', () => {
    const series: CategoryChartSeries = {
      id: 'a',
      points: [{ id: 'p', category: 'n', value: null }],
    };

    expect(toBarValues(series, 'skip')).toEqual([]);
  });

  it('handles an empty bar input', () => {
    expect(toCategorySeries({ width: 1, height: 1, bars: [] }).points).toEqual(
      []
    );
  });
});

describe('scatter adapters', () => {
  it('turns scatter points into an XY series', () => {
    const series = toXYSeries({
      width: 1,
      height: 1,
      points: [{ x: 1, y: 2 }],
    });

    expect(series.points).toEqual([{ id: 'points:0', x: 1, y: 2 }]);
  });

  it('round-trips scatter points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: -3, y: 5 },
    ];

    expect(
      toScatterPoints(toXYSeries({ width: 1, height: 1, points }))
    ).toEqual(points);
  });

  it('drops points with a missing y', () => {
    const series: XYChartSeries = {
      id: 'a',
      points: [
        { id: 'p', x: 1, y: null },
        { id: 'q', x: 2, y: 3 },
      ],
    };

    expect(toScatterPoints(series)).toEqual([{ x: 2, y: 3 }]);
  });
});

describe('pie adapters', () => {
  it('carries labels and colors onto slice points', () => {
    const series = toSliceSeries({
      values: [1, 2],
      labels: ['one', 'two'],
      colors: ['#f00', '#0f0'],
    });

    expect(series.points[0]).toEqual({
      id: 'slices:0',
      value: 1,
      label: 'one',
      style: { color: '#f00' },
    });
  });

  it('leaves style off when the layer has no colors', () => {
    expect(toSliceSeries({ values: [1] }).points[0]!.style).toBeUndefined();
  });

  it('names each layer of a multi-layer input', () => {
    const list = toSliceSeriesList({
      width: 1,
      height: 1,
      layers: [{ values: [1] }, { values: [2] }],
    });

    expect(list.map((series) => series.id)).toEqual(['layer:0', 'layer:1']);
  });

  it('round-trips a labelled, colored layer', () => {
    const layer = { values: [1, 2], labels: ['a', 'b'], colors: ['#1', '#2'] };

    expect(toPieChartLayer(toSliceSeries(layer))).toEqual(layer);
  });

  it('omits labels and colors when the series has none', () => {
    const series: SliceChartSeries = {
      id: 'a',
      points: [{ id: 'p', value: 1 }],
    };

    expect(toPieChartLayer(series)).toEqual({ values: [1] });
  });

  it('omits colors when only some points carry one', () => {
    const series: SliceChartSeries = {
      id: 'a',
      points: [
        { id: 'p', value: 1, style: { color: '#f00' } },
        { id: 'q', value: 2 },
      ],
    };

    expect(toPieChartLayer(series).colors).toBeUndefined();
  });

  it('reads a missing slice as zero, or drops it when skipping', () => {
    const series: SliceChartSeries = {
      id: 'a',
      points: [
        { id: 'p', value: null },
        { id: 'q', value: 2 },
      ],
    };

    expect(toPieChartLayer(series).values).toEqual([0, 2]);
    expect(toPieChartLayer(series, 'skip').values).toEqual([2]);
  });
});

describe('heatmap adapters', () => {
  const input = {
    width: 1,
    height: 1,
    values: [1, 2, 3, 4],
    columns: 2,
    rows: 2,
  };

  it('keeps the grid dimensions on the series', () => {
    const series = toMatrixSeries(input);

    expect([series.columns, series.rows]).toEqual([2, 2]);
    expect(series.points).toHaveLength(4);
  });

  it('round-trips the grid', () => {
    expect(toMatrixValues(toMatrixSeries(input))).toEqual(input.values);
  });

  it('fills missing and absent cells with zero', () => {
    const series: MatrixChartSeries = {
      id: 'a',
      columns: 2,
      rows: 1,
      points: [{ id: 'p', column: 0, row: 0, value: null }],
    };

    expect(toMatrixValues(series)).toEqual([0, 0]);
  });

  it('ignores cells outside the declared grid', () => {
    const series: MatrixChartSeries = {
      id: 'a',
      columns: 1,
      rows: 1,
      points: [
        { id: 'p', column: 0, row: 0, value: 5 },
        { id: 'q', column: 4, row: 0, value: 9 },
        { id: 'r', column: 0, row: -1, value: 9 },
      ],
    };

    expect(toMatrixValues(series)).toEqual([5]);
  });
});

describe('toCategorySeriesList', () => {
  it('wraps flat bars into a single-element series list', () => {
    const list = toCategorySeriesList({ width: 10, height: 10, bars: [1, 2] });
    expect(list).toHaveLength(1);
    expect(list[0]!.points).toHaveLength(2);
  });

  it('passes through existing series', () => {
    const series: CategoryChartSeries[] = [
      { id: 'a', points: [{ id: 'a:0', category: 'x', value: 1 }] },
      { id: 'b', points: [{ id: 'b:0', category: 'x', value: 2 }] },
    ];
    const list = toCategorySeriesList({ width: 10, height: 10, series });
    expect(list).toHaveLength(2);
    expect(list[0]!.id).toBe('a');
  });
});

describe('toXYSeriesList', () => {
  it('wraps flat points into a single-element series list', () => {
    const list = toXYSeriesList({
      width: 10,
      height: 10,
      points: [{ x: 0, y: 0 }],
    });
    expect(list).toHaveLength(1);
    expect(list[0]!.points).toHaveLength(1);
  });

  it('passes through existing series', () => {
    const series: XYChartSeries[] = [
      { id: 'a', points: [{ id: 'a:0', x: 0, y: 1 }] },
      { id: 'b', points: [{ id: 'b:0', x: 1, y: 2 }] },
    ];
    const list = toXYSeriesList({ width: 10, height: 10, series });
    expect(list).toHaveLength(2);
  });
});
