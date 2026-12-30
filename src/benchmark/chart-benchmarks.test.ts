// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { runBenchmark } from './benchmark-runner.ts';
import type { BenchmarkResult } from './benchmark-types.ts';
import { drawBarChart } from '../canvas/draw-bar-chart.ts';
import { drawScatterPlot } from '../canvas/draw-scatter-plot.ts';
import { drawLineChart } from '../canvas/draw-line-chart.ts';
import { drawHeatmap } from '../canvas/draw-heatmap.ts';
import { drawPieChart } from '../canvas/draw-pie-chart.ts';
import { hitTestChart } from '../interaction/hit-test-chart.ts';
import type { ChartHitTarget } from '../interaction/interaction-types.ts';
import { createAnimationScheduler } from '../transition/create-animation-scheduler.ts';

// ---------------------------------------------------------------------------
// Mock 2D context — computes geometry but renders nothing.
// ---------------------------------------------------------------------------

function createMockContext() {
  return {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    createImageData: vi.fn((w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    })),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    drawImage: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    putImageData: vi.fn(),
    quadraticCurveTo: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
    strokeRect: vi.fn(),
    fillStyle: '',
    font: '',
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    lineCap: '' as CanvasLineCap,
    lineJoin: '' as CanvasLineJoin,
    lineWidth: 0,
    strokeStyle: '',
    textAlign: '' as CanvasTextAlign,
    textBaseline: '' as CanvasTextBaseline,
  };
}

function createMockCanvas(context: ReturnType<typeof createMockContext>) {
  const source = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context),
  };

  return {
    getContext: vi.fn(() => context),
    closest: vi.fn(() => null),
    ownerDocument: { createElement: vi.fn(() => source) },
    style: {} as CSSStyleDeclaration,
    width: 0,
    height: 0,
  } as unknown as HTMLCanvasElement;
}

// ---------------------------------------------------------------------------
// Data generators
// ---------------------------------------------------------------------------

function generateBars(count: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.sin(i * 0.1) * 50 + 50);
}

function generatePoints(count: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => ({
    x: i / count,
    y: Math.sin(i * 0.05) * 0.5 + 0.5,
  }));
}

function generateHeatmapValues(columns: number, rows: number): number[] {
  return Array.from({ length: columns * rows }, (_, i) => (i % 256) / 255);
}

function generatePieValues(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i + 1);
}

