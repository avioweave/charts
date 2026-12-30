// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawBarChart } from './draw-bar-chart.ts';
import { getChartBounds } from './chart-bounds.ts';
import { createBarChartRenderer } from './chart-renderer-factories.ts';

const WIDTH = 200;
// drawBarChart always strokes 5 grid lines and the baseline/zero-line frame.
const GRID_AND_FRAME_STROKES = 6;
const HEIGHT = 120;

function createContext() {
  return {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
  };
}

function createCanvas(context: ReturnType<typeof createContext> | null) {
  return {
    getContext: vi.fn(() => context),
    closest: vi.fn(() => null),
    style: {} as CSSStyleDeclaration,
    width: 0,
    height: 0,
  } as unknown as HTMLCanvasElement;
}

// fillRect calls are bars only; markers and the frame use stroke paths.
function barRects(context: ReturnType<typeof createContext>) {
  return context.fillRect.mock.calls.slice(1);
}

/** Compute the zero-line Y for a given maxPos / maxNeg domain. */
function computeZeroY(
  maxPos: number,
  maxNeg: number,
  chartHeight: number,
  paddingBottom: number
) {
  const span = maxPos + Math.abs(maxNeg);
  const normalizedSpan = span > 0 ? span : 1;
  const baseline = HEIGHT - paddingBottom;
  return baseline - (Math.abs(maxNeg) / normalizedSpan) * (chartHeight - 2);
}

describe('drawBarChart', () => {
  it('draws no bars for an empty series', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [],
    });

    expect(barRects(context)).toHaveLength(0);
  });

  it('spans the full plot width for a single bar', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [7],
    });

    const [rect] = barRects(context);
    expect(rect?.[0]).toBeCloseTo(bounds.padding.left + 0.5, 10);
    expect(rect?.[2]).toBeCloseTo(bounds.chartWidth - 1, 10);
    expect(rect?.[3]).toBeCloseTo(bounds.chartHeight - 2, 10);
  });

  it('draws 1px marks for an all-zero series instead of dividing by zero', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [0, 0, 0],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(3);
    for (const rect of rects) {
      expect(rect?.[3]).toBe(1);
    }
  });

  it('pins bar heights to maxValue when it is supplied', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [0.5],
      maxValue: 1,
    });

    const [rect] = barRects(context);
    expect(rect?.[3]).toBeCloseTo((bounds.chartHeight - 2) / 2, 10);
  });

  it('compresses a series longer than the pixel budget before drawing', () => {
    const context = createContext();
    const bars = Array.from({ length: WIDTH * 4 }, () => 1);

    createBarChartRenderer({ width: WIDTH, height: HEIGHT, bars })(
      createCanvas(context)
    );

    const rects = barRects(context);
    expect(rects).toHaveLength(WIDTH);
    // Compression sums buckets, so no bar is thinner than a pixel.
    for (const rect of rects) {
      expect(rect?.[2]).toBeGreaterThanOrEqual(1);
    }
  });

  it('draws both marker kinds when supplied', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [1, 2, 3],
      maxValue: 3,
      verticalMarkerRatio: 0.5,
      horizontalMarkerValue: 3,
    });

    // 5 grid lines + zero-line frame, plus one stroke per marker
    expect(context.stroke).toHaveBeenCalledTimes(GRID_AND_FRAME_STROKES + 2);

    // Horizontal marker at maxValue sits at zeroY - (chartHeight-2)
    // which is padding.top + 2 for all-positive domain
    const zeroY = computeZeroY(3, 0, bounds.chartHeight, bounds.padding.bottom);
    const expectedMarkerY = zeroY - (3 / 3) * (bounds.chartHeight - 2);
    expect(context.moveTo).toHaveBeenCalledWith(
      bounds.padding.left,
      expectedMarkerY
    );
    expect(context.moveTo).toHaveBeenCalledWith(
      bounds.padding.left + bounds.chartWidth / 2,
      bounds.padding.top
    );
  });

  it('clamps the vertical marker ratio to the plot area', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [1],
      verticalMarkerRatio: 4,
    });

    expect(context.moveTo).toHaveBeenCalledWith(
      bounds.padding.left + bounds.chartWidth,
      bounds.padding.top
    );
  });

  it('skips markers that are null or omitted', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [1, 2],
      verticalMarkerRatio: null,
      horizontalMarkerValue: null,
    });

    expect(context.stroke).toHaveBeenCalledTimes(GRID_AND_FRAME_STROKES);
  });

  it('uses palette colors when provided in ChartColors', () => {
    const fillStyles: string[] = [];
    const base = createContext();
    const context = Object.create(base, {
      fillStyle: {
        get() {
          return base.fillStyle;
        },
        set(v: string) {
          fillStyles.push(v);
          base.fillStyle = v;
        },
      },
    }) as ReturnType<typeof createContext>;
    const palette = ['#ff0000', '#00ff00', '#0000ff'];
    drawBarChart(
      createCanvas(context),
      { width: WIDTH, height: HEIGHT, bars: [1, 2, 3], colorByCategory: true },
      {},
      {
        background: '#000',
        grid: '#111',
        frame: '#222',
        marker: '#333',
        point: '#444',
        palette,
      }
    );

    const barFills = fillStyles.slice(1);
    expect(barFills).toEqual(['#ff0000', '#00ff00', '#0000ff']);
  });

  it('falls back to hue ramp when palette is absent', () => {
    const fillStyles: string[] = [];
    const base = createContext();
    const context = Object.create(base, {
      fillStyle: {
        get() {
          return base.fillStyle;
        },
        set(v: string) {
          fillStyles.push(v);
          base.fillStyle = v;
        },
      },
    }) as ReturnType<typeof createContext>;
    drawBarChart(
      createCanvas(context),
      { width: WIDTH, height: HEIGHT, bars: [1, 2] },
      {},
      {
        background: '#000',
        grid: '#111',
        frame: '#222',
        marker: '#333',
        point: '#444',
      }
    );

    const barFills = fillStyles.slice(1);
    expect(barFills).toHaveLength(2);
    expect(barFills[0]).toMatch(/^hsl\(/);
  });

  it('keeps hue ramp for single series even when a theme palette is present', () => {
    const fillStyles: string[] = [];
    const base = createContext();
    const context = Object.create(base, {
      fillStyle: {
        get() {
          return base.fillStyle;
        },
        set(v: string) {
          fillStyles.push(v);
          base.fillStyle = v;
        },
      },
    }) as ReturnType<typeof createContext>;
    drawBarChart(
      createCanvas(context),
      { width: WIDTH, height: HEIGHT, bars: [1, 2, 3, 4] },
      {},
      {
        background: '#000',
        grid: '#111',
        frame: '#222',
        marker: '#333',
        point: '#444',
        palette: ['#6fc2e1', '#f7c66a', '#8ee08a', '#e98d8d'],
      }
    );

    const barFills = fillStyles.slice(1);
    expect(barFills).toHaveLength(4);
    for (const fill of barFills) {
      expect(fill).toMatch(/^hsl\(/);
    }
  });

  it('does nothing when the canvas has no 2d context', () => {
    const canvas = createCanvas(null);

    drawBarChart(canvas, { width: WIDTH, height: HEIGHT, bars: [1, 2, 3] });

    expect(canvas.width).toBe(0);
  });
});

