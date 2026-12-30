/** Variant order mirrors lab-controls' variant tokens. */
export const CHART_SERIES_VARIANTS = [
  'primary',
  'secondary',
  'success',
  'warning',
  'danger',
  'info',
  'accent',
  'highlight',
] as const;

export type ChartSeriesVariant = (typeof CHART_SERIES_VARIANTS)[number];

/** Used when no themed element is in scope, e.g. server-side or bare canvas. */
export const CHART_SERIES_PALETTE = [
  '#6fc2e1',
  '#f7c66a',
  '#8ee08a',
  '#e98d8d',
  '#b79bf0',
  '#7fd8c4',
  '#f2a2d0',
  '#c9d46e',
] as const satisfies readonly string[];

const FALLBACK_COLOR = CHART_SERIES_PALETTE[0];

/** Cycles, so more values than colors repeats instead of running out. */
export function pickSeriesColor(
  palette: readonly string[],
  index: number
): string {
  if (palette.length === 0) {
    return FALLBACK_COLOR;
  }
  const position = ((index % palette.length) + palette.length) % palette.length;
  return palette[position] ?? FALLBACK_COLOR;
}
