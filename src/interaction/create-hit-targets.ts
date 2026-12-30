import type {
  ChartPointBase,
  ChartSeries,
} from '../series/chart-series-types.ts';
import type { ChartHitRect, ChartHitTarget } from './interaction-types.ts';

/** Where a point landed. Return `null` for a point that was not drawn. */
export type ChartProjection = ChartHitRect | { x: number; y: number };

/**
 * Projects one point into pixel space. Called once per point, in order, with
 * the owning series and its position in the original array.
 */
export type ChartProjector<TPoint> = (
  point: TPoint,
  pointIndex: number,
  series: ChartSeries<TPoint>,
  seriesIndex: number
) => ChartProjection | null;

/** Reads the value a tooltip shows. Defaults to `point.y` then `point.value`. */
export type ChartValueReader<TPoint> = (point: TPoint) => number | null;

export type CreateHitTargetsOptions<TPoint> = {
  /** Hit radius for `point` shapes. Ignored for projections with bounds. */
  radius?: number;
  /** Include series with `visible: false`. Off by default. */
  includeHidden?: boolean;
  value?: ChartValueReader<TPoint>;
};

const DEFAULT_RADIUS = 8;

/**
 * Build hit targets from a series list and a projection function.
 *
 * The projector is the only renderer-specific part, so canvas, SVG, and
 * headless callers share one hit model. `seriesIndex` stays anchored to the
 * original array position, matching the palette slot renderers use — hiding a
 * series never renumbers the ones after it.
 */
export function createHitTargets<TPoint extends ChartPointBase>(
  series: readonly ChartSeries<TPoint>[],
  project: ChartProjector<TPoint>,
  options: CreateHitTargetsOptions<TPoint> = {}
): ChartHitTarget[] {
  const {
    radius = DEFAULT_RADIUS,
    includeHidden = false,
    value = defaultValue,
  } = options;
  const targets: ChartHitTarget[] = [];

  for (let seriesIndex = 0; seriesIndex < series.length; seriesIndex += 1) {
    const current = series[seriesIndex]!;
    if (!includeHidden && current.visible === false) continue;

    for (
      let pointIndex = 0;
      pointIndex < current.points.length;
      pointIndex += 1
    ) {
      const point = current.points[pointIndex]!;
      const projected = project(point, pointIndex, current, seriesIndex);
      if (!projected) continue;

      targets.push(
        toTarget(current, seriesIndex, point, pointIndex, projected, {
          radius,
          value: value(point),
        })
      );
    }
  }

  return targets;
}

function toTarget<TPoint extends ChartPointBase>(
  series: ChartSeries<TPoint>,
  seriesIndex: number,
  point: TPoint,
  pointIndex: number,
  projected: ChartProjection,
  resolved: { radius: number; value: number | null }
): ChartHitTarget {
  const shared = {
    seriesId: series.id,
    seriesIndex,
    pointId: point.id,
    pointIndex,
    value: resolved.value,
    xValue: readXValue(point),
    seriesName: series.name,
    label: point.label,
    metadata: point.metadata,
  };

  if (isRect(projected)) {
    return {
      ...shared,
      shape: 'rect',
      x: projected.x + projected.width / 2,
      y: projected.y + projected.height / 2,
      radius: 0,
      rect: projected,
    };
  }

  return {
    ...shared,
    shape: 'point',
    x: projected.x,
    y: projected.y,
    radius: resolved.radius,
  };
}

function isRect(projection: ChartProjection): projection is ChartHitRect {
  return 'width' in projection && 'height' in projection;
}

function defaultValue(point: unknown): number | null {
  const record = point as { y?: unknown; value?: unknown };
  if (typeof record.y === 'number' || record.y === null) return record.y;
  if (typeof record.value === 'number' || record.value === null) {
    return record.value;
  }
  return null;
}

function readXValue(point: unknown): ChartHitTarget['xValue'] {
  const record = point as { x?: unknown; category?: unknown };
  if (
    typeof record.x === 'number' ||
    typeof record.x === 'string' ||
    record.x instanceof Date
  ) {
    return record.x;
  }
  if (typeof record.category === 'string') return record.category;
  return undefined;
}
