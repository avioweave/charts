import { describe, expect, it } from 'vitest';

import { resolveTransitionConfig } from './resolve-transition-config.ts';
import {
  computeRawProgress,
  computeTransitionProgress,
  isTimelineSettled,
  timelineEndsAt,
} from './transition-progress.ts';
import type { TransitionTimeline } from './transition-types.ts';

const timelineAt = (
  startedAt: number,
  overrides: Parameters<typeof resolveTransitionConfig>[0] = {}
): TransitionTimeline => ({
  startedAt,
  config: resolveTransitionConfig(overrides),
});

describe('computeRawProgress', () => {
  it('runs linearly from start to end', () => {
    const timeline = timelineAt(1000, {
      base: { duration: 200, easing: 'linear' },
    });

    expect(computeRawProgress(timeline, 1000)).toBe(0);
    expect(computeRawProgress(timeline, 1100)).toBeCloseTo(0.5, 10);
    expect(computeRawProgress(timeline, 1200)).toBe(1);
  });

  it('holds at zero through the delay', () => {
    const timeline = timelineAt(0, {
      base: { duration: 100, delay: 50, easing: 'linear' },
    });

    expect(computeRawProgress(timeline, 25)).toBe(0);
    expect(computeRawProgress(timeline, 50)).toBe(0);
    expect(computeRawProgress(timeline, 100)).toBeCloseTo(0.5, 10);
    expect(computeRawProgress(timeline, 150)).toBe(1);
  });

  it('clamps time before the start and past the end', () => {
    const timeline = timelineAt(1000, { base: { duration: 200 } });

    expect(computeRawProgress(timeline, -9999)).toBe(0);
    expect(computeRawProgress(timeline, 9999)).toBe(1);
  });

  it('is already settled for a zero-duration transition', () => {
    const timeline = timelineAt(1000, { base: { duration: 0, delay: 500 } });

    expect(computeRawProgress(timeline, 1000)).toBe(1);
    expect(isTimelineSettled(timeline, 1000)).toBe(true);
    expect(timelineEndsAt(timeline)).toBe(1000);
  });

  it('is already settled when disabled', () => {
    const timeline = timelineAt(0, { base: { enabled: false, duration: 900 } });

    expect(computeRawProgress(timeline, 0)).toBe(1);
    expect(timelineEndsAt(timeline)).toBe(0);
  });
});

describe('computeTransitionProgress', () => {
  it('applies the easing between the pinned ends', () => {
    const timeline = timelineAt(0, {
      base: { duration: 100, easing: 'easeInQuad' },
    });

    expect(computeTransitionProgress(timeline, 0)).toBe(0);
    expect(computeTransitionProgress(timeline, 50)).toBeCloseTo(0.25, 10);
    expect(computeTransitionProgress(timeline, 100)).toBe(1);
  });

  it('pins the ends even when the easing does not', () => {
    const timeline = timelineAt(0, {
      base: { duration: 100, easing: () => 0.42 },
    });

    expect(computeTransitionProgress(timeline, 0)).toBe(0);
    expect(computeTransitionProgress(timeline, 50)).toBeCloseTo(0.42, 10);
    expect(computeTransitionProgress(timeline, 100)).toBe(1);
  });

  it('falls back to raw progress when the easing returns a non-number', () => {
    const timeline = timelineAt(0, {
      base: { duration: 100, easing: () => Number.NaN },
    });

    expect(computeTransitionProgress(timeline, 50)).toBeCloseTo(0.5, 10);
  });

  it('reports the end timestamp including the delay', () => {
    const timeline = timelineAt(100, {
      base: { duration: 200, delay: 50 },
    });

    expect(timelineEndsAt(timeline)).toBe(350);
    expect(isTimelineSettled(timeline, 349)).toBe(false);
    expect(isTimelineSettled(timeline, 350)).toBe(true);
  });
});
