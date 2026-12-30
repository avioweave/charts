// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawLineChart } from './draw-line-chart.ts';
import type { XYChartSeries } from '../series/chart-series-types.ts';

function createContext() {
  return {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
    strokeRect: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineJoin: '',
    lineCap: '',
    globalAlpha: 1,
  };
}

type Context = ReturnType<typeof createContext>;

function createCanvas(context: Context | null) {
  return {
    getContext: vi.fn(() => context),
    closest: vi.fn(() => null),
    style: {} as CSSStyleDeclaration,
    width: 0,
    height: 0,
  } as unknown as HTMLCanvasElement;
}

function xy(id: string, points: [number, number | null][]): XYChartSeries {
  return {
    id,
    points: points.map(([x, y], i) => ({ id: `${id}:${i}`, x, y })),
  };
}

const SIZE = { width: 200, height: 120 };

describe('drawLineChart', () => {
  it('returns null without a 2d context', () => {
    const canvas = createCanvas(null);
    expect(drawLineChart(canvas, { ...SIZE, series: [] })).toBeNull();
  });

  it('returns empty geometry and draws the grid for empty data', () => {
    const context = createContext();
    const result = drawLineChart(createCanvas(context), {
      ...SIZE,
      series: [],
    });

    expect(result).toEqual({ segments: [], areas: [], markers: [] });
    // 5 horizontal grid lines. Empty data returns before the frame is drawn.
    expect(context.stroke).toHaveBeenCalledTimes(5);
    expect(context.strokeRect).not.toHaveBeenCalled();
  });

  it('draws no frame stroke and uses sparkline padding in sparkline mode', () => {
    const context = createContext();
    drawLineChart(createCanvas(context), {
      ...SIZE,
      sparkline: true,
      series: [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
      ],
    });

    expect(context.strokeRect).not.toHaveBeenCalled();
  });

  it('sets globalAlpha to 0.2 for area fills and resets it to 1', () => {
    const context = createContext();
    const alphaAtFill: number[] = [];
    context.fill.mockImplementation(() => {
      alphaAtFill.push(context.globalAlpha);
    });

    drawLineChart(createCanvas(context), {
      ...SIZE,
      area: true,
      series: [
        xy('a', [
          [0, 5],
          [10, 5],
        ]),
      ],
    });

    expect(alphaAtFill).toEqual([0.2]);
    expect(context.globalAlpha).toBe(1);
  });

  it('keeps the area baseline within the plot area when data does not span zero', () => {
    const context = createContext();
    const geometry = drawLineChart(createCanvas(context), {
      ...SIZE,
      area: true,
      baseline: 0,
      series: [
        xy('a', [
          [0, 150],
          [10, 160],
        ]),
      ],
    });

    const polygon = geometry!.areas[0]!;
    for (const point of polygon.lower) {
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(SIZE.height);
    }
  });

  it('skips hidden series in the domain sweep and drawing', () => {
    const context = createContext();
    const geometry = drawLineChart(createCanvas(context), {
      ...SIZE,
      markers: true,
      series: [
        {
          ...xy('a', [
            [0, 0],
            [10, 10],
          ]),
          visible: false,
        },
        xy('b', [
          [0, 5],
          [10, 5],
        ]),
      ],
    });

    expect(geometry!.segments).toHaveLength(1);
    expect(geometry!.segments[0]!.seriesId).toBe('b');
    expect(geometry!.markers.every((marker) => marker.seriesId === 'b')).toBe(
      true
    );
  });

  it('draws areas, then strokes, then markers in that order', () => {
    const context = createContext();
    const order: string[] = [];
    context.fill.mockImplementation(() => order.push('fill'));
    context.stroke.mockImplementation(() => order.push('stroke'));
    context.arc.mockImplementation(() => order.push('arc'));

    drawLineChart(createCanvas(context), {
      ...SIZE,
      area: true,
      markers: true,
      series: [
        xy('a', [
          [0, 5],
          [10, 5],
        ]),
      ],
    });

    const fillIndex = order.indexOf('fill');
    // The last stroke before markers begin is the line stroke; grid strokes
    // happen before geometry drawing, so look at the tail of the sequence.
    const lastStrokeIndex = order.lastIndexOf('stroke');
    const firstArcIndex = order.indexOf('arc');

    expect(fillIndex).toBeLessThan(lastStrokeIndex);
    expect(lastStrokeIndex).toBeLessThan(firstArcIndex);
  });
});
