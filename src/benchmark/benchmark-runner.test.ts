import { describe, expect, it } from 'vitest';
import { runBenchmark } from './benchmark-runner.ts';

describe('runBenchmark', () => {
  it('runs the requested number of iterations', () => {
    let count = 0;
    const result = runBenchmark(
      'counter',
      () => undefined,
      () => {
        count += 1;
      },
      { iterations: 50, warmup: 0 }
    );

    expect(count).toBe(50);
    expect(result.iterations).toBe(50);
  });

  it('reports a name matching the input', () => {
    const result = runBenchmark(
      'my-bench',
      () => undefined,
      () => undefined,
      { iterations: 1, warmup: 0 }
    );

    expect(result.name).toBe('my-bench');
  });

  it('records non-negative timing values', () => {
    const result = runBenchmark(
      'noop',
      () => undefined,
      () => undefined,
      { iterations: 10, warmup: 0 }
    );

    expect(result.min).toBeGreaterThanOrEqual(0);
    expect(result.median).toBeGreaterThanOrEqual(0);
    expect(result.p95).toBeGreaterThanOrEqual(0);
    expect(result.max).toBeGreaterThanOrEqual(0);
  });

  it('reports min <= median <= p95 <= max', () => {
    const result = runBenchmark(
      'ordering',
      () => undefined,
      () => {
        // Burn a tiny amount of CPU.
        let sum = 0;
        for (let i = 0; i < 100; i += 1) sum += i;
        void sum;
      },
      { iterations: 20, warmup: 2 }
    );

    expect(result.min).toBeLessThanOrEqual(result.median);
    expect(result.median).toBeLessThanOrEqual(result.p95);
    expect(result.p95).toBeLessThanOrEqual(result.max);
  });

  it('computes positive ops per second for non-zero work', () => {
    const result = runBenchmark(
      'ops',
      () => undefined,
      () => {
        let sum = 0;
        for (let i = 0; i < 1000; i += 1) sum += i;
        void sum;
      },
      { iterations: 10, warmup: 1 }
    );

    expect(result.opsPerSecond).toBeGreaterThan(0);
  });

  it('calls setup exactly once', () => {
    let setupCount = 0;
    runBenchmark(
      'setup-once',
      () => {
        setupCount += 1;
        return 42;
      },
      (state) => {
        expect(state).toBe(42);
      },
      { iterations: 5, warmup: 2 }
    );

    expect(setupCount).toBe(1);
  });

  it('runs warm-up iterations before measurement', () => {
    const calls: string[] = [];
    runBenchmark(
      'warmup',
      () => undefined,
      () => {
        calls.push('work');
      },
      { iterations: 3, warmup: 2 }
    );

    // 2 warmup + 3 measured = 5 total work calls.
    expect(calls).toHaveLength(5);
  });

  it('throws when iterations is less than 1', () => {
    expect(() =>
      runBenchmark(
        'invalid',
        () => undefined,
        () => undefined,
        { iterations: 0 }
      )
    ).toThrow('iterations must be at least 1');
  });

  it('defaults to 100 iterations when none specified', () => {
    let count = 0;
    const result = runBenchmark(
      'defaults',
      () => undefined,
      () => {
        count += 1;
      },
      { warmup: 0 }
    );

    expect(result.iterations).toBe(100);
    expect(count).toBe(100);
  });
});
