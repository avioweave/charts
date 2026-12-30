import type { ChartPadding } from '../index.ts';

export type ChartBounds = {
  chartWidth: number;
  chartHeight: number;
  padding: ChartPadding;
};

export const DEFAULT_CHART_PADDING: ChartPadding = {
  top: 18,
  right: 18,
  bottom: 26,
  left: 18,
};

export function getChartBounds(
  width: number,
  height: number,
  padding: ChartPadding = DEFAULT_CHART_PADDING
): ChartBounds {
  return {
    chartWidth: width - padding.left - padding.right,
    chartHeight: height - padding.top - padding.bottom,
    padding,
  };
}
