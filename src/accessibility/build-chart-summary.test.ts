import { describe, expect, it } from 'vitest';

import type { ChartAnnotation } from '../annotation/annotation-types.ts';
import type { XYChartSeries } from '../series/chart-series-types.ts';
import { buildChartSummary } from './build-chart-summary.ts';

const alpha: XYChartSeries<number> = {
  id: 'alpha',
  name: 'Alpha',
  points: [
    { id: 'a0', x: 0, y: 10 },
    { id: 'a1', x: 1, y: 30 },
  ],
};

const beta: XYChartSeries<number> = {
  id: 'beta',
  name: 'Beta',
  points: [
    { id: 'b0', x: 0, y: 5 },
    { id: 'b1', x: 1, y: 2 },
  ],
};

describe('buildChartSummary', () => {
  it('counts series and points in the headline', () => {
    const summary = buildChartSummary([alpha, beta], {
      chartKind: 'line chart',
      title: 'Throughput',
    });

    expect(summary.headline).toBe(
      'Line chart titled “Throughput” with 2 series and 4 points.'
    );
    expect(summary.series).toHaveLength(2);
  });

  it('describes an empty chart', () => {
    expect(buildChartSummary([]).headline).toBe('Chart with no data.');
  });

  it('excludes hidden series from the description but counts them', () => {
    const summary = buildChartSummary([alpha, { ...beta, visible: false }]);

    expect(summary.series.map((entry) => entry.seriesId)).toEqual(['alpha']);
    expect(summary.headline).toBe(
      'Chart with 1 series and 2 points, 1 series hidden.'
    );
  });

  it('says so when every series is hidden', () => {
    const summary = buildChartSummary([{ ...alpha, visible: false }]);

    expect(summary.headline).toBe(
      'Chart with no visible series; 1 series hidden.'
    );
  });

  it('renumbers visible series from zero', () => {
    const summary = buildChartSummary([{ ...alpha, visible: false }, beta]);

    expect(summary.series[0]?.seriesIndex).toBe(0);
  });

  it('states axis titles and ranges', () => {
    const summary = buildChartSummary([alpha], {
      xAxis: { title: 'Time', min: 0, max: 1 },
      yAxis: { title: 'Requests', min: 0, max: 30, unit: 'rps' },
    });

    expect(summary.axes).toEqual([
      'X axis: Time, from 0 to 1.',
      'Y axis: Requests, from 0 rps to 30 rps.',
    ]);
  });

  it('omits an axis with neither a title nor a full range', () => {
    const summary = buildChartSummary([alpha], {
      xAxis: { min: 0 },
      yAxis: { title: 'Requests' },
    });

    expect(summary.axes).toEqual(['Y axis: Requests.']);
  });

  it('describes annotations by tone and position', () => {
    const annotations: ChartAnnotation[] = [
      {
        id: 'goal',
        kind: 'line',
        axis: 'y',
        tone: 'success',
        value: 25,
        label: { text: 'Weekly goal' },
      },
      {
        id: 'window',
        kind: 'range',
        axis: 'x',
        tone: 'warning',
        from: 0,
        to: 1,
      },
      { id: 'gone', kind: 'line', axis: 'y', value: 5, visible: false },
    ];
    const summary = buildChartSummary([alpha], { annotations });

    expect(summary.annotations.map((entry) => entry.text)).toEqual([
      'Target: Weekly goal on the y axis at 25.',
      'Warning on the x axis from 0 to 1.',
    ]);
  });

  it('joins every part into the paragraph', () => {
    const summary = buildChartSummary([alpha], {
      xAxis: { title: 'Time' },
      annotations: [{ id: 'goal', kind: 'line', axis: 'y', value: 25 }],
    });

    expect(summary.text).toBe(
      [
        summary.headline,
        ...summary.axes,
        summary.series[0]?.text,
        summary.annotations[0]?.text,
      ].join(' ')
    );
  });

  it('is deterministic across calls', () => {
    const options = { chartKind: 'line chart', title: 'Throughput' };

    expect(buildChartSummary([alpha, beta], options).text).toBe(
      buildChartSummary([alpha, beta], options).text
    );
  });

  it('formats time x values as UTC days', () => {
    const timed: XYChartSeries<Date> = {
      id: 'utc',
      points: [
        { id: 't0', x: new Date('2026-01-15T00:00:00.000Z'), y: 1 },
        { id: 't1', x: new Date('2026-01-16T00:00:00.000Z'), y: 2 },
      ],
    };

    expect(buildChartSummary([timed]).text).toContain('low 1 at 2026-01-15');
  });
});
