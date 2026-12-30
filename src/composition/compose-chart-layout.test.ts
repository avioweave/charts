import { describe, expect, it } from 'vitest';
import { createPlotArea } from '../chart-layout.ts';
import { createLegendEntries } from '../legend/index.ts';
import { DEFAULT_COMPOSITION_GAP } from './compose-chart-text.ts';
import { composeChartLayout } from './compose-chart-layout.ts';
import type { LegendPlacement } from './composition-types.ts';

const series = (count: number, label = 'Series') =>
  createLegendEntries(
    Array.from({ length: count }, (_, index) => ({
      id: `s${index}`,
      name: `${label} ${index + 1}`,
      points: [],
    }))
  );

describe('composeChartLayout', () => {
  it('matches createPlotArea when nothing optional is set', () => {
    const layout = composeChartLayout({ width: 400, height: 300 });

    expect(layout.plot).toEqual(createPlotArea({ width: 400, height: 300 }));
    expect(layout.title).toBeUndefined();
    expect(layout.subtitle).toBeUndefined();
    expect(layout.legend).toBeUndefined();
    expect(layout.overlays).toEqual([]);
    expect(layout.adjustments).toEqual([]);
    expect(layout.direction).toBe('ltr');
  });

  it('honours custom padding like createPlotArea does', () => {
    const padding = { top: 4, right: 4, bottom: 4, left: 4 };
    const layout = composeChartLayout({ width: 200, height: 120, padding });

    expect(layout.plot).toEqual(
      createPlotArea({ width: 200, height: 120, padding })
    );
    expect(layout.content).toEqual(layout.plot);
  });

  it('reserves title and subtitle above the plot', () => {
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      title: 'Revenue',
      subtitle: 'by quarter',
    });
    const bare = createPlotArea({ width: 400, height: 300 });

    expect(layout.title?.y).toBe(bare.y);
    expect(layout.subtitle?.y).toBe(bare.y + 20 + 8);
    expect(layout.plot.y).toBe(bare.y + 20 + 8 + 14 + 8);
    expect(layout.plot.height).toBe(bare.height - (20 + 8 + 14 + 8));
    expect(layout.plot.x).toBe(bare.x);
    expect(layout.plot.width).toBe(bare.width);
  });

  it('places all four legends and leaves the plot on the other side', () => {
    const cases: Record<Exclude<LegendPlacement, 'none'>, () => void> = {
      right: () => {
        const layout = composeChartLayout({
          width: 400,
          height: 300,
          legend: { entries: series(3), placement: 'right' },
        });
        const legend = layout.legend;

        expect(legend?.placement).toBe('right');
        expect(legend?.x).toBeGreaterThan(
          layout.plot.x + layout.plot.width - 1
        );
        expect(layout.plot.x).toBe(layout.content.x);
      },
      left: () => {
        const layout = composeChartLayout({
          width: 400,
          height: 300,
          legend: { entries: series(3), placement: 'left' },
        });

        expect(layout.legend?.x).toBe(layout.content.x);
        expect(layout.plot.x).toBeGreaterThan(layout.content.x);
      },
      top: () => {
        const layout = composeChartLayout({
          width: 400,
          height: 300,
          legend: { entries: series(3), placement: 'top' },
        });

        expect(layout.legend?.y).toBe(layout.content.y);
        expect(layout.plot.y).toBeGreaterThan(layout.content.y);
      },
      bottom: () => {
        const layout = composeChartLayout({
          width: 400,
          height: 300,
          legend: { entries: series(3), placement: 'bottom' },
        });

        expect(layout.plot.y).toBe(layout.content.y);
        expect(layout.legend?.y).toBeGreaterThan(layout.plot.y);
      },
    };

    for (const check of Object.values(cases)) check();
  });

  it('reserves nothing for placement none or an empty legend', () => {
    const none = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'none' },
    });
    const empty = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: [] },
    });
    const bare = createPlotArea({ width: 400, height: 300 });

    expect(none.legend).toBeUndefined();
    expect(none.plot).toEqual(bare);
    expect(empty.plot).toEqual(bare);
  });

  it('caps a side legend at its size ratio', () => {
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      legend: {
        entries: series(2, 'An extremely long series name that will not fit'),
        placement: 'right',
        maxSizeRatio: 0.25,
      },
    });

    expect(layout.legend?.width).toBeLessThanOrEqual(
      layout.content.width * 0.25
    );
    expect(layout.legend?.layout.items.every((item) => item.truncated)).toBe(
      true
    );
  });

  it('moves a side legend below the plot when the plot gets too narrow', () => {
    const layout = composeChartLayout({
      width: 190,
      height: 300,
      legend: { entries: series(3), placement: 'right' },
      minPlotWidth: 100,
    });

    expect(layout.adjustments).toEqual(['legend-moved-to-bottom']);
    expect(layout.legend?.placement).toBe('bottom');
    expect(layout.plot.width).toBeGreaterThanOrEqual(100);
  });

  it('moves a left legend below the plot on the same narrow container', () => {
    // Mirror of the 'right' case above. The ladder tests `placement === 'left'
    // || placement === 'right'`; with only a 'right' fixture, dropping the
    // left half of that test leaves the whole suite green.
    const layout = composeChartLayout({
      width: 190,
      height: 300,
      legend: { entries: series(3), placement: 'left' },
      minPlotWidth: 100,
    });

    expect(layout.adjustments).toEqual(['legend-moved-to-bottom']);
    expect(layout.legend?.placement).toBe('bottom');
    expect(layout.plot.width).toBeGreaterThanOrEqual(100);
  });

  it('hides the legend when moving it below still does not fit', () => {
    const layout = composeChartLayout({
      width: 190,
      height: 130,
      legend: { entries: series(6), placement: 'right' },
      minPlotWidth: 100,
      minPlotHeight: 60,
    });

    expect(layout.adjustments).toContain('legend-hidden');
    expect(layout.legend).toBeUndefined();
    expect(layout.plot.height).toBeGreaterThanOrEqual(60);
  });

  it('drops the subtitle before the title in a short container', () => {
    const layout = composeChartLayout({
      width: 300,
      height: 120,
      title: 'Revenue',
      subtitle: 'by quarter',
      minPlotHeight: 40,
    });

    expect(layout.adjustments).toEqual(['subtitle-hidden']);
    expect(layout.title).toBeDefined();
    expect(layout.subtitle).toBeUndefined();
  });

  it('drops the title last, and only when it buys enough room', () => {
    const layout = composeChartLayout({
      width: 300,
      height: 90,
      title: 'Revenue',
      subtitle: 'by quarter',
      minPlotHeight: 40,
    });

    expect(layout.adjustments).toEqual(['subtitle-hidden', 'title-hidden']);
    expect(layout.title).toBeUndefined();
    expect(layout.plot.height).toBeGreaterThanOrEqual(40);
  });

  it('never produces negative regions in a tiny container', () => {
    for (const size of [0, 1, 8, 24]) {
      const layout = composeChartLayout({
        width: size,
        height: size,
        title: 'Revenue over the last four quarters',
        subtitle: 'all regions',
        legend: { entries: series(4) },
        overlays: [{ name: 'tooltip' }],
      });

      for (const region of [layout.content, layout.plot, layout.legend]) {
        expect(region?.width ?? 0).toBeGreaterThanOrEqual(0);
        expect(region?.height ?? 0).toBeGreaterThanOrEqual(0);
      }
      expect(layout.plot.x).toBeGreaterThanOrEqual(layout.content.x);
      expect(layout.plot.y).toBeGreaterThanOrEqual(layout.content.y);
    }
  });

  it('gives up degrading rather than looping when nothing else can go', () => {
    const layout = composeChartLayout({
      width: 40,
      height: 40,
      minPlotWidth: 500,
      minPlotHeight: 500,
    });

    expect(layout.adjustments).toEqual([]);
    expect(layout.plot.width).toBe(0);
  });

  it('is deterministic for identical input', () => {
    const options = {
      width: 320,
      height: 240,
      title: 'Revenue',
      legend: { entries: series(3), placement: 'bottom' as const },
      overlays: [{ name: 'tooltip' }, { name: 'grid' }],
    };

    expect(composeChartLayout(options)).toEqual(composeChartLayout(options));
  });

  it('mirrors legend items in RTL without changing the regions', () => {
    const base = {
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'right' as const },
    };
    const ltr = composeChartLayout(base);
    const rtl = composeChartLayout({ ...base, direction: 'rtl' });

    expect(rtl.direction).toBe('rtl');
    expect(rtl.legend?.width).toBe(ltr.legend?.width);
    expect(rtl.plot).toEqual(ltr.plot);
    expect(rtl.legend?.layout.items[0]?.labelX).not.toBe(
      ltr.legend?.layout.items[0]?.labelX
    );
  });

  it('leaves the plot alone for overlays that do not reserve', () => {
    const withOverlays = composeChartLayout({
      width: 400,
      height: 300,
      overlays: [{ name: 'tooltip' }, { name: 'effects', extent: 'chart' }],
    });

    expect(withOverlays.plot).toEqual(
      createPlotArea({ width: 400, height: 300 })
    );
    expect(withOverlays.overlays.map((layer) => layer.name)).toEqual([
      'tooltip',
      'effects',
    ]);
    expect(withOverlays.overlays[0]?.region).toEqual(withOverlays.plot);
    expect(withOverlays.overlays[1]?.region).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 300,
    });
  });

  it('shrinks the plot only for an overlay that asks for space', () => {
    const bare = createPlotArea({ width: 400, height: 300 });
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      overlays: [{ name: 'toolbar', reserve: { top: 20, left: 10 } }],
    });

    expect(layout.plot).toEqual({
      x: bare.x + 10,
      y: bare.y + 20,
      width: bare.width - 10,
      height: bare.height - 20,
    });
    expect(layout.overlays[0]?.region).toEqual(layout.plot);
  });

  it('wraps a long title into the legend-free width', () => {
    const layout = composeChartLayout({
      width: 200,
      height: 400,
      title: 'Quarterly revenue by region and product line, year to date',
    });

    expect((layout.title?.lines.length ?? 0) > 1).toBe(true);
    expect(layout.title?.width).toBe(layout.content.width);
    expect(layout.plot.y).toBe(
      layout.content.y + (layout.title?.height ?? 0) + 8
    );
  });

  it('places each legend at an exact offset, not merely on the far side', () => {
    const right = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'right' },
    });
    const left = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'left' },
    });
    const top = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'top' },
    });
    const bottom = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'bottom' },
    });

    // A far-side legend sits flush against the far edge, so its own width is
    // subtracted from the body - an `x + width` drift also lands "beyond" the plot.
    expect(right.legend?.x).toBeCloseTo(
      right.content.x + right.content.width - (right.legend?.width ?? 0),
      6
    );
    expect(bottom.legend?.y).toBeCloseTo(
      bottom.content.y + bottom.content.height - (bottom.legend?.height ?? 0),
      6
    );
    // A near-side legend pushes the plot by exactly its span, never past the body.
    expect(left.plot.x).toBeCloseTo(
      left.content.x + (left.legend?.width ?? 0) + DEFAULT_COMPOSITION_GAP,
      6
    );
    expect(top.plot.y).toBeCloseTo(
      top.content.y + (top.legend?.height ?? 0) + DEFAULT_COMPOSITION_GAP,
      6
    );
  });

  it('reserves every side an overlay asks for, not just top and left', () => {
    const bare = createPlotArea({ width: 400, height: 300 });
    const reserve = { top: 20, right: 12, bottom: 6, left: 10 };
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      overlays: [{ name: 'toolbar', reserve }],
    });

    expect(layout.plot).toEqual({
      x: bare.x + reserve.left,
      y: bare.y + reserve.top,
      width: bare.width - reserve.left - reserve.right,
      height: bare.height - reserve.top - reserve.bottom,
    });
  });

  it('caps a side legend whose budget is under the legend minimum width', () => {
    // At 0.25 the legend compresses to exactly its budget, so the cap is an
    // identity. A budget under the swatch chrome is the only binding case.
    const ratio = 0.05;
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'right', maxSizeRatio: ratio },
    });
    const budget = layout.content.width * ratio;

    expect(layout.legend?.layout.width).toBeGreaterThan(budget);
    expect(layout.legend?.width).toBeCloseTo(budget, 6);
    expect(layout.plot.width).toBeCloseTo(
      layout.content.width - budget - DEFAULT_COMPOSITION_GAP,
      6
    );
  });

  it('caps a bottom legend that needs more rows than its budget', () => {
    const ratio = 0.1;
    const layout = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(12), placement: 'bottom', maxSizeRatio: ratio },
      minPlotWidth: 1,
      minPlotHeight: 1,
    });
    const budget = layout.content.height * ratio;

    expect(layout.legend?.layout.height).toBeGreaterThan(budget);
    expect(layout.legend?.height).toBeCloseTo(budget, 6);
    expect(layout.plot.height).toBeCloseTo(
      layout.content.height - budget - DEFAULT_COMPOSITION_GAP,
      6
    );
  });

  it('accepts a plot that lands exactly on the minimum on either axis', () => {
    const sideLegend = { entries: series(3), placement: 'right' as const };
    const undegradedWidth = composeChartLayout({
      width: 400,
      height: 300,
      legend: sideLegend,
    }).plot.width;
    const onWidth = composeChartLayout({
      width: 400,
      height: 300,
      legend: sideLegend,
      minPlotWidth: undegradedWidth,
    });

    expect(onWidth.adjustments).toEqual([]);
    expect(onWidth.plot.width).toBe(undegradedWidth);

    const stackedLegend = { entries: series(3), placement: 'bottom' as const };
    const undegradedHeight = composeChartLayout({
      width: 400,
      height: 300,
      legend: stackedLegend,
    }).plot.height;
    const onHeight = composeChartLayout({
      width: 400,
      height: 300,
      legend: stackedLegend,
      minPlotWidth: 1,
      minPlotHeight: undegradedHeight,
    });

    expect(onHeight.adjustments).toEqual([]);
    expect(onHeight.plot.height).toBe(undegradedHeight);
  });

  it('treats a zero minimum plot size as a real minimum, not a missing one', () => {
    // Each axis needs its own case: a container narrow enough to degrade on
    // the default width still clears the default height, and vice versa.
    const narrow = composeChartLayout({
      width: 190,
      height: 130,
      legend: { entries: series(6), placement: 'right' },
      minPlotWidth: 0,
      minPlotHeight: 0,
    });

    expect(narrow.adjustments).toEqual([]);
    expect(narrow.legend?.placement).toBe('right');

    const short = composeChartLayout({
      width: 400,
      height: 100,
      legend: { entries: series(3), placement: 'bottom' },
      minPlotWidth: 0,
      minPlotHeight: 0,
    });

    expect(short.adjustments).toEqual([]);
    expect(short.legend?.placement).toBe('bottom');
  });

  it('treats a zero legend gap and size ratio as real values', () => {
    const noGap = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'right', gap: 0 },
    });

    expect(noGap.plot.width).toBeCloseTo(
      noGap.content.width - (noGap.legend?.width ?? 0),
      6
    );

    const noRatio = composeChartLayout({
      width: 400,
      height: 300,
      legend: { entries: series(3), placement: 'right', maxSizeRatio: 0 },
    });

    expect(noRatio.legend?.width).toBe(0);
    expect(noRatio.plot.width).toBeCloseTo(
      noRatio.content.width - DEFAULT_COMPOSITION_GAP,
      6
    );
  });

  it('treats a zero lineHeight and gap on title and subtitle as real values', () => {
    const title = composeChartLayout({
      width: 400,
      height: 300,
      title: { text: 'Revenue', lineHeight: 0, gap: 0 },
    });

    expect(title.title?.height).toBe(0);
    expect(title.plot.y).toBe(title.content.y);

    const subtitle = composeChartLayout({
      width: 400,
      height: 300,
      title: { text: 'Revenue', lineHeight: 0, gap: 0 },
      subtitle: { text: 'by quarter', lineHeight: 0, gap: 0 },
    });

    expect(subtitle.subtitle?.height).toBe(0);
    expect(subtitle.plot.y).toBe(subtitle.content.y);
  });
});
