import type { ChartPadding, ChartPlotArea } from '../chart-layout.ts';
import type {
  LegendDirection,
  LegendEntry,
  LegendLayout,
  LegendOverflow,
  LegendTextMeasure,
} from '../legend/index.ts';

/** A rectangle in chart pixel coordinates. Same shape as `ChartPlotArea`. */
export type ChartRegion = ChartPlotArea;

/** Where the legend sits relative to the plot. `none` reserves nothing. */
export type LegendPlacement = 'top' | 'right' | 'bottom' | 'left' | 'none';

/** Optional chart-level text. Wrapped and truncated by the composer. */
export type ChartTextOptions = {
  text: string;
  /** Line box height. Defaults per slot, not per string. */
  lineHeight?: number;
  /** How an over-wide line is shortened. Defaults to `wrap`. */
  overflow?: LegendOverflow;
  /** Cap on wrapped lines. Extra lines are dropped and `truncated` is set. */
  maxLines?: number;
  /** Gap below the block. Defaults to `DEFAULT_COMPOSITION_GAP`. */
  gap?: number;
};

/** A placed text block. `lines` is empty when the block was omitted. */
export type ChartTextRegion = ChartRegion & {
  lines: readonly string[];
  truncated: boolean;
};

export type CompositionLegendOptions = {
  entries: readonly LegendEntry[];
  placement?: LegendPlacement;
  /** Gap between the legend box and the plot. */
  gap?: number;
  /**
   * Share of the chart a side legend may take, 0..1. Defaults to 0.3. A
   * legend wider than its share is truncated, not allowed to squeeze the plot.
   */
  maxSizeRatio?: number;
  overflow?: LegendOverflow;
  maxEntries?: number;
};

/**
 * An extra drawing layer. Layers reference existing regions and reserve no
 * space unless `reserve` is set, so adding a tooltip layer never moves the
 * plot.
 */
export type OverlayLayerOptions = {
  name: string;
  /** Which rectangle the layer draws into. Defaults to `plot`. */
  extent?: 'plot' | 'chart';
  /** Paint order. Defaults to declaration order after the built-in layers. */
  z?: number;
  /** Space taken out of the plot on each edge. Omitted means none. */
  reserve?: Partial<ChartPadding>;
};

export type OverlayLayer = {
  name: string;
  z: number;
  region: ChartRegion;
};

export type ComposeChartLayoutOptions = {
  width: number;
  height: number;
  /** Outer padding. Unchanged from `createPlotArea` when nothing else is set. */
  padding?: Partial<ChartPadding>;
  title?: string | ChartTextOptions;
  subtitle?: string | ChartTextOptions;
  legend?: CompositionLegendOptions;
  overlays?: readonly OverlayLayerOptions[];
  direction?: LegendDirection;
  measure?: LegendTextMeasure;
  /** Plot floor below which optional content is dropped. Defaults to 96. */
  minPlotWidth?: number;
  /** Plot floor below which optional content is dropped. Defaults to 64. */
  minPlotHeight?: number;
};

/** What the narrow-layout rules did, in the order they were applied. */
export type CompositionAdjustment =
  | 'legend-moved-to-bottom'
  | 'legend-hidden'
  | 'subtitle-hidden'
  | 'title-hidden';

export type ChartCompositionLayout = {
  width: number;
  height: number;
  /** Padded box every region is placed inside. */
  content: ChartRegion;
  title: ChartTextRegion | undefined;
  subtitle: ChartTextRegion | undefined;
  legend:
    | (ChartRegion & { layout: LegendLayout; placement: LegendPlacement })
    | undefined;
  plot: ChartPlotArea;
  /** Sorted by `z`, ascending: back to front. */
  overlays: readonly OverlayLayer[];
  adjustments: readonly CompositionAdjustment[];
  direction: LegendDirection;
};
