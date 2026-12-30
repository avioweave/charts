/**
 * Renderer-agnostic animation model.
 *
 * Animation here is data interpolation sampled at a caller-supplied timestamp,
 * never a timer owned by a renderer. Everything in this module is pure: the
 * same marks plus the same `now` always produce the same output, so tests need
 * a fake clock rather than a real one.
 */

/** Named easing curves. `resolveEasing` maps these onto functions. */
export type EasingName =
  | 'linear'
  | 'easeInQuad'
  | 'easeOutQuad'
  | 'easeInOutQuad'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic';

/** Progress in, progress out. Both are conventionally 0..1. */
export type EasingFunction = (t: number) => number;

/** An easing may be named or supplied directly. */
export type Easing = EasingName | EasingFunction;

/** How a transition behaves. Every field is optional at the call site. */
export type TransitionConfig = {
  /** `false` collapses the transition to its settled state immediately. */
  enabled?: boolean;
  /** Milliseconds of movement. `0` is a valid, instant transition. */
  duration?: number;
  /** Milliseconds before movement starts. */
  delay?: number;
  easing?: Easing;
  /**
   * Decorative motion carries no information and is dropped entirely under
   * reduced motion. Informative motion is collapsed to instant instead.
   */
  decorative?: boolean;
};

/** A `TransitionConfig` with every field decided. */
export type ResolvedTransitionConfig = {
  enabled: boolean;
  duration: number;
  delay: number;
  easing: EasingFunction;
  decorative: boolean;
};

/** Reduced-motion is an API input; media-query detection stays at the edge. */
export type ResolveTransitionConfigOptions = {
  /** Chart-level defaults. */
  base?: TransitionConfig;
  /** Per-series or per-mark override. Wins field by field. */
  override?: TransitionConfig;
  /** When true, decorative motion is disabled and the rest becomes instant. */
  reducedMotion?: boolean;
  /**
   * Duration used for informative motion under reduced motion. Defaults to
   * `0`, which preserves the information and removes the movement.
   */
  reducedMotionDuration?: number;
};

/** A timeline is a start timestamp plus the resolved shape of the movement. */
export type TransitionTimeline = {
  /** Timestamp the transition was started at, in the caller's clock. */
  startedAt: number;
  config: ResolvedTransitionConfig;
};

/** Where a mark sits in its lifecycle. */
export type MarkPhase = 'enter' | 'update' | 'exit' | 'stable';

/** One animatable thing: a point, a bar, a slice, an annotation, a series. */
export type TransitionMark<TMeta = unknown> = {
  /** Stable across updates. Matching is by id only; ordering is ignored. */
  id: string;
  /** Numeric fields to interpolate. Missing keys are treated as absent. */
  values: Readonly<Record<string, number>>;
  metadata?: TMeta;
};

/** A mark sampled at a timestamp. */
export type TransitionedMark<TMeta = unknown> = {
  id: string;
  phase: MarkPhase;
  /** Eased progress of this mark's own transition, 0..1. */
  progress: number;
  /**
   * Presence, 0..1. Rises on enter, falls on exit, stays 1 otherwise. Map it
   * onto opacity, stroke dash offset, bar height, or point radius — that is
   * what makes line draw, area reveal, bar growth, and point appearance one
   * mechanism instead of four.
   */
  appearance: number;
  /** Interpolated `values`. Keys present in either endpoint are included. */
  values: Record<string, number>;
  metadata?: TMeta;
};

/** Result of sampling a controller. */
export type TransitionFrame<TMeta = unknown> = {
  marks: TransitionedMark<TMeta>[];
  /** True when nothing is moving and no exit is pending. */
  settled: boolean;
};
