export type {
  ChartCompositionLayout,
  ChartRegion,
  ChartTextOptions,
  ChartTextRegion,
  ComposeChartLayoutOptions,
  CompositionAdjustment,
  CompositionLegendOptions,
  LegendPlacement,
  OverlayLayer,
  OverlayLayerOptions,
} from './composition-types.ts';

export {
  DEFAULT_COMPOSITION_GAP,
  DEFAULT_SUBTITLE_LINE_HEIGHT,
  DEFAULT_TITLE_LINE_HEIGHT,
  composeChartText,
  normalizeChartText,
} from './compose-chart-text.ts';

export {
  CHART_LAYER_Z,
  composeOverlayLayers,
} from './compose-overlay-layers.ts';

export {
  DEFAULT_LEGEND_SIZE_RATIO,
  DEFAULT_MIN_PLOT_HEIGHT,
  DEFAULT_MIN_PLOT_WIDTH,
  composeChartLayout,
} from './compose-chart-layout.ts';
