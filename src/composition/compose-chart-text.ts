import type { LegendTextMeasure } from '../legend/index.ts';
import { truncateLegendLabel } from '../legend/index.ts';
import type { ChartTextOptions, ChartTextRegion } from './composition-types.ts';

/** Gap under a title, subtitle, or legend block. */
export const DEFAULT_COMPOSITION_GAP = 8;
export const DEFAULT_TITLE_LINE_HEIGHT = 20;
export const DEFAULT_SUBTITLE_LINE_HEIGHT = 14;

/** Accept a bare string as the common `{ text }` case. */
export function normalizeChartText(
  value: string | ChartTextOptions | undefined
): ChartTextOptions | undefined {
  if (value === undefined) return undefined;
  const options = typeof value === 'string' ? { text: value } : value;

  return options.text === '' ? undefined : options;
}

/**
 * Fit a chart-level text block into `width`.
 *
 * Wrapping reuses the legend's label fitter so titles and legend labels break
 * on the same rules and the same measure function.
 */
export function composeChartText(
  options: ChartTextOptions,
  x: number,
  y: number,
  width: number,
  lineHeight: number,
  measure: LegendTextMeasure
): ChartTextRegion {
  const overflow = options.overflow ?? 'wrap';
  const fitted = truncateLegendLabel(options.text, width, overflow, measure);
  const maxLines = options.maxLines ?? Number.POSITIVE_INFINITY;
  const lines =
    fitted.lines.length > maxLines
      ? fitted.lines.slice(0, Math.max(0, maxLines))
      : fitted.lines;

  return {
    x,
    y,
    width,
    height: lines.length * lineHeight,
    lines,
    truncated: fitted.truncated || lines.length < fitted.lines.length,
  };
}
