import { describe, expect, it } from 'vitest';
import { compressBarSeries } from './compress-bar-series.ts';

describe('compressBarSeries', () => {
  it('compresses oversized bar series to the target count', () => {
    expect(compressBarSeries([1, 2, 3, 4], 2)).toEqual([3, 7]);
  });

  it('returns a copy when the series already fits the target', () => {
    const bars = [1, 2, 3];
    const compressed = compressBarSeries(bars, 5);

    expect(compressed).toEqual(bars);
    expect(compressed).not.toBe(bars);
  });

  it('clamps the target count to at least one bucket', () => {
    expect(compressBarSeries([1, 2, 3, 4], 0)).toEqual([10]);
  });

  it('returns empty array for empty input', () => {
    expect(compressBarSeries([], 5)).toEqual([]);
  });

  it('handles exact-fit length', () => {
    expect(compressBarSeries([1, 2, 3], 3)).toEqual([1, 2, 3]);
  });
});
