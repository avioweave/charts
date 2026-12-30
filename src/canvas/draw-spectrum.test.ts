// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawSpectrum } from './draw-spectrum.ts';

const WIDTH = 300;
const HEIGHT = 200;

function createContext() {
  return {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillStyle: '' as string | CanvasGradient,
    strokeStyle: '' as string | CanvasGradient,
    lineWidth: 0,
    font: '',
    textAlign: '' as CanvasTextAlign,
    textBaseline: '' as CanvasTextBaseline,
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

/** Background fill is the first fillRect call. */
function barRects(context: ReturnType<typeof createContext>) {
  return context.fillRect.mock.calls.slice(1);
}

const SAMPLE_BANDS = [
  { name: 'bass', value: 0.6, peak: 0.8 },
  { name: 'mid', value: 0.4, peak: 0.5 },
  { name: 'treble', value: 0.2, peak: 0.3 },
];

describe('drawSpectrum', () => {
  it('draws bars for each band in bars mode', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
    });

    expect(barRects(context)).toHaveLength(3);
  });

  it('renders without throwing in curve mode', () => {
    const context = createContext();
    expect(() =>
      drawSpectrum(createCanvas(context), {
        width: WIDTH,
        height: HEIGHT,
        bands: SAMPLE_BANDS,
        mode: 'curve',
      })
    ).not.toThrow();
    expect(context.stroke).toHaveBeenCalled();
  });

  it('renders without throwing in mirror mode', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
      mode: 'mirror',
    });

    // Mirror draws two rects per band (upper + lower).
    expect(barRects(context)).toHaveLength(6);
  });

  it('draws peak markers when peakHold is true', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
      peakHold: true,
    });

    // 3 bar rects + 3 peak rects.
    expect(barRects(context)).toHaveLength(6);
  });

  it('draws labels when requested', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
      labels: true,
    });

    expect(context.fillText).toHaveBeenCalledTimes(3);
  });

  it('handles empty bands without throwing', () => {
    const context = createContext();
    expect(() =>
      drawSpectrum(createCanvas(context), {
        width: WIDTH,
        height: HEIGHT,
        bands: [],
      })
    ).not.toThrow();
    expect(barRects(context)).toHaveLength(0);
  });

  it('uses quadratic Bézier curves in curve mode', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
      mode: 'curve',
    });

    expect(context.quadraticCurveTo).toHaveBeenCalled();
  });

  it('draws dB scale labels using custom minDb/maxDb', () => {
    const context = createContext();
    drawSpectrum(createCanvas(context), {
      width: WIDTH,
      height: HEIGHT,
      bands: SAMPLE_BANDS,
      dbScale: true,
      minDb: -60,
      maxDb: 0,
    });

    const labels = context.fillText.mock.calls.map(
      (call: unknown[]) => call[0] as string
    );
    expect(labels).toContain('-60');
    expect(labels).toContain('0');
    expect(labels).not.toContain('-90');
  });

  it('does nothing when the canvas has no 2d context', () => {
    const canvas = createCanvas(null);
    drawSpectrum(canvas, { width: WIDTH, height: HEIGHT, bands: SAMPLE_BANDS });
    expect(canvas.width).toBe(0);
  });
});
