import { describe, expect, it } from 'vitest';
import { resolveHeatmapPlacement } from './resolve-heatmap-placement.ts';

describe('resolveHeatmapPlacement', () => {
  it('centers the grid when the frame is larger', () => {
    const placement = resolveHeatmapPlacement(300, 300, 240, 240, { scale: 1 });

    expect(placement).toEqual({
      x: 30,
      y: 30,
      width: 240,
      height: 240,
      scale: 1,
    });
  });

  it('centers on both axes independently for a non-square frame', () => {
    const placement = resolveHeatmapPlacement(400, 200, 100, 100, { scale: 1 });

    expect(placement.x).toBe(150);
    expect(placement.y).toBe(50);
  });

  it('scales the grid up to the largest whole fit by default', () => {
    const placement = resolveHeatmapPlacement(250, 250, 100, 100);

    // 2x fits, 3x does not; the leftover 50px is split evenly.
    expect(placement.scale).toBe(2);
    expect(placement.width).toBe(200);
    expect(placement.x).toBe(25);
  });

  it('picks the limiting axis when the frame is not square', () => {
    expect(resolveHeatmapPlacement(400, 120, 50, 50).scale).toBe(2);
  });

  it('never drops below a scale of 1, even when the grid overflows', () => {
    const placement = resolveHeatmapPlacement(50, 50, 240, 240);

    expect(placement.scale).toBe(1);
    expect(placement.x).toBe(-95);
  });

  it('floors a fractional requested scale', () => {
    expect(
      resolveHeatmapPlacement(300, 300, 10, 10, { scale: 2.9 }).scale
    ).toBe(2);
  });
});
