export type EffectTone =
  'positive' | 'negative' | 'warning' | 'neutral' | 'record';

export type ChangeKind =
  'increase' | 'decrease' | 'record' | 'threshold-crossing';

export type GlowEffect = {
  enabled: boolean;
  strength?: number;
  color?: string;
  tone?: EffectTone;
};

export type PulseEffect = {
  enabled: boolean;
  durationMs?: number;
  scale?: number;
  tone?: EffectTone;
};

export type ScanLineEffect = {
  enabled: boolean;
  speed?: number;
  opacity?: number;
};

export type GradientFillEffect = {
  enabled: boolean;
  direction?: 'vertical' | 'horizontal';
  opacity?: number;
};

export type ChangeFeedback = {
  kind: ChangeKind;
  markIndex?: number;
  seriesId?: string;
  tone?: EffectTone;
};

export type SparkDescriptor = {
  x: number;
  y: number;
  count: number;
  seed: number;
  tone: EffectTone;
};

export type ChartEffects = {
  glow?: GlowEffect;
  pulse?: PulseEffect;
  scanLine?: ScanLineEffect;
  gradientFill?: GradientFillEffect;
  changeFeedback?: ChangeFeedback;
};

export type ResolvedGlow = {
  blur: number;
  color: string;
  passes: number;
};

export type EffectOutput = {
  glows: ResolvedGlow[];
  pulseScale: number;
  pulseOpacity: number;
  sparks: SparkDescriptor[];
  scanLineY: number | null;
  gradientStops: readonly [string, string] | null;
  feedbackLabel: string | null;
  feedbackTone: EffectTone;
};
