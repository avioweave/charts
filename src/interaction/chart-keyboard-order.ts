import type { ChartHitTarget, ChartPointRef } from './interaction-types.ts';

/** Where a keyboard move goes next. */
export type ChartFocusMove =
  'next' | 'previous' | 'first' | 'last' | 'next-series' | 'previous-series';

/**
 * Documented keyboard order: **series-major, then point order**.
 *
 * Targets are sorted by `seriesIndex`, then `pointIndex`, then `pointId` as a
 * final tiebreak, so the order is stable no matter what order the renderer
 * produced targets in. Arrow-along-a-series is `next`/`previous`; jumping
 * between series at the same point position is `next-series`/`previous-series`.
 */
export function createChartKeyboardOrder<TMeta>(
  targets: readonly ChartHitTarget<TMeta>[]
): ChartHitTarget<TMeta>[] {
  return [...targets].sort(
    (a, b) =>
      a.seriesIndex - b.seriesIndex ||
      a.pointIndex - b.pointIndex ||
      compareText(a.pointId, b.pointId)
  );
}

/**
 * Next focus target for a move, or `null` when the order is empty.
 *
 * With no current focus, every move lands on the first target except `last`,
 * which lands on the final one. Movement does not wrap: holding an arrow key
 * at the end of a series should not silently jump back to the start.
 */
export function moveChartFocus<TMeta>(
  order: readonly ChartHitTarget<TMeta>[],
  current: ChartPointRef | null,
  move: ChartFocusMove
): ChartHitTarget<TMeta> | null {
  if (order.length === 0) return null;
  if (move === 'first') return order[0]!;
  if (move === 'last') return order[order.length - 1]!;

  const at = current === null ? -1 : indexOfRef(order, current);
  if (at === -1) return order[0]!;

  if (move === 'next') return order[Math.min(at + 1, order.length - 1)]!;
  if (move === 'previous') return order[Math.max(at - 1, 0)]!;

  return moveAcrossSeries(order, at, move === 'next-series' ? 1 : -1);
}

/** Keeps the point position when stepping to the neighbouring series. */
function moveAcrossSeries<TMeta>(
  order: readonly ChartHitTarget<TMeta>[],
  at: number,
  step: number
): ChartHitTarget<TMeta> {
  const from = order[at]!;
  const seriesIndexes = [
    ...new Set(order.map((target) => target.seriesIndex)),
  ].sort((a, b) => a - b);
  const seriesAt = seriesIndexes.indexOf(from.seriesIndex);
  const nextSeries =
    seriesIndexes[
      Math.min(Math.max(seriesAt + step, 0), seriesIndexes.length - 1)
    ]!;
  if (nextSeries === from.seriesIndex) return from;

  const candidates = order.filter(
    (target) => target.seriesIndex === nextSeries
  );
  const aligned = candidates.find(
    (target) => target.pointIndex === from.pointIndex
  );

  return aligned ?? candidates[candidates.length - 1]!;
}

function indexOfRef(
  order: readonly ChartHitTarget<unknown>[],
  ref: ChartPointRef
): number {
  return order.findIndex(
    (target) =>
      target.seriesId === ref.seriesId && target.pointId === ref.pointId
  );
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
