// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { CHART_SERIES_PALETTE } from './chart-series-colors.ts';
import { drawPieChart } from './draw-pie-chart.ts';

function createContext() {
  return {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    moveTo: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: '',
    textBaseline: '',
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

const SIZE = { width: 200, height: 200 };

describe('drawPieChart', () => {
  it('does nothing without a 2d context', () => {
    const canvas = createCanvas(null);
    expect(() =>
      drawPieChart(canvas, { ...SIZE, layers: [{ values: [1] }] })
    ).not.toThrow();
  });

  it('fills a wedge per slice using the cycling palette', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1, 1] }],
    });

    expect(context.fill).toHaveBeenCalledTimes(3);
    // Solid pie: one moveTo to the center plus one arc per wedge.
    expect(context.moveTo).toHaveBeenCalledTimes(3);
    expect(context.arc).toHaveBeenCalledTimes(3);
  });

  it('draws two arcs per slice when the center is hollow', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1] }],
      innerRadiusRatio: 0.5,
    });

    expect(context.moveTo).not.toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalledTimes(4);
  });

  it('skips zero-width slices', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [0, 5, 0] }],
    });

    expect(context.fill).toHaveBeenCalledTimes(1);
  });

  it('draws nothing for an all-zero series', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [0, 0] }],
    });

    expect(context.fill).not.toHaveBeenCalled();
  });

  it('draws each layer as its own band', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1] }, { values: [1, 1, 1, 1] }],
    });

    expect(context.fill).toHaveBeenCalledTimes(6);
  });

  it('labels slices at the band mid-point', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1], labels: ['left', 'right'] }],
    });

    const labels = context.fillText.mock.calls.map(
      (call: unknown[]) => call[0]
    );
    expect(labels).toEqual(['left', 'right']);
  });

  it('draws a swatch and label per legend entry', () => {
    const context = createContext();
    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1], labels: ['a', 'b'] }],
      legend: true,
    });

    // Background fill, then one swatch per entry.
    expect(context.fillRect).toHaveBeenCalledTimes(3);
    // Two slice labels plus two legend labels.
    expect(context.fillText).toHaveBeenCalledTimes(4);
  });

  it('prefers explicit layer colors over the palette', () => {
    const context = createContext();
    const seen: string[] = [];
    context.fill.mockImplementation(() => {
      seen.push(context.fillStyle);
    });

    drawPieChart(createCanvas(context), {
      ...SIZE,
      layers: [{ values: [1, 1], colors: ['#abcdef'] }],
    });

    expect(seen).toEqual(['#abcdef', CHART_SERIES_PALETTE[1]]);
  });
});
