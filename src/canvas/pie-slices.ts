export type PieSlice = {
  index: number;
  value: number;
  ratio: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
};

/** 12 o'clock, so the first slice starts where a reader looks first. */
export const DEFAULT_PIE_START_ANGLE = -Math.PI / 2;

export type PieSliceOptions = {
  startAngle?: number;
};

/**
 * Values to sweeps. Negative and non-finite values count as zero; an
 * all-zero series yields zero-width slices rather than a fabricated split.
 */
export function computePieSlices(
  values: readonly number[],
  options: PieSliceOptions = {}
): PieSlice[] {
  const startAngle = options.startAngle ?? DEFAULT_PIE_START_ANGLE;
  const safeValues = values.map((value) =>
    Number.isFinite(value) && value > 0 ? value : 0
  );
  const total = safeValues.reduce((sum, value) => sum + value, 0);

  let cursor = startAngle;
  return safeValues.map((value, index) => {
    const ratio = total > 0 ? value / total : 0;
    const sliceStart = cursor;
    const sliceEnd = sliceStart + ratio * Math.PI * 2;
    cursor = sliceEnd;
    return {
      index,
      value,
      ratio,
      startAngle: sliceStart,
      endAngle: sliceEnd,
      midAngle: (sliceStart + sliceEnd) / 2,
    };
  });
}
