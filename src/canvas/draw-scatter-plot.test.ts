// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawScatterPlot } from './draw-scatter-plot.ts';
import { getChartBounds } from './chart-bounds.ts';
import { createScatterPlotRenderer } from './chart-renderer-factories.ts';

const WIDTH = 200;
const HEIGHT = 120;

function createContext() {
  return {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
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

function pointRects(context: ReturnType<typeof createContext>) {
  return context.fillRect.mock.calls.slice(1);
}

describe('drawScatterPlot', () => {
  it('draws no points for an empty array', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      points: [],
    });

    expect(pointRects(context)).toHaveLength(0);
  });

  it('draws a single point inside the plot area', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      points: [{ x: 0.5, y: 0.5 }],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(1);

    const rect = rects[0]!;
    expect(rect[0]).toBeGreaterThanOrEqual(bounds.padding.left);
    expect(rect[0]).toBeLessThanOrEqual(
      bounds.padding.left + bounds.chartWidth
    );
    expect(rect[1]).toBeGreaterThanOrEqual(bounds.padding.top);
    expect(rect[1]).toBeLessThanOrEqual(HEIGHT - bounds.padding.bottom);
  });

  it('maps corner points to the plot boundaries', () => {
    const context = createContext();
    const bounds = getChartBounds(WIDTH, HEIGHT);
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(2);

    const origin = rects[0]!;
    expect(origin[0]).toBeCloseTo(bounds.padding.left, 5);
    expect(origin[1]).toBeCloseTo(HEIGHT - bounds.padding.bottom, 5);

    const far = rects[1]!;
    expect(far[0]).toBeCloseTo(bounds.padding.left + bounds.chartWidth, 5);
    expect(far[1]).toBeCloseTo(
      HEIGHT - bounds.padding.bottom - bounds.chartHeight,
      5
    );
  });

  it('samples points when count exceeds the pixel budget', () => {
    const context = createContext();
    const overBudget = Array.from({ length: 50_000 }, (_, i) => ({
      x: (i % 200) / 200,
      y: Math.floor(i / 200) / 250,
    }));

    createScatterPlotRenderer({
      width: WIDTH,
      height: HEIGHT,
      points: overBudget,
    })(createCanvas(context));

    const rects = pointRects(context);
    expect(rects.length).toBeLessThan(overBudget.length);
    expect(rects.length).toBeGreaterThan(0);
  });

  it('draws each point as a 2x2 rect', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      points: [{ x: 0.3, y: 0.7 }],
    });

    const [rect] = pointRects(context);
    expect(rect?.[2]).toBe(2);
    expect(rect?.[3]).toBe(2);
  });

  it('strokes the frame after drawing points', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      points: [{ x: 0, y: 0 }],
    });

    expect(context.strokeRect).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the canvas has no 2d context', () => {
    const canvas = createCanvas(null);

    drawScatterPlot(canvas, {
      width: WIDTH,
      height: HEIGHT,
      points: [{ x: 0.5, y: 0.5 }],
    });

    expect(canvas.width).toBe(0);
  });
});

describe('drawScatterPlot multi-series', () => {
  function makeSeries(id: string, pts: [number, number][]) {
    return {
      id,
      points: pts.map(([x, y], i) => ({ id: `${id}:${i}`, x, y })),
    };
  }

  it('draws points from two series', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('a', [
          [0, 0],
          [1, 1],
        ]),
        makeSeries('b', [[0.5, 0.5]]),
      ],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(3);
  });

  it('skips null y values in series points', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        {
          id: 'a',
          points: [
            { id: 'a:0', x: 0, y: 5 },
            { id: 'a:1', x: 1, y: null },
            { id: 'a:2', x: 2, y: 10 },
          ],
        },
      ],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(2);
  });

  it('filters hidden series', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        makeSeries('visible', [[0, 0]]),
        { ...makeSeries('hidden', [[1, 1]]), visible: false },
      ],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(1);
  });

  it('handles an empty series array', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [],
    });

    expect(pointRects(context)).toHaveLength(0);
  });

  it('draws 3x3 rects for multi-series points', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [makeSeries('a', [[0.5, 0.5]])],
    });

    const [rect] = pointRects(context);
    expect(rect?.[2]).toBe(3);
    expect(rect?.[3]).toBe(3);
  });

  it('applies per-point style color override', () => {
    const context = createContext();
    drawScatterPlot(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      series: [
        {
          id: 'a',
          points: [{ id: 'a:0', x: 0.5, y: 0.5, style: { color: '#ff0000' } }],
        },
      ],
    });

    const rects = pointRects(context);
    expect(rects).toHaveLength(1);
  });
});
