import { describe, expect, it } from 'vitest';

import { EASING_FUNCTIONS } from './easing.ts';
import {
  DEFAULT_TRANSITION,
  isInstantTransition,
  resolveTransitionConfig,
} from './resolve-transition-config.ts';

describe('resolveTransitionConfig', () => {
  it('returns the defaults for an empty call', () => {
    const config = resolveTransitionConfig();

    expect(config.enabled).toBe(DEFAULT_TRANSITION.enabled);
    expect(config.duration).toBe(DEFAULT_TRANSITION.duration);
    expect(config.delay).toBe(DEFAULT_TRANSITION.delay);
    expect(config.decorative).toBe(DEFAULT_TRANSITION.decorative);
    expect(config.easing).toBe(EASING_FUNCTIONS.easeOutCubic);
  });

  it('lets the override win field by field', () => {
    const config = resolveTransitionConfig({
      base: { duration: 800, delay: 100, easing: 'linear' },
      override: { duration: 50 },
    });

    expect(config.duration).toBe(50);
    expect(config.delay).toBe(100);
    expect(config.easing).toBe(EASING_FUNCTIONS.linear);
  });

  it('honours an explicit per-series disable over an enabled base', () => {
    const config = resolveTransitionConfig({
      base: { enabled: true },
      override: { enabled: false },
    });

    expect(config.enabled).toBe(false);
    expect(isInstantTransition(config)).toBe(true);
  });

  it('keeps zero duration rather than treating it as missing', () => {
    const config = resolveTransitionConfig({ base: { duration: 0 } });

    expect(config.duration).toBe(0);
    expect(isInstantTransition(config)).toBe(true);
  });

  it('clamps negative and non-finite durations and delays', () => {
    const negative = resolveTransitionConfig({
      base: { duration: -100, delay: -5 },
    });
    expect(negative.duration).toBe(0);
    expect(negative.delay).toBe(0);

    const broken = resolveTransitionConfig({
      base: { duration: Number.NaN, delay: Number.POSITIVE_INFINITY },
    });
    expect(broken.duration).toBe(DEFAULT_TRANSITION.duration);
    expect(broken.delay).toBe(DEFAULT_TRANSITION.delay);
  });

  it('collapses informative motion to instant under reduced motion', () => {
    const config = resolveTransitionConfig({
      base: { duration: 600, delay: 200 },
      reducedMotion: true,
    });

    expect(config.enabled).toBe(true);
    expect(config.duration).toBe(0);
    expect(config.delay).toBe(0);
  });

  it('allows a small reduced-motion duration', () => {
    const config = resolveTransitionConfig({
      base: { duration: 600 },
      reducedMotion: true,
      reducedMotionDuration: 80,
    });

    expect(config.duration).toBe(80);
  });

  it('never lengthens a transition under reduced motion', () => {
    const config = resolveTransitionConfig({
      base: { duration: 20 },
      reducedMotion: true,
      reducedMotionDuration: 80,
    });

    expect(config.duration).toBe(20);
  });

  it('disables decorative motion entirely under reduced motion', () => {
    const config = resolveTransitionConfig({
      base: { duration: 600, decorative: true },
      reducedMotion: true,
      reducedMotionDuration: 80,
    });

    expect(config.enabled).toBe(false);
    expect(config.duration).toBe(0);
  });

  it('leaves decorative motion alone when motion is not reduced', () => {
    const config = resolveTransitionConfig({
      base: { duration: 600, decorative: true },
    });

    expect(config.enabled).toBe(true);
    expect(config.duration).toBe(600);
  });
});
