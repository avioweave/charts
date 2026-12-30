import type { ChartDomain } from '../chart-layout.ts';
import { resolveAnnotationValue } from './resolve-annotation-value.ts';
import type {
  AnnotationAxis,
  AnnotationOutOfRange,
  ChartAnnotation,
} from './annotation-types.ts';

export type ExtendDomainOptions = {
  /** Applied when an annotation does not set its own. Defaults to `'clip'`. */
  outOfRange?: AnnotationOutOfRange;
  /** Category order used to resolve string annotation values. */
  categories?: readonly string[];
};

/**
 * Widen a domain to fit annotations that asked for it.
 *
 * Only `outOfRange: 'extend'` annotations count — everything else is either
 * clipped or hidden later, and widening for them would silently rescale the
 * chart. Returns the original object when nothing moved, so an unchanged domain
 * keeps reference identity.
 */
export function extendDomainForAnnotations(
  domain: ChartDomain,
  annotations: readonly ChartAnnotation[],
  axis: AnnotationAxis,
  options: ExtendDomainOptions = {}
): ChartDomain {
  const fallback: AnnotationOutOfRange = options.outOfRange ?? 'clip';
  let min = domain.min;
  let max = domain.max;

  for (const annotation of annotations) {
    if (annotation.axis !== axis) continue;
    if (annotation.visible === false) continue;
    if ((annotation.outOfRange ?? fallback) !== 'extend') continue;

    const values =
      annotation.kind === 'line'
        ? [annotation.value]
        : [annotation.from, annotation.to];

    for (const value of values) {
      const resolved = resolveAnnotationValue(value, options.categories);
      if (resolved === undefined) continue;
      if (resolved < min) min = resolved;
      if (resolved > max) max = resolved;
    }
  }

  if (min === domain.min && max === domain.max) return domain;

  return { min, max };
}
