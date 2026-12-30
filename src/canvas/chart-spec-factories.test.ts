// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  createBarChartSpec,
  createHeatmapSpec,
  createScatterPlotSpec,
  renderChartSpec,
} from './chart-spec-factories.ts';
import {
  createBarChartRenderer,
  createChartRendererMap,
  createHeatmapRenderer,
  createScatterPlotRenderer,
} from './chart-renderer-factories.ts';
import { GRAYSCALE_HEATMAP_RAMP } from './heatmap-ramp.ts';

type RecordedCall = { op: string; args: number[] };

function createCanvas() {
  const calls: RecordedCall[] = [];
  const record =
    (op: string) =>
    (...args: number[]) => {
      calls.push({ op, args });
    };

  const context = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    imageSmoothingEnabled: true,
    setTransform: vi.fn(),
    clearRect: record('clearRect'),
    fillRect: record('fillRect'),
    strokeRect: record('strokeRect'),
    beginPath: record('beginPath'),
    moveTo: record('moveTo'),
    lineTo: record('lineTo'),
    stroke: record('stroke'),
    createImageData: vi.fn((width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    })),
    putImageData: vi.fn(),
  };

  const canvas = {
    width: 0,
    height: 0,
    style: {} as CSSStyleDeclaration,
    getContext: () => context,
  } as unknown as HTMLCanvasElement;

  return { canvas, calls, context };
}

const barInput = {
  width: 200,
  height: 100,
  bars: [1, 4, 2],
};

const scatterInput = {
  width: 200,
  height: 100,
  points: [
    { x: 0.1, y: 0.2 },
    { x: 0.8, y: 0.9 },
  ],
};

const heatmapInput = {
  width: 20,
  height: 20,
  values: [0, 1, 1, 0],
  columns: 2,
  rows: 2,
  scale: 1,
  ramp: GRAYSCALE_HEATMAP_RAMP,
};

describe('createBarChartSpec', () => {
  it('tags the spec as a bar chart', () => {
    expect(createBarChartSpec(barInput)).toEqual({
      kind: 'bar',
      input: barInput,
    });
  });
});

describe('createScatterPlotSpec', () => {
  it('tags the spec as a scatter plot', () => {
    expect(createScatterPlotSpec(scatterInput)).toEqual({
      kind: 'scatter',
      input: scatterInput,
    });
  });
});

describe('createHeatmapSpec', () => {
  it('tags the spec as a heatmap', () => {
    expect(createHeatmapSpec(heatmapInput)).toEqual({
      kind: 'heatmap',
      input: heatmapInput,
    });
  });
});

