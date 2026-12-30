import type {
  LegendAlign,
  LegendDirection,
  LegendEntry,
  LegendItem,
  LegendLayout,
  LegendOrientation,
  LegendOverflow,
  LegendTextMeasure,
} from './legend-types.ts';
import {
  estimateTextWidth,
  truncateLegendLabel,
} from './truncate-legend-label.ts';

export type LayoutLegendOptions = {
  orientation?: LegendOrientation;
  direction?: LegendDirection;
  /** Alignment of each track within the cross axis it was given. */
  align?: LegendAlign;
  /** Wrap budget. Omitted means never wrap on that axis. */
  availableWidth?: number;
  availableHeight?: number;
  overflow?: LegendOverflow;
  /** Hard cap on entry width; labels beyond it are truncated per `overflow`. */
  maxEntryWidth?: number;
  swatchSize?: number;
  /** Space between the swatch and the label. */
  swatchGap?: number;
  /** Space between entries along the flow axis. */
  gap?: number;
  /** Space between wrapped tracks. */
  trackGap?: number;
  lineHeight?: number;
  /** Minimum row height. Rows grow past it for wrapped labels. */
  rowHeight?: number;
  /** Entries beyond this many are dropped and reported as `overflowCount`. */
  maxEntries?: number;
  measure?: LegendTextMeasure;
};

export const DEFAULT_LEGEND_SWATCH_SIZE = 10;
export const DEFAULT_LEGEND_ROW_HEIGHT = 18;
export const DEFAULT_LEGEND_LINE_HEIGHT = 14;
export const DEFAULT_LEGEND_GAP = 12;
export const DEFAULT_LEGEND_SWATCH_GAP = 6;

type Resolved = Required<
  Omit<LayoutLegendOptions, 'availableWidth' | 'availableHeight'>
> & {
  availableWidth: number;
  availableHeight: number;
};

function resolve(options: LayoutLegendOptions): Resolved {
  return {
    orientation: options.orientation ?? 'horizontal',
    direction: options.direction ?? 'ltr',
    align: options.align ?? 'start',
    availableWidth: options.availableWidth ?? Number.POSITIVE_INFINITY,
    availableHeight: options.availableHeight ?? Number.POSITIVE_INFINITY,
    overflow: options.overflow ?? 'ellipsis-end',
    maxEntryWidth: options.maxEntryWidth ?? Number.POSITIVE_INFINITY,
    swatchSize: options.swatchSize ?? DEFAULT_LEGEND_SWATCH_SIZE,
    swatchGap: options.swatchGap ?? DEFAULT_LEGEND_SWATCH_GAP,
    gap: options.gap ?? DEFAULT_LEGEND_GAP,
    trackGap: options.trackGap ?? options.gap ?? DEFAULT_LEGEND_GAP,
    lineHeight: options.lineHeight ?? DEFAULT_LEGEND_LINE_HEIGHT,
    rowHeight: options.rowHeight ?? DEFAULT_LEGEND_ROW_HEIGHT,
    maxEntries: options.maxEntries ?? Number.POSITIVE_INFINITY,
    measure: options.measure ?? estimateTextWidth,
  };
}

type Measured = {
  entry: LegendEntry;
  lines: readonly string[];
  truncated: boolean;
  width: number;
  height: number;
};

const EMPTY_LAYOUT: Omit<LegendLayout, 'direction'> = {
  items: [],
  width: 0,
  height: 0,
  trackCount: 0,
  overflowCount: 0,
};

/**
 * Place legend entries into rows (horizontal) or columns (vertical).
 *
 * Bounds are deterministic for a given measure function: no DOM is consulted
 * and nothing is rounded away. Entries never disappear silently — anything
 * dropped by `maxEntries` is counted in `overflowCount`.
 */
export function layoutLegend(
  entries: readonly LegendEntry[],
  options: LayoutLegendOptions = {}
): LegendLayout {
  const config = resolve(options);

  if (entries.length === 0) {
    return { ...EMPTY_LAYOUT, direction: config.direction };
  }

  const kept = Number.isFinite(config.maxEntries)
    ? entries.slice(0, Math.max(0, config.maxEntries))
    : entries;
  const overflowCount = entries.length - kept.length;

  if (kept.length === 0) {
    return { ...EMPTY_LAYOUT, direction: config.direction, overflowCount };
  }

  const measured = kept.map((entry) => measureEntry(entry, config));
  const tracks =
    config.orientation === 'horizontal'
      ? packHorizontal(measured, config)
      : packVertical(measured, config);
  const placed =
    config.orientation === 'horizontal'
      ? placeHorizontal(tracks, config)
      : placeVertical(tracks, config);

  const width = placed.reduce(
    (max, item) => Math.max(max, item.x + item.width),
    0
  );
  const height = placed.reduce(
    (max, item) => Math.max(max, item.y + item.height),
    0
  );
  const boxWidth = Number.isFinite(config.availableWidth)
    ? Math.max(width, config.availableWidth)
    : width;

  return {
    items:
      config.direction === 'rtl' ? mirror(placed, boxWidth, config) : placed,
    // `boxWidth` in both directions: it is the box the items are positioned
    // within, and RTL mirrors against it. Reporting the tight content width in
    // LTR only would make `width` depend on `direction` for identical input.
    width: boxWidth,
    height,
    trackCount: tracks.length,
    overflowCount,
    direction: config.direction,
  };
}

