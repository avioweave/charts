export {
  CHART_BACKGROUND,
  GRID_STROKE,
  FRAME_STROKE,
  MARKER_STROKE,
  CHART_POINT_FILL,
  resolveChartColors,
} from './chart-colors.ts';
export type { ChartColors } from './chart-colors.ts';

export { DEFAULT_CHART_PADDING, getChartBounds } from './chart-bounds.ts';
export type { ChartBounds } from './chart-bounds.ts';

export { prepareCanvas } from './prepare-canvas.ts';
export type { PrepareCanvasOptions } from './prepare-canvas.ts';
export { measureElement, observeElementSize } from './observe-element-size.ts';
export type {
  ElementSize,
  ObserveElementSizeOptions,
} from './observe-element-size.ts';
export { resolveResponsiveSize } from './resolve-responsive-size.ts';
export type { ResponsiveSizeOptions } from './resolve-responsive-size.ts';
export { createResponsiveChart } from './create-responsive-chart.ts';
export type {
  ResponsiveChartHandle,
  ResponsiveChartOptions,
} from './create-responsive-chart.ts';
export { fillCanvasBackground } from './fill-canvas-background.ts';
export { clearCanvas } from './clear-canvas.ts';
export { paintCanvas } from './paint-canvas.ts';
export {
  drawGrid,
  drawHorizontalGridLines,
  drawVerticalGridLines,
} from './draw-grid.ts';

export { compressBarSeries } from './compress-bar-series.ts';
export {
  sampleScatterPoints,
  getScatterPointBudget,
} from './sample-scatter-points.ts';
export {
  normalizeBarChartRendererInput,
  normalizeScatterPlotRendererInput,
} from './normalize-chart-input.ts';

export {
  DEFAULT_HEATMAP_RAMP,
  GRAYSCALE_HEATMAP_RAMP,
} from './heatmap-ramp.ts';
export type { HeatmapRamp } from './heatmap-ramp.ts';
export { sampleHeatmapGrid } from './sample-heatmap-grid.ts';
export type { HeatmapSampler } from './sample-heatmap-grid.ts';
export { toHeatmapPixels } from './heatmap-pixels.ts';
export { resolveHeatmapPlacement } from './resolve-heatmap-placement.ts';
export type {
  HeatmapPlacement,
  HeatmapPlacementOptions,
} from './resolve-heatmap-placement.ts';
export { drawHeatmap } from './draw-heatmap.ts';
export type { DrawHeatmapOptions } from './draw-heatmap.ts';

export { resolveChartSeriesPalette } from './chart-series-colors.ts';

export { DEFAULT_PIE_START_ANGLE, computePieSlices } from './pie-slices.ts';
export type { PieSlice, PieSliceOptions } from './pie-slices.ts';
export { getPieSliceLabelPoint, resolvePieRings } from './pie-rings.ts';
export type { PieRing, PieRingOptions } from './pie-rings.ts';
export { DEFAULT_LEGEND_WIDTH, layoutPieLegend } from './pie-legend.ts';
export type {
  PieLegendEntry,
  PieLegendItem,
  PieLegendLayout,
  PieLegendOptions,
} from './pie-legend.ts';
export { drawPieChart } from './draw-pie-chart.ts';

export type {
  BarChartRendererInput,
  BarLayout,
  BarOrientation,
  HeatmapRendererInput,
  LineChartRendererInput,
  PieChartLayer,
  PieChartRendererInput,
  ScatterPlotRendererInput,
  SpectrumRendererInput,
  ChartRendererSpec,
} from './chart-renderer-types.ts';

export {
  createBarChartSpec,
  createHeatmapSpec,
  createLineChartSpec,
  createPieChartSpec,
  createScatterPlotSpec,
  createSpectrumChartSpec,
  renderChartSpec,
} from './chart-spec-factories.ts';

export {
  createBarChartRenderer,
  createHeatmapRenderer,
  createLineChartRenderer,
  createPieChartRenderer,
  createScatterPlotRenderer,
  createSpectrumChartRenderer,
  createChartRendererMap,
} from './chart-renderer-factories.ts';

export { drawBarChart } from './draw-bar-chart.ts';
export { drawLineChart } from './draw-line-chart.ts';
export { drawScatterPlot } from './draw-scatter-plot.ts';
export { drawSpectrum } from './draw-spectrum.ts';

export {
  computeLineAreaGeometry,
  segmentToPath,
  areaToPath,
} from './line-area-geometry.ts';
export type {
  LineSegment,
  ProjectedPoint,
  AreaPolygon,
  PointMarker,
  LineAreaGeometry,
  LineAreaOptions,
} from './line-area-geometry.ts';
