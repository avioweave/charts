/**
 * Headless legend model. Entries and layout are plain data: no DOM, no canvas,
 * no React. Renderers map `LegendItem` bounds onto whatever surface they own.
 */

/** Shape drawn beside a label. Distinguishes series when colors repeat. */
export type LegendMarkerShape =
  'square' | 'circle' | 'line' | 'triangle' | 'diamond';

/** Order shapes cycle through once the color palette wraps. */
export const LEGEND_MARKER_SHAPES = [
  'square',
  'circle',
  'triangle',
  'diamond',
  'line',
] as const satisfies readonly LegendMarkerShape[];

/** Marker fill treatment. Hidden series read as hollow without relying on color. */
export type LegendMarkerFill = 'solid' | 'hollow';

/** Label treatment. Hidden series read as struck through without relying on color. */
export type LegendLabelDecoration = 'none' | 'strikethrough';

/** Interaction states a renderer may reflect. All are independent. */
export type LegendEntryState = {
  /** Mirrors `ChartSeries.visible === false`. */
  hidden: boolean;
  hovered: boolean;
  focused: boolean;
  selected: boolean;
};

/** Per-series override applied when entries are built from a series list. */
export type LegendEntryOverride = {
  label?: string;
  color?: string;
  marker?: LegendMarkerShape;
  metadata?: unknown;
};

/** One legend row before layout. Identity is stable and independent of order. */
export type LegendEntry = {
  /** Stable. Derived from the series id, not the display name. */
  id: string;
  seriesId: string;
  /** Display text. May duplicate another entry's label; `id` disambiguates. */
  label: string;
  color: string;
  marker: LegendMarkerShape;
  markerFill: LegendMarkerFill;
  decoration: LegendLabelDecoration;
  state: LegendEntryState;
  /**
   * Descriptor a host attaches to a click/key handler. Carries no callback and
   * no DOM reference, so it survives serialization.
   */
  interaction: LegendInteraction;
  metadata?: unknown;
};

/** What activating an entry means. The host owns the actual state change. */
export type LegendInteraction = {
  entryId: string;
  seriesId: string;
  action: 'toggle' | 'select';
  /** `aria-pressed` for toggle legends; `aria-selected` for select legends. */
  pressed: boolean;
};

export type LegendOrientation = 'horizontal' | 'vertical';

/** How a label too wide for its column is shortened. */
export type LegendOverflow =
  'clip' | 'wrap' | 'ellipsis-start' | 'ellipsis-end';

export type LegendDirection = 'ltr' | 'rtl';

export type LegendAlign = 'start' | 'center' | 'end';

/** Measures a label in pixels. Defaults to a deterministic per-character estimate. */
export type LegendTextMeasure = (text: string) => number;

/** One laid-out row. `lines` has one entry unless overflow is `wrap`. */
export type LegendItem = LegendEntry & {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Marker box, already placed on the reading-order leading edge. */
  markerX: number;
  markerY: number;
  markerSize: number;
  /** Text origin on the leading edge; `direction` says which side that is. */
  labelX: number;
  labelY: number;
  /** Post-truncation text, one string per rendered line. */
  lines: readonly string[];
  /** True when `lines` no longer spells the full label. */
  truncated: boolean;
  /** Row index for horizontal legends, column index for vertical ones. */
  track: number;
};

export type LegendLayout = {
  items: readonly LegendItem[];
  /**
   * Width of the layout box: the content width, widened to `availableWidth`
   * when that option is finite. Independent of `direction` — the same entries
   * and options report the same width in LTR and RTL.
   */
  width: number;
  height: number;
  /** Row count for horizontal legends, column count for vertical ones. */
  trackCount: number;
  /** Entries dropped because `maxEntries` was exceeded. */
  overflowCount: number;
  direction: LegendDirection;
};
