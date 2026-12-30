export type {
  LegendAlign,
  LegendDirection,
  LegendEntry,
  LegendEntryOverride,
  LegendEntryState,
  LegendInteraction,
  LegendItem,
  LegendLabelDecoration,
  LegendLayout,
  LegendMarkerFill,
  LegendMarkerShape,
  LegendOrientation,
  LegendOverflow,
  LegendTextMeasure,
} from './legend-types.ts';
export { LEGEND_MARKER_SHAPES } from './legend-types.ts';

export { legendMarkerPath } from './legend-marker-path.ts';

export type { CreateLegendEntriesOptions } from './create-legend-entries.ts';
export {
  createLegendEntries,
  pickMarkerShape,
} from './create-legend-entries.ts';

export type { TruncateResult } from './truncate-legend-label.ts';
export {
  DEFAULT_CHAR_WIDTH,
  ELLIPSIS,
  estimateTextWidth,
  truncateLegendLabel,
} from './truncate-legend-label.ts';

export type { LayoutLegendOptions } from './layout-legend.ts';
export {
  DEFAULT_LEGEND_GAP,
  DEFAULT_LEGEND_LINE_HEIGHT,
  DEFAULT_LEGEND_ROW_HEIGHT,
  DEFAULT_LEGEND_SWATCH_GAP,
  DEFAULT_LEGEND_SWATCH_SIZE,
  layoutLegend,
} from './layout-legend.ts';
