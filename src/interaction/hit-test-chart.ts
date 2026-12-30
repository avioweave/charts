import type {
  ChartHit,
  ChartHitTarget,
  ChartPointerPosition,
} from './interaction-types.ts';

export type HitTestChartOptions = {
  /**
   * Largest distance in pixels that still counts as a hit. Defaults to the
   * target's own radius; rect targets always require a hit inside their bounds
   * unless this widens them.
   */
  maxDistance?: number;
};

/**
 * Nearest target to a pointer or touch coordinate, or `null` for a miss.
 *
 * Distance is `0` anywhere inside a rect target, so a pointer inside a bar
 * always beats a nearby point mark. Ties resolve by `seriesIndex` then
 * `pointIndex`, which is array order — the same pointer position always
 * returns the same target regardless of how the targets were built.
 */
export function hitTestChart<TMeta>(
  targets: readonly ChartHitTarget<TMeta>[],
  position: ChartPointerPosition,
  options: HitTestChartOptions = {}
): ChartHit<TMeta> | null {
  let best: ChartHit<TMeta> | null = null;

  for (const target of targets) {
    const distance = distanceTo(target, position);
    const limit = options.maxDistance ?? target.radius;
    if (distance > limit) continue;

    const wins =
      best === null ||
      distance < best.distance ||
      (distance === best.distance && breaksTie(target, best));

    if (wins) best = { target, distance };
  }

  return best;
}

/**
 * Every target sharing the nearest x column, for a multi-series tooltip.
 *
 * Columns are the distinct target `x` values; the closest one within
 * `tolerance` wins, and every target on it is returned in `seriesIndex` then
 * `pointIndex` order. An empty target list returns an empty array, never a
 * phantom column.
 */
export function hitTestSharedX<TMeta>(
  targets: readonly ChartHitTarget<TMeta>[],
  x: number,
  options: { tolerance?: number } = {}
): ChartHitTarget<TMeta>[] {
  if (targets.length === 0) return [];

  const tolerance = options.tolerance ?? Number.POSITIVE_INFINITY;
  let columnX: number | null = null;
  let columnDistance = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    const distance = Math.abs(target.x - x);
    if (distance > tolerance) continue;
    if (distance < columnDistance) {
      columnDistance = distance;
      columnX = target.x;
    }
  }

  if (columnX === null) return [];

  return targets
    .filter((target) => target.x === columnX)
    .sort(
      (a, b) =>
        a.seriesIndex - b.seriesIndex ||
        a.pointIndex - b.pointIndex ||
        compareId(a, b)
    );
}

function distanceTo(
  target: ChartHitTarget<unknown>,
  position: ChartPointerPosition
): number {
  if (target.rect) {
    const dx = Math.max(
      target.rect.x - position.x,
      0,
      position.x - (target.rect.x + target.rect.width)
    );
    const dy = Math.max(
      target.rect.y - position.y,
      0,
      position.y - (target.rect.y + target.rect.height)
    );
    return Math.hypot(dx, dy);
  }

  return Math.hypot(target.x - position.x, target.y - position.y);
}

/** Later targets only win a tie by sorting earlier in the series/point order. */
function breaksTie<TMeta>(
  candidate: ChartHitTarget<TMeta>,
  best: ChartHit<TMeta>
): boolean {
  if (candidate.seriesIndex !== best.target.seriesIndex) {
    return candidate.seriesIndex < best.target.seriesIndex;
  }
  return candidate.pointIndex < best.target.pointIndex;
}

function compareId(a: ChartHitTarget<unknown>, b: ChartHitTarget<unknown>) {
  return a.pointId < b.pointId ? -1 : a.pointId > b.pointId ? 1 : 0;
}
