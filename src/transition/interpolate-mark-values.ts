/** Linear interpolation. `t` is expected to be eased and clamped already. */
export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/**
 * Interpolate two numeric records at `t`.
 *
 * Keys present in only one side are held at the value they have rather than
 * interpolated from zero: a bar that gains a `radius` key mid-update should
 * not grow out of the origin, and a key that disappears should not shrink to
 * zero on its way out. The result contains the union of both key sets so a
 * renderer never has to test for a missing field.
 */
export function interpolateMarkValues(
  from: Readonly<Record<string, number>>,
  to: Readonly<Record<string, number>>,
  t: number
): Record<string, number> {
  const values: Record<string, number> = {};

  for (const [key, target] of Object.entries(to)) {
    const start = Object.hasOwn(from, key) ? from[key] : undefined;
    values[key] = start === undefined ? target : lerp(start, target, t);
  }

  for (const [key, start] of Object.entries(from)) {
    if (Object.hasOwn(to, key)) continue;
    values[key] = start;
  }

  return values;
}
