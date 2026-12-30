import type {
  ChartEffects,
  EffectOutput,
  EffectTone,
  ResolvedGlow,
  SparkDescriptor,
} from './effect-types.ts';

const TONE_COLORS: Record<EffectTone, string> = {
  positive: '#4caf50',
  negative: '#f44336',
  warning: '#ff9800',
  neutral: '#6fc2e1',
  record: '#ffd700',
};

const FEEDBACK_LABELS: Record<string, string> = {
  increase: '▲',
  decrease: '▼',
  record: '★',
  'threshold-crossing': '⚠',
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function resolveEffects(
  effects: ChartEffects | undefined,
  timeMs: number,
  width: number,
  height: number
): EffectOutput {
  const out: EffectOutput = {
    glows: [],
    pulseScale: 1,
    pulseOpacity: 1,
    sparks: [],
    scanLineY: null,
    gradientStops: null,
    feedbackLabel: null,
    feedbackTone: 'neutral',
  };

  if (!effects) return out;

  if (effects.glow?.enabled) {
    out.glows.push(resolveGlow(effects.glow));
  }

  if (effects.pulse?.enabled) {
    const dur = effects.pulse.durationMs ?? 600;
    const maxScale = effects.pulse.scale ?? 1.15;
    const phase = dur > 0 ? (timeMs % dur) / dur : 0;
    const t = Math.sin(phase * Math.PI);
    out.pulseScale = 1 + (maxScale - 1) * t;
    out.pulseOpacity = 1 - 0.15 * t;
  }

  if (effects.scanLine?.enabled) {
    const speed = effects.scanLine.speed ?? 0.05;
    const period = height > 0 ? height / Math.max(0.001, speed) : 1000;
    out.scanLineY = period > 0 ? ((timeMs % period) / period) * height : 0;
  }

  if (effects.gradientFill?.enabled) {
    const tone = effects.gradientFill.opacity ?? 0.3;
    const alpha = clamp(tone, 0, 1);
    const dir = effects.gradientFill.direction ?? 'vertical';
    if (dir === 'vertical') {
      out.gradientStops = [
        `rgba(111, 194, 225, ${alpha})`,
        `rgba(111, 194, 225, 0)`,
      ];
    } else {
      out.gradientStops = [
        `rgba(111, 194, 225, 0)`,
        `rgba(111, 194, 225, ${alpha})`,
      ];
    }
  }

  if (effects.changeFeedback) {
    const fb = effects.changeFeedback;
    out.feedbackTone = fb.tone ?? toneFromKind(fb.kind);
    out.feedbackLabel = FEEDBACK_LABELS[fb.kind] ?? null;

    if (fb.kind === 'record' && fb.markIndex !== undefined) {
      out.sparks.push(
        buildSparkDescriptor(
          fb.markIndex,
          width,
          height,
          timeMs,
          out.feedbackTone
        )
      );
    }
  }

  return out;
}

function resolveGlow(glow: {
  strength?: number;
  color?: string;
  tone?: EffectTone;
}): ResolvedGlow {
  const strength = clamp(glow.strength ?? 0.5, 0, 1);
  const color = glow.color ?? TONE_COLORS[glow.tone ?? 'neutral'];
  return {
    blur: 4 + strength * 12,
    color,
    passes: strength > 0.7 ? 2 : 1,
  };
}

function toneFromKind(kind: string): EffectTone {
  if (kind === 'increase') return 'positive';
  if (kind === 'decrease') return 'negative';
  if (kind === 'record') return 'record';
  return 'warning';
}

function buildSparkDescriptor(
  markIndex: number,
  width: number,
  height: number,
  timeMs: number,
  tone: EffectTone
): SparkDescriptor {
  const count = 8;
  const x = width > 0 ? (markIndex * 37 + 11) % width : width / 2;
  const y = height * 0.3;
  return { x, y, count, seed: (timeMs * 7 + markIndex * 13) | 0, tone };
}

export function resolveReducedMotionEffects(
  effects: ChartEffects | undefined
): EffectOutput {
  const out: EffectOutput = {
    glows: [],
    pulseScale: 1,
    pulseOpacity: 1,
    sparks: [],
    scanLineY: null,
    gradientStops: null,
    feedbackLabel: null,
    feedbackTone: 'neutral',
  };

  if (!effects) return out;

  if (effects.glow?.enabled) {
    out.glows.push(resolveGlow(effects.glow));
  }

  if (effects.gradientFill?.enabled) {
    const alpha = clamp(effects.gradientFill.opacity ?? 0.3, 0, 1);
    out.gradientStops = [
      `rgba(111, 194, 225, ${alpha})`,
      `rgba(111, 194, 225, 0)`,
    ];
  }

  if (effects.changeFeedback) {
    const fb = effects.changeFeedback;
    out.feedbackTone = fb.tone ?? toneFromKind(fb.kind);
    out.feedbackLabel = FEEDBACK_LABELS[fb.kind] ?? null;
  }

  return out;
}

export { TONE_COLORS };
