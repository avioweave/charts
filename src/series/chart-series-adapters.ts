import type {
  BarChartRendererInput,
  HeatmapRendererInput,
  PieChartLayer,
  PieChartRendererInput,
  ScatterPlotRendererInput,
} from '../canvas/chart-renderer-types.ts';
import {
  createCategoryPoints,
  createMatrixCells,
  createSlicePoints,
  autoPointId,
} from './create-chart-series.ts';
import type {
  CategoryChartSeries,
  MatrixChartSeries,
  MissingValuePolicy,
  SliceChartSeries,
  XYChartSeries,
} from './chart-series-types.ts';
import { toSeriesValues } from './normalize-chart-series.ts';

/**
 * Existing renderer inputs stay valid; these adapters move data between them
 * and the series model so neither side has to change.
 *
 * Missing (`null`) values become `0` by default because every current renderer
 * expects a dense array. Pass `'skip'` for bar/pie geometry where dropping the
 * slot reads better than a flat zero.
 */

/** Bar values become a category series keyed by index labels. */
export function toCategorySeries(
  input: BarChartRendererInput,
  seriesId = 'bars'
): CategoryChartSeries {
  const bars = input.bars ?? [];
  return {
    id: seriesId,
    points: createCategoryPoints(
      seriesId,
      bars.map((_value, index) => String(index)),
      bars
    ),
  };
}

/** Multi-series bar input becomes an array of category series. */
export function toCategorySeriesList(
  input: BarChartRendererInput
): CategoryChartSeries[] {
  if (input.series) {
    return [...input.series];
  }
  return [toCategorySeries(input)];
}

/** Dense bar values for `drawBarChart` and `createBarChartSpec`. */
export function toBarValues(
  series: CategoryChartSeries,
  missing: MissingValuePolicy = 'zero'
): number[] {
  return toSeriesValues(series, missing);
}

/** Scatter pairs become an XY series. */
export function toXYSeries(
  input: ScatterPlotRendererInput,
  seriesId = 'points'
): XYChartSeries {
  const points = input.points ?? [];
  return {
    id: seriesId,
    points: points.map((point, index) => ({
      id: autoPointId(seriesId, index),
      x: point.x,
      y: point.y,
    })),
  };
}

/** Multi-series scatter input becomes an array of XY series. */
export function toXYSeriesList(
  input: ScatterPlotRendererInput
): XYChartSeries[] {
  if (input.series) {
    return [...input.series];
  }
  return [toXYSeries(input)];
}

/** Dense `{ x, y }` pairs for `drawScatterPlot`. Missing y is always dropped. */
export function toScatterPoints(
  series: XYChartSeries
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];

  for (const point of series.points) {
    if (point.y === null) continue;
    points.push({ x: point.x, y: point.y });
  }

  return points;
}

/** One pie layer becomes a slice series; labels ride on the points. */
export function toSliceSeries(
  layer: PieChartLayer,
  seriesId = 'slices'
): SliceChartSeries {
  const colors = layer.colors;

  return {
    id: seriesId,
    points: createSlicePoints(seriesId, layer.values, layer.labels).map(
      (point, index) => {
        const color = colors?.[index];

        return color === undefined ? point : { ...point, style: { color } };
      }
    ),
  };
}

/** Every layer of a pie input, innermost first. */
export function toSliceSeriesList(
  input: PieChartRendererInput
): SliceChartSeries[] {
  return input.layers.map((layer, index) =>
    toSliceSeries(layer, `layer:${index}`)
  );
}

/** A slice series back into a pie layer. */
export function toPieChartLayer(
  series: SliceChartSeries,
  missing: MissingValuePolicy = 'zero'
): PieChartLayer {
  const kept = series.points.filter(
    (point) => missing !== 'skip' || point.value !== null
  );
  const labels = kept.map((point) => point.label ?? '');
  const colors = kept.map((point) => point.style?.color ?? '');

  return {
    values: kept.map((point) => point.value ?? 0),
    ...(labels.some((label) => label !== '') ? { labels } : {}),
    ...(colors.every((color) => color !== '') ? { colors } : {}),
  };
}

/** A heatmap grid becomes a matrix series carrying its own dimensions. */
export function toMatrixSeries(
  input: HeatmapRendererInput,
  seriesId = 'cells'
): MatrixChartSeries {
  return {
    id: seriesId,
    columns: input.columns,
    rows: input.rows,
    points: createMatrixCells(
      seriesId,
      input.values,
      input.columns,
      input.rows
    ),
  };
}

/** Row-major values for `drawHeatmap`. Missing cells read as `0`. */
export function toMatrixValues(series: MatrixChartSeries): number[] {
  const values = new Array<number>(series.columns * series.rows).fill(0);

  for (const point of series.points) {
    if (point.value === null) continue;
    if (point.column < 0 || point.column >= series.columns) continue;
    if (point.row < 0 || point.row >= series.rows) continue;

    values[point.row * series.columns + point.column] = point.value;
  }

  return values;
}
