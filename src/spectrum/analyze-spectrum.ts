import { DEFAULT_FREQUENCY_BANDS } from './spectrum-types.ts';
import type {
  FrequencyBand,
  SpectrumAnalyzerOptions,
  SpectrumBand,
  SpectrumSnapshot,
} from './spectrum-types.ts';

/** Frequency in Hz for a given FFT bin index. */
function binFrequency(
  index: number,
  fftSize: number,
  sampleRate: number
): number {
  return (index * sampleRate) / fftSize;
}

/** Aggregate FFT bins into a single band using RMS averaging in dB. */
function aggregateBand(
  data: Float32Array | readonly number[],
  band: FrequencyBand,
  fftSize: number,
  sampleRate: number,
  minDb: number,
  maxDb: number
): { value: number; peakDb: number } {
  let sum = 0;
  let count = 0;
  let bandPeak = -Infinity;

  const binCount = fftSize / 2;
  for (let i = 0; i < binCount && i < data.length; i++) {
    const freq = binFrequency(i, fftSize, sampleRate);
    if (freq < band.minHz) continue;
    if (freq >= band.maxHz) break;
    const db = data[i]!;
    bandPeak = Math.max(bandPeak, db);
    // Convert dB to linear power for RMS averaging.
    sum += Math.pow(10, db / 10);
    count++;
  }

  if (count === 0) {
    return { value: 0, peakDb: minDb };
  }

  const rmsDb = 10 * Math.log10(sum / count);
  const range = maxDb - minDb;
  const normalized =
    range > 0 ? Math.max(0, Math.min(1, (rmsDb - minDb) / range)) : 0;

  return { value: normalized, peakDb: bandPeak };
}

/**
 * Analyze raw FFT frequency data into a spectrum snapshot.
 *
 * Takes dB values as from `AnalyserNode.getFloatFrequencyData`.
 */
export function analyzeSpectrum(
  frequencyData: Float32Array | readonly number[],
  options: SpectrumAnalyzerOptions
): SpectrumSnapshot {
  const minDb = options.minDecibels ?? -90;
  const maxDb = options.maxDecibels ?? 0;
  const bands = options.bands ?? DEFAULT_FREQUENCY_BANDS;
  const range = maxDb - minDb;

  if (frequencyData.length === 0) {
    return {
      bands: bands.map((b) => ({
        name: b.name,
        minHz: b.minHz,
        maxHz: b.maxHz,
        value: 0,
        peak: 0,
        heldMs: 0,
      })),
      peakDb: minDb,
      rmsDb: minDb,
      dominantFrequency: 0,
      clipping: false,
    };
  }

  // Global peak and RMS.
  let globalPeak = -Infinity;
  let globalSum = 0;
  let dominantBin = 0;
  let dominantDb = -Infinity;

  for (let i = 0; i < frequencyData.length; i++) {
    const db = frequencyData[i]!;
    globalPeak = Math.max(globalPeak, db);
    globalSum += Math.pow(10, db / 10);
    if (db > dominantDb) {
      dominantDb = db;
      dominantBin = i;
    }
  }

  const globalRmsDb = 10 * Math.log10(globalSum / frequencyData.length);
  const dominantFrequency = binFrequency(
    dominantBin,
    options.fftSize,
    options.sampleRate
  );

  const spectrumBands: SpectrumBand[] = bands.map((band) => {
    const { value, peakDb } = aggregateBand(
      frequencyData,
      band,
      options.fftSize,
      options.sampleRate,
      minDb,
      maxDb
    );
    const peakNorm =
      range > 0 ? Math.max(0, Math.min(1, (peakDb - minDb) / range)) : 0;

    return {
      name: band.name,
      minHz: band.minHz,
      maxHz: band.maxHz,
      value,
      peak: peakNorm,
      heldMs: 0,
    };
  });

  return {
    bands: spectrumBands,
    peakDb: globalPeak,
    rmsDb: globalRmsDb,
    dominantFrequency,
    clipping: globalPeak >= maxDb,
  };
}
