import {
  CHART_SERIES_PALETTE,
  CHART_SERIES_VARIANTS,
} from '../series/chart-series-colors.ts';

export {
  CHART_SERIES_PALETTE,
  CHART_SERIES_VARIANTS,
  pickSeriesColor,
} from '../series/chart-series-colors.ts';

const FALLBACK_COLOR = CHART_SERIES_PALETTE[0];

export function resolveChartSeriesPalette(
  element: Element | null
): readonly string[] {
  const theme =
    typeof element?.closest === 'function'
      ? element.closest('.kglab-theme')
      : null;
  if (!theme) {
    return CHART_SERIES_PALETTE;
  }

  const style = getComputedStyle(theme);
  return CHART_SERIES_VARIANTS.map(
    (variant, index) =>
      style.getPropertyValue(`--kglab-color-${variant}`).trim() ||
      (CHART_SERIES_PALETTE[index] ?? FALLBACK_COLOR)
  );
}
