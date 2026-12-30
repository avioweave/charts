import type { ChartPointBase, ChartSeries } from './chart-series-types.ts';

/**
 * Replace one series by id. Unrelated series keep reference identity, so a
 * keyed renderer can skip them. Returns the same array when nothing matched.
 */
export function updateChartSeries<TPoint>(
  series: readonly ChartSeries<TPoint>[],
  id: string,
  update: (series: ChartSeries<TPoint>) => ChartSeries<TPoint>
): readonly ChartSeries<TPoint>[] {
  const index = series.findIndex((candidate) => candidate.id === id);
  if (index === -1) return series;

  const current = series[index]!;
  const next = update(current);
  if (next === current) return series;

  const result = series.slice();
  result[index] = next;

  return result;
}

/** Replace one point by id inside one series. Other points keep identity. */
export function updateChartPoint<TPoint extends ChartPointBase<unknown>>(
  series: ChartSeries<TPoint>,
  pointId: string,
  update: (point: TPoint) => TPoint
): ChartSeries<TPoint> {
  const index = series.points.findIndex((point) => point.id === pointId);
  if (index === -1) return series;

  const current = series.points[index]!;
  const next = update(current);
  if (next === current) return series;

  const points = series.points.slice();
  points[index] = next;

  return { ...series, points };
}

/** Add or replace a series by id, appending when it is new. */
export function upsertChartSeries<TPoint>(
  series: readonly ChartSeries<TPoint>[],
  next: ChartSeries<TPoint>
): readonly ChartSeries<TPoint>[] {
  const index = series.findIndex((candidate) => candidate.id === next.id);
  if (index === -1) return [...series, next];

  return updateChartSeries(series, next.id, () => next);
}

/** Flip `visible` without touching points. */
export function setChartSeriesVisibility<TPoint>(
  series: readonly ChartSeries<TPoint>[],
  id: string,
  visible: boolean
): readonly ChartSeries<TPoint>[] {
  return updateChartSeries(series, id, (current) =>
    current.visible === visible ? current : { ...current, visible }
  );
}