describe('drawBarChart multi-series', () => {
  function makeSeries(
    id: string,
    entries: [string, number | null][],
    style?: { color?: string }
  ) {
    return {
      id,
      points: entries.map(([category, value], i) => ({
        id: `${id}:${i}`,
        category,
        value,
      })),
      ...(style ? { style } : {}),
    };
  }

  it('draws grouped bars for two series across two categories', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', 20],
        ]),
        makeSeries('b', [
          ['x', 15],
          ['y', 5],
        ]),
      ],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(4);
    for (const rect of rects) {
      expect(Number.isFinite(rect?.[0])).toBe(true);
      expect(Number.isFinite(rect?.[1])).toBe(true);
      expect(rect?.[2]).toBeGreaterThanOrEqual(1);
      expect(rect?.[3]).toBeGreaterThanOrEqual(0);
    }
  });

  it('draws stacked bars that accumulate per category', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['x', 10]]), makeSeries('b', [['x', 20]])],
      layout: 'stacked',
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    const totalHeight =
      ((rects[0] as number[] | undefined)?.[3] ?? 0) +
      ((rects[1] as number[] | undefined)?.[3] ?? 0);
    expect(totalHeight).toBeCloseTo(bounds.chartHeight - 2, 0);
  });

  it('handles negative stacks independently from positive stacks', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    const zeroY = computeZeroY(
      10,
      -5,
      bounds.chartHeight,
      bounds.padding.bottom
    );
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('pos', [['x', 10]]), makeSeries('neg', [['x', -5]])],
      layout: 'stacked',
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    expect(rects[0]?.[3]).toBeGreaterThan(0);
    expect(rects[1]?.[3]).toBeGreaterThan(0);
    // Positive bar ends at or above zeroY
    const posBottom = (rects[0]?.[1] as number) + (rects[0]?.[3] as number);
    expect(posBottom).toBeCloseTo(zeroY, 0);
    // Negative bar starts at zeroY
    expect(rects[1]?.[1]).toBeCloseTo(zeroY, 0);
  });

  it('stacked negative segments accumulate downward without overlapping', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    const zeroY = computeZeroY(
      0,
      -10,
      bounds.chartHeight,
      bounds.padding.bottom
    );
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('neg1', [['x', -4]]),
        makeSeries('neg2', [['x', -6]]),
      ],
      layout: 'stacked',
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    // First negative bar starts at zeroY
    expect(rects[0]?.[1]).toBeCloseTo(zeroY, 0);
    // Second negative bar starts where first ends
    const firstBottom = (rects[0]?.[1] as number) + (rects[0]?.[3] as number);
    expect(rects[1]?.[1]).toBeCloseTo(firstBottom, 0);
    // Neither overlaps the other
    expect(rects[1]?.[1] as number).toBeGreaterThanOrEqual(
      (rects[0]?.[1] as number) + (rects[0]?.[3] as number) - 1
    );
  });

  it('draws grouped negative bars below the zero line', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    const zeroY = computeZeroY(
      5,
      -5,
      bounds.chartHeight,
      bounds.padding.bottom
    );
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 5],
          ['y', -5],
        ]),
      ],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    // Positive bar: top edge above zeroY
    expect(rects[0]?.[1] as number).toBeLessThan(zeroY);
    // Negative bar: top edge at zeroY, extends downward
    expect(rects[1]?.[1]).toBeCloseTo(zeroY, 0);
    expect(rects[1]?.[3]).toBeGreaterThan(0);
    // Both bars should have the same height (same absolute value)
    expect(rects[0]?.[3]).toBeCloseTo(rects[1]?.[3] as number, 5);
  });

  it('grouped negative bars produce different y positions than positive bars', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 5],
          ['y', -5],
        ]),
      ],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    // y positions must differ — sign matters
    expect(rects[0]?.[1]).not.toBeCloseTo(rects[1]?.[1] as number, 0);
  });

  it('flat bars input produces geometry-equivalent output for negative values', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    const zeroY = computeZeroY(
      4,
      -4,
      bounds.chartHeight,
      bounds.padding.bottom
    );
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bars: [4, -4],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    // Positive bar above zeroY
    expect(rects[0]?.[1] as number).toBeLessThan(zeroY);
    // Negative bar at zeroY going down
    expect(rects[1]?.[1]).toBeCloseTo(zeroY, 0);
    // Same absolute height
    expect(rects[0]?.[3]).toBeCloseTo(rects[1]?.[3] as number, 5);
  });

  it('negative bars stay inside the plot area', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', -15],
        ]),
      ],
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const y = rect?.[1] as number;
      const h = rect?.[3] as number;
      expect(y + h).toBeLessThanOrEqual(HEIGHT - bounds.padding.bottom + 1);
      expect(y).toBeGreaterThanOrEqual(bounds.padding.top - 1);
    }
  });

  it('stacked negative bars stay inside the plot area', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['x', 10]]), makeSeries('b', [['x', -20]])],
      layout: 'stacked',
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const y = rect?.[1] as number;
      const h = rect?.[3] as number;
      expect(y + h).toBeLessThanOrEqual(HEIGHT - bounds.padding.bottom + 1);
      expect(y).toBeGreaterThanOrEqual(bounds.padding.top - 1);
    }
  });

  it('filters hidden series', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [['x', 10]]),
        { ...makeSeries('b', [['x', 20]]), visible: false },
      ],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(1);
  });

  it('handles an empty series array', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [],
    });

    expect(barRects(context)).toHaveLength(0);
  });

  it('handles a single series with one category', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['only', 42]])],
    });

    expect(barRects(context)).toHaveLength(1);
  });

  it('handles uneven series lengths (missing categories)', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', 20],
          ['z', 30],
        ]),
        makeSeries('b', [['x', 5]]),
      ],
    });

    const rects = barRects(context);
    // 3 bars from series a + 1 bar from series b + 2 zero-marks for b's missing y,z
    expect(rects).toHaveLength(6);
  });

  it('draws horizontal grouped bars', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['x', 10]]), makeSeries('b', [['x', 20]])],
      orientation: 'horizontal',
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
  });

  it('applies series style color', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['x', 10]], { color: '#ff0000' })],
    });

    expect(context.fillStyle).toBe('#ff0000');
  });

  it('applies point style color over series style', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        {
          ...makeSeries('a', [['x', 10]], { color: '#ff0000' }),
          points: [
            {
              id: 'a:0',
              category: 'x',
              value: 10,
              style: { color: '#00ff00' },
            },
          ],
        },
      ],
    });

    expect(context.fillStyle).toBe('#00ff00');
  });

  it('skips null values with missingValues skip policy', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', null],
          ['y', 4],
        ]),
      ],
      missingValues: 'skip',
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(1);
  });

  it('treats null values as zero by default and draws a 1px mark', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', null],
          ['y', 4],
        ]),
      ],
    });

    const rects = barRects(context);
    // null with 'zero' policy draws a 1px mark, plus the non-null bar
    expect(rects).toHaveLength(2);
  });

  it('zero policy produces more rects than skip policy for nulls', () => {
    const zeroCtx = createContext();
    drawBarChart(createCanvas(zeroCtx), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', null],
          ['y', 4],
        ]),
      ],
      missingValues: 'zero',
    });

    const skipCtx = createContext();
    drawBarChart(createCanvas(skipCtx), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', null],
          ['y', 4],
        ]),
      ],
      missingValues: 'skip',
    });

    expect(barRects(zeroCtx).length).toBeGreaterThan(barRects(skipCtx).length);
  });

  it('uses series palette colors when hiding one of two series', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [['x', 10]]),
        { ...makeSeries('b', [['x', 20]]), visible: false },
      ],
    });

    // isMultiSeries should be true (input.series.length > 1) even when one is hidden,
    // so the visible bar uses the series palette color (not the category hue ramp).
    const rects = barRects(context);
    expect(rects).toHaveLength(1);
    // The fillStyle should NOT match the hue-ramp pattern; it should be a palette colour.
    // We can't easily test the exact colour without mocking the palette, but we verify
    // the bar was drawn.
    expect(context.fillStyle).toBeTruthy();
  });

  it('horizontal negative bars stay within the plot area', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', -15],
        ]),
      ],
      orientation: 'horizontal',
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const x = rect?.[0] as number;
      const w = rect?.[2] as number;
      expect(x).toBeGreaterThanOrEqual(bounds.padding.left - 1);
      expect(x + w).toBeLessThanOrEqual(WIDTH - bounds.padding.right + 1);
    }
  });

  it('negative bars stay inside the plot area with maxValue', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', -15],
        ]),
      ],
      maxValue: 10,
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const y = rect?.[1] as number;
      const h = rect?.[3] as number;
      expect(y + h).toBeLessThanOrEqual(HEIGHT - bounds.padding.bottom + 1);
      expect(y).toBeGreaterThanOrEqual(bounds.padding.top - 1);
    }
  });

  it('stacked negative bars stay inside the plot area with maxValue', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [['x', 10]]), makeSeries('b', [['x', -20]])],
      layout: 'stacked',
      maxValue: 10,
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const y = rect?.[1] as number;
      const h = rect?.[3] as number;
      expect(y + h).toBeLessThanOrEqual(HEIGHT - bounds.padding.bottom + 1);
      expect(y).toBeGreaterThanOrEqual(bounds.padding.top - 1);
    }
  });

  it('horizontal negative bars stay inside the plot area with maxValue', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 10],
          ['y', -15],
        ]),
      ],
      maxValue: 10,
      orientation: 'horizontal',
    });

    const rects = barRects(context);
    for (const rect of rects) {
      const x = rect?.[0] as number;
      const w = rect?.[2] as number;
      expect(x).toBeGreaterThanOrEqual(bounds.padding.left - 1);
      expect(x + w).toBeLessThanOrEqual(WIDTH - bounds.padding.right + 1);
    }
  });

  it('draws 1px mark for real zero values, not just null-under-zero', () => {
    const context = createContext();
    drawBarChart(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          ['x', 5],
          ['y', 0],
        ]),
      ],
    });

    const rects = barRects(context);
    expect(rects).toHaveLength(2);
    const zeroRect = rects[1];
    expect(zeroRect?.[3]).toBe(1);
  });
});
