import { describe, expect, it } from 'vitest';

import type { XYChartSeries } from '../series/chart-series-types.ts';
import { summarizeChartSeries } from './summarize-chart-series.ts';

function series(
  ys: readonly (number | null)[],
  overrides: Partial<XYChartSeries<number>> = {}
): XYChartSeries<number> {
  return {
    id: 'latency',
    name: 'Latency',
    points: ys.map((y, index) => ({ id: `p${index}`, x: index, y })),
    ...overrides,
  };
}

describe('summarizeChartSeries', () => {
  it('reports extremes, ends, and trend', () => {
    const summary = summarizeChartSeries(series([10, 4, 25, 18]), 0);

    expect(summary.minimum).toMatchObject({ pointIndex: 1, value: 4 });
    expect(summary.maximum).toMatchObject({ pointIndex: 2, value: 25 });
    expect(summary.first).toMatchObject({ pointIndex: 0, value: 10 });
    expect(summary.last).toMatchObject({ pointIndex: 3, value: 18 });
    expect(summary.trend).toBe('rising');
    expect(summary.text).toBe(
      'Latency: 4 points, rising, from 10 to 18, low 4 at 1, high 25 at 2.'
    );
  });

  it('keeps the first occurrence of a tied extreme', () => {
    const summary = summarizeChartSeries(series([5, 1, 3, 1, 5]), 0);

    expect(summary.minimum?.pointIndex).toBe(1);
    expect(summary.maximum?.pointIndex).toBe(0);
  });

  it('calls equal ends flat and a single point unknown', () => {
    expect(summarizeChartSeries(series([3, 9, 3]), 0).trend).toBe('flat');
    expect(summarizeChartSeries(series([3]), 0).trend).toBe('unknown');
  });

  it('counts missing values and skips them in the statistics', () => {
    const summary = summarizeChartSeries(series([null, 8, null, 2]), 0);

    expect(summary.missingCount).toBe(2);
    expect(summary.pointCount).toBe(4);
    expect(summary.first?.pointIndex).toBe(1);
    expect(summary.last?.pointIndex).toBe(3);
    expect(summary.text).toContain('2 points missing');
  });

  it('treats a non-finite value as missing', () => {
    const summary = summarizeChartSeries(series([Number.NaN, 4]), 0);

    expect(summary.missingCount).toBe(1);
    expect(summary.minimum?.value).toBe(4);
  });

  it('describes an all-missing series without inventing numbers', () => {
    const summary = summarizeChartSeries(series([null, null]), 0);

    expect(summary.minimum).toBeUndefined();
    expect(summary.trend).toBe('unknown');
    expect(summary.text).toBe('Latency: no data across 2 points.');
  });

  it('describes an empty series', () => {
    const summary = summarizeChartSeries(series([]), 3);

    expect(summary.seriesIndex).toBe(3);
    expect(summary.text).toBe('Latency: no data across 0 points.');
  });

  it('falls back to the series id when name is absent or blank', () => {
    expect(summarizeChartSeries(series([1], { name: undefined }), 0).name).toBe(
      'latency'
    );
    expect(summarizeChartSeries(series([1], { name: '  ' }), 0).name).toBe(
      'latency'
    );
  });

  it('appends a unit and honours custom formatters', () => {
    const summary = summarizeChartSeries(series([1, 2]), 0, {
      unit: 'ms',
      formatValue: (value) => `${value.toFixed(1)}`,
      formatX: (value) => `t${String(value)}`,
    });

    expect(summary.text).toBe(
      'Latency: 2 points, rising, from 1.0 ms to 2.0 ms,' +
        ' low 1.0 ms at t0, high 2.0 ms at t1.'
    );
  });

  it('pluralizes a single point', () => {
    expect(summarizeChartSeries(series([5]), 0).text).toContain('1 point,');
  });
});
