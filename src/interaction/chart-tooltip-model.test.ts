import { describe, expect, it } from 'vitest';
import { buildChartTooltipModel } from './chart-tooltip-model.ts';
import type { ChartHitTarget } from './interaction-types.ts';

const target = (
  overrides: Partial<ChartHitTarget> & Pick<ChartHitTarget, 'seriesId'>
): ChartHitTarget => ({
  seriesIndex: 0,
  pointId: 'p0',
  pointIndex: 0,
  shape: 'point',
  x: 10,
  y: 20,
  radius: 5,
  value: 1,
  ...overrides,
});

describe('buildChartTooltipModel', () => {
  it('returns null for no targets', () => {
    expect(buildChartTooltipModel([])).toBeNull();
  });

  it('carries name, label, value, and metadata through unformatted', () => {
    const model = buildChartTooltipModel([
      target({
        seriesId: 'a',
        seriesName: 'Alpha',
        label: 'Q1',
        value: 12.5,
        metadata: { note: 'partial' },
      }),
    ]);

    expect(model?.entries[0]).toEqual({
      seriesId: 'a',
      seriesName: 'Alpha',
      pointId: 'p0',
      label: 'Q1',
      value: 12.5,
      x: 10,
      y: 20,
      metadata: { note: 'partial' },
    });
  });

  it('keeps a null value rather than dropping the row', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'a', value: null }),
    ]);

    expect(model?.entries[0]!.value).toBeNull();
  });

  it('reports a shared x value when every target agrees', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'a', xValue: 4 }),
      target({ seriesId: 'b', xValue: 4, y: 8 }),
    ]);

    expect(model?.xValue).toBe(4);
  });

  it('omits the x value when targets disagree', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'a', xValue: 4 }),
      target({ seriesId: 'b', xValue: 5 }),
    ]);

    expect(model?.xValue).toBeUndefined();
  });

  it('compares date x values by time, not identity', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'a', xValue: new Date(0) }),
      target({ seriesId: 'b', xValue: new Date(0) }),
    ]);

    expect(model?.xValue).toEqual(new Date(0));
  });

  it('anchors at the column x and the topmost entry', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'a', x: 30, y: 90 }),
      target({ seriesId: 'b', x: 30, y: 40 }),
    ]);

    expect(model?.x).toBe(30);
    expect(model?.y).toBe(40);
  });

  it('preserves the order it was given', () => {
    const model = buildChartTooltipModel([
      target({ seriesId: 'b' }),
      target({ seriesId: 'a' }),
    ]);

    expect(model?.entries.map((entry) => entry.seriesId)).toEqual(['b', 'a']);
  });
});
