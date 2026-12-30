import type { ChartPadding } from '../index.ts';
import type { HeatmapRamp } from './heatmap-ramp.ts';
import type {
  CategoryChartSeries,
  MissingValuePolicy,
  XYChartSeries,
} from '../series/chart-series-types.ts';

export type BarLayout = 'grouped' | 'stacked';

export type BarOrientation = 'vertical' | 'horizontal';

export type BarChartRendererInput = {
  width: number;
  height: number;
  bars?: readonly number[];
  series?: readonly CategoryChartSeries[];
  layout?: BarLayout;
  orientation?: BarOrientation;
  maxValue?: number;
  verticalMarkerRatio?: number | null;
  horizontalMarkerValue?: number | null;
  hueStart?: number;
  hueRange?: number;
  colorByCategory?: boolean;
  missingValues?: MissingValuePolicy;
};

export type ScatterPlotRendererInput = {
  width: number;
  height: number;
  points?: readonly { x: number; y: number }[];
  series?: readonly XYChartSeries[];
};

export type HeatmapRendererInput = {
  width: number;
  height: number;
  /** Row-major grid of values, conventionally 0..1. */
  values: readonly number[];
  columns: number;
  rows: number;
  /** Value to RGB. Defaults to the shade ramp foundation already uses. */
  ramp?: HeatmapRamp;
  /** Integer pixels per cell. Defaults to the largest whole fit. */
  scale?: number;
};

export type PieChartLayer = {
  values: readonly number[];
  /** Per-slice text drawn inside the band. Omit to leave slices bare. */
  labels?: readonly string[];
  /** Overrides the cycling variant palette for this layer. */
  colors?: readonly string[];
};

export type PieChartRendererInput = {
  width: number;
  height: number;
  /** Innermost layer first; later layers break the first one out. */
  layers: readonly PieChartLayer[];
  /** Hollow center as a fraction of the outer radius. 0 fills to the center. */
  innerRadiusRatio?: number;
  layerGap?: number;
  startAngle?: number;
  legend?: boolean;
  /** Overrides the resolved variant palette. */
  palette?: readonly string[];
};

export type LineChartRendererInput = {
  width: number;
  height: number;
  series: readonly XYChartSeries[];
  area?: boolean;
  baseline?: number;
  markers?: boolean;
  markerRadius?: number;
  padding?: Partial<ChartPadding>;
  sparkline?: boolean;
};

export type SpectrumRendererInput = {
  width: number;
  height: number;
  /** Pre-analyzed spectrum bands, 0..1 normalized values. */
  bands: readonly { name: string; value: number; peak?: number }[];
  /** Display mode. Defaults to 'bars'. */
  mode?: 'bars' | 'curve' | 'mirror';
  /** Show peak hold markers. */
  peakHold?: boolean;
  /** Hue rotation start. */
  hueStart?: number;
  /** Hue range across bands. */
  hueRange?: number;
  /** Show frequency labels below bars. */
  labels?: boolean;
  /** Show dB scale on the left. */
  dbScale?: boolean;
  /** Minimum dB for the scale axis. Defaults to -90. */
  minDb?: number;
  /** Maximum dB for the scale axis. Defaults to 0. */
  maxDb?: number;
};

export type ChartRendererSpec =
  | {
      kind: 'bar';
      input: BarChartRendererInput;
    }
  | {
      kind: 'scatter';
      input: ScatterPlotRendererInput;
    }
  | {
      kind: 'heatmap';
      input: HeatmapRendererInput;
    }
  | {
      kind: 'pie';
      input: PieChartRendererInput;
    }
  | {
      kind: 'line';
      input: LineChartRendererInput;
    }
  | {
      kind: 'spectrum';
      input: SpectrumRendererInput;
    };
