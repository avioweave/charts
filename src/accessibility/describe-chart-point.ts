import type {
  ChartXValue,
  XYChartPoint,
  XYChartSeries,
} from '../series/chart-series-types.ts';
import type {
  ChartPointDescription,
  ChartValueFormatter,
  ChartXFormatter,
} from './a11y-types.ts';
import {
  MISSING_VALUE_TEXT,
  formatChartValue,
  formatChartX,
} from './format-chart-value.ts';
import { seriesName } from './summarize-chart-series.ts';

export type DescribeChartPointsOptions = {
  formatValue?: ChartValueFormatter;
  formatX?: ChartXFormatter;
  unit?: string;
  /** Prefix for `key`, so two charts on one page produce distinct DOM ids. */
  idPrefix?: string;
};

/**
 * Accessible name for every point in a series, in point order.
 *
 * `key` is derived from the stable ids, never from the label — a name that
 * changes when the data changes cannot be an `aria-activedescendant` target.
 * Non-id-safe characters collapse to `-` so the key is usable as a DOM id.
 */
export function describeChartPoints<TX extends ChartXValue>(
  series: XYChartSeries<TX>,
  options: DescribeChartPointsOptions = {}
): ChartPointDescription[] {
  const name = seriesName(series);
  const total = series.points.length;

  return series.points.map((point, index) =>
    describePoint(series.id, name, point, index, total, options)
  );
}

/** One point's accessible name. Used for hover, focus, and tooltips alike. */
export function describeChartPoint<TX extends ChartXValue>(
  series: XYChartSeries<TX>,
  pointIndex: number,
  options: DescribeChartPointsOptions = {}
): ChartPointDescription | undefined {
  const point = series.points[pointIndex];
  if (point === undefined) return undefined;

  return describePoint(
    series.id,
    seriesName(series),
    point,
    pointIndex,
    series.points.length,
    options
  );
}

function describePoint<TX extends ChartXValue>(
  seriesId: string,
  name: string,
  point: XYChartPoint<TX>,
  pointIndex: number,
  total: number,
  options: DescribeChartPointsOptions
): ChartPointDescription {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const valueText =
    point.y === null || !Number.isFinite(point.y)
      ? MISSING_VALUE_TEXT
      : withUnit(formatValue(point.y), options.unit);
  const positionText = `${pointIndex + 1} of ${total}`;
  const pointLabel = point.label?.trim();
  const where =
    pointLabel === undefined || pointLabel === ''
      ? formatX(point.x)
      : pointLabel;

  return {
    seriesId,
    pointId: point.id,
    key: toIdFragment(
      [options.idPrefix, seriesId, point.id]
        .filter((part): part is string => part !== undefined && part !== '')
        .join('-')
    ),
    label: `${name}, ${where}, ${valueText}, ${positionText}`,
    positionText,
  };
}

function withUnit(text: string, unit: string | undefined): string {
  return unit === undefined || unit === '' ? text : `${text} ${unit}`;
}

function toIdFragment(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
}
