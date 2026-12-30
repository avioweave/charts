import { describe, expect, it, vi } from 'vitest';
import { sampleHeatmapGrid } from './sample-heatmap-grid.ts';

describe('sampleHeatmapGrid', () => {
  it('walks the grid row-major', () => {
    expect(sampleHeatmapGrid((x, y) => y * 10 + x, 3, 2)).toEqual([
      0, 1, 2, 10, 11, 12,
    ]);
  });

  it('calls the sampler once per cell', () => {
    const sampler = vi.fn(() => 0);
    sampleHeatmapGrid(sampler, 4, 5);
    expect(sampler).toHaveBeenCalledTimes(20);
  });

  it('returns an empty grid for a zero dimension', () => {
    expect(sampleHeatmapGrid(() => 1, 0, 5)).toEqual([]);
    expect(sampleHeatmapGrid(() => 1, 5, 0)).toEqual([]);
  });

  it('floors fractional dimensions and ignores negatives', () => {
    expect(sampleHeatmapGrid(() => 1, 2.9, 1)).toHaveLength(2);
    expect(sampleHeatmapGrid(() => 1, -4, 3)).toEqual([]);
  });
});
