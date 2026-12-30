import { describe, expect, it } from 'vitest';
import type {
  ChartSeries,
  XYChartPoint,
} from '../series/chart-series-types.ts';
import { autoDomainFromSeries } from './auto-domain.ts';

function series(
  id: string,
  points: { x: number; y: number | null }[],
  visible?: boolean
): ChartSeries<XYChartPoint<number>> {
  return {
    id,
    visible,
    points: points.map((p, i) => ({ id: `p${i}`, x: p.x, y: p.y })),
  };
}

describe('autoDomainFromSeries', () => {
  it('computes x domain from visible series', () => {
    const s = [
      series('a', [
        { x: 1, y: 0 },
        { x: 5, y: 0 },
      ]),
    ];
    const d = autoDomainFromSeries(s, 'x');
    expect(d).toEqual({ min: 1, max: 5 });
  });

  it('computes y domain from visible series', () => {
    const s = [
      series('a', [
        { x: 0, y: -3 },
        { x: 0, y: 7 },
      ]),
    ];
    const d = autoDomainFromSeries(s, 'y');
    expect(d).toEqual({ min: -3, max: 7 });
  });

  it('ignores hidden series', () => {
    const s = [
      series('a', [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
      ]),
      series(
        'b',
        [
          { x: -100, y: -100 },
          { x: 100, y: 100 },
        ],
        false
      ),
    ];
    const d = autoDomainFromSeries(s, 'x');
    expect(d).toEqual({ min: 0, max: 10 });
  });

  it('spans multiple series', () => {
    const s = [series('a', [{ x: 0, y: 5 }]), series('b', [{ x: 0, y: 15 }])];
    const d = autoDomainFromSeries(s, 'y');
    expect(d).toEqual({ min: 5, max: 15 });
  });

  it('skips null y values', () => {
    const s = [
      series('a', [
        { x: 0, y: null },
        { x: 1, y: 5 },
        { x: 2, y: 10 },
      ]),
    ];
    const d = autoDomainFromSeries(s, 'y');
    expect(d).toEqual({ min: 5, max: 10 });
  });

  it('returns unit domain for empty series', () => {
    const d = autoDomainFromSeries([], 'x');
    expect(d).toEqual({ min: 0, max: 1 });
  });

  it('returns unit domain when all series hidden', () => {
    const s = [series('a', [{ x: 1, y: 1 }], false)];
    const d = autoDomainFromSeries(s, 'x');
    expect(d).toEqual({ min: 0, max: 1 });
  });

  it('respects includeZero', () => {
    const s = [
      series('a', [
        { x: 5, y: 5 },
        { x: 10, y: 10 },
      ]),
    ];
    const d = autoDomainFromSeries(s, 'y', { includeZero: true });
    expect(d.min).toBe(0);
  });

  it('respects explicit min/max', () => {
    const s = [series('a', [{ x: 5, y: 5 }])];
    const d = autoDomainFromSeries(s, 'x', { min: 0, max: 100 });
    expect(d).toEqual({ min: 0, max: 100 });
  });

  it('pads single-value domain', () => {
    const s = [series('a', [{ x: 5, y: 5 }])];
    const d = autoDomainFromSeries(s, 'x');
    expect(d.min).toBeLessThan(5);
    expect(d.max).toBeGreaterThan(5);
  });
});
