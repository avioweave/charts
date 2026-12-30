import type { ChartXValue } from '../series/chart-series-types.ts';

/**
 * Renderer-independent interaction model.
 *
 * A hit target is a mark that already knows where it landed in pixel space.
 * Nothing here reads the DOM, a canvas, or an event object: consumers project
 * their data once, then reuse the same targets for pointer, touch, and
 * keyboard interaction.
 */

/** Pixel-space coordinate. */
export type ChartPointerPosition = {
  x: number;
  y: number;
};

/** How a target claims space. Points hit by radius, rects by their bounds. */
export type ChartHitShape = 'point' | 'rect';

/** One interactive mark, keyed by the stable ids from the series model. */
export type ChartHitTarget<TMeta = unknown> = {
  seriesId: string;
  /** Position in the original series array, stable across hidden series. */
  seriesIndex: number;
  pointId: string;
  pointIndex: number;
  shape: ChartHitShape;
  /** Center for `point`, center of the bounds for `rect`. */
  x: number;
  y: number;
  /** Hit radius for `point` shapes. */
  radius: number;
  /** Bounds for `rect` shapes, absent for `point`. */
  rect?: ChartHitRect;
  /** Value behind the mark. `null` is a real missing value, not a miss. */
  value: number | null;
  /** Domain x/category the mark sits at, when the chart type has one. */
  xValue?: ChartXValue;
  seriesName?: string;
  label?: string;
  metadata?: TMeta;
};

export type ChartHitRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A target plus how far the pointer was from it. Inside a rect is `0`. */
export type ChartHit<TMeta = unknown> = {
  target: ChartHitTarget<TMeta>;
  distance: number;
};

/**
 * Hover/focus is transient; selection persists. They are stored separately so
 * a consumer can render "hovered but not selected" without inventing a rule.
 */
export type ChartInteractionState = {
  /** Point currently under the pointer or keyboard focus. */
  hovered: ChartPointRef | null;
  /** Points the consumer has committed to, in insertion order. */
  selectedPoints: readonly ChartPointRef[];
  /** Series the consumer has committed to, in insertion order. */
  selectedSeries: readonly string[];
};

/** Identity of one point, independent of where it currently renders. */
export type ChartPointRef = {
  seriesId: string;
  pointId: string;
};

/** Rows a tooltip renders. The core returns data; formatting is the edge's job. */
export type ChartTooltipEntry<TMeta = unknown> = {
  seriesId: string;
  seriesName?: string;
  pointId: string;
  label?: string;
  value: number | null;
  x: number;
  y: number;
  metadata?: TMeta;
};

export type ChartTooltipModel<TMeta = unknown> = {
  /** Domain x shared by every entry, when the targets agree on one. */
  xValue?: ChartXValue;
  /** Anchor in pixel space: the x column, and the topmost entry's y. */
  x: number;
  y: number;
  entries: readonly ChartTooltipEntry<TMeta>[];
};
