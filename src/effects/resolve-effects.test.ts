import { describe, expect, it } from 'vitest';
import type { ChartEffects } from './effect-types.ts';
import {
  resolveEffects,
  resolveReducedMotionEffects,
} from './resolve-effects.ts';

describe('resolveEffects', () => {
  it('returns neutral defaults when no effects are configured', () => {
    const out = resolveEffects(undefined, 0, 200, 100);
    expect(out.glows).toEqual([]);
    expect(out.pulseScale).toBe(1);
    expect(out.pulseOpacity).toBe(1);
    expect(out.sparks).toEqual([]);
    expect(out.scanLineY).toBeNull();
    expect(out.gradientStops).toBeNull();
    expect(out.feedbackLabel).toBeNull();
    expect(out.feedbackTone).toBe('neutral');
  });

  it('returns neutral defaults when effects object is empty', () => {
    const out = resolveEffects({}, 0, 200, 100);
    expect(out.glows).toEqual([]);
    expect(out.pulseScale).toBe(1);
  });

  describe('glow', () => {
    it('resolves glow with default strength', () => {
      const effects: ChartEffects = { glow: { enabled: true } };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.glows).toHaveLength(1);
      expect(out.glows[0]!.blur).toBeGreaterThan(0);
      expect(out.glows[0]!.passes).toBe(1);
    });

    it('uses two passes for high strength', () => {
      const effects: ChartEffects = {
        glow: { enabled: true, strength: 0.9 },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.glows[0]!.passes).toBe(2);
    });

    it('uses specified color over tone color', () => {
      const effects: ChartEffects = {
        glow: { enabled: true, color: '#ff0000', tone: 'positive' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.glows[0]!.color).toBe('#ff0000');
    });

    it('uses tone color when no explicit color', () => {
      const effects: ChartEffects = {
        glow: { enabled: true, tone: 'warning' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.glows[0]!.color).toBe('#ff9800');
    });

    it('does not resolve glow when disabled', () => {
      const effects: ChartEffects = { glow: { enabled: false } };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.glows).toEqual([]);
    });
  });

  describe('pulse', () => {
    it('produces a scale oscillation over time', () => {
      const effects: ChartEffects = { pulse: { enabled: true } };
      const t0 = resolveEffects(effects, 0, 200, 100);
      const tMid = resolveEffects(effects, 150, 200, 100);
      expect(t0.pulseScale).toBe(1);
      expect(tMid.pulseScale).toBeGreaterThan(1);
    });

    it('respects custom duration and scale', () => {
      const effects: ChartEffects = {
        pulse: { enabled: true, durationMs: 1000, scale: 1.5 },
      };
      const out = resolveEffects(effects, 250, 200, 100);
      expect(out.pulseScale).toBeGreaterThan(1);
      expect(out.pulseScale).toBeLessThanOrEqual(1.5);
    });

    it('does not pulse when disabled', () => {
      const effects: ChartEffects = { pulse: { enabled: false } };
      const out = resolveEffects(effects, 300, 200, 100);
      expect(out.pulseScale).toBe(1);
      expect(out.pulseOpacity).toBe(1);
    });
  });

  describe('scanLine', () => {
    it('sweeps y across the height', () => {
      const effects: ChartEffects = { scanLine: { enabled: true } };
      const out = resolveEffects(effects, 500, 200, 100);
      expect(out.scanLineY).not.toBeNull();
      expect(out.scanLineY).toBeGreaterThanOrEqual(0);
      expect(out.scanLineY).toBeLessThanOrEqual(100);
    });

    it('returns null when disabled', () => {
      const effects: ChartEffects = { scanLine: { enabled: false } };
      const out = resolveEffects(effects, 500, 200, 100);
      expect(out.scanLineY).toBeNull();
    });
  });

  describe('gradientFill', () => {
    it('produces vertical gradient stops', () => {
      const effects: ChartEffects = { gradientFill: { enabled: true } };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.gradientStops).not.toBeNull();
      expect(out.gradientStops).toHaveLength(2);
    });

    it('respects horizontal direction', () => {
      const effects: ChartEffects = {
        gradientFill: { enabled: true, direction: 'horizontal' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.gradientStops).not.toBeNull();
    });

    it('returns null when disabled', () => {
      const effects: ChartEffects = { gradientFill: { enabled: false } };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.gradientStops).toBeNull();
    });
  });

  describe('changeFeedback', () => {
    it('maps increase to positive tone and up arrow', () => {
      const effects: ChartEffects = {
        changeFeedback: { kind: 'increase' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.feedbackLabel).toBe('▲');
      expect(out.feedbackTone).toBe('positive');
    });

    it('maps decrease to negative tone and down arrow', () => {
      const effects: ChartEffects = {
        changeFeedback: { kind: 'decrease' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.feedbackLabel).toBe('▼');
      expect(out.feedbackTone).toBe('negative');
    });

    it('maps record to star and produces sparks', () => {
      const effects: ChartEffects = {
        changeFeedback: { kind: 'record', markIndex: 5 },
      };
      const out = resolveEffects(effects, 100, 200, 100);
      expect(out.feedbackLabel).toBe('★');
      expect(out.feedbackTone).toBe('record');
      expect(out.sparks).toHaveLength(1);
      expect(out.sparks[0]!.count).toBe(8);
    });

    it('respects explicit tone override', () => {
      const effects: ChartEffects = {
        changeFeedback: { kind: 'increase', tone: 'warning' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.feedbackTone).toBe('warning');
    });

    it('maps threshold-crossing to warning', () => {
      const effects: ChartEffects = {
        changeFeedback: { kind: 'threshold-crossing' },
      };
      const out = resolveEffects(effects, 0, 200, 100);
      expect(out.feedbackLabel).toBe('⚠');
      expect(out.feedbackTone).toBe('warning');
    });
  });

  it('composes multiple effects independently', () => {
    const effects: ChartEffects = {
      glow: { enabled: true, strength: 0.3 },
      pulse: { enabled: true },
      scanLine: { enabled: true },
      changeFeedback: { kind: 'record', markIndex: 2 },
    };
    const out = resolveEffects(effects, 150, 200, 100);
    expect(out.glows).toHaveLength(1);
    expect(out.pulseScale).toBeGreaterThan(1);
    expect(out.scanLineY).not.toBeNull();
    expect(out.feedbackLabel).toBe('★');
    expect(out.sparks).toHaveLength(1);
  });

  it('produces deterministic output for same inputs', () => {
    const effects: ChartEffects = {
      glow: { enabled: true },
      pulse: { enabled: true },
      scanLine: { enabled: true },
      changeFeedback: { kind: 'record', markIndex: 3 },
    };
    const a = resolveEffects(effects, 500, 200, 100);
    const b = resolveEffects(effects, 500, 200, 100);
    expect(a).toEqual(b);
  });
});

describe('resolveReducedMotionEffects', () => {
  it('preserves glow and feedback without animation', () => {
    const effects: ChartEffects = {
      glow: { enabled: true },
      pulse: { enabled: true },
      scanLine: { enabled: true },
      changeFeedback: { kind: 'increase' },
    };
    const out = resolveReducedMotionEffects(effects);
    expect(out.glows).toHaveLength(1);
    expect(out.pulseScale).toBe(1);
    expect(out.scanLineY).toBeNull();
    expect(out.feedbackLabel).toBe('▲');
    expect(out.sparks).toEqual([]);
  });

  it('returns neutral for undefined effects', () => {
    const out = resolveReducedMotionEffects(undefined);
    expect(out.glows).toEqual([]);
    expect(out.feedbackLabel).toBeNull();
  });

  it('preserves gradient fill', () => {
    const effects: ChartEffects = { gradientFill: { enabled: true } };
    const out = resolveReducedMotionEffects(effects);
    expect(out.gradientStops).not.toBeNull();
  });
});
