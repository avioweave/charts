export type {
  ChartPoint,
  ChartDomain,
  ChartPadding,
  ChartPlotArea,
  ChartLayoutOptions,
  ChartScale,
} from './chart-layout.ts';
export {
  DEFAULT_PADDING,
  resolvePadding,
  createPlotArea,
  extentOf,
  padDomain,
  createLinearScale,
  niceStep,
  createTicks,
  projectPoints,
  toLinePath,
} from './chart-layout.ts';

export * from './axis/index.ts';
export * from './canvas/index.ts';
export * from './spectrum/index.ts';
export * from './series/index.ts';
export * from './interaction/index.ts';
export * from './legend/index.ts';
export * from './annotation/index.ts';
export * from './composition/index.ts';
export * from './transition/index.ts';
export * from './theme/index.ts';
export * from './accessibility/index.ts';
export * from './scheduling/index.ts';
export * from './effects/index.ts';

import type { ChartPlotArea, ChartScale } from './chart-layout.ts';

export type ChartBar = {
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
};

/** Evenly divided bars anchored at the value baseline. */
export function createBars(
  values: readonly number[],
  plotArea: ChartPlotArea,
  yScale: ChartScale,
  gapRatio = 0.2
): ChartBar[] {
  if (values.length === 0) return [];

  const slot = plotArea.width / values.length;
  const width = Math.max(0, slot * (1 - gapRatio));
  const baseline = yScale.scale(
    Math.min(Math.max(0, yScale.domain.min), yScale.domain.max)
  );

  return values.map((value, index) => {
    const top = yScale.scale(value);

    return {
      x: plotArea.x + slot * index + (slot - width) / 2,
      y: Math.min(top, baseline),
      width,
      height: Math.abs(baseline - top),
      value,
    };
  });
}
