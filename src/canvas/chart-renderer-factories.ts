import type {
  BarChartRendererInput,
  ChartRendererSpec,
  HeatmapRendererInput,
  LineChartRendererInput,
  PieChartRendererInput,
  ScatterPlotRendererInput,
  SpectrumRendererInput,
} from './chart-renderer-types.ts';
import {
  createBarChartSpec,
  createHeatmapSpec,
  createLineChartSpec,
  createPieChartSpec,
  createScatterPlotSpec,
  createSpectrumChartSpec,
  renderChartSpec,
} from './chart-spec-factories.ts';

export function createBarChartRenderer(input: BarChartRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createBarChartSpec(input));
  };
}

export function createScatterPlotRenderer(input: ScatterPlotRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createScatterPlotSpec(input));
  };
}

export function createHeatmapRenderer(input: HeatmapRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createHeatmapSpec(input));
  };
}

export function createPieChartRenderer(input: PieChartRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createPieChartSpec(input));
  };
}

export function createLineChartRenderer(input: LineChartRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createLineChartSpec(input));
  };
}

export function createSpectrumChartRenderer(input: SpectrumRendererInput) {
  return (canvas: HTMLCanvasElement) => {
    renderChartSpec(canvas, createSpectrumChartSpec(input));
  };
}

export function createChartRendererMap<TId extends string>(
  specs: Readonly<Record<TId, ChartRendererSpec>>
): Record<TId, (canvas: HTMLCanvasElement) => void> {
  const renderers = {} as Record<TId, (canvas: HTMLCanvasElement) => void>;

  for (const id in specs) {
    const spec = specs[id];
    renderers[id] =
      spec.kind === 'bar'
        ? createBarChartRenderer(spec.input)
        : spec.kind === 'heatmap'
          ? createHeatmapRenderer(spec.input)
          : spec.kind === 'pie'
            ? createPieChartRenderer(spec.input)
            : spec.kind === 'line'
              ? createLineChartRenderer(spec.input)
              : spec.kind === 'spectrum'
                ? createSpectrumChartRenderer(spec.input)
                : createScatterPlotRenderer(spec.input);
  }

  return renderers;
}
