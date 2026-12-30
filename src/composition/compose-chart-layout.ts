import { createPlotArea } from '../chart-layout.ts';
import type { ChartPadding, ChartPlotArea } from '../chart-layout.ts';
import type { LegendLayout, LegendTextMeasure } from '../legend/index.ts';
import { estimateTextWidth, layoutLegend } from '../legend/index.ts';
import {
  DEFAULT_COMPOSITION_GAP,
  DEFAULT_SUBTITLE_LINE_HEIGHT,
  DEFAULT_TITLE_LINE_HEIGHT,
  composeChartText,
  normalizeChartText,
} from './compose-chart-text.ts';
import { composeOverlayLayers } from './compose-overlay-layers.ts';
import type {
  ChartCompositionLayout,
  ChartRegion,
  ChartTextRegion,
  ComposeChartLayoutOptions,
  CompositionAdjustment,
  CompositionLegendOptions,
  LegendPlacement,
} from './composition-types.ts';

export const DEFAULT_MIN_PLOT_WIDTH = 96;
export const DEFAULT_MIN_PLOT_HEIGHT = 64;
export const DEFAULT_LEGEND_SIZE_RATIO = 0.3;

type Degradation = {
  adjustment: CompositionAdjustment;
  /** Skipped silently when it would not change the input. */
  applies: boolean;
};

type Attempt = {
  layout: ChartCompositionLayout;
  fits: boolean;
};

/**
 * Place title, subtitle, legend, plot, and overlay layers inside one chart box.
 *
 * Width and height are already-resolved pixels; keep aspect-ratio and
 * container-size policy at the consumer edge with `resolveResponsiveSize`.
 *
 * With only `width`/`height` the plot is exactly `createPlotArea`'s rectangle,
 * so existing callers see no change. Every optional block is reserved out of
 * the padded content box, never out of the padding.
 */
export function composeChartLayout(
  options: ComposeChartLayoutOptions
): ChartCompositionLayout {
  const steps = degradations(options);
  let attempt = compose(options, []);

  for (let index = 0; index < steps.length && !attempt.fits; index += 1) {
    const applied = steps.slice(0, index + 1).filter((step) => step.applies);
    if (applied.length === 0) continue;
    attempt = compose(
      options,
      applied.map((step) => step.adjustment)
    );
  }

  return attempt.layout;
}

/** Escalating ways to reclaim plot space, cheapest first. */
function degradations(options: ComposeChartLayoutOptions): Degradation[] {
  const placement = options.legend?.placement ?? 'right';
  const hasLegend =
    (options.legend?.entries.length ?? 0) > 0 && placement !== 'none';

  return [
    {
      adjustment: 'legend-moved-to-bottom',
      applies: hasLegend && (placement === 'left' || placement === 'right'),
    },
    { adjustment: 'legend-hidden', applies: hasLegend },
    {
      adjustment: 'subtitle-hidden',
      applies: normalizeChartText(options.subtitle) !== undefined,
    },
    {
      adjustment: 'title-hidden',
      applies: normalizeChartText(options.title) !== undefined,
    },
  ];
}

function compose(
  options: ComposeChartLayoutOptions,
  adjustments: readonly CompositionAdjustment[]
): Attempt {
  const measure = options.measure ?? estimateTextWidth;
  const direction = options.direction ?? 'ltr';
  const minPlotWidth = options.minPlotWidth ?? DEFAULT_MIN_PLOT_WIDTH;
  const minPlotHeight = options.minPlotHeight ?? DEFAULT_MIN_PLOT_HEIGHT;
  const content = createPlotArea({
    width: options.width,
    height: options.height,
    padding: options.padding,
  });

  let cursorY = content.y;
  let remainingHeight = content.height;

  const title = adjustments.includes('title-hidden')
    ? undefined
    : normalizeChartText(options.title);
  const subtitle = adjustments.includes('subtitle-hidden')
    ? undefined
    : normalizeChartText(options.subtitle);

  let titleRegion: ChartTextRegion | undefined;
  let subtitleRegion: ChartTextRegion | undefined;

  if (title !== undefined) {
    titleRegion = composeChartText(
      title,
      content.x,
      cursorY,
      content.width,
      title.lineHeight ?? DEFAULT_TITLE_LINE_HEIGHT,
      measure
    );
    const consumed =
      titleRegion.height + (title.gap ?? DEFAULT_COMPOSITION_GAP);
    cursorY += consumed;
    remainingHeight -= consumed;
  }

  if (subtitle !== undefined) {
    subtitleRegion = composeChartText(
      subtitle,
      content.x,
      cursorY,
      content.width,
      subtitle.lineHeight ?? DEFAULT_SUBTITLE_LINE_HEIGHT,
      measure
    );
    const consumed =
      subtitleRegion.height + (subtitle.gap ?? DEFAULT_COMPOSITION_GAP);
    cursorY += consumed;
    remainingHeight -= consumed;
  }

  const body: ChartRegion = {
    x: content.x,
    y: cursorY,
    width: content.width,
    height: Math.max(0, remainingHeight),
  };

  const legend = composeLegend(
    options.legend,
    adjustments,
    body,
    direction,
    measure
  );
  const plotBox = legend === undefined ? body : legend.rest;
  const reserved = applyOverlayReservations(plotBox, options.overlays);
  const plot: ChartPlotArea = reserved;
  const overlays = composeOverlayLayers(options.overlays, plot, {
    x: 0,
    y: 0,
    width: options.width,
    height: options.height,
  });

  return {
    layout: {
      width: options.width,
      height: options.height,
      content,
      title: titleRegion,
      subtitle: subtitleRegion,
      legend: legend?.region,
      plot,
      overlays,
      adjustments,
      direction,
    },
    fits: plot.width >= minPlotWidth && plot.height >= minPlotHeight,
  };
}

