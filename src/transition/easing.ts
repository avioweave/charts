import type { Easing, EasingFunction, EasingName } from './transition-types.ts';

const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Named curves. Each is clamped so out-of-range time cannot overshoot. */
export const EASING_FUNCTIONS: Readonly<Record<EasingName, EasingFunction>> = {
  linear: (t) => clamp01(t),
  easeInQuad: (t) => clamp01(t) ** 2,
  easeOutQuad: (t) => 1 - (1 - clamp01(t)) ** 2,
  easeInOutQuad: (t) => {
    const p = clamp01(t);
    return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
  },
  easeInCubic: (t) => clamp01(t) ** 3,
  easeOutCubic: (t) => 1 - (1 - clamp01(t)) ** 3,
  easeInOutCubic: (t) => {
    const p = clamp01(t);
    return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
  },
};

/** Default when a config omits `easing`. */
export const DEFAULT_EASING: EasingName = 'easeOutCubic';

/**
 * Resolve a name or function to a function. Unknown names fall back to the
 * default rather than throwing: a bad theme string should not break a chart.
 */
export function resolveEasing(easing?: Easing): EasingFunction {
  if (typeof easing === 'function') return easing;
  if (easing !== undefined && Object.hasOwn(EASING_FUNCTIONS, easing)) {
    return EASING_FUNCTIONS[easing];
  }
  return EASING_FUNCTIONS[DEFAULT_EASING];
}
