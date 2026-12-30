import type { SpectrumSnapshot } from './spectrum-types.ts';

export type SmoothSpectrumOptions = {
  /** Overall smoothing 0..1. Ignored when attack/release are set. */
  smoothing?: number;
  /** Attack coefficient 0..1 (rising values). Defaults to smoothing or 0.8. */
  attack?: number;
  /** Release coefficient 0..1 (falling values). Defaults to smoothing or 0.9. */
  release?: number;
  /** Duration to hold peak in ms. Defaults to 1000. */
  peakHoldMs?: number;
  /** Peak decay per ms after hold expires. Defaults to 0.001. */
  peakDecayRate?: number;
  /** Time elapsed since previous snapshot in ms. */
  deltaMs: number;
};

/**
 * Smooth spectrum values with attack/release envelope and manage peak hold.
 *
 * When there is no previous snapshot, the current values pass through.
 */
export function smoothSpectrum(
  current: SpectrumSnapshot,
  previous: SpectrumSnapshot | null,
  options: SmoothSpectrumOptions
): SpectrumSnapshot {
  if (!previous) {
    return current;
  }

  const defaultSmoothing = options.smoothing ?? 0.85;
  const attack = options.attack ?? defaultSmoothing;
  const release = options.release ?? defaultSmoothing;
  const peakHoldMs = options.peakHoldMs ?? 1000;
  const peakDecayRate = options.peakDecayRate ?? 0.001;
  const dt = options.deltaMs;

  const bands = current.bands.map((band, i) => {
    const prev = previous.bands[i];
    if (!prev) return band;

    // Attack/release envelope.
    const coeff = band.value >= prev.value ? attack : release;
    const smoothedValue = prev.value + (1 - coeff) * (band.value - prev.value);

    // Peak hold and decay with accumulated hold time.
    let peak: number;
    let heldMs: number;
    if (band.value >= prev.peak) {
      peak = band.value;
      heldMs = 0;
    } else {
      const accumulated = (prev.heldMs ?? 0) + dt;
      if (accumulated < peakHoldMs) {
        peak = prev.peak;
        heldMs = accumulated;
      } else {
        const overflowMs = accumulated - peakHoldMs;
        const decayMs = (prev.heldMs ?? 0) >= peakHoldMs ? dt : overflowMs;
        peak = Math.max(band.value, prev.peak - peakDecayRate * decayMs);
        heldMs = accumulated;
      }
    }

    return {
      ...band,
      value: smoothedValue,
      peak,
      heldMs,
    };
  });

  return {
    ...current,
    bands,
  };
}
