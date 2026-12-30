/**
 * Headless annotation model: goals, thresholds, records, events, and selected
 * ranges. Annotations are plain data resolved against the same scales and plot
 * area as the chart they sit on, so a renderer only ever draws returned bounds.
 */

import type { ChartPlotArea, ChartScale } from '../chart-layout.ts';
import type { ChartXValue } from '../series/chart-series-types.ts';

/** Meaning, not color. A theme maps tone onto its own palette. */
export type AnnotationTone =
  'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Which axis the annotation is measured against. */
export type AnnotationAxis = 'x' | 'y';

/** What to do when an annotation falls outside the current domain. */
export type AnnotationOutOfRange = 'clip' | 'hide' | 'extend';

/** Line weight, semantic rather than a pixel count. */
export type AnnotationLineStyle = 'solid' | 'dashed' | 'dotted';

/** Where a label sits along the annotation. */
export type AnnotationLabelPlacement = 'start' | 'middle' | 'end';

/** Which side of the line or range edge the label sits on. */
export type AnnotationLabelSide = 'before' | 'after';

export type AnnotationLabel = {
  text: string;
  placement?: AnnotationLabelPlacement;
  side?: AnnotationLabelSide;
};

type AnnotationBase<TMeta = unknown> = {
  /** Stable across recomputes. Duplicates are dropped, first occurrence wins. */
  id: string;
  axis: AnnotationAxis;
  tone?: AnnotationTone;
  label?: AnnotationLabel;
  /** Defaults to true. Hidden annotations are dropped, not just styled. */
  visible?: boolean;
  outOfRange?: AnnotationOutOfRange;
  metadata?: TMeta;
};

/** A single reference value: a goal, a threshold, a record, an event date. */
export type ReferenceLineAnnotation<TMeta = unknown> = AnnotationBase<TMeta> & {
  kind: 'line';
  value: ChartXValue;
  lineStyle?: AnnotationLineStyle;
};

/** A closed interval: a safe band, a danger band, a selected window. */
export type RangeAnnotation<TMeta = unknown> = AnnotationBase<TMeta> & {
  kind: 'range';
  from: ChartXValue;
  to: ChartXValue;
};

export type ChartAnnotation<TMeta = unknown> =
  ReferenceLineAnnotation<TMeta> | RangeAnnotation<TMeta>;

export type AnnotationBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type ResolvedBase<TMeta> = {
  id: string;
  axis: AnnotationAxis;
  tone: AnnotationTone;
  label: AnnotationLabel | undefined;
  /** Absent when the annotation has no label. */
  labelBounds: AnnotationBounds | undefined;
  /** True when `outOfRange: 'clip'` pulled a coordinate back to the plot edge. */
  clipped: boolean;
  metadata?: TMeta;
};

/** A reference line resolved to pixel endpoints spanning the plot area. */
export type AnnotationLineGeometry<TMeta = unknown> = ResolvedBase<TMeta> & {
  kind: 'line';
  lineStyle: AnnotationLineStyle;
  /** Pixel position along `axis`. Equals `x1`/`x2` on x, `y1`/`y2` on y. */
  position: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

/** A range resolved to a rectangle clipped to the plot area. */
export type AnnotationRangeGeometry<TMeta = unknown> = ResolvedBase<TMeta> & {
  kind: 'range';
  /** Pixel positions of the low and high edges along `axis`, low first. */
  start: number;
  end: number;
} & AnnotationBounds;

export type AnnotationGeometry<TMeta = unknown> =
  AnnotationLineGeometry<TMeta> | AnnotationRangeGeometry<TMeta>;

/** Scales and bounds an annotation is resolved against. */
export type AnnotationLayoutInput = {
  plotArea: ChartPlotArea;
  /** Required for `axis: 'x'` annotations. */
  xScale?: ChartScale;
  /** Required for `axis: 'y'` annotations. */
  yScale?: ChartScale;
  /** Category order for the x axis, used to resolve string values to indexes. */
  xCategories?: readonly string[];
  /** Category order for the y axis. */
  yCategories?: readonly string[];
  /** Applied when an annotation does not set its own. Defaults to `'clip'`. */
  outOfRange?: AnnotationOutOfRange;
};

export type AnnotationGeometryResult<TMeta = unknown> = {
  annotations: readonly AnnotationGeometry<TMeta>[];
  /** Ids seen more than once. Only the first occurrence is kept. */
  duplicateAnnotationIds: readonly string[];
  /** Ids dropped because they resolved to no usable position. */
  droppedAnnotationIds: readonly string[];
};
