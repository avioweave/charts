import { describe, expect, it } from 'vitest';
import type {
  CategoryValuePoint,
  ChartDataset,
  ChartPointBase,
  ChartSeries,
  MatrixCellPoint,
  SlicePoint,
  XYChartPoint,
  XYChartSeries,
} from './chart-series-types.ts';
import { normalizeChartSeries } from './normalize-chart-series.ts';

type Expect<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

/**
 * Type tests. Each entry below fails to compile unless its assertion resolves
 * to `true`; the tuple exists so the assertions are also referenced at runtime.
 */

// A future chart type extends the base without touching it. OHLC stands in for
// the candlestick/range work this model explicitly defers.
type OhlcPoint = ChartPointBase & {
  x: Date;
  open: number;
  high: number;
  low: number;
  close: number;
};
type OhlcSeries = ChartSeries<OhlcPoint>;

// Node/link data needs no base change either.
type NodePoint = ChartPointBase & { weight: number };

const typeAssertions: [
  // Each specialized point carries only the keys its geometry needs.
  Expect<Equal<Exclude<keyof XYChartPoint, keyof ChartPointBase>, 'x' | 'y'>>,
  Expect<
    Equal<
      Exclude<keyof CategoryValuePoint, keyof ChartPointBase>,
      'category' | 'value'
    >
  >,
  Expect<Equal<Exclude<keyof SlicePoint, keyof ChartPointBase>, 'value'>>,
  Expect<
    Equal<
      Exclude<keyof MatrixCellPoint, keyof ChartPointBase>,
      'column' | 'row' | 'value'
    >
  >,
  // No chart type inherits another's fields.
  Expect<
    Equal<Extract<keyof CategoryValuePoint, 'x' | 'column' | 'row'>, never>
  >,
  Expect<Equal<Extract<keyof XYChartPoint, 'category' | 'column'>, never>>,
  // Missing is representable, and only through `null`.
  Expect<Equal<XYChartPoint['y'], number | null>>,
  Expect<Equal<SlicePoint['value'], number | null>>,
  // Ids are required; everything descriptive is optional.
  Expect<Equal<ChartPointBase['id'], string>>,
  Expect<Equal<ChartSeries<never>['id'], string>>,
  // X may be numeric, categorical, or temporal without a new series type.
  Expect<Equal<XYChartSeries['points'][number]['x'], number>>,
  Expect<Equal<XYChartSeries<string>['points'][number]['x'], string>>,
  Expect<Equal<XYChartSeries<Date>['points'][number]['x'], Date>>,
  // Generic metadata rides through without widening the base.
  Expect<
    Equal<
      XYChartPoint<number, { unit: string }>['metadata'],
      { unit: string } | undefined
    >
  >,
  // Externally defined point types still satisfy the base contracts.
  Expect<OhlcSeries extends ChartSeries<ChartPointBase> ? true : false>,
  Expect<
    ChartDataset<ChartSeries<NodePoint>> extends { series: readonly unknown[] }
      ? true
      : false
  >,
] = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];

describe('series model', () => {
  it('satisfies its compile-time assertions', () => {
    expect(typeAssertions.every((assertion) => assertion)).toBe(true);
  });

  it('normalizes a series of an externally defined point type', () => {
    const series: OhlcSeries = {
      id: 'aapl',
      points: [
        {
          id: '0',
          x: new Date(0),
          open: 1,
          high: 2,
          low: 0.5,
          close: 1.5,
        },
      ],
    };

    expect(normalizeChartSeries([series]).series[0]).toBe(series);
  });

  it('accepts a dataset of mixed-metadata series', () => {
    const dataset: ChartDataset<XYChartSeries<string>> = {
      title: 'Regions',
      series: [
        { id: 'a', points: [{ id: 'a:0', x: 'north', y: null }] },
        { id: 'b', points: [], visible: false },
      ],
    };

    expect(dataset.series).toHaveLength(2);
  });
});
