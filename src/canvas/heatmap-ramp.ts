/** Maps a 0..1 value to an RGB triple. */
export type HeatmapRamp = (value: number) => readonly [number, number, number];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, value));
}

/**
 * The shade ramp foundation's hash Coordinate Inspector has always used:
 * red rises with the value, green falls, blue drifts up slightly. Keeps the
 * low and high ends distinguishable without a legend.
 */
export const DEFAULT_HEATMAP_RAMP: HeatmapRamp = (value) => {
  const shade = Math.round(clamp01(value) * 255);
  return [
    shade,
    clampByte(240 - shade),
    clampByte(96 + Math.round(shade * 0.4)),
  ];
};

/** Plain grayscale, for when the value is the only thing being read. */
export const GRAYSCALE_HEATMAP_RAMP: HeatmapRamp = (value) => {
  const shade = Math.round(clamp01(value) * 255);
  return [shade, shade, shade];
};
