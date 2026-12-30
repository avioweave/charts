import type { HeatmapRamp } from './heatmap-ramp.ts';
import { DEFAULT_HEATMAP_RAMP } from './heatmap-ramp.ts';

/**
 * Turn a row-major value grid into RGBA bytes, one pixel per cell.
 *
 * Kept separate from any canvas call so the ramp and the grid walk can be
 * asserted directly instead of through a mocked 2d context.
 */
export function toHeatmapPixels(
  values: readonly number[],
  columns: number,
  rows: number,
  ramp: HeatmapRamp = DEFAULT_HEATMAP_RAMP
): Uint8ClampedArray {
  const width = Math.max(0, Math.floor(columns));
  const height = Math.max(0, Math.floor(rows));
  const pixels = new Uint8ClampedArray(width * height * 4);

  for (let index = 0; index < width * height; index += 1) {
    const [red, green, blue] = ramp(values[index] ?? 0);
    const offset = index * 4;
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    pixels[offset + 3] = 255;
  }

  return pixels;
}
