// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  resolveChartTheme,
  resolveSeriesStyle,
  applyPointOverride,
  themeToChartColors,
  themeToCSSProperties,
} from './resolve-chart-theme.ts';
import {
  MIDNIGHT_THEME,
  DAYLIGHT_THEME,
  EMBER_THEME,
  FOREST_THEME,
  DEFAULT_THEME,
} from './chart-themes.ts';
import type { ChartTheme, PartialChartTheme } from './chart-theme-types.ts';

describe('resolveChartTheme', () => {
  it('returns default theme when source is null', () => {
    expect(resolveChartTheme(null)).toBe(DEFAULT_THEME);
  });

  it('returns default theme when source is undefined', () => {
    expect(resolveChartTheme()).toBe(DEFAULT_THEME);
  });

  it('resolves a built-in theme by name', () => {
    expect(resolveChartTheme('midnight')).toBe(MIDNIGHT_THEME);
    expect(resolveChartTheme('daylight')).toBe(DAYLIGHT_THEME);
    expect(resolveChartTheme('ember')).toBe(EMBER_THEME);
    expect(resolveChartTheme('forest')).toBe(FOREST_THEME);
  });

  it('returns default for unknown theme name', () => {
    expect(resolveChartTheme('nonexistent')).toBe(DEFAULT_THEME);
  });

  it('returns custom base for unknown theme name', () => {
    expect(resolveChartTheme('nonexistent', DAYLIGHT_THEME)).toBe(
      DAYLIGHT_THEME
    );
  });

  it('merges a partial theme object onto the default', () => {
    const partial: PartialChartTheme = {
      background: '#ff0000',
      text: '#00ff00',
    };
    const result = resolveChartTheme(partial);
    expect(result.background).toBe('#ff0000');
    expect(result.text).toBe('#00ff00');
    expect(result.grid).toBe(DEFAULT_THEME.grid);
    expect(result.palette).toBe(DEFAULT_THEME.palette);
  });

  it('merges a partial theme onto a custom base', () => {
    const result = resolveChartTheme({ background: '#123' }, DAYLIGHT_THEME);
    expect(result.background).toBe('#123');
    expect(result.text).toBe(DAYLIGHT_THEME.text);
  });

  it('merges seriesStyles additively', () => {
    const base: ChartTheme = {
      ...DEFAULT_THEME,
      seriesStyles: { primary: { lineWidth: 3 } },
    };
    const result = resolveChartTheme(
      { seriesStyles: { secondary: { lineWidth: 5 } } },
      base
    );
    expect(result.seriesStyles?.primary?.lineWidth).toBe(3);
    expect(result.seriesStyles?.secondary?.lineWidth).toBe(5);
  });

  it('resolves from a themed DOM element', () => {
    const container = document.createElement('div');
    container.className = 'kgchart-theme';
    container.style.setProperty('--kgchart-background', '#abcdef');
    container.style.setProperty('--kgchart-text', '#112233');
    document.body.append(container);

    const child = document.createElement('canvas');
    container.append(child);

    const theme = resolveChartTheme(child);
    expect(theme.background).toBe('#abcdef');
    expect(theme.text).toBe('#112233');
    expect(theme.grid).toBe(DEFAULT_THEME.grid);

    container.remove();
  });

  it('falls back to kglab-theme when kgchart-theme is absent', () => {
    const container = document.createElement('div');
    container.className = 'kglab-theme';
    container.style.setProperty('--kgchart-background', '#fedcba');
    document.body.append(container);

    const child = document.createElement('canvas');
    container.append(child);

    const theme = resolveChartTheme(child);
    expect(theme.background).toBe('#fedcba');

    container.remove();
  });

  it('returns fallback when element has no themed ancestor', () => {
    const el = document.createElement('div');
    document.body.append(el);
    expect(resolveChartTheme(el)).toBe(DEFAULT_THEME);
    el.remove();
  });

  it('reads palette from CSS series custom properties', () => {
    const container = document.createElement('div');
    container.className = 'kgchart-theme';
    container.style.setProperty('--kgchart-series-primary', '#aa0000');
    container.style.setProperty('--kgchart-series-warning', '#bb0000');
    document.body.append(container);

    const child = document.createElement('canvas');
    container.append(child);

    const theme = resolveChartTheme(child);
    expect(theme.palette[0]).toBe('#aa0000');
    expect(theme.palette[3]).toBe('#bb0000');
    // Unset series properties must fall back, never resolve to ''
    for (const color of theme.palette) {
      expect(color).not.toBe('');
    }
    expect(theme.palette[1]).toBe(DEFAULT_THEME.palette[1]);

    container.remove();
  });
});