function generateHitTargets(count: number): ChartHitTarget[] {
  return Array.from({ length: count }, (_, i) => ({
    seriesId: 's0',
    seriesIndex: 0,
    pointIndex: i,
    pointId: `p${i}`,
    shape: 'point' as const,
    x: (i / count) * 800,
    y: Math.sin(i * 0.1) * 300 + 300,
    radius: 8,
    value: i,
  }));
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

const results: BenchmarkResult[] = [];

function bench(result: BenchmarkResult) {
  results.push(result);
  expect(result.iterations).toBeGreaterThanOrEqual(1);
}

// ---------------------------------------------------------------------------
// Benchmark suites
// ---------------------------------------------------------------------------

const WIDTH = 800;
const HEIGHT = 600;
const ITERATIONS = 20;
const WARMUP = 3;
const OPTS = { iterations: ITERATIONS, warmup: WARMUP };
const TOTAL_CALLS = WARMUP + ITERATIONS;

/**
 * Waived from the repo-wide `testTimeout` (see `vitest.config.ts`).
 *
 * These are scale probes: each one renders up to 10,000 marks, several times
 * over, and reports how long that took. Their duration *is* the measurement,
 * so a cap sized for ordinary tests is a cap on the thing being measured.
 * Locally the slowest is 340ms; pinned to two cores it is 577ms, and on a CI
 * runner it went past the 1000ms repo cap - which is the cap doing its job on
 * a test that should not be under it, rather than a regression.
 *
 * 10s is a hang guard, not a budget. The budget for these lives in the
 * benchmark report itself.
 */
describe('chart benchmarks', { timeout: 10_000 }, () => {
  describe('bar chart', () => {
    for (const size of [10, 100, 1000, 10_000]) {
      it(`renders ${size} bars`, () => {
        const context = createMockContext();
        const canvas = createMockCanvas(context);
        const bars = generateBars(size);

        bench(
          runBenchmark(
            `bar-${size}`,
            () => ({ canvas, bars }),
            ({ canvas, bars }) => {
              drawBarChart(canvas, { width: WIDTH, height: HEIGHT, bars });
            },
            OPTS
          )
        );

        // background fillRect + one fillRect per bar, times total calls
        expect(context.fillRect).toHaveBeenCalledTimes(
          (size + 1) * TOTAL_CALLS
        );
      });
    }
  });

  describe('scatter plot', () => {
    for (const size of [100, 1000, 10_000]) {
      it(`renders ${size} points`, () => {
        const context = createMockContext();
        const canvas = createMockCanvas(context);
        const points = generatePoints(size);

        bench(
          runBenchmark(
            `scatter-${size}`,
            () => ({ canvas, points }),
            ({ canvas, points }) => {
              drawScatterPlot(canvas, {
                width: WIDTH,
                height: HEIGHT,
                points,
              });
            },
            OPTS
          )
        );

        // background fillRect + one fillRect per point, times total calls
        expect(context.fillRect).toHaveBeenCalledTimes(
          (size + 1) * TOTAL_CALLS
        );
      });
    }
  });

  describe('line chart', () => {
    for (const size of [100, 1000, 5000]) {
      it(`renders ${size} points`, () => {
        const context = createMockContext();
        const canvas = createMockCanvas(context);
        const points = generatePoints(size);

        bench(
          runBenchmark(
            `line-${size}`,
            () => ({ canvas, points }),
            ({ canvas, points }) => {
              drawLineChart(canvas, {
                width: WIDTH,
                height: HEIGHT,
                series: [
                  {
                    id: 'bench',
                    points: points.map((p, i) => ({
                      id: `p${i}`,
                      x: p.x,
                      y: p.y,
                    })),
                  },
                ],
              });
            },
            OPTS
          )
        );

        // lineTo is called for each point after the first in the series
        expect(context.lineTo).toHaveBeenCalled();
        const lineToCount = context.lineTo.mock.calls.length;
        expect(lineToCount).toBeGreaterThanOrEqual((size - 1) * TOTAL_CALLS);
      });
    }
  });

  describe('heatmap', () => {
    for (const [cols, rows] of [
      [10, 10],
      [100, 100],
      [500, 500],
    ] as const) {
      it(`renders ${cols}x${rows} grid`, () => {
        const context = createMockContext();
        const canvas = createMockCanvas(context);
        const values = generateHeatmapValues(cols, rows);

        bench(
          runBenchmark(
            `heatmap-${cols}x${rows}`,
            () => ({ canvas, values }),
            ({ canvas, values }) => {
              drawHeatmap(canvas, {
                width: WIDTH,
                height: HEIGHT,
                values,
                columns: cols,
                rows,
              });
            },
            OPTS
          )
        );

        // createImageData called once per render
        expect(context.createImageData).toHaveBeenCalledTimes(TOTAL_CALLS);
      });
    }
  });

  describe('pie chart', () => {
    for (const size of [5, 50, 200]) {
      it(`renders ${size} slices`, () => {
        const context = createMockContext();
        const canvas = createMockCanvas(context);
        const values = generatePieValues(size);

        bench(
          runBenchmark(
            `pie-${size}`,
            () => ({ canvas, values }),
            ({ canvas, values }) => {
              drawPieChart(canvas, {
                width: WIDTH,
                height: HEIGHT,
                layers: [{ values }],
              });
            },
            OPTS
          )
        );

        // One fill per slice, times total calls
        expect(context.fill).toHaveBeenCalledTimes(size * TOTAL_CALLS);
      });
    }
  });

  describe('hit testing', () => {
    for (const size of [100, 1000]) {
      it(`tests ${size} targets`, () => {
        bench(
          runBenchmark(
            `hit-test-${size}`,
            () => generateHitTargets(size),
            (targets) => {
              hitTestChart(targets, { x: 400, y: 300 });
            },
            OPTS
          )
        );
      });
    }
  });

  describe('transition scheduling', () => {
    it('measures frame dispatch overhead', () => {
      bench(
        runBenchmark(
          'transition-frame-dispatch',
          () => {
            const callbacks: ((now: number) => void)[] = [];
            const host = {
              requestFrame: (cb: (now: number) => void) => {
                callbacks.push(cb);
                return callbacks.length;
              },
              cancelFrame: () => undefined,
            };
            return { host, callbacks };
          },
          ({ host, callbacks }) => {
            callbacks.length = 0;
            let frameCount = 0;
            const scheduler = createAnimationScheduler({
              host,
              onFrame: () => {
                frameCount += 1;
                return frameCount < 10;
              },
            });
            scheduler.start();
            // Pump 10 frames.
            while (callbacks.length > 0) {
              const cb = callbacks.shift()!;
              cb(frameCount * 16);
            }
            scheduler.dispose();
          },
          OPTS
        )
      );
    });
  });

  it('prints benchmark summary', () => {
    console.table(
      results.map((r) => ({
        name: r.name,
        iterations: r.iterations,
        'min (ms)': r.min.toFixed(3),
        'median (ms)': r.median.toFixed(3),
        'p95 (ms)': r.p95.toFixed(3),
        'max (ms)': r.max.toFixed(3),
        'ops/s': r.opsPerSecond.toFixed(0),
      }))
    );
  });
});
