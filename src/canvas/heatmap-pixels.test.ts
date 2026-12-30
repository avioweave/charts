import { describe, expect, it } from 'vitest';
import { toHeatmapPixels } from './heatmap-pixels.ts';
import { GRAYSCALE_HEATMAP_RAMP } from './heatmap-ramp.ts';
import { sampleHeatmapGrid } from './sample-heatmap-grid.ts';

describe('toHeatmapPixels', () => {
  it('writes RGBA for a known sampler', () => {
    // Column 0 is black, column 1 is white, across two rows.
    const values = sampleHeatmapGrid((column) => column, 2, 2);

    expect(
      Array.from(toHeatmapPixels(values, 2, 2, GRAYSCALE_HEATMAP_RAMP))
    ).toEqual([
      0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255,
    ]);
  });

  it('uses the default ramp when none is given', () => {
    const pixels = toHeatmapPixels([0], 1, 1);
    expect(Array.from(pixels)).toEqual([0, 240, 96, 255]);
  });

  it('is fully opaque', () => {
    const pixels = toHeatmapPixels([0.1, 0.9, 0.5, 0.2], 2, 2);
    for (let index = 3; index < pixels.length; index += 4) {
      expect(pixels[index]).toBe(255);
    }
  });

  it('treats a short value array as zeros rather than throwing', () => {
    const pixels = toHeatmapPixels([1], 2, 1, GRAYSCALE_HEATMAP_RAMP);
    expect(Array.from(pixels)).toEqual([255, 255, 255, 255, 0, 0, 0, 255]);
  });

  it('returns an empty buffer for an empty grid', () => {
    expect(toHeatmapPixels([], 0, 0)).toHaveLength(0);
  });
});