type ComposedLegend = {
  region: ChartRegion & { layout: LegendLayout; placement: LegendPlacement };
  rest: ChartRegion;
};

function composeLegend(
  options: CompositionLegendOptions | undefined,
  adjustments: readonly CompositionAdjustment[],
  body: ChartRegion,
  direction: 'ltr' | 'rtl',
  measure: LegendTextMeasure
): ComposedLegend | undefined {
  if (options === undefined || options.entries.length === 0) return undefined;
  if (adjustments.includes('legend-hidden')) return undefined;

  const requested = options.placement ?? 'right';
  if (requested === 'none') return undefined;

  const placement: LegendPlacement = adjustments.includes(
    'legend-moved-to-bottom'
  )
    ? 'bottom'
    : requested;
  const gap = options.gap ?? DEFAULT_COMPOSITION_GAP;
  const ratio = options.maxSizeRatio ?? DEFAULT_LEGEND_SIZE_RATIO;
  const vertical = placement === 'left' || placement === 'right';
  const budget = vertical
    ? Math.max(0, body.width * ratio)
    : Math.max(0, body.height * ratio);

  const layout = layoutLegend(options.entries, {
    orientation: vertical ? 'vertical' : 'horizontal',
    direction,
    availableWidth: vertical ? budget : body.width,
    availableHeight: vertical ? body.height : undefined,
    maxEntryWidth: vertical ? budget : undefined,
    overflow: options.overflow,
    maxEntries: options.maxEntries,
    measure,
  });

  const size = vertical
    ? Math.min(layout.width, budget)
    : Math.min(layout.height, budget);
  const span = size + gap;

  if (vertical) {
    const width = Math.min(size, body.width);
    const onLeft = placement === 'left';

    return {
      region: {
        x: onLeft ? body.x : body.x + Math.max(0, body.width - width),
        y: body.y,
        width,
        height: body.height,
        layout,
        placement,
      },
      rest: {
        x: onLeft ? body.x + Math.min(span, body.width) : body.x,
        y: body.y,
        width: Math.max(0, body.width - span),
        height: body.height,
      },
    };
  }

  const height = Math.min(size, body.height);
  const onTop = placement === 'top';

  return {
    region: {
      x: body.x,
      y: onTop ? body.y : body.y + Math.max(0, body.height - height),
      width: body.width,
      height,
      layout,
      placement,
    },
    rest: {
      x: body.x,
      y: onTop ? body.y + Math.min(span, body.height) : body.y,
      width: body.width,
      height: Math.max(0, body.height - span),
    },
  };
}

/** Only layers that opt in with `reserve` shrink the plot. */
function applyOverlayReservations(
  box: ChartRegion,
  overlays: ComposeChartLayoutOptions['overlays']
): ChartRegion {
  if (overlays === undefined) return box;

  let region = box;

  for (const overlay of overlays) {
    if (overlay.reserve === undefined) continue;
    const inset = resolvePaddingLike(overlay.reserve);

    region = {
      x: region.x + inset.left,
      y: region.y + inset.top,
      width: Math.max(0, region.width - inset.left - inset.right),
      height: Math.max(0, region.height - inset.top - inset.bottom),
    };
  }

  return region;
}

/** `resolvePadding` fills gaps with chart defaults; a reservation defaults to 0. */
function resolvePaddingLike(
  reserve: Partial<ChartPadding> | undefined
): ChartPadding {
  return {
    top: reserve?.top ?? 0,
    right: reserve?.right ?? 0,
    bottom: reserve?.bottom ?? 0,
    left: reserve?.left ?? 0,
  };
}
