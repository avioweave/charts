import { diffTransitionMarks } from './diff-transition-marks.ts';
import { interpolateMarkValues, lerp } from './interpolate-mark-values.ts';
import {
  isInstantTransition,
  resolveTransitionConfig,
} from './resolve-transition-config.ts';
import {
  computeTransitionProgress,
  isTimelineSettled,
  timelineEndsAt,
} from './transition-progress.ts';
import type {
  MarkPhase,
  ResolvedTransitionConfig,
  TransitionConfig,
  TransitionedMark,
  TransitionFrame,
  TransitionMark,
  TransitionTimeline,
} from './transition-types.ts';

export type TransitionControllerOptions<TMeta = unknown> = {
  /** Chart-level transition config. */
  transition?: TransitionConfig;
  /** Per-mark override, e.g. one series opting out. */
  transitionFor?: (mark: TransitionMark<TMeta>) => TransitionConfig | undefined;
  /** Reduced motion as an API input. Detection stays at the consumer edge. */
  reducedMotion?: boolean;
  reducedMotionDuration?: number;
  /** Animate the first set of marks in. Default `true`. */
  animateInitial?: boolean;
  /** Animate removed marks out. Default `true`. */
  animateExit?: boolean;
};

type ControllerEntry<TMeta> = {
  id: string;
  phase: Exclude<MarkPhase, 'stable'>;
  from: Readonly<Record<string, number>>;
  to: Readonly<Record<string, number>>;
  appearanceFrom: number;
  appearanceTo: number;
  metadata?: TMeta;
  timeline: TransitionTimeline;
  /** Target values this entry represents, or `undefined` while exiting. */
  target?: TransitionMark<TMeta>;
};

export type TransitionController<TMeta = unknown> = {
  /**
   * Replace the mark set. Anything mid-flight continues from where it is
   * right now rather than snapping back to its previous target.
   */
  update: (marks: readonly TransitionMark<TMeta>[], now: number) => void;
  /** Deterministic for a given `now`; never reads a wall clock. */
  sample: (now: number) => TransitionFrame<TMeta>;
  /** True when nothing is moving and no exit is pending. */
  isSettled: (now: number) => boolean;
  /** Timestamp the last timeline ends at, or `undefined` when empty. */
  settlesAt: () => number | undefined;
  /** Jump to the settled state and drop pending exits. */
  finish: (now: number) => void;
  /** Forget everything. Safe to call twice. */
  dispose: () => void;
};

const sampleEntry = <TMeta>(
  entry: ControllerEntry<TMeta>,
  now: number
): TransitionedMark<TMeta> => {
  const progress = computeTransitionProgress(entry.timeline, now);
  const settled = progress >= 1;

  return {
    id: entry.id,
    phase: entry.phase === 'exit' || !settled ? entry.phase : 'stable',
    progress,
    appearance: lerp(entry.appearanceFrom, entry.appearanceTo, progress),
    values: interpolateMarkValues(entry.from, entry.to, progress),
    ...(entry.metadata === undefined ? {} : { metadata: entry.metadata }),
  };
};

const instant = (
  config: ResolvedTransitionConfig
): ResolvedTransitionConfig => ({
  ...config,
  duration: 0,
  delay: 0,
});

/**
 * Stateful driver over the pure transition primitives.
 *
 * It owns exactly two things: the current visual state and one timeline per
 * mark. Time always arrives as an argument, so a fake clock in a test and
 * `requestAnimationFrame` in a browser exercise identical code.
 */
