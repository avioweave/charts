import type { ChartXValue, XYChartPoint } from './chart-series-types.ts';

/** How an X axis should read its point values. */
export type ChartXKind = 'number' | 'category' | 'time';

/** Classify a single X value. Unknown shapes fall back to `category`. */
export function getChartXKind(value: ChartXValue): ChartXKind {
  if (typeof value === 'number') return 'number';
  if (value instanceof Date) return 'time';

  return 'category';
}

/** Kind of the first point. Empty series default to `number`. */
export function resolveChartXKind<TX extends ChartXValue>(
  points: readonly XYChartPoint<TX>[]
): ChartXKind {
  const first = points[0];

  return first === undefined ? 'number' : getChartXKind(first.x);
}

/** Distinct category values in first-seen order across every series. */
export function collectCategoryDomain<TX extends ChartXValue>(
  seriesPoints: readonly (readonly XYChartPoint<TX>[])[]
): string[] {
  const domain: string[] = [];
  const seen = new Set<string>();

  for (const points of seriesPoints) {
    for (const point of points) {
      const key = String(point.x);
      if (seen.has(key)) continue;
      seen.add(key);
      domain.push(key);
    }
  }

  return domain;
}

/**
 * Numeric X for scale math: the number itself, epoch milliseconds for a Date,
 * or the index within `categoryDomain`. Unlisted categories yield `null`.
 */
export function toChartXNumber(
  value: ChartXValue,
  categoryDomain: readonly string[] = []
): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) {
    const time = value.getTime();

    return Number.isNaN(time) ? null : time;
  }

  const index = categoryDomain.indexOf(value);

  return index === -1 ? null : index;
}
