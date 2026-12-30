import { describe, expect, it } from 'vitest';

import type { XYChartSeries } from '../series/chart-series-types.ts';
import {
  describeChartPoint,
  describeChartPoints,
} from './describe-chart-point.ts';

const series: XYChartSeries<string> = {
  id: 'alpha',
  name: 'Alpha',
  points: [
    { id: 'a0', x: 'Mon', y: 10 },
    { id: 'a1', x: 'Tue', y: null },
    { id: 'a2', x: 'Wed', y: 3, label: 'Deploy day' },
  ],
};

describe('describeChartPoints', () => {
  it('names each point with series, position, and value', () => {
    expect(describeChartPoints(series).map((entry) => entry.label)).toEqual([
      'Alpha, Mon, 10, 1 of 3',
      'Alpha, Tue, no data, 2 of 3',
      'Alpha, Deploy day, 3, 3 of 3',
    ]);
  });

  it('derives a stable key from ids, not from the label', () => {
    const [first] = describeChartPoints(series);

    expect(first?.key).toBe('alpha-a0');
    expect(describeChartPoints({ ...series, name: 'Renamed' })[0]?.key).toBe(
      'alpha-a0'
    );
  });

  it('prefixes keys so two charts on a page stay distinct', () => {
    expect(describeChartPoints(series, { idPrefix: 'chart1' })[0]?.key).toBe(
      'chart1-alpha-a0'
    );
  });

  it('sanitizes ids that are not usable in the DOM', () => {
    const messy: XYChartSeries<number> = {
      id: 'req/sec',
      points: [{ id: 'p 1 ⚡', x: 0, y: 1 }],
    };

    expect(describeChartPoints(messy)[0]?.key).toBe('req-sec-p-1');
  });

  it('appends a unit and honours formatters', () => {
    const [first] = describeChartPoints(series, {
      unit: 'rps',
      formatValue: (value) => value.toFixed(1),
    });

    expect(first?.label).toBe('Alpha, Mon, 10.0 rps, 1 of 3');
  });

  it('falls back to the series id for the name', () => {
    const [first] = describeChartPoints({ ...series, name: undefined });

    expect(first?.label.startsWith('alpha, ')).toBe(true);
  });

  it('returns nothing for an empty series', () => {
    expect(describeChartPoints({ id: 'empty', points: [] })).toEqual([]);
  });
});

describe('describeChartPoint', () => {
  it('describes one point by index', () => {
    expect(describeChartPoint(series, 2)?.label).toBe(
      'Alpha, Deploy day, 3, 3 of 3'
    );
  });

  it('returns undefined outside the range', () => {
    expect(describeChartPoint(series, 3)).toBeUndefined();
    expect(describeChartPoint(series, -1)).toBeUndefined();
  });
});
