import type { ChartPointBase, ChartSeries } from './chart-series-types.ts';

export type NormalizeChartSeriesOptions = {
  /** Keep series whose `visible` is explicitly `false`. Defaults to false. */
  includeHidden?: boolean;
};

export type NormalizedChartSeries<TPoint> = {
  /** Deduplicated, visibility-filtered series. Source arrays are untouched. */
  series: readonly ChartSeries<TPoint>[];
  /** Series ids seen more than once. Only the first occurrence is kept. */
  duplicateSeriesIds: readonly string[];
  /** `<seriesId>/<pointId>` for point ids repeated inside one series. */
  duplicatePointIds: readonly string[];
};

function isVisible(series: ChartSeries<unknown>): boolean {
  return series.visible !== false;
}

/**
 * Resolve a series list into a renderable one.
 *
 * Duplicate ids are a data error, not a crash: the first occurrence wins and
 * every later one is dropped and reported. Nothing in the input is mutated —
 * a series is only rebuilt when one of its points was dropped, so untouched
 * series keep reference identity for keyed updates.
 */
export function normalizeChartSeries<TPoint extends ChartPointBase<unknown>>(
  series: readonly ChartSeries<TPoint>[],
  options: NormalizeChartSeriesOptions = {}
): NormalizedChartSeries<TPoint> {
  const seenSeriesIds = new Set<string>();
  const duplicateSeriesIds: string[] = [];
  const duplicatePointIds: string[] = [];
  const resolved: ChartSeries<TPoint>[] = [];

  for (const candidate of series) {
    if (seenSeriesIds.has(candidate.id)) {
      duplicateSeriesIds.push(candidate.id);
      continue;
    }

    seenSeriesIds.add(candidate.id);

    if (!options.includeHidden && !isVisible(candidate)) continue;

    const seenPointIds = new Set<string>();
    const points: TPoint[] = [];
    let dropped = false;

    for (const point of candidate.points) {
      if (seenPointIds.has(point.id)) {
        duplicatePointIds.push(`${candidate.id}/${point.id}`);
        dropped = true;
        continue;
      }

      seenPointIds.add(point.id);
      points.push(point);
    }

    resolved.push(dropped ? { ...candidate, points } : candidate);
  }

  return { series: resolved, duplicateSeriesIds, duplicatePointIds };
}

/** Dense values for one series, with an explicit policy for missing points. */
export function toSeriesValues<TPoint extends { value: number | null }>(
  series: ChartSeries<TPoint>,
  missing: 'zero' | 'skip' = 'zero'
): number[] {
  const values: number[] = [];

  for (const point of series.points) {
    if (point.value === null) {
      if (missing === 'skip') continue;
      values.push(0);
      continue;
    }

    values.push(point.value);
  }

  return values;
}
