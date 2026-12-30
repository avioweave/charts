import type {
  ChartXValue,
  XYChartPoint,
  XYChartSeries,
} from '../series/chart-series-types.ts';
import type {
  ChartSeriesSummary,
  ChartSignificantPoint,
  ChartTrend,
  ChartValueFormatter,
  ChartXFormatter,
} from './a11y-types.ts';
import { formatChartValue, formatChartX } from './format-chart-value.ts';

export type SummarizeSeriesOptions = {
  formatValue?: ChartValueFormatter;
  formatX?: ChartXFormatter;
  /** Units appended to values, e.g. `'ms'`. */
  unit?: string;
};

/**
 * Deterministic statistics and a sentence for one series.
 *
 * Ties on minimum/maximum keep the **first** occurrence. Picking the last would
 * make an unchanged chart describe itself differently after an append that
 * repeated the extreme value.
 */
export function summarizeChartSeries<TX extends ChartXValue>(
  series: XYChartSeries<TX>,
  seriesIndex: number,
  options: SummarizeSeriesOptions = {}
): ChartSeriesSummary {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const name = seriesName(series);
  const points = series.points;

  let missingCount = 0;
  let minimum: ChartSignificantPoint | undefined;
  let maximum: ChartSignificantPoint | undefined;
  let first: ChartSignificantPoint | undefined;
  let last: ChartSignificantPoint | undefined;

  points.forEach((point, pointIndex) => {
    if (point.y === null || !Number.isFinite(point.y)) {
      missingCount += 1;

      return;
    }

    const value = point.y;
    first ??= toSignificant('first', point, pointIndex, value);
    last = toSignificant('last', point, pointIndex, value);

    if (minimum === undefined || value < minimum.value) {
      minimum = toSignificant('minimum', point, pointIndex, value);
    }
    if (maximum === undefined || value > maximum.value) {
      maximum = toSignificant('maximum', point, pointIndex, value);
    }
  });

  const trend = resolveTrend(first, last);
  const summary: Omit<ChartSeriesSummary, 'text'> = {
    seriesId: series.id,
    name,
    seriesIndex,
    pointCount: points.length,
    missingCount,
    minimum,
    maximum,
    first,
    last,
    trend,
  };

  return {
    ...summary,
    text: seriesText(summary, formatValue, formatX, options.unit),
  };
}

/** Display name for a series. `name`, then `id` — matching the legend. */
export function seriesName(series: XYChartSeries<ChartXValue>): string {
  const trimmed = series.name?.trim();

  return trimmed === undefined || trimmed === '' ? series.id : trimmed;
}

function toSignificant<TX extends ChartXValue>(
  kind: ChartSignificantPoint['kind'],
  point: XYChartPoint<TX>,
  pointIndex: number,
  value: number
): ChartSignificantPoint {
  return { kind, pointId: point.id, pointIndex, x: point.x, value };
}

function resolveTrend(
  first: ChartSignificantPoint | undefined,
  last: ChartSignificantPoint | undefined
): ChartTrend {
  if (first === undefined || last === undefined) return 'unknown';
  if (first.pointIndex === last.pointIndex) return 'unknown';
  if (last.value > first.value) return 'rising';
  if (last.value < first.value) return 'falling';

  return 'flat';
}

const TREND_TEXT: Record<ChartTrend, string> = {
  rising: 'rising',
  falling: 'falling',
  flat: 'flat',
  unknown: '',
};

function seriesText(
  summary: Omit<ChartSeriesSummary, 'text'>,
  formatValue: ChartValueFormatter,
  formatX: ChartXFormatter,
  unit: string | undefined
): string {
  const { name, pointCount, missingCount, minimum, maximum, first, last } =
    summary;
  if (
    minimum === undefined ||
    maximum === undefined ||
    first === undefined ||
    last === undefined
  ) {
    return `${name}: no data across ${countText(pointCount, 'point')}.`;
  }

  const parts = [`${name}: ${countText(pointCount, 'point')}`];
  const trend = TREND_TEXT[summary.trend];
  if (trend !== '') parts.push(trend);

  parts.push(
    `from ${withUnit(formatValue(first.value), unit)}` +
      ` to ${withUnit(formatValue(last.value), unit)}`
  );
  parts.push(
    `low ${withUnit(formatValue(minimum.value), unit)} at ${formatX(minimum.x)}`
  );
  parts.push(
    `high ${withUnit(formatValue(maximum.value), unit)} at ${formatX(maximum.x)}`
  );
  if (missingCount > 0) {
    parts.push(`${countText(missingCount, 'point')} missing`);
  }

  return `${parts.join(', ')}.`;
}

function withUnit(text: string, unit: string | undefined): string {
  return unit === undefined || unit === '' ? text : `${text} ${unit}`;
}

/** `1 point` / `2 points`. Pluralization lives in one place. */
export function countText(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
