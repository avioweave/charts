import { describe, expect, it } from 'vitest';
import { hitTestChart, hitTestSharedX } from './hit-test-chart.ts';
import type { ChartHitTarget } from './interaction-types.ts';

const point = (
  seriesIndex: number,
  pointIndex: number,
  x: number,
  y: number,
  radius = 10
): ChartHitTarget => ({
  seriesId: `s${seriesIndex}`,
  seriesIndex,
  pointId: `s${seriesIndex}-p${pointIndex}`,
  pointIndex,
  shape: 'point',
  x,
  y,
  radius,
  value: y,
  xValue: x,
});

const rect = (
  seriesIndex: number,
  pointIndex: number,
  x: number,
  y: number,
  width: number,
  height: number
): ChartHitTarget => ({
  seriesId: `s${seriesIndex}`,
  seriesIndex,
  pointId: `s${seriesIndex}-p${pointIndex}`,
  pointIndex,
  shape: 'rect',
  x: x + width / 2,
  y: y + height / 2,
  radius: 0,
  rect: { x, y, width, height },
  value: 1,
});

describe('hitTestChart', () => {
  it('returns null for an empty target list', () => {
    expect(hitTestChart([], { x: 0, y: 0 })).toBeNull();
  });

  it('finds the nearest target inside its radius', () => {
    const targets = [point(0, 0, 0, 0), point(0, 1, 50, 0)];

    expect(hitTestChart(targets, { x: 47, y: 0 })?.target.pointId).toBe(
      's0-p1'
    );
  });

  it('misses when nothing is within range', () => {
    expect(hitTestChart([point(0, 0, 0, 0)], { x: 40, y: 0 })).toBeNull();
  });

  it('treats the radius as inclusive', () => {
    expect(hitTestChart([point(0, 0, 0, 0)], { x: 10, y: 0 })?.distance).toBe(
      10
    );
  });

  it('honours an explicit maxDistance over the target radius', () => {
    const targets = [point(0, 0, 0, 0, 2)];

    expect(hitTestChart(targets, { x: 5, y: 0 })).toBeNull();
    expect(
      hitTestChart(targets, { x: 5, y: 0 }, { maxDistance: 20 })?.distance
    ).toBe(5);
  });

  it('treats maxDistance 0 as exact-position-only, not as absent', () => {
    const targets = [point(0, 0, 0, 0, 10)];

    expect(
      hitTestChart(targets, { x: 1, y: 0 }, { maxDistance: 0 })
    ).toBeNull();
    expect(
      hitTestChart(targets, { x: 0, y: 0 }, { maxDistance: 0 })?.distance
    ).toBe(0);
  });

  it('reports distance 0 anywhere inside a rect', () => {
    const hit = hitTestChart([rect(0, 0, 0, 0, 40, 40)], { x: 39, y: 1 });

    expect(hit?.distance).toBe(0);
  });

  it('prefers a rect the pointer is inside over a closer point centre', () => {
    const targets = [rect(0, 0, 0, 0, 40, 40), point(1, 0, 22, 20)];

    expect(hitTestChart(targets, { x: 20, y: 20 })?.target.seriesId).toBe('s0');
  });

  it('measures a rect from its edge, not its centre', () => {
    const hit = hitTestChart(
      [rect(0, 0, 0, 0, 40, 40)],
      { x: 43, y: 20 },
      {
        maxDistance: 5,
      }
    );

    expect(hit?.distance).toBe(3);
  });

  it('breaks an exact tie by series then point order', () => {
    const forward = hitTestChart([point(1, 0, 0, 0), point(0, 3, 0, 0)], {
      x: 0,
      y: 0,
    });
    const reversed = hitTestChart([point(0, 3, 0, 0), point(1, 0, 0, 0)], {
      x: 0,
      y: 0,
    });

    expect(forward?.target.pointId).toBe('s0-p3');
    expect(reversed?.target.pointId).toBe('s0-p3');
  });

  it('breaks a tie within one series by point index', () => {
    const hit = hitTestChart([point(0, 5, 0, 0), point(0, 2, 0, 0)], {
      x: 0,
      y: 0,
    });

    expect(hit?.target.pointIndex).toBe(2);
  });

  it('keeps the earlier of two targets at the same series and point', () => {
    const first = point(0, 0, 0, 0);
    const duplicate = { ...first, pointId: 'duplicate' };

    expect(
      hitTestChart([first, duplicate], { x: 0, y: 0 })?.target.pointId
    ).toBe('s0-p0');
  });

  it('finds targets after a plot resize without rebuilding the hit model', () => {
    const before = [point(0, 0, 10, 10)];
    const after = [point(0, 0, 100, 10)];

    expect(hitTestChart(before, { x: 100, y: 10 })).toBeNull();
    expect(hitTestChart(after, { x: 100, y: 10 })?.distance).toBe(0);
  });
});

