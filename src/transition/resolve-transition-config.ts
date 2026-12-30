import { resolveEasing } from './easing.ts';
import type {
  ResolvedTransitionConfig,
  ResolveTransitionConfigOptions,
  TransitionConfig,
} from './transition-types.ts';

/** Chart-level defaults before any override. */
export const DEFAULT_TRANSITION: Readonly<
  Required<
    Pick<TransitionConfig, 'enabled' | 'duration' | 'delay' | 'decorative'>
  >
> = {
  enabled: true,
  duration: 300,
  delay: 0,
  decorative: false,
};

const nonNegative = (value: number | undefined, fallback: number): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return value < 0 ? 0 : value;
};

/**
 * Merge chart-level and per-series config, then apply the reduced-motion
 * policy.
 *
 * Reduced motion does two different things on purpose. Decorative motion is
 * switched off — it carries nothing, so removing it loses nothing. Informative
 * motion is collapsed to `reducedMotionDuration` (0 by default) so the final
 * state still appears; disabling it would leave the chart showing nothing.
 */
export function resolveTransitionConfig(
  options: ResolveTransitionConfigOptions = {}
): ResolvedTransitionConfig {
  const { base, override, reducedMotion = false } = options;
  const reducedDuration = nonNegative(options.reducedMotionDuration, 0);

  const enabled =
    override?.enabled ?? base?.enabled ?? DEFAULT_TRANSITION.enabled;
  const decorative =
    override?.decorative ?? base?.decorative ?? DEFAULT_TRANSITION.decorative;
  const duration = nonNegative(
    override?.duration ?? base?.duration,
    DEFAULT_TRANSITION.duration
  );
  const delay = nonNegative(
    override?.delay ?? base?.delay,
    DEFAULT_TRANSITION.delay
  );
  const easing = resolveEasing(override?.easing ?? base?.easing);

  if (!reducedMotion) {
    return { enabled, duration, delay, easing, decorative };
  }

  if (decorative) {
    return { enabled: false, duration: 0, delay: 0, easing, decorative };
  }

  return {
    enabled,
    duration: Math.min(duration, reducedDuration),
    delay: 0,
    easing,
    decorative,
  };
}

/** True when the config produces no movement at all. */
export function isInstantTransition(config: ResolvedTransitionConfig): boolean {
  return !config.enabled || config.duration <= 0;
}