function measureEntry(entry: LegendEntry, config: Resolved): Measured {
  const chrome = config.swatchSize + config.swatchGap;
  const budget = Math.min(
    config.maxEntryWidth,
    Number.isFinite(config.availableWidth) ? config.availableWidth : Infinity
  );
  const labelBudget = Number.isFinite(budget) ? budget - chrome : Infinity;
  const { lines, truncated } = Number.isFinite(labelBudget)
    ? truncateLegendLabel(
        entry.label,
        labelBudget,
        config.overflow,
        config.measure
      )
    : { lines: [entry.label], truncated: false };
  const labelWidth = lines.reduce(
    (max, line) => Math.max(max, config.measure(line)),
    0
  );

  return {
    entry,
    lines,
    truncated,
    width: chrome + labelWidth,
    height: Math.max(
      config.rowHeight,
      config.swatchSize,
      lines.length * config.lineHeight
    ),
  };
}

function packHorizontal(
  measured: readonly Measured[],
  config: Resolved
): Measured[][] {
  const tracks: Measured[][] = [];
  let current: Measured[] = [];
  let used = 0;

  for (const item of measured) {
    const advance = current.length === 0 ? item.width : config.gap + item.width;

    if (current.length > 0 && used + advance > config.availableWidth) {
      tracks.push(current);
      current = [item];
      used = item.width;
      continue;
    }

    current.push(item);
    used += advance;
  }

  if (current.length > 0) tracks.push(current);

  return tracks;
}

function packVertical(
  measured: readonly Measured[],
  config: Resolved
): Measured[][] {
  const tracks: Measured[][] = [];
  let current: Measured[] = [];
  let used = 0;

  for (const item of measured) {
    const advance =
      current.length === 0 ? item.height : config.gap + item.height;

    if (current.length > 0 && used + advance > config.availableHeight) {
      tracks.push(current);
      current = [item];
      used = item.height;
      continue;
    }

    current.push(item);
    used += advance;
  }

  if (current.length > 0) tracks.push(current);

  return tracks;
}

function alignOffset(
  align: LegendAlign,
  content: number,
  available: number
): number {
  if (!Number.isFinite(available) || available <= content) return 0;
  if (align === 'center') return (available - content) / 2;
  if (align === 'end') return available - content;

  return 0;
}

function placeHorizontal(
  tracks: readonly Measured[][],
  config: Resolved
): LegendItem[] {
  const items: LegendItem[] = [];
  let y = 0;

  for (let track = 0; track < tracks.length; track += 1) {
    const row = tracks[track] ?? [];
    const rowWidth =
      row.reduce((sum, item) => sum + item.width, 0) +
      config.gap * Math.max(0, row.length - 1);
    const rowHeight = row.reduce((max, item) => Math.max(max, item.height), 0);
    let x = alignOffset(config.align, rowWidth, config.availableWidth);

    for (const item of row) {
      items.push(toItem(item, x, y, item.width, rowHeight, track, config));
      x += item.width + config.gap;
    }

    y += rowHeight + (track < tracks.length - 1 ? config.trackGap : 0);
  }

  return items;
}

function placeVertical(
  tracks: readonly Measured[][],
  config: Resolved
): LegendItem[] {
  const items: LegendItem[] = [];
  let x = 0;

  for (let track = 0; track < tracks.length; track += 1) {
    const column = tracks[track] ?? [];
    // A column is as wide as its widest entry so labels share a left edge.
    const columnWidth = column.reduce(
      (max, item) => Math.max(max, item.width),
      0
    );
    const columnHeight =
      column.reduce((sum, item) => sum + item.height, 0) +
      config.gap * Math.max(0, column.length - 1);
    let y = alignOffset(config.align, columnHeight, config.availableHeight);

    for (const item of column) {
      items.push(toItem(item, x, y, columnWidth, item.height, track, config));
      y += item.height + config.gap;
    }

    x += columnWidth + (track < tracks.length - 1 ? config.trackGap : 0);
  }

  return items;
}

function toItem(
  measured: Measured,
  x: number,
  y: number,
  width: number,
  height: number,
  track: number,
  config: Resolved
): LegendItem {
  const textHeight = measured.lines.length * config.lineHeight;

  return {
    ...measured.entry,
    x,
    y,
    width,
    height,
    markerX: x,
    markerY: y + (height - config.swatchSize) / 2,
    markerSize: config.swatchSize,
    labelX: x + config.swatchSize + config.swatchGap,
    labelY: y + (height - textHeight) / 2,
    lines: measured.lines,
    truncated: measured.truncated,
    track,
  };
}

/**
 * Flip the x axis for RTL. Positions become distances from the right edge, so
 * the swatch lands on the reading-order leading edge and the label anchors to
 * its right side.
 */
function mirror(
  items: readonly LegendItem[],
  boxWidth: number,
  config: Resolved
): LegendItem[] {
  return items.map((item) => {
    const x = boxWidth - (item.x + item.width);

    return {
      ...item,
      x,
      markerX: x + item.width - config.swatchSize,
      labelX: x + item.width - config.swatchSize - config.swatchGap,
    };
  });
}
