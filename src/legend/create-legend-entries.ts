import type { ChartSeries } from '../series/chart-series-types.ts';
import {
  CHART_SERIES_PALETTE,
  pickSeriesColor,
} from '../series/chart-series-colors.ts';
import {
  LEGEND_MARKER_SHAPES,
  type LegendEntry,
  type LegendEntryOverride,
  type LegendEntryState,
  type LegendMarkerShape,
} from './legend-types.ts';

export type CreateLegendEntriesOptions = {
  /** Defaults to `CHART_SERIES_PALETTE`; pass a themed palette to match a canvas. */
  palette?: readonly string[];
  /** Keyed by series id. */
  overrides?: Readonly<Record<string, LegendEntryOverride>>;
  /** Series ids currently hovered/focused/selected. */
  hoveredSeriesId?: string | null;
  focusedSeriesId?: string | null;
  selectedSeriesIds?: readonly string[];
  /** `toggle` legends report `pressed` from visibility; `select` from selection. */
  action?: 'toggle' | 'select';
};

const EMPTY_STATE: LegendEntryState = {
  hidden: false,
  hovered: false,
  focused: false,
  selected: false,
};

/**
 * Shape changes only once the palette wraps, so the first N series stay visually
 * simple while series N+1 onward remain distinguishable from their color twin.
 */
export function pickMarkerShape(
  index: number,
  paletteLength: number
): LegendMarkerShape {
  const cycle = paletteLength > 0 ? Math.floor(index / paletteLength) : index;
  const position =
    ((cycle % LEGEND_MARKER_SHAPES.length) + LEGEND_MARKER_SHAPES.length) %
    LEGEND_MARKER_SHAPES.length;

  return LEGEND_MARKER_SHAPES[position] ?? 'square';
}

/**
 * Build legend entries from the shared series model.
 *
 * A series needs only an `id` to produce an entry: the label falls back to
 * `name` then `id`, and the color comes from the palette by position. Explicit
 * `style.color` wins over the palette, and an override wins over both.
 */
export function createLegendEntries(
  series: readonly ChartSeries<unknown>[],
  options: CreateLegendEntriesOptions = {}
): LegendEntry[] {
  const palette =
    options.palette && options.palette.length > 0
      ? options.palette
      : CHART_SERIES_PALETTE;
  const overrides = options.overrides ?? {};
  const selected = new Set(options.selectedSeriesIds ?? []);
  const action = options.action ?? 'toggle';
  const seen = new Set<string>();
  const entries: LegendEntry[] = [];

  series.forEach((item, index) => {
    // Duplicate ids resolve first-wins, matching `normalizeChartSeries`.
    if (seen.has(item.id)) return;
    seen.add(item.id);

    const override = overrides[item.id] ?? {};
    const hidden = item.visible === false;
    const state: LegendEntryState = {
      ...EMPTY_STATE,
      hidden,
      hovered: options.hoveredSeriesId === item.id,
      focused: options.focusedSeriesId === item.id,
      selected: selected.has(item.id),
    };

    entries.push({
      id: `legend:${item.id}`,
      seriesId: item.id,
      label: override.label ?? item.name ?? item.id,
      color:
        override.color ?? item.style?.color ?? pickSeriesColor(palette, index),
      marker: override.marker ?? pickMarkerShape(index, palette.length),
      markerFill: hidden ? 'hollow' : 'solid',
      decoration: hidden ? 'strikethrough' : 'none',
      state,
      interaction: {
        entryId: `legend:${item.id}`,
        seriesId: item.id,
        action,
        pressed: action === 'toggle' ? !hidden : state.selected,
      },
      ...(override.metadata === undefined
        ? {}
        : { metadata: override.metadata }),
    });
  });

  return entries;
}
