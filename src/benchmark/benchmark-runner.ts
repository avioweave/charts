import type { BenchmarkOptions, BenchmarkResult } from './benchmark-types.ts';

const DEFAULT_ITERATIONS = 100;
const DEFAULT_WARMUP = 5;

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower]!;
  const fraction = index - lower;
  return sorted[lower]! * (1 - fraction) + sorted[upper]! * fraction;
}

/**
 * Run a benchmark and collect timing statistics.
 *
 * `setup` is called once before all iterations to produce shared state.
 * `work` is called once per iteration with that state. Only the `work`
 * call is timed.
 *
 * Uses `performance.now()` for sub-millisecond resolution.
 */
export function runBenchmark<T>(
  name: string,
  setup: () => T,
  work: (state: T) => void,
  options: BenchmarkOptions = {}
): BenchmarkResult {
  const iterations = options.iterations ?? DEFAULT_ITERATIONS;
  const warmup = options.warmup ?? DEFAULT_WARMUP;

  if (iterations < 1) {
    throw new Error('iterations must be at least 1');
  }

  const state = setup();

  // Warm-up phase — not measured.
  for (let i = 0; i < warmup; i += 1) {
    work(state);
  }

  // Measurement phase.
  const timings: number[] = [];

  for (let i = 0; i < iterations; i += 1) {
    const start = performance.now();
    work(state);
    const end = performance.now();
    timings.push(end - start);
  }

  timings.sort((a, b) => a - b);

  const min = timings[0]!;
  const max = timings[timings.length - 1]!;
  const med = percentile(timings, 50);
  const p95 = percentile(timings, 95);
  const opsPerSecond = med > 0 ? 1000 / med : Number.POSITIVE_INFINITY;

  return {
    name,
    iterations,
    min,
    median: med,
    p95,
    max,
    opsPerSecond,
  };
}
