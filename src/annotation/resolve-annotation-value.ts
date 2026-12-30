import type { ChartXValue } from '../series/chart-series-types.ts';

/**
 * Reduce an annotation value to the number its axis scale understands.
 *
 * Numbers pass through, `Date` becomes epoch ms, and a string is looked up in
 * the axis category order. An unknown category is `undefined` rather than `-1`
 * so callers cannot mistake "not on this axis" for "the first category".
 */
export function resolveAnnotationValue(
  value: ChartXValue,
  categories?: readonly string[]
): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }

  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : undefined;
  }

  const index = categories?.indexOf(value) ?? -1;
  return index < 0 ? undefined : index;
}
