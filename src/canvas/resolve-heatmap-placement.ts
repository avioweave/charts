export type HeatmapPlacement = {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
};

export type HeatmapPlacementOptions = {
  /**
   * Integer pixels per cell. Defaults to the largest whole number that fits
   * the frame, so nearest-neighbor scaling never lands on a fractional edge.
   */
  scale?: number;
};

/**
 * Centre a `columns` x `rows` grid inside a frame at an integer cell scale.
 *
 * Integer scaling matters: a fractional scale makes nearest-neighbor output
 * uneven, with some cells one pixel wider than their neighbors.
 */
export function resolveHeatmapPlacement(
  frameWidth: number,
  frameHeight: number,
  columns: number,
  rows: number,
  options: HeatmapPlacementOptions = {}
): HeatmapPlacement {
  const gridWidth = Math.max(1, Math.floor(columns));
  const gridHeight = Math.max(1, Math.floor(rows));

  const fitted = Math.min(
    Math.floor(frameWidth / gridWidth),
    Math.floor(frameHeight / gridHeight)
  );
  const scale = Math.max(
    1,
    Math.floor(options.scale ?? (Number.isFinite(fitted) ? fitted : 1))
  );

  const width = gridWidth * scale;
  const height = gridHeight * scale;

  return {
    x: Math.round((frameWidth - width) / 2),
    y: Math.round((frameHeight - height) / 2),
    width,
    height,
    scale,
  };
}
