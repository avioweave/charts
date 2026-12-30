export type {
  Easing,
  EasingFunction,
  EasingName,
  MarkPhase,
  ResolvedTransitionConfig,
  ResolveTransitionConfigOptions,
  TransitionConfig,
  TransitionedMark,
  TransitionFrame,
  TransitionMark,
  TransitionTimeline,
} from './transition-types.ts';

export { DEFAULT_EASING, EASING_FUNCTIONS, resolveEasing } from './easing.ts';

export {
  DEFAULT_TRANSITION,
  isInstantTransition,
  resolveTransitionConfig,
} from './resolve-transition-config.ts';

export {
  computeRawProgress,
  computeTransitionProgress,
  isTimelineSettled,
  timelineEndsAt,
} from './transition-progress.ts';

export { diffTransitionMarks } from './diff-transition-marks.ts';
export type { MarkDiff, MarkDiffEntry } from './diff-transition-marks.ts';

export { interpolateMarkValues, lerp } from './interpolate-mark-values.ts';

export { createTransitionController } from './create-transition-controller.ts';
export type {
  TransitionController,
  TransitionControllerOptions,
} from './create-transition-controller.ts';

export { createAnimationScheduler } from './create-animation-scheduler.ts';
export type {
  AnimationScheduler,
  CreateAnimationSchedulerOptions,
  FrameHost,
} from './create-animation-scheduler.ts';

export { createManualClock } from './create-manual-clock.ts';
export type { ManualClock } from './create-manual-clock.ts';
