import { describe, expect, it } from 'vitest';
import { analyzeSpectrum } from './analyze-spectrum.ts';
import type { SpectrumAnalyzerOptions } from './spectrum-types.ts';

const BASE_OPTIONS: SpectrumAnalyzerOptions = {
  sampleRate: 44100,
  fftSize: 2048,
  minDecibels: -90,
  maxDecibels: 0,
};

/** Create frequency data with a known dB value at a target bin. */
function makeData(length: number, fill = -90): number[] {
  return Array.from({ length }, () => fill);
}

function binForHz(hz: number, fftSize: number, sampleRate: number): number {
  return Math.round((hz * fftSize) / sampleRate);
}

describe('analyzeSpectrum', () => {
  it('aggregates bins into correct bands', () => {
    const data = makeData(1024, -90);
    // Place a strong signal in the bass range (60–250 Hz).
    const bassBin = binForHz(120, 2048, 44100);
    data[bassBin] = -10;

    const result = analyzeSpectrum(data, BASE_OPTIONS);
    const bass = result.bands.find((b) => b.name === 'bass');
    expect(bass).toBeDefined();
    expect(bass!.value).toBeGreaterThan(0);

    // Sub-bass should stay near zero (no signal there).
    const subBass = result.bands.find((b) => b.name === 'subBass');
    expect(subBass!.value).toBe(0);
  });

  it('normalizes values to 0..1', () => {
    const data = makeData(1024, -45);
    const result = analyzeSpectrum(data, BASE_OPTIONS);

    for (const band of result.bands) {
      expect(band.value).toBeGreaterThanOrEqual(0);
      expect(band.value).toBeLessThanOrEqual(1);
    }
  });

  it('detects clipping when peak reaches maxDecibels', () => {
    const data = makeData(1024, -60);
    data[10] = 0; // At maxDecibels.
    const result = analyzeSpectrum(data, BASE_OPTIONS);
    expect(result.clipping).toBe(true);
  });

  it('reports no clipping below maxDecibels', () => {
    const data = makeData(1024, -60);
    const result = analyzeSpectrum(data, BASE_OPTIONS);
    expect(result.clipping).toBe(false);
  });

  it('finds dominant frequency', () => {
    const data = makeData(1024, -90);
    const targetHz = 1000;
    const bin = binForHz(targetHz, 2048, 44100);
    data[bin] = -5;

    const result = analyzeSpectrum(data, BASE_OPTIONS);
    // Should be close to 1000 Hz (exact value depends on bin resolution).
    expect(result.dominantFrequency).toBeGreaterThan(900);
    expect(result.dominantFrequency).toBeLessThan(1100);
  });

  it('handles empty data', () => {
    const result = analyzeSpectrum([], BASE_OPTIONS);
    expect(result.bands).toHaveLength(7);
    expect(result.bands.every((b) => b.value === 0)).toBe(true);
    expect(result.dominantFrequency).toBe(0);
    expect(result.clipping).toBe(false);
  });

  it('handles single-bin data', () => {
    const result = analyzeSpectrum([-30], BASE_OPTIONS);
    expect(result.bands).toHaveLength(7);
    expect(result.peakDb).toBe(-30);
  });

  it('supports custom bands', () => {
    const customBands = [
      { name: 'low', minHz: 20, maxHz: 500 },
      { name: 'high', minHz: 500, maxHz: 20000 },
    ];
    const data = makeData(1024, -45);
    const result = analyzeSpectrum(data, {
      ...BASE_OPTIONS,
      bands: customBands,
    });
    expect(result.bands).toHaveLength(2);
    expect(result.bands[0]!.name).toBe('low');
    expect(result.bands[1]!.name).toBe('high');
  });
});
