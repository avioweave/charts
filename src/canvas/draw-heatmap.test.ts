// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawHeatmap } from './draw-heatmap.ts';
import { GRAYSCALE_HEATMAP_RAMP } from './heatmap-ramp.ts';
import { sampleHeatmapGrid } from './sample-heatmap-grid.ts';

function createContext() {
  return {
    clearRect: vi.fn(),
    createImageData: vi.fn((width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    })),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    putImageData: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: '',
    imageSmoothingEnabled: true,
  };
}

type Context = ReturnType<typeof createContext>;

function createCanvas(context: Context | null, sourceContext?: Context) {
  const source = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => sourceContext ?? null),
  };

  return {
    canvas: {
      getContext: vi.fn(() => context),
      closest: vi.fn(() => null),
      ownerDocument: { createElement: vi.fn(() => source) },
      style: {} as CSSStyleDeclaration,
      width: 0,
      height: 0,
    } as unknown as HTMLCanvasElement,
    source,
  };
}

// Column 0 black, column 1 white, two rows.
const VALUES = sampleHeatmapGrid((column) => column, 2, 2);

describe('drawHeatmap', () => {
  it('writes the ramped grid into the image data', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 2,
      height: 2,
      values: VALUES,
      columns: 2,
      rows: 2,
      scale: 1,
      ramp: GRAYSCALE_HEATMAP_RAMP,
    });

    expect(context.createImageData).toHaveBeenCalledWith(2, 2);
    const image = context.putImageData.mock.calls[0]?.[0] as {
      data: Uint8ClampedArray;
    };
    expect(Array.from(image.data)).toEqual([
      0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255,
    ]);
  });

  it('centers the grid when the frame is larger', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 10,
      height: 8,
      values: VALUES,
      columns: 2,
      rows: 2,
      scale: 1,
    });

    const call = context.putImageData.mock.calls[0];
    expect(call?.[1]).toBe(4);
    expect(call?.[2]).toBe(3);
  });

  it('fills the background before painting', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 10,
      height: 10,
      values: VALUES,
      columns: 2,
      rows: 2,
      scale: 1,
    });

    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 10, 10);
  });

  it('turns off smoothing so scaled cells stay square', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 4,
      height: 4,
      values: VALUES,
      columns: 2,
      rows: 2,
      scale: 1,
    });

    expect(context.imageSmoothingEnabled).toBe(false);
  });

  it('blits through an offscreen canvas when scaling up', () => {
    const context = createContext();
    const sourceContext = createContext();
    const { canvas, source } = createCanvas(context, sourceContext);

    drawHeatmap(canvas, {
      width: 24,
      height: 24,
      values: VALUES,
      columns: 2,
      rows: 2,
    });

    expect(source.width).toBe(2);
    expect(source.height).toBe(2);
    expect(sourceContext.putImageData).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0
    );
    // 12x scale fills the frame exactly, so the destination starts at 0,0.
    expect(context.drawImage).toHaveBeenCalledWith(source, 0, 0, 24, 24);
    expect(context.putImageData).not.toHaveBeenCalled();
  });

  it('falls back to an unscaled blit when no offscreen context exists', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 24,
      height: 24,
      values: VALUES,
      columns: 2,
      rows: 2,
    });

    expect(context.drawImage).not.toHaveBeenCalled();
    expect(context.putImageData).toHaveBeenCalledTimes(1);
  });

  it('draws nothing beyond the background for an empty grid', () => {
    const context = createContext();
    const { canvas } = createCanvas(context);

    drawHeatmap(canvas, {
      width: 10,
      height: 10,
      values: [],
      columns: 0,
      rows: 0,
    });

    expect(context.createImageData).not.toHaveBeenCalled();
    expect(context.putImageData).not.toHaveBeenCalled();
  });

  it('does nothing when the canvas has no 2d context', () => {
    const { canvas } = createCanvas(null);

    drawHeatmap(canvas, {
      width: 10,
      height: 10,
      values: VALUES,
      columns: 2,
      rows: 2,
    });

    expect(canvas.width).toBe(0);
  });
});
