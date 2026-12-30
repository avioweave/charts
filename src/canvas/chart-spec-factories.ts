import type { ChartColors } from './chart-colors.ts';
import { drawBarChart } from './draw-bar-chart.ts';
import { drawHeatmap } from './draw-heatmap.ts';
import { drawLineChart } from './draw-line-chart.ts';
import { drawPieChart } from './draw-pie-chart.ts';
import { drawScatterPlot } from './draw-scatter-plot.ts';
import { drawSpectrum } from './draw-spectrum.ts';
import type {
  BarChartRendererInput,
  ChartRendererSpec,
  HeatmapRendererInput,
  LineChartRendererInput,
  PieChartRendererInput,
  ScatterPlotRendererInput,
  SpectrumRendererInput,
} from './chart-renderer-types.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import {
  normalizeBarChartRendererInput,
  normalizeScatterPlotRendererInput,
} from './normalize-chart-input.ts';

export function createBarChartSpec(
  input: BarChartRendererInput
): ChartRendererSpec {
  return { kind: 'bar', input };
}

export function createScatterPlotSpec(
  input: ScatterPlotRendererInput
): ChartRendererSpec {
  return { kind: 'scatter', input };
}

export function createHeatmapSpec(
  input: HeatmapRendererInput
): ChartRendererSpec {
  return { kind: 'heatmap', input };
}

export function createPieChartSpec(
  input: PieChartRendererInput
): ChartRendererSpec {
  return { kind: 'pie', input };
}

export function createLineChartSpec(
  input: LineChartRendererInput
): ChartRendererSpec {
  return { kind: 'line', input };
}

export function createSpectrumChartSpec(
  input: SpectrumRendererInput
): ChartRendererSpec {
  return { kind: 'spectrum', input };
}

export function renderChartSpec(
  canvas: HTMLCanvasElement,
  spec: ChartRendererSpec,
  options: PrepareCanvasOptions = {},
  colors?: ChartColors
) {
  if (spec.kind === 'bar') {
    drawBarChart(
      canvas,
      normalizeBarChartRendererInput(spec.input),
      options,
      colors
    );
    return;
  }

  if (spec.kind === 'heatmap') {
    drawHeatmap(canvas, spec.input, colors);
    return;
  }

  if (spec.kind === 'pie') {
    drawPieChart(canvas, spec.input, options, colors);
    return;
  }

  if (spec.kind === 'scatter') {
    drawScatterPlot(
      canvas,
      normalizeScatterPlotRendererInput(spec.input),
      options,
      colors
    );
    return;
  }

  if (spec.kind === 'line') {
    drawLineChart(canvas, spec.input, options, colors);
    return;
  }

  if (spec.kind === 'spectrum') {
    drawSpectrum(canvas, spec.input, options, colors);
    return;
  }

  const _exhaustive: never = spec;
  void _exhaustive;
}
