import { describe, expect, it } from 'vitest';
import { DEFAULT_PIE_START_ANGLE, computePieSlices } from './pie-slices.ts';

const TAU = Math.PI * 2;

describe('computePieSlices', () => {
  it('returns nothing for an empty series', () => {
    expect(computePieSlices([])).toEqual([]);
  });

  it('gives a single value the whole circle', () => {
    const slice = computePieSlices([7])[0]!;
    expect(slice.ratio).toBe(1);
    expect(slice.startAngle).toBe(DEFAULT_PIE_START_ANGLE);
    expect(slice.endAngle).toBeCloseTo(DEFAULT_PIE_START_ANGLE + TAU);
    expect(slice.midAngle).toBeCloseTo(DEFAULT_PIE_START_ANGLE + TAU / 2);
  });

  it('splits proportionally and leaves no gap between slices', () => {
    const slices = computePieSlices([1, 3]);
    expect(slices.map((slice) => slice.ratio)).toEqual([0.25, 0.75]);
    expect(slices[0]!.endAngle).toBe(slices[1]!.startAngle);
    expect(slices[1]!.endAngle).toBeCloseTo(DEFAULT_PIE_START_ANGLE + TAU);
  });

  it('collapses an all-zero series instead of inventing a split', () => {
    const slices = computePieSlices([0, 0]);
    expect(slices.map((slice) => slice.ratio)).toEqual([0, 0]);
    for (const slice of slices) {
      expect(slice.startAngle).toBe(slice.endAngle);
    }
  });

  it('counts negative and non-finite values as zero', () => {
    const slices = computePieSlices([-4, Number.NaN, Infinity, 2]);
    expect(slices.map((slice) => slice.value)).toEqual([0, 0, 0, 2]);
    expect(slices[3]!.ratio).toBe(1);
  });

  it('honors a custom start angle', () => {
    const slice = computePieSlices([1], { startAngle: 0 })[0]!;
    expect(slice.startAngle).toBe(0);
    expect(slice.endAngle).toBeCloseTo(TAU);
  });
});
