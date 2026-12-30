import type {
  ChartHitTarget,
  ChartTooltipEntry,
  ChartTooltipModel,
} from './interaction-types.ts';

/**
 * Turn hit targets into tooltip rows.
 *
 * The core returns data, never markup: series name, label, value, metadata,
 * and an anchor. Number and date formatting belong at the edge, where the
 * locale lives.
 *
 * `xValue` is set only when every target agrees on one, so a shared-X tooltip
 * can print the column and a single-point tooltip still works.
 */
export function buildChartTooltipModel<TMeta>(
  targets: readonly ChartHitTarget<TMeta>[]
): ChartTooltipModel<TMeta> | null {
  if (targets.length === 0) return null;

  const entries: ChartTooltipEntry<TMeta>[] = targets.map((target) => ({
    seriesId: target.seriesId,
    seriesName: target.seriesName,
    pointId: target.pointId,
    label: target.label,
    value: target.value,
    x: target.x,
    y: target.y,
    metadata: target.metadata,
  }));

  const first = targets[0]!;
  const shared = targets.every((target) =>
    sameXValue(target.xValue, first.xValue)
  );

  return {
    xValue: shared ? first.xValue : undefined,
    x: first.x,
    y: entries.reduce((top, entry) => Math.min(top, entry.y), first.y),
    entries,
  };
}

function sameXValue(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date)
    return a.getTime() === b.getTime();
  return a === b;
}