describe('resolveSeriesStyle', () => {
  it('returns palette color by index', () => {
    const style = resolveSeriesStyle(MIDNIGHT_THEME, 0);
    expect(style.color).toBe(MIDNIGHT_THEME.palette[0]);
  });

  it('cycles through palette', () => {
    const style = resolveSeriesStyle(
      MIDNIGHT_THEME,
      MIDNIGHT_THEME.palette.length
    );
    expect(style.color).toBe(MIDNIGHT_THEME.palette[0]);
  });

  it('applies theme seriesStyles', () => {
    const themed: ChartTheme = {
      ...MIDNIGHT_THEME,
      seriesStyles: { primary: { lineWidth: 5, dashPattern: [4, 2] } },
    };
    const style = resolveSeriesStyle(themed, 0);
    expect(style.lineWidth).toBe(5);
    expect(style.dashPattern).toEqual([4, 2]);
  });

  it('applies caller overrides on top of theme seriesStyles', () => {
    const themed: ChartTheme = {
      ...MIDNIGHT_THEME,
      seriesStyles: { primary: { lineWidth: 5 } },
    };
    const style = resolveSeriesStyle(themed, 0, { lineWidth: 1 });
    expect(style.lineWidth).toBe(1);
  });

  it('provides sensible defaults', () => {
    const style = resolveSeriesStyle(MIDNIGHT_THEME, 0);
    expect(style.lineWidth).toBe(2);
    expect(style.pointStyle).toBe('circle');
    expect(style.pointSize).toBe(4);
    expect(style.fillOpacity).toBe(0.3);
    expect(style.barOpacity).toBe(1);
    expect(style.dashPattern).toEqual([]);
  });
});

describe('applyPointOverride', () => {
  it('overrides color without mutating source', () => {
    const base = resolveSeriesStyle(MIDNIGHT_THEME, 0);
    const result = applyPointOverride(base, { color: '#ff0000' });
    expect(result.color).toBe('#ff0000');
    expect(base.color).toBe(MIDNIGHT_THEME.palette[0]);
  });

  it('overrides pointStyle and pointSize', () => {
    const base = resolveSeriesStyle(MIDNIGHT_THEME, 0);
    const result = applyPointOverride(base, {
      pointStyle: 'diamond',
      pointSize: 8,
    });
    expect(result.pointStyle).toBe('diamond');
    expect(result.pointSize).toBe(8);
    expect(result.lineWidth).toBe(base.lineWidth);
  });

  it('preserves base when override has no matching fields', () => {
    const base = resolveSeriesStyle(MIDNIGHT_THEME, 0);
    const result = applyPointOverride(base, { label: 'Outlier' });
    expect(result).toEqual(base);
  });
});

describe('themeToChartColors', () => {
  it('maps theme tokens to ChartColors shape', () => {
    const colors = themeToChartColors(MIDNIGHT_THEME);
    expect(colors.background).toBe(MIDNIGHT_THEME.background);
    expect(colors.grid).toBe(MIDNIGHT_THEME.grid);
    expect(colors.frame).toBe(MIDNIGHT_THEME.frame);
    expect(colors.marker).toBe(MIDNIGHT_THEME.marker);
    expect(colors.point).toBe(MIDNIGHT_THEME.point);
    expect(colors.palette).toBe(MIDNIGHT_THEME.palette);
  });
});

describe('themeToCSSProperties', () => {
  it('emits all token keys', () => {
    const props = themeToCSSProperties(MIDNIGHT_THEME);
    expect(props['--kgchart-name']).toBe('midnight');
    expect(props['--kgchart-background']).toBe(MIDNIGHT_THEME.background);
    expect(props['--kgchart-text']).toBe(MIDNIGHT_THEME.text);
    expect(props['--kgchart-positive']).toBe(MIDNIGHT_THEME.positive);
    expect(props['--kgchart-negative']).toBe(MIDNIGHT_THEME.negative);
  });

  it('emits series palette as custom properties', () => {
    const props = themeToCSSProperties(MIDNIGHT_THEME);
    expect(props['--kgchart-series-primary']).toBe(MIDNIGHT_THEME.palette[0]);
    expect(props['--kgchart-series-secondary']).toBe(MIDNIGHT_THEME.palette[1]);
  });
});

describe('built-in themes', () => {
  for (const [name, theme] of [
    ['midnight', MIDNIGHT_THEME],
    ['daylight', DAYLIGHT_THEME],
    ['ember', EMBER_THEME],
    ['forest', FOREST_THEME],
  ] as const) {
    it(`${name} has a complete palette`, () => {
      expect(theme.palette.length).toBeGreaterThanOrEqual(8);
    });

    it(`${name} has all required token fields`, () => {
      expect(theme.background).toBeTruthy();
      expect(theme.surface).toBeTruthy();
      expect(theme.grid).toBeTruthy();
      expect(theme.frame).toBeTruthy();
      expect(theme.axis).toBeTruthy();
      expect(theme.text).toBeTruthy();
      expect(theme.marker).toBeTruthy();
      expect(theme.point).toBeTruthy();
      expect(theme.positive).toBeTruthy();
      expect(theme.negative).toBeTruthy();
      expect(theme.warning).toBeTruthy();
      expect(theme.selection).toBeTruthy();
      expect(theme.glow).toBeTruthy();
    });

    it(`${name} palette colors are distinct`, () => {
      const unique = new Set(theme.palette);
      expect(unique.size).toBe(theme.palette.length);
    });
  }
});

describe('invalid values', () => {
  it('ignores undefined fields in partial theme', () => {
    const result = resolveChartTheme({
      background: undefined,
      text: '#111',
    });
    expect(result.background).toBe(DEFAULT_THEME.background);
    expect(result.text).toBe('#111');
  });

  it('handles empty palette in partial theme', () => {
    const result = resolveChartTheme({ palette: [] });
    expect(result.palette).toEqual([]);
  });
});
