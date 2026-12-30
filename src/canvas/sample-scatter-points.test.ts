import { describe, expect, it } from 'vitest';
import {
  getScatterPointBudget,
  sampleScatterPoints,
} from './sample-scatter-points.ts';

describe('sampleScatterPoints', () => {
  it('samples oversized point arrays to the target count', () => {
    const points = Array.from({ length: 10 }, (_, index) => ({
      x: index / 10,
      y: 1 - index / 10,
    }));

    expect(sampleScatterPoints(points, 4)).toEqual([
      points[0],
      points[2],
      points[5],
      points[7],
    ]);
  });

  it('returns a copy when the series already fits the target', () => {
    const points = [{ x: 0, y: 0 }];
    const sampled = sampleScatterPoints(points, 4);

    expect(sampled).toEqual(points);
    expect(sampled).not.toBe(points);
  });

  it('returns an empty array for empty input', () => {
    expect(sampleScatterPoints([], 10)).toEqual([]);
  });

  it('returns a single point unchanged', () => {
    const points = [{ x: 0.5, y: 0.5 }];
    expect(sampleScatterPoints(points, 100)).toEqual(points);
  });

  it('produces deterministic output for the same input', () => {
    const points = Array.from({ length: 100 }, (_, i) => ({
      x: i / 100,
      y: ((i * 7) % 100) / 100,
    }));

    const first = sampleScatterPoints(points, 20);
    const second = sampleScatterPoints(points, 20);
    expect(first).toEqual(second);
  });
});

describe('getScatterPointBudget', () => {
  it('returns a positive budget for a reasonable canvas size', () => {
    expect(getScatterPointBudget(640, 480)).toBeGreaterThan(0);
  });

  it('caps the budget at 16384', () => {
    expect(getScatterPointBudget(10_000, 10_000)).toBeLessThanOrEqual(16_384);
  });

  it('scales with canvas area', () => {
    const small = getScatterPointBudget(100, 100);
    const large = getScatterPointBudget(400, 400);
    expect(large).toBeGreaterThan(small);
  });
});
