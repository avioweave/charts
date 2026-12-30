import { describe, expect, it } from 'vitest';
import { smoothSpectrum } from './smooth-spectrum.ts';
import type { SpectrumSnapshot } from './spectrum-types.ts';

function makeSnapshot(
  values: number[],
  peaks?: number[],
  heldMs?: number[]
): SpectrumSnapshot {
  return {
    bands: values.map((value, i) => ({
      name: `band${i}`,
      minHz: i * 1000,
      maxHz: (i + 1) * 1000,
      value,
      peak: peaks?.[i] ?? value,
      heldMs: heldMs?.[i] ?? 0,
    })),
    peakDb: -10,
    rmsDb: -20,
    dominantFrequency: 1000,
    clipping: false,
  };
}

describe('smoothSpectrum', () => {
  it('passes through on first frame (no previous)', () => {
    const current = makeSnapshot([0.5, 0.8]);
    const result = smoothSpectrum(current, null, { deltaMs: 16 });

    expect(result.bands[0]!.value).toBe(0.5);
    expect(result.bands[1]!.value).toBe(0.8);
  });

  it('applies attack when values rise', () => {
    const previous = makeSnapshot([0.2, 0.3]);
    const current = makeSnapshot([0.8, 0.9]);
    const result = smoothSpectrum(current, previous, {
      attack: 0.5,
      release: 0.9,
      deltaMs: 16,
    });

    expect(result.bands[0]!.value).toBeCloseTo(0.5, 5);
  });

  it('applies release when values fall', () => {
    const previous = makeSnapshot([0.8, 0.9]);
    const current = makeSnapshot([0.2, 0.1]);
    const result = smoothSpectrum(current, previous, {
      attack: 0.5,
      release: 0.9,
      deltaMs: 16,
    });

    expect(result.bands[0]!.value).toBeCloseTo(0.74, 5);
  });

  it('holds peak during hold period', () => {
    const previous = makeSnapshot([0.3], [0.9]);
    const current = makeSnapshot([0.2], [0.2]);
    const result = smoothSpectrum(current, previous, {
      peakHoldMs: 1000,
      deltaMs: 16,
    });

    expect(result.bands[0]!.peak).toBe(0.9);
  });

  it('decays peak after accumulated hold exceeds hold period', () => {
    // Simulate 100 frames at 16ms each (1600ms total) — past the 1000ms hold.
    let snapshot = makeSnapshot([0.9], [0.9]);
    for (let i = 0; i < 100; i++) {
      const current = makeSnapshot([0.1], [0.1]);
      snapshot = smoothSpectrum(current, snapshot, {
        peakHoldMs: 1000,
        peakDecayRate: 0.001,
        deltaMs: 16,
      });
    }

    expect(snapshot.bands[0]!.peak).toBeLessThan(0.9);
    expect(snapshot.bands[0]!.peak).toBeGreaterThan(0);
  });

  it('holds peak across many frames within hold window', () => {
    let snapshot = makeSnapshot([0.9], [0.9]);
    // 50 frames × 16ms = 800ms, under 1000ms hold.
    for (let i = 0; i < 50; i++) {
      const current = makeSnapshot([0.1], [0.1]);
      snapshot = smoothSpectrum(current, snapshot, {
        peakHoldMs: 1000,
        deltaMs: 16,
      });
    }

    expect(snapshot.bands[0]!.peak).toBe(0.9);
  });

  it('decays peak after hold period expires in single large step', () => {
    const previous = makeSnapshot([0.3], [0.9]);
    const current = makeSnapshot([0.2], [0.2]);
    const result = smoothSpectrum(current, previous, {
      peakHoldMs: 1000,
      peakDecayRate: 0.001,
      deltaMs: 1500,
    });

    // Decay starts after 1000ms hold, so 500ms of decay: 0.9 - 0.001 * 500 = 0.4
    expect(result.bands[0]!.peak).toBeCloseTo(0.4, 5);
  });

  it('snaps peak up immediately when current exceeds previous peak', () => {
    const previous = makeSnapshot([0.5], [0.5]);
    const current = makeSnapshot([0.95], [0.95]);
    const result = smoothSpectrum(current, previous, { deltaMs: 16 });

    expect(result.bands[0]!.peak).toBe(0.95);
    expect(result.bands[0]!.heldMs).toBe(0);
  });

  it('decays peak linearly at exactly peakDecayRate per ms', () => {
    let snapshot = makeSnapshot([1.0], [1.0]);
    const deltaMs = 16;
    const peakDecayRate = 0.001;
    for (let frame = 1; frame <= 5; frame++) {
      snapshot = smoothSpectrum(makeSnapshot([0], [0]), snapshot, {
        peakHoldMs: 0,
        peakDecayRate,
        deltaMs,
      });
      const expected = 1 - peakDecayRate * deltaMs * frame;
      expect(snapshot.bands[0]!.peak).toBeCloseTo(expected, 6);
    }
  });

  it('decays peak correctly across multiple frames after hold expires', () => {
    const peakHoldMs = 1000;
    const peakDecayRate = 0.001;
    const deltaMs = 16;
    let snapshot = makeSnapshot([0.9], [0.9]);

    // Accumulate 62 frames × 16ms = 992ms (still in hold).
    for (let i = 0; i < 62; i++) {
      snapshot = smoothSpectrum(makeSnapshot([0.1], [0.1]), snapshot, {
        peakHoldMs,
        peakDecayRate,
        deltaMs,
      });
    }
    expect(snapshot.bands[0]!.peak).toBe(0.9);

    // Frame 63: 63*16 = 1008ms. 8ms past hold → decay 8ms.
    snapshot = smoothSpectrum(makeSnapshot([0.1], [0.1]), snapshot, {
      peakHoldMs,
      peakDecayRate,
      deltaMs,
    });
    expect(snapshot.bands[0]!.peak).toBeCloseTo(0.9 - 0.001 * 8, 6);

    // Frame 64: 64*16 = 1024ms. Full 16ms decay from previous peak.
    snapshot = smoothSpectrum(makeSnapshot([0.1], [0.1]), snapshot, {
      peakHoldMs,
      peakDecayRate,
      deltaMs,
    });
    expect(snapshot.bands[0]!.peak).toBeCloseTo(0.9 - 0.001 * 24, 6);
  });

  it('resets hold timer when a new peak is set', () => {
    // Accumulate 800ms of hold.
    let snapshot = makeSnapshot([0.9], [0.9]);
    for (let i = 0; i < 50; i++) {
      snapshot = smoothSpectrum(makeSnapshot([0.1], [0.1]), snapshot, {
        peakHoldMs: 1000,
        deltaMs: 16,
      });
    }
    expect(snapshot.bands[0]!.heldMs).toBe(800);

    // New peak resets hold timer.
    snapshot = smoothSpectrum(makeSnapshot([0.95], [0.95]), snapshot, {
      peakHoldMs: 1000,
      deltaMs: 16,
    });
    expect(snapshot.bands[0]!.heldMs).toBe(0);
    expect(snapshot.bands[0]!.peak).toBe(0.95);
  });
});
