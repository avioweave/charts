import { describe, expect, it } from 'vitest';
import { createHitTargets } from './create-hit-targets.ts';
import type {
  XYChartPoint,
  XYChartSeries,
} from '../series/chart-series-types.ts';
import type { CategoryChartSeries } from '../series/chart-series-types.ts';

const xy = (
  id: string,
  ys: readonly (number | null)[],
  extra: Partial<XYChartSeries> = {}
): XYChartSeries => ({
  id,
  points: ys.map((y, index) => ({ id: `${id}-${index}`, x: index, y })),
  ...extra,
});

const project = (point: { x: number; y: number | null }) =>
  point.y === null ? null : { x: point.x * 10, y: point.y * 2 };

describe('createHitTargets', () => {
  it('projects every visible point into a target', () => {
    const targets = createHitTargets([xy('a', [1, 2])], project);

    expect(targets).toHaveLength(2);
    expect(targets[0]).toMatchObject({
      seriesId: 'a',
      seriesIndex: 0,
      pointId: 'a-0',
      pointIndex: 0,
      shape: 'point',
      x: 0,
      y: 2,
      value: 1,
      xValue: 0,
    });
  });

  it('returns nothing for an empty series list', () => {
    expect(createHitTargets<XYChartPoint>([], project)).toEqual([]);
  });

  it('makes no phantom target for a point the projector skips', () => {
    const targets = createHitTargets([xy('a', [1, null, 3])], project);

    expect(targets.map((target) => target.pointId)).toEqual(['a-0', 'a-2']);
  });

  it('skips hidden series but keeps seriesIndex anchored', () => {
    const targets = createHitTargets(
      [xy('a', [1]), xy('b', [2], { visible: false }), xy('c', [3])],
      project
    );

    expect(targets.map((target) => target.seriesId)).toEqual(['a', 'c']);
    expect(targets.map((target) => target.seriesIndex)).toEqual([0, 2]);
  });

  it('includes hidden series on request', () => {
    const targets = createHitTargets(
      [xy('a', [1]), xy('b', [2], { visible: false })],
      project,
      { includeHidden: true }
    );

    expect(targets.map((target) => target.seriesId)).toEqual(['a', 'b']);
  });

  it('keeps a null value as a real value, not a missing target', () => {
    const targets = createHitTargets([xy('a', [null])], () => ({ x: 5, y: 5 }));

    expect(targets).toHaveLength(1);
    expect(targets[0]!.value).toBeNull();
  });

  it('builds a rect target when the projector returns bounds', () => {
    const series: CategoryChartSeries = {
      id: 'bars',
      name: 'Bars',
      points: [{ id: 'p0', category: 'alpha', value: 4, label: 'Alpha' }],
    };
    const targets = createHitTargets(series ? [series] : [], () => ({
      x: 10,
      y: 20,
      width: 30,
      height: 40,
    }));

    expect(targets[0]).toMatchObject({
      shape: 'rect',
      x: 25,
      y: 40,
      radius: 0,
      rect: { x: 10, y: 20, width: 30, height: 40 },
      value: 4,
      xValue: 'alpha',
      label: 'Alpha',
      seriesName: 'Bars',
    });
  });

  it('honours a custom radius and value reader', () => {
    const targets = createHitTargets([xy('a', [1])], project, {
      radius: 3,
      value: () => 99,
    });

    expect(targets[0]!.radius).toBe(3);
    expect(targets[0]!.value).toBe(99);
  });

  it('passes the owning series and indexes to the projector', () => {
    const seen: string[] = [];
    createHitTargets([xy('a', [1, 2])], (point, pointIndex, series, index) => {
      seen.push(`${series.id}:${index}:${pointIndex}`);
      return { x: 0, y: 0 };
    });

    expect(seen).toEqual(['a:0:0', 'a:0:1']);
  });
});
