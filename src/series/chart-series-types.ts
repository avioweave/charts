/**
 * Additive series/point model shared by every chart type.
 *
 * The base is generic over its point payload so specialized charts extend it
 * instead of widening one union with optional fields. Data carries semantic
 * intent; it never carries canvas, SVG, or React objects.
 */

/** Semantic emphasis a renderer maps onto its own palette. */
export type ChartEmphasis = 'normal' | 'muted' | 'highlighted';

/** Per-point presentation override. Raw color is an escape hatch, not the API. */
export type ChartPointStyle = {
  /** Named variant resolved against the active theme palette. */
  variant?: string;
  /** Explicit CSS color. Wins over `variant`. */
  color?: string;
  emphasis?: ChartEmphasis;
};

/** Per-series presentation override. */
export type ChartSeriesStyle = ChartPointStyle & {
  /** Fraction of full opacity, 0..1. */
  opacity?: number;
};

/** Every point in the model is identifiable and may carry metadata. */
export type ChartPointBase<TMeta = unknown> = {
  /** Stable within its series. Required for keyed updates and hit lookup. */
  id: string;
  label?: string;
  tags?: readonly string[];
  metadata?: TMeta;
  style?: ChartPointStyle;
};

/** X values the model understands without a bespoke scale. */
export type ChartXValue = number | string | Date;

/** Point for scatter, line, area, and sparkline geometry. `null` y is missing. */
export type XYChartPoint<
  TX extends ChartXValue = number,
  TMeta = unknown,
> = ChartPointBase<TMeta> & {
  x: TX;
  y: number | null;
};

/** Point for bar and column geometry keyed by a discrete category. */
export type CategoryValuePoint<TMeta = unknown> = ChartPointBase<TMeta> & {
  category: string;
  value: number | null;
};

/** Point for pie, donut, and other part-of-whole geometry. */
export type SlicePoint<TMeta = unknown> = ChartPointBase<TMeta> & {
  value: number | null;
};

/** Point for heatmap and other row/column matrix geometry. */
export type MatrixCellPoint<TMeta = unknown> = ChartPointBase<TMeta> & {
  column: number;
  row: number;
  value: number | null;
};

/** Generic series. `TPoint` is the only thing a new chart type must choose. */
export type ChartSeries<TPoint, TStyle = ChartSeriesStyle, TMeta = unknown> = {
  /** Stable across updates. Duplicates are resolved by `normalizeChartSeries`. */
  id: string;
  name?: string;
  points: readonly TPoint[];
  /** Omitted means visible. */
  visible?: boolean;
  style?: TStyle;
  metadata?: TMeta;
};

export type XYChartSeries<
  TX extends ChartXValue = number,
  TMeta = unknown,
> = ChartSeries<XYChartPoint<TX, TMeta>>;

export type CategoryChartSeries<TMeta = unknown> = ChartSeries<
  CategoryValuePoint<TMeta>
>;

export type SliceChartSeries<TMeta = unknown> = ChartSeries<SlicePoint<TMeta>>;

export type MatrixChartSeries<TMeta = unknown> = ChartSeries<
  MatrixCellPoint<TMeta>
> & {
  columns: number;
  rows: number;
};

/** One or more series plus the chart-level metadata renderers may share. */
export type ChartDataset<TSeries extends ChartSeries<unknown>> = {
  series: readonly TSeries[];
  title?: string;
};

/** How a consumer wants missing (`null`) values folded into a dense array. */
export type MissingValuePolicy = 'zero' | 'skip';