describe('hitTestSharedX', () => {
  const targets = [
    point(1, 0, 10, 5),
    point(0, 0, 10, 30),
    point(0, 1, 60, 30),
  ];

  it('returns nothing for an empty target list', () => {
    expect(hitTestSharedX([], 10)).toEqual([]);
  });

  it('returns every target on the nearest column in series order', () => {
    const column = hitTestSharedX(targets, 14);

    expect(column.map((target) => target.pointId)).toEqual(['s0-p0', 's1-p0']);
  });

  it('picks the closer of two columns', () => {
    expect(hitTestSharedX(targets, 44)[0]!.x).toBe(60);
  });

  it('returns nothing when every column is outside the tolerance', () => {
    expect(hitTestSharedX(targets, 200, { tolerance: 5 })).toEqual([]);
  });

  it('treats tolerance 0 as the exact column only, not as absent', () => {
    expect(hitTestSharedX(targets, 11, { tolerance: 0 })).toEqual([]);
    expect(
      hitTestSharedX(targets, 10, { tolerance: 0 }).map(
        (target) => target.pointId
      )
    ).toEqual(['s0-p0', 's1-p0']);
  });

  it('includes a column sitting exactly on the tolerance', () => {
    expect(
      hitTestSharedX(targets, 15, { tolerance: 5 }).map((t) => t.x)
    ).toEqual([10, 10]);
  });

  it('keeps the first of two equidistant columns', () => {
    const columns = [point(0, 0, 10, 0), point(1, 0, 30, 0)];

    expect(hitTestSharedX(columns, 20)[0]!.x).toBe(10);
  });

  it('orders a column across series by series index, not by point id', () => {
    const column = [
      { ...point(1, 0, 10, 0), pointId: 'a' },
      { ...point(0, 1, 10, 0), pointId: 'b' },
    ];

    expect(hitTestSharedX(column, 10).map((target) => target.pointId)).toEqual([
      'b',
      'a',
    ]);
  });

  it('orders one series by point index, not by point id', () => {
    const column = [
      { ...point(0, 1, 10, 0), pointId: 'a' },
      { ...point(0, 0, 10, 0), pointId: 'b' },
    ];

    expect(hitTestSharedX(column, 10).map((target) => target.pointId)).toEqual([
      'b',
      'a',
    ]);
  });

  it('breaks a duplicate series/point position by point id', () => {
    const column = [
      { ...point(0, 0, 10, 0), pointId: 'b' },
      { ...point(0, 0, 10, 5), pointId: 'a' },
    ];

    expect(hitTestSharedX(column, 10).map((target) => target.pointId)).toEqual([
      'a',
      'b',
    ]);
  });

  it('does not include a hidden-series column that was never built', () => {
    const visibleOnly = targets.filter((target) => target.seriesIndex === 0);

    expect(hitTestSharedX(visibleOnly, 10).map((t) => t.seriesId)).toEqual([
      's0',
    ]);
  });
});
