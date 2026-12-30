import { isInstantTransition } from './resolve-transition-config.ts';
import type { TransitionTimeline } from './transition-types.ts';

/**
 * Raw, un-eased progress of a timeline at `now`, clamped to 0..1.
 *
 * Time before `startedAt + delay` is 0 and time past the end is 1, so a
 * caller that samples late still lands on the settled state instead of
 * overshooting.
 */
export function computeRawProgress(
  timeline: TransitionTimeline,
  now: number
): number {
  const { startedAt, config } = timeline;

  if (isInstantTransition(config)) return 1;

  const elapsed = now - startedAt - config.delay;
  if (elapsed <= 0) return 0;
  if (elapsed >= config.duration) return 1;

  return elapsed / config.duration;
}

/** Eased progress at `now`, clamped to 0..1. */
export function computeTransitionProgress(
  timeline: TransitionTimeline,
  now: number
): number {
  const raw = computeRawProgress(timeline, now);
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;

  const eased = timeline.config.easing(raw);
  return Number.isFinite(eased) ? eased : raw;
}

/** True once the timeline has reached its end. */
export function isTimelineSettled(
  timeline: TransitionTimeline,
  now: number
): boolean {
  return computeRawProgress(timeline, now) >= 1;
}

/** Timestamp the timeline finishes at. Equals `startedAt` when instant. */
export function timelineEndsAt(timeline: TransitionTimeline): number {
  if (isInstantTransition(timeline.config)) return timeline.startedAt;
  return timeline.startedAt + timeline.config.delay + timeline.config.duration;
}