describe('renderChartSpec', () => {
  it('paints a heatmap grid centered in the frame', () => {
    const { canvas, context } = createCanvas();

    renderChartSpec(canvas, createHeatmapSpec(heatmapInput));

    expect(context.createImageData).toHaveBeenCalledWith(2, 2);
    expect(context.putImageData).toHaveBeenCalledWith(expect.anything(), 9, 9);
  });

  it('draws one filled rect per bar', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(canvas, createBarChartSpec(barInput));

    // One background fill plus one rect per bar.
    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(4);
  });

  it('draws one filled rect per scatter point', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(canvas, createScatterPlotSpec(scatterInput));

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(3);
  });

  it('compresses a bar series wider than the canvas', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(
      canvas,
      createBarChartSpec({
        width: 10,
        height: 50,
        bars: Array.from({ length: 500 }, () => 1),
      })
    );

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(11);
  });

  it('draws a horizontal marker line when requested', () => {
    const { canvas, calls } = createCanvas();
    const withoutMarker = createCanvas();

    renderChartSpec(withoutMarker.canvas, createBarChartSpec(barInput));
    renderChartSpec(
      canvas,
      createBarChartSpec({ ...barInput, horizontalMarkerValue: 2 })
    );

    expect(calls.filter((call) => call.op === 'stroke').length).toBe(
      withoutMarker.calls.filter((call) => call.op === 'stroke').length + 1
    );
  });

  it('draws a vertical marker line when requested', () => {
    const { canvas, calls } = createCanvas();
    const withoutMarker = createCanvas();

    renderChartSpec(withoutMarker.canvas, createBarChartSpec(barInput));
    renderChartSpec(
      canvas,
      createBarChartSpec({ ...barInput, verticalMarkerRatio: 0.5 })
    );

    expect(calls.filter((call) => call.op === 'stroke').length).toBe(
      withoutMarker.calls.filter((call) => call.op === 'stroke').length + 1
    );
  });

  it('clamps the vertical marker ratio into the plot area', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(
      canvas,
      createBarChartSpec({ ...barInput, verticalMarkerRatio: 5 })
    );

    const xs = calls
      .filter((call) => call.op === 'moveTo')
      .map((call) => call.args[0] ?? 0);

    expect(Math.max(...xs)).toBeLessThanOrEqual(barInput.width);
  });

  it('honors a maxValue axis override', () => {
    const pinned = createCanvas();
    const unpinned = createCanvas();

    renderChartSpec(
      pinned.canvas,
      createBarChartSpec({ ...barInput, bars: [0.5], maxValue: 1 })
    );
    renderChartSpec(
      unpinned.canvas,
      createBarChartSpec({ ...barInput, bars: [0.5] })
    );

    const heightOf = (calls: RecordedCall[]) =>
      calls.filter((call) => call.op === 'fillRect')[1]?.args[3] ?? 0;

    expect(heightOf(pinned.calls)).toBeLessThan(heightOf(unpinned.calls));
  });

  it('handles an all-zero series without dividing by zero', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(
      canvas,
      createBarChartSpec({ ...barInput, bars: [0, 0, 0] })
    );

    const heights = calls
      .filter((call) => call.op === 'fillRect')
      .slice(1)
      .map((call) => call.args[3] ?? Number.NaN);

    expect(heights).toEqual([1, 1, 1]);
  });

  it('handles an empty series', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(canvas, createBarChartSpec({ ...barInput, bars: [] }));

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(1);
  });

  it('handles an empty point cloud', () => {
    const { canvas, calls } = createCanvas();

    renderChartSpec(
      canvas,
      createScatterPlotSpec({ ...scatterInput, points: [] })
    );

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(1);
  });

  it('is a no-op without a 2D context', () => {
    const canvas = {
      width: 0,
      height: 0,
      style: {} as CSSStyleDeclaration,
      getContext: () => null,
    } as unknown as HTMLCanvasElement;

    expect(() => {
      renderChartSpec(canvas, createBarChartSpec(barInput));
    }).not.toThrow();
  });
});

describe('createBarChartRenderer', () => {
  it('binds input into a renderer', () => {
    const { canvas, calls } = createCanvas();

    createBarChartRenderer(barInput)(canvas);

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(4);
  });
});

describe('createScatterPlotRenderer', () => {
  it('binds input into a renderer', () => {
    const { canvas, calls } = createCanvas();

    createScatterPlotRenderer(scatterInput)(canvas);

    expect(calls.filter((call) => call.op === 'fillRect')).toHaveLength(3);
  });
});

describe('createHeatmapRenderer', () => {
  it('binds input into a renderer', () => {
    const { canvas, context } = createCanvas();

    createHeatmapRenderer(heatmapInput)(canvas);

    expect(context.putImageData).toHaveBeenCalledTimes(1);
  });
});

describe('createChartRendererMap', () => {
  it('builds one renderer per id and dispatches by kind', () => {
    const renderers = createChartRendererMap({
      bars: createBarChartSpec(barInput),
      dots: createScatterPlotSpec(scatterInput),
      grid: createHeatmapSpec(heatmapInput),
    });

    expect(Object.keys(renderers)).toEqual(['bars', 'dots', 'grid']);

    const bars = createCanvas();
    const dots = createCanvas();
    const grid = createCanvas();

    renderers.bars(bars.canvas);
    renderers.dots(dots.canvas);
    renderers.grid(grid.canvas);

    expect(bars.calls.filter((call) => call.op === 'fillRect')).toHaveLength(4);
    expect(dots.calls.filter((call) => call.op === 'fillRect')).toHaveLength(3);
    expect(grid.context.putImageData).toHaveBeenCalledTimes(1);
  });

  it('handles an empty spec map', () => {
    expect(Object.keys(createChartRendererMap({}))).toEqual([]);
  });
});
