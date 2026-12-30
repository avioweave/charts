import { describe, expect, it } from 'vitest';

import type { XYChartSeries } from '../series/chart-series-types.ts';
import { buildChartDataTable } from './build-chart-data-table.ts';

const alpha: XYChartSeries<string> = {
  id: 'alpha',
  name: 'Alpha',
  points: [
    { id: 'a0', x: 'Mon', y: 10 },
    { id: 'a1', x: 'Tue', y: null },
    { id: 'a2', x: 'Wed', y: 0 },
  ],
};

const beta: XYChartSeries<string> = {
  id: 'beta',
  points: [
    { id: 'b0', x: 'Tue', y: 4 },
    { id: 'b1', x: 'Thu', y: 6 },
  ],
};

describe('buildChartDataTable', () => {
  it('builds one column per series plus the x column', () => {
    const table = buildChartDataTable([alpha, beta], { xHeader: 'Day' });

    expect(table.columns).toEqual([
      { key: 'x', header: 'Day', kind: 'x' },
      { key: 'alpha', header: 'Alpha', kind: 'series', seriesId: 'alpha' },
      { key: 'beta', header: 'beta', kind: 'series', seriesId: 'beta' },
    ]);
  });

  it('aligns series onto shared rows in first-seen x order', () => {
    const table = buildChartDataTable([alpha, beta]);

    expect(table.rows.map((row) => row.key)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
    ]);
    expect(table.rows.map((row) => row.cells)).toEqual([
      ['Mon', '10', null],
      ['Tue', null, '4'],
      ['Wed', '0', null],
      ['Thu', null, '6'],
    ]);
  });

  it('keeps a missing value null and distinct from zero', () => {
    const table = buildChartDataTable([alpha]);

    expect(table.rows[1]?.cells[1]).toBeNull();
    expect(table.rows[2]?.cells[1]).toBe('0');
  });

  it('drops hidden series unless asked for them', () => {
    const hidden = { ...beta, visible: false };

    expect(buildChartDataTable([alpha, hidden]).columns).toHaveLength(2);
    expect(
      buildChartDataTable([alpha, hidden], { includeHidden: true }).columns
    ).toHaveLength(3);
  });

  it('returns headers and no rows for empty series', () => {
    const table = buildChartDataTable([{ id: 'empty', points: [] }]);

    expect(table.rows).toEqual([]);
    expect(table.columns).toHaveLength(2);
    expect(table.caption).toBe('Chart data');
  });

  it('labels time rows by UTC day', () => {
    const timed: XYChartSeries<Date> = {
      id: 'utc',
      points: [{ id: 't0', x: new Date('2026-01-15T00:00:00.000Z'), y: 3 }],
    };

    expect(buildChartDataTable([timed]).rows[0]?.key).toBe('2026-01-15');
  });

  it('honours a caption and custom formatters', () => {
    const table = buildChartDataTable([alpha], {
      caption: 'Weekly requests',
      formatValue: (value) => `${value.toFixed(1)} rps`,
    });

    expect(table.caption).toBe('Weekly requests');
    expect(table.rows[0]?.cells[1]).toBe('10.0 rps');
  });

  it('keeps the last value when a series repeats an x', () => {
    const repeated: XYChartSeries<string> = {
      id: 'dup',
      points: [
        { id: 'd0', x: 'Mon', y: 1 },
        { id: 'd1', x: 'Mon', y: 2 },
      ],
    };
    const table = buildChartDataTable([repeated]);

    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]?.cells[1]).toBe('2');
  });
});
