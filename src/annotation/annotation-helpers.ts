import type { ChartXValue } from '../series/chart-series-types.ts';
import type {
  AnnotationAxis,
  AnnotationLabel,
  AnnotationTone,
  RangeAnnotation,
  ReferenceLineAnnotation,
} from './annotation-types.ts';

export type ThresholdOptions<TMeta = unknown> = {
  axis?: AnnotationAxis;
  tone?: AnnotationTone;
  label?: string | AnnotationLabel;
  metadata?: TMeta;
};

function toLabel(
  label: string | AnnotationLabel | undefined
): AnnotationLabel | undefined {
  if (label === undefined) return undefined;
  return typeof label === 'string' ? { text: label } : label;
}

/**
 * A limit the data should stay under or over: capacity, danger level, quota.
 *
 * Defaults to the y axis because a threshold is nearly always a value, not a
 * moment. Zero and negative values are ordinary inputs.
 */
export function createThresholdAnnotation<TMeta = unknown>(
  id: string,
  value: ChartXValue,
  options: ThresholdOptions<TMeta> = {}
): ReferenceLineAnnotation<TMeta> {
  return {
    kind: 'line',
    id,
    axis: options.axis ?? 'y',
    value,
    tone: options.tone ?? 'warning',
    lineStyle: 'dashed',
    label: toLabel(options.label),
    metadata: options.metadata,
  };
}

/** A target to reach rather than a limit to avoid. Reads as success. */
export function createGoalAnnotation<TMeta = unknown>(
  id: string,
  value: ChartXValue,
  options: ThresholdOptions<TMeta> = {}
): ReferenceLineAnnotation<TMeta> {
  return {
    kind: 'line',
    id,
    axis: options.axis ?? 'y',
    value,
    tone: options.tone ?? 'success',
    lineStyle: 'dashed',
    label: toLabel(options.label),
    metadata: options.metadata,
  };
}

/**
 * A moment on the x axis: a patch, a release, a boss fight.
 *
 * Solid rather than dashed — an event happened, it is not a target.
 */
export function createEventMarkerAnnotation<TMeta = unknown>(
  id: string,
  value: ChartXValue,
  options: ThresholdOptions<TMeta> = {}
): ReferenceLineAnnotation<TMeta> {
  return {
    kind: 'line',
    id,
    axis: options.axis ?? 'x',
    value,
    tone: options.tone ?? 'info',
    lineStyle: 'solid',
    label: toLabel(options.label) ?? undefined,
    metadata: options.metadata,
  };
}

/** A band worth calling out: a safe zone, a selected window, a record era. */
export function createBandAnnotation<TMeta = unknown>(
  id: string,
  from: ChartXValue,
  to: ChartXValue,
  options: ThresholdOptions<TMeta> = {}
): RangeAnnotation<TMeta> {
  return {
    kind: 'range',
    id,
    axis: options.axis ?? 'y',
    from,
    to,
    tone: options.tone ?? 'info',
    label: toLabel(options.label),
    metadata: options.metadata,
  };
}
