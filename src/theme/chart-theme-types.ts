import type { ChartSeriesVariant } from '../series/chart-series-colors.ts';

export type ThemeSeriesStyle = {
  color?: string;
  lineWidth?: number;
  dashPattern?: number[];
  fillOpacity?: number;
  pointStyle?: 'circle' | 'square' | 'diamond' | 'triangle' | 'none';
  pointSize?: number;
  barOpacity?: number;
};

export type ChartPointOverride = {
  color?: string;
  pointStyle?: ThemeSeriesStyle['pointStyle'];
  pointSize?: number;
  label?: string;
};

export type ChartTheme = {
  name: string;
  background: string;
  surface: string;
  grid: string;
  frame: string;
  axis: string;
  text: string;
  marker: string;
  point: string;
  positive: string;
  negative: string;
  warning: string;
  selection: string;
  glow: string;
  palette: readonly string[];
  seriesStyles?: Partial<Record<ChartSeriesVariant, ThemeSeriesStyle>>;
};

export type PartialChartTheme = {
  [K in keyof ChartTheme]?: ChartTheme[K];
};
