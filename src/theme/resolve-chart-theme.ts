import type {
  ChartTheme,
  ThemeSeriesStyle,
  ChartPointOverride,
  PartialChartTheme,
} from './chart-theme-types.ts';
import { CHART_SERIES_VARIANTS } from '../series/chart-series-colors.ts';
import { DEFAULT_THEME, BUILTIN_THEMES } from './chart-themes.ts';

const CSS_PREFIX = '--kgchart-';

const TOKEN_KEYS: readonly (keyof Omit<
  ChartTheme,
  'name' | 'palette' | 'seriesStyles'
>)[] = [
  'background',
  'surface',
  'grid',
  'frame',
  'axis',
  'text',
  'marker',
  'point',
  'positive',
  'negative',
  'warning',
  'selection',
  'glow',
];

export function resolveChartTheme(
  source?: Element | string | PartialChartTheme | null,
  base?: ChartTheme
): ChartTheme {
  const fallback = base ?? DEFAULT_THEME;

  if (source == null) return fallback;

  if (typeof source === 'string') {
    return BUILTIN_THEMES.get(source) ?? fallback;
  }

  if (typeof (source as Element).closest === 'function') {
    return resolveFromElement(source as Element, fallback);
  }

  return mergeTheme(fallback, source as PartialChartTheme);
}

function resolveFromElement(
  element: Element,
  fallback: ChartTheme
): ChartTheme {
  const themed =
    element.closest('.kgchart-theme') ?? element.closest('.kglab-theme');
  if (!themed) return fallback;

  const style = getComputedStyle(themed);
  const result: Record<string, string> = {};

  for (const key of TOKEN_KEYS) {
    const value = style.getPropertyValue(`${CSS_PREFIX}${key}`).trim();
    result[key] = value || fallback[key];
  }

  const palette = resolvePaletteFromCSS(style, fallback.palette);

  return {
    ...fallback,
    ...(result as unknown as Omit<
      ChartTheme,
      'name' | 'palette' | 'seriesStyles'
    >),
    name: style.getPropertyValue(`${CSS_PREFIX}name`).trim() || fallback.name,
    palette,
  };
}

function resolvePaletteFromCSS(
  style: CSSStyleDeclaration,
  fallback: readonly string[]
): readonly string[] {
  return CHART_SERIES_VARIANTS.map((variant, i) => {
    const value = style
      .getPropertyValue(`${CSS_PREFIX}series-${variant}`)
      .trim();
    if (value) return value;
    return fallback[i] ?? fallback[0] ?? '#6fc2e1';
  });
}

function mergeTheme(base: ChartTheme, partial: PartialChartTheme): ChartTheme {
  const merged = { ...base };
  for (const key of TOKEN_KEYS) {
    const value = partial[key];
    if (value !== undefined) {
      (merged as unknown as Record<string, string>)[key] = value;
    }
  }
  if (partial.name !== undefined) merged.name = partial.name;
  if (partial.palette !== undefined) merged.palette = partial.palette;
  if (partial.seriesStyles !== undefined) {
    merged.seriesStyles = { ...base.seriesStyles, ...partial.seriesStyles };
  }
  return merged;
}

export function resolveSeriesStyle(
  theme: ChartTheme,
  index: number,
  overrides?: Partial<ThemeSeriesStyle>
): ThemeSeriesStyle {
  const variantKey =
    CHART_SERIES_VARIANTS[index % CHART_SERIES_VARIANTS.length]!;
  const themeStyle = theme.seriesStyles?.[variantKey];
  const palette = theme.palette;
  const color =
    palette.length > 0
      ? palette[((index % palette.length) + palette.length) % palette.length]
      : '#6fc2e1';

  return {
    color,
    lineWidth: 2,
    dashPattern: [],
    fillOpacity: 0.3,
    pointStyle: 'circle',
    pointSize: 4,
    barOpacity: 1,
    ...themeStyle,
    ...overrides,
  };
}

export function applyPointOverride(
  base: ThemeSeriesStyle,
  override: ChartPointOverride
): ThemeSeriesStyle {
  return {
    ...base,
    ...(override.color !== undefined ? { color: override.color } : {}),
    ...(override.pointStyle !== undefined
      ? { pointStyle: override.pointStyle }
      : {}),
    ...(override.pointSize !== undefined
      ? { pointSize: override.pointSize }
      : {}),
  };
}

export function themeToChartColors(theme: ChartTheme) {
  return {
    background: theme.background,
    grid: theme.grid,
    frame: theme.frame,
    marker: theme.marker,
    point: theme.point,
    palette: theme.palette,
  };
}

export function themeToCSSProperties(
  theme: ChartTheme
): Record<string, string> {
  const props: Record<string, string> = {};
  props[`${CSS_PREFIX}name`] = theme.name;
  for (const key of TOKEN_KEYS) {
    props[`${CSS_PREFIX}${key}`] = theme[key];
  }
  for (let i = 0; i < CHART_SERIES_VARIANTS.length; i++) {
    const variant = CHART_SERIES_VARIANTS[i]!;
    props[`${CSS_PREFIX}series-${variant}`] =
      theme.palette[i] ?? theme.palette[0] ?? '';
  }
  return props;
}
