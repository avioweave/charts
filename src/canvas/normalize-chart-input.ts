import type {
  BarChartRendererInput,
  ScatterPlotRendererInput,
} from './chart-renderer-types.ts';
import type { CategoryChartSeries } from '../series/chart-series-types.ts';
import {
  getScatterPointBudget,
  sampleScatterPoints,
} from './sample-scatter-points.ts';
import { compressBarSeries } from './compress-bar-series.ts';

function sampleArray<T>(items: readonly T[], targetCount: number): T[] {
  const clamped = Math.max(1, Math.floor(targetCount));
  if (items.length <= clamped) return [...items];
  return Array.from({ length: clamped }, (_, i) => {
    const idx = Math.min(
      items.length - 1,
      Math.floor((i * items.length) / clamped)
    );
    return items[idx]!;
  });
}

function selectRepresentativeCategories(
  categories: readonly string[],
  series: readonly CategoryChartSeries[],
  targetCount: number
): string[] {
  const clamped = Math.max(1, Math.floor(targetCount));
  if (categories.length <= clamped) return [...categories];

  const magnitudes = new Map<string, number>();
  for (const s of series) {
    for (const p of s.points) {
      const abs = Math.abs(p.value ?? 0);
      const prev = magnitudes.get(p.category) ?? 0;
      if (abs > prev) magnitudes.set(p.category, abs);
    }
  }

  const result: string[] = [];
  for (let bucket = 0; bucket < clamped; bucket++) {
    const lo = Math.floor((bucket * categories.length) / clamped);
    const hi = Math.floor(((bucket + 1) * categories.length) / clamped);
    let bestCategory = categories[lo]!;
    let bestMagnitude = magnitudes.get(bestCategory) ?? 0;
    for (let i = lo + 1; i < hi; i++) {
      const cat = categories[i]!;
      const mag = magnitudes.get(cat) ?? 0;
      if (mag > bestMagnitude) {
        bestCategory = cat;
        bestMagnitude = mag;
      }
    }
    result.push(bestCategory);
  }
  return result;
}

export function normalizeBarChartRendererInput(
  input: BarChartRendererInput
): BarChartRendererInput {
  if (input.series) {
    const maxBarCount = Math.max(1, Math.floor(input.width));
    const allCategories = new Set<string>();
    for (const s of input.series) {
      for (const p of s.points) allCategories.add(p.category);
    }
    if (allCategories.size <= maxBarCount) return input;

    const sampled = selectRepresentativeCategories(
      [...allCategories],
      input.series,
      maxBarCount
    );
    const allowed = new Set(sampled);
    return {
      ...input,
      series: input.series.map((s) => ({
        ...s,
        points: s.points.filter((p) => allowed.has(p.category)),
      })),
    };
  }

  const bars = input.bars ?? [];
  const maxBarCount = Math.max(1, Math.floor(input.width));
  if (bars.length <= maxBarCount) {
    return input;
  }

  return {
    ...input,
    bars: compressBarSeries(bars, maxBarCount),
  };
}

export function normalizeScatterPlotRendererInput(
  input: ScatterPlotRendererInput
): ScatterPlotRendererInput {
  if (input.series) {
    const totalPoints = input.series.reduce(
      (sum, s) => sum + s.points.length,
      0
    );
    const maxPointCount = Math.max(
      1,
      getScatterPointBudget(input.width, input.height)
    );
    if (totalPoints <= maxPointCount) return input;

    const ratio = maxPointCount / totalPoints;
    return {
      ...input,
      series: input.series.map((s) => ({
        ...s,
        points: sampleArray(
          s.points,
          Math.max(1, Math.floor(s.points.length * ratio))
        ),
      })),
    };
  }

  const points = input.points ?? [];
  const maxPointCount = Math.max(
    1,
    getScatterPointBudget(input.width, input.height)
  );

  if (points.length <= maxPointCount) {
    return input;
  }

  return {
    ...input,
    points: sampleScatterPoints(points, maxPointCount),
  };
}