export function createTransitionController<TMeta = unknown>(
  options: TransitionControllerOptions<TMeta> = {}
): TransitionController<TMeta> {
  const {
    transition,
    transitionFor,
    reducedMotion = false,
    reducedMotionDuration,
    animateInitial = true,
    animateExit = true,
  } = options;

  let entries = new Map<string, ControllerEntry<TMeta>>();
  let started = false;

  const configFor = (mark?: TransitionMark<TMeta>): ResolvedTransitionConfig =>
    resolveTransitionConfig({
      base: transition,
      override: mark === undefined ? undefined : transitionFor?.(mark),
      reducedMotion,
      ...(reducedMotionDuration === undefined ? {} : { reducedMotionDuration }),
    });

  const currentTargets = (): TransitionMark<TMeta>[] => {
    const targets: TransitionMark<TMeta>[] = [];

    for (const entry of entries.values()) {
      if (entry.target !== undefined) targets.push(entry.target);
    }

    return targets;
  };

  const prune = (now: number): void => {
    for (const [id, entry] of entries) {
      if (entry.phase !== 'exit') continue;
      if (isTimelineSettled(entry.timeline, now)) entries.delete(id);
    }
  };

  const update = (
    marks: readonly TransitionMark<TMeta>[],
    now: number
  ): void => {
    prune(now);

    const sampled = new Map<string, TransitionedMark<TMeta>>();
    for (const [id, entry] of entries) sampled.set(id, sampleEntry(entry, now));

    const diff = diffTransitionMarks(currentTargets(), marks);
    const next = new Map<string, ControllerEntry<TMeta>>();

    for (const change of diff.entries) {
      if (change.phase === 'exit') continue;

      const mark = change.to;
      if (mark === undefined) continue;

      const previous = sampled.get(mark.id);
      const config = configFor(mark);
      // The very first update only animates when asked to, so a chart can
      // render its initial state without a reveal it did not opt into.
      const timelineConfig =
        !started && !animateInitial ? instant(config) : config;

      next.set(mark.id, {
        id: mark.id,
        phase: change.phase,
        // Continuing from the sampled state is what makes an interrupted
        // update look like a course correction instead of a reset.
        from: previous?.values ?? mark.values,
        to: mark.values,
        appearanceFrom:
          previous?.appearance ?? (change.phase === 'enter' ? 0 : 1),
        appearanceTo: 1,
        ...(mark.metadata === undefined ? {} : { metadata: mark.metadata }),
        timeline: { startedAt: now, config: timelineConfig },
        target: mark,
      });
    }

    for (const change of diff.entries) {
      if (change.phase !== 'exit') continue;

      const existing = entries.get(change.id);
      if (existing === undefined) continue;

      const previous = sampled.get(change.id);
      const config = configFor(existing.target);
      const timelineConfig = animateExit ? config : instant(config);

      if (isInstantTransition(timelineConfig)) continue;

      next.set(change.id, {
        ...existing,
        phase: 'exit',
        // An exiting mark holds its position and fades; moving it as well
        // reads as data changing when the data is simply gone.
        from: previous?.values ?? existing.to,
        to: previous?.values ?? existing.to,
        appearanceFrom: previous?.appearance ?? 1,
        appearanceTo: 0,
        timeline: { startedAt: now, config: timelineConfig },
        target: undefined,
      });
    }

    entries = next;
    started = true;
  };

  const sample = (now: number): TransitionFrame<TMeta> => {
    const marks: TransitionedMark<TMeta>[] = [];
    let settled = true;

    for (const entry of entries.values()) {
      const isSettledEntry = isTimelineSettled(entry.timeline, now);

      if (entry.phase === 'exit' && isSettledEntry) continue;
      if (!isSettledEntry) settled = false;

      marks.push(sampleEntry(entry, now));
    }

    return { marks, settled };
  };

  const settlesAt = (): number | undefined => {
    let latest: number | undefined;

    for (const entry of entries.values()) {
      const endsAt = timelineEndsAt(entry.timeline);
      if (latest === undefined || endsAt > latest) latest = endsAt;
    }

    return latest;
  };

  const finish = (now: number): void => {
    for (const [id, entry] of entries) {
      if (entry.phase === 'exit') {
        entries.delete(id);
        continue;
      }

      entries.set(id, {
        ...entry,
        from: entry.to,
        appearanceFrom: entry.appearanceTo,
        timeline: { startedAt: now, config: instant(entry.timeline.config) },
      });
    }
  };

  const dispose = (): void => {
    entries = new Map();
    started = false;
  };

  return {
    update,
    sample,
    isSettled: (now) => sample(now).settled,
    settlesAt,
    finish,
    dispose,
  };
}
