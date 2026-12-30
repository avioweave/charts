export type FrequencyBandName =
  'subBass' | 'bass' | 'lowMid' | 'mid' | 'upperMid' | 'presence' | 'treble';

export type FrequencyBand = {
  name: string;
  minHz: number;
  maxHz: number;
};

export const DEFAULT_FREQUENCY_BANDS: readonly FrequencyBand[] = [
  { name: 'subBass', minHz: 20, maxHz: 60 },
  { name: 'bass', minHz: 60, maxHz: 250 },
  { name: 'lowMid', minHz: 250, maxHz: 500 },
  { name: 'mid', minHz: 500, maxHz: 2000 },
  { name: 'upperMid', minHz: 2000, maxHz: 4000 },
  { name: 'presence', minHz: 4000, maxHz: 6000 },
  { name: 'treble', minHz: 6000, maxHz: 20000 },
];

export type SpectrumBand = {
  name: string;
  minHz: number;
  maxHz: number;
  /** 0..1 normalized amplitude. */
  value: number;
  /** 0..1 peak hold. */
  peak: number;
  /** Accumulated ms the current peak has been held. Used by smoothSpectrum. */
  heldMs?: number;
};

export type SpectrumSnapshot = {
  bands: readonly SpectrumBand[];
  peakDb: number;
  rmsDb: number;
  dominantFrequency: number;
  clipping: boolean;
};

export type SpectrumAnalyzerOptions = {
  sampleRate: number;
  fftSize: number;
  /** Defaults to -90. */
  minDecibels?: number;
  /** Defaults to 0. */
  maxDecibels?: number;
  bands?: readonly FrequencyBand[];
};
