import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HEATMAP_RAMP,
  GRAYSCALE_HEATMAP_RAMP,
} from './heatmap-ramp.ts';

describe('DEFAULT_HEATMAP_RAMP', () => {
  it('maps 0 and 1 to the ends of the shade ramp', () => {
    expect(DEFAULT_HEATMAP_RAMP(0)).toEqual([0, 240, 96]);
    expect(DEFAULT_HEATMAP_RAMP(1)).toEqual([255, 0, 198]);
  });

  it('never emits a channel outside 0..255', () => {
    for (let step = 0; step <= 20; step += 1) {
      for (const channel of DEFAULT_HEATMAP_RAMP(step / 20)) {
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(255);
      }
    }
  });

  it('clamps values outside 0..1', () => {
    expect(DEFAULT_HEATMAP_RAMP(-3)).toEqual(DEFAULT_HEATMAP_RAMP(0));
    expect(DEFAULT_HEATMAP_RAMP(9)).toEqual(DEFAULT_HEATMAP_RAMP(1));
  });

  it('treats a non-finite value as zero rather than emitting NaN', () => {
    expect(DEFAULT_HEATMAP_RAMP(Number.NaN)).toEqual(DEFAULT_HEATMAP_RAMP(0));
  });
});

describe('GRAYSCALE_HEATMAP_RAMP', () => {
  it('emits an equal triple', () => {
    expect(GRAYSCALE_HEATMAP_RAMP(0.5)).toEqual([128, 128, 128]);
  });
});
