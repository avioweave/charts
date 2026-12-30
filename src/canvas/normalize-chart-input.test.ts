import { describe, expect, it } from 'vitest';
import {
  normalizeBarChartRendererInput,
  normalizeScatterPlotRendererInput,
} from './normalize-chart-input.ts';

describe('normalizeBarChartRendererInput', () => {
  it('compresses bars when they exceed the available width', () => {
    const result = normalizeBarChartRendererInput({
      width: 2,
      height: 120,
      bars: [1, 2, 3, 4],
    });

    expect(result.bars).toEqual([3, 7]);
  });

  it('passes through when bar count fits the width', () => {
    const input = { width: 200, height: 120, bars: [1, 2, 3] };
    const result = normalizeBarChartRendererInput(input);

    expect(result).toBe(input);
  });

  it('limits categories in series inputs that exceed the budget', () => {
    const series = [
      {
        id: 'a',
        points: Array.from({ length: 10 }, (_, i) => ({
          id: `a:${i}`,
          category: `cat${i}`,
          value: i,
        })),
      },
    ];
    const result = normalizeBarChartRendererInput({
      width: 3,
      height: 120,
      series,
    });

    const resultCategories = new Set(
      result.series!.flatMap((s) => s.points.map((p) => p.category))
    );
    expect(resultCategories.size).toBeLessThanOrEqual(3);
  });

  it('samples categories evenly across the domain instead of truncating', () => {
    const series = [
      {
        id: 'a',
        points: Array.from({ length: 100 }, (_, i) => ({
          id: `a:${i}`,
          category: `cat${String(i).padStart(3, '0')}`,
          value: i,
        })),
      },
    ];
    const result = normalizeBarChartRendererInput({
      width: 5,
      height: 120,
      series,
    });

    const resultCategories = result
      .series!.flatMap((s) => s.points.map((p) => p.category))
      .sort();
    expect(resultCategories.length).toBeLessThanOrEqual(5);
    // The tail of the domain must be represented — not just the first 5
    const hasLateCategory = resultCategories.some(
      (c) => parseInt(c.replace('cat', ''), 10) > 50
    );
    expect(hasLateCategory).toBe(true);
  });

  it('preserves spike categories instead of sampling uniformly', () => {
    const points = Array.from({ length: 4000 }, (_, i) => ({
      id: `a:${i}`,
      category: `c${i}`,
      value: i === 1234 ? 1000 : 1,
    }));
    const result = normalizeBarChartRendererInput({
      width: 200,
      height: 120,
      series: [{ id: 'a', points }],
    });

    const resultCategories = new Set(
      result.series!.flatMap((s) => s.points.map((p) => p.category))
    );
    expect(resultCategories.size).toBeLessThanOrEqual(200);
    expect(resultCategories.has('c1234')).toBe(true);

    const spikePoint = result.series![0]!.points.find(
      (p) => p.category === 'c1234'
    );
    expect(spikePoint?.value).toBe(1000);
  });

  it('preserves negative spike categories', () => {
    const points = Array.from({ length: 500 }, (_, i) => ({
      id: `a:${i}`,
      category: `c${i}`,
      value: i === 250 ? -999 : 1,
    }));
    const result = normalizeBarChartRendererInput({
      width: 50,
      height: 120,
      series: [{ id: 'a', points }],
    });

    const resultCategories = new Set(
      result.series!.flatMap((s) => s.points.map((p) => p.category))
    );
    expect(resultCategories.has('c250')).toBe(true);
  });

  it('passes through series input when categories fit the budget', () => {
    const input = {
      width: 200,
      height: 120,
      series: [
        {
          id: 'a',
          points: [{ id: 'a:0', category: 'x', value: 10 }],
        },
      ],
    };
    const result = normalizeBarChartRendererInput(input);

    expect(result).toBe(input);
  });
});

describe('normalizeScatterPlotRendererInput', () => {
  it('samples points when they exceed the budget', () => {
    const points = Array.from({ length: 10 }, (_, index) => ({
      x: index / 10,
      y: index / 10,
    }));

    const result = normalizeScatterPlotRendererInput({
      width: 10,
      height: 10,
      points,
    });

    expect(result.points).toHaveLength(8);
  });

  it('passes through when point count fits the budget', () => {
    const input = {
      width: 200,
      height: 200,
      points: [{ x: 0.5, y: 0.5 }],
    };
    const result = normalizeScatterPlotRendererInput(input);

    expect(result).toBe(input);
  });

  it('samples series points when they exceed the budget', () => {
    const series = [
      {
        id: 'a',
        points: Array.from({ length: 100 }, (_, i) => ({
          id: `a:${i}`,
          x: i,
          y: i,
        })),
      },
      {
        id: 'b',
        points: Array.from({ length: 100 }, (_, i) => ({
          id: `b:${i}`,
          x: i,
          y: i * 2,
        })),
      },
    ];

    const result = normalizeScatterPlotRendererInput({
      width: 10,
      height: 10,
      series,
    });

    const totalPoints = result.series!.reduce(
      (sum, s) => sum + s.points.length,
      0
    );
    expect(totalPoints).toBeLessThan(200);
    expect(totalPoints).toBeGreaterThan(0);
  });

  it('passes through series input when point count fits the budget', () => {
    const input = {
      width: 200,
      height: 200,
      series: [
        {
          id: 'a',
          points: [{ id: 'a:0', x: 0.5, y: 0.5 }],
        },
      ],
    };
    const result = normalizeScatterPlotRendererInput(input);

    expect(result).toBe(input);
  });
});
