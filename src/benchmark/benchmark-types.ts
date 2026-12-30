/** Statistical summary of a single benchmark run. */
export type BenchmarkResult = {
  /** Human-readable name for the benchmark. */
  name: string;
  /** Number of iterations actually executed. */
  iterations: number;
  /** Minimum time per iteration in milliseconds. */
  min: number;
  /** Median time per iteration in milliseconds. */
  median: number;
  /** 95th-percentile time per iteration in milliseconds. */
  p95: number;
  /** Maximum time per iteration in milliseconds. */
  max: number;
  /** Operations per second based on the median time. */
  opsPerSecond: number;
};

/** Options for configuring a benchmark run. */
export type BenchmarkOptions = {
  /** Number of iterations to execute. Defaults to 100. */
  iterations?: number;
  /** Number of warm-up iterations before measurement. Defaults to 5. */
  warmup?: number;
};
