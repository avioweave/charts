import { describe, expect, it } from 'vitest';
import {
  createChartKeyboardOrder,
  moveChartFocus,
} from './chart-keyboard-order.ts';
import type { ChartHitTarget } from './interaction-types.ts';

const target = (
  seriesIndex: number,
  pointIndex: number,
  pointId = `s${seriesIndex}-p${pointIndex}`
): ChartHitTarget => ({
  seriesId: `s${seriesIndex}`,
  seriesIndex,
  pointId,
  pointIndex,
  shape: 'point',
  x: pointIndex * 10,
  y: 0,
  radius: 5,
  value: 1,
});

const ids = (targets: readonly ChartHitTarget[]) =>
  targets.map((entry) => entry.pointId);

describe('createChartKeyboardOrder', () => {
  it('orders series-major, then point index', () => {
    const order = createChartKeyboardOrder([
      target(1, 0),
      target(0, 1),
      target(0, 0),
      target(1, 1),
    ]);

    expect(ids(order)).toEqual(['s0-p0', 's0-p1', 's1-p0', 's1-p1']);
  });

  it('is stable regardless of the input order', () => {
    const targets = [target(0, 0), target(1, 0), target(0, 1)];
    const reversed = [...targets].reverse();

    expect(ids(createChartKeyboardOrder(targets))).toEqual(
      ids(createChartKeyboardOrder(reversed))
    );
  });

  it('breaks a duplicate position by point id', () => {
    const order = createChartKeyboardOrder([
      target(0, 0, 'b'),
      target(0, 0, 'a'),
    ]);

    expect(ids(order)).toEqual(['a', 'b']);
  });

  it('does not mutate its input', () => {
    const targets = [target(1, 0), target(0, 0)];
    createChartKeyboardOrder(targets);

    expect(ids(targets)).toEqual(['s1-p0', 's0-p0']);
  });
});

describe('moveChartFocus', () => {
  const order = createChartKeyboardOrder([
    target(0, 0),
    target(0, 1),
    target(0, 2),
    target(1, 0),
    target(1, 1),
  ]);

  it('returns null when there is nothing to focus', () => {
    expect(moveChartFocus([], null, 'next')).toBeNull();
  });

  it('lands on the first target from no focus', () => {
    expect(moveChartFocus(order, null, 'next')?.pointId).toBe('s0-p0');
  });

  it('lands on the last target for a last move from no focus', () => {
    expect(moveChartFocus(order, null, 'last')?.pointId).toBe('s1-p1');
  });

  it('steps forward and back along the order', () => {
    const next = moveChartFocus(
      order,
      { seriesId: 's0', pointId: 's0-p1' },
      'next'
    );
    const back = moveChartFocus(
      order,
      { seriesId: 's0', pointId: 's0-p1' },
      'previous'
    );

    expect(next?.pointId).toBe('s0-p2');
    expect(back?.pointId).toBe('s0-p0');
  });

  it('does not wrap at either end', () => {
    expect(
      moveChartFocus(order, { seriesId: 's1', pointId: 's1-p1' }, 'next')
        ?.pointId
    ).toBe('s1-p1');
    expect(
      moveChartFocus(order, { seriesId: 's0', pointId: 's0-p0' }, 'previous')
        ?.pointId
    ).toBe('s0-p0');
  });

  it('keeps the point position when moving between series', () => {
    expect(
      moveChartFocus(order, { seriesId: 's0', pointId: 's0-p1' }, 'next-series')
        ?.pointId
    ).toBe('s1-p1');
    expect(
      moveChartFocus(
        order,
        { seriesId: 's1', pointId: 's1-p0' },
        'previous-series'
      )?.pointId
    ).toBe('s0-p0');
  });

  it('falls back to the last point when the next series is shorter', () => {
    expect(
      moveChartFocus(order, { seriesId: 's0', pointId: 's0-p2' }, 'next-series')
        ?.pointId
    ).toBe('s1-p1');
  });

  it('stays put at the first and last series', () => {
    expect(
      moveChartFocus(
        order,
        { seriesId: 's0', pointId: 's0-p0' },
        'previous-series'
      )?.pointId
    ).toBe('s0-p0');
    expect(
      moveChartFocus(order, { seriesId: 's1', pointId: 's1-p0' }, 'next-series')
        ?.pointId
    ).toBe('s1-p0');
  });

  it('restarts at the first target when the focus is no longer present', () => {
    expect(
      moveChartFocus(order, { seriesId: 's9', pointId: 'gone' }, 'next')
        ?.pointId
    ).toBe('s0-p0');
  });

  it('skips a hidden series that produced no targets', () => {
    const visible = createChartKeyboardOrder([target(0, 0), target(2, 0)]);

    expect(
      moveChartFocus(
        visible,
        { seriesId: 's0', pointId: 's0-p0' },
        'next-series'
      )?.pointId
    ).toBe('s2-p0');
  });
});
