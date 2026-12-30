/**
 * Headless accessibility model: what a chart *means*, as text and tables.
 *
 * The package returns semantic models only. Rendering them into `aria-*`
 * attributes, a visually hidden table, or a live region stays with the
 * consumer, because DOM ownership does.
 */

import type { AnnotationTone } from '../annotation/annotation-types.ts';
import type { ChartXValue } from '../series/chart-series-types.ts';

/**
 * How a chart participates in the accessibility tree.
 *
 * - `decorative` — no meaning of its own; hide it and let nearby text carry it.
 * - `summary` — a static image with a name and a generated description.
 * - `interactive` — focusable marks with their own names, plus a description.
 */
export type ChartA11yMode = 'decorative' | 'summary' | 'interactive';

/** What a consumer asks for. Everything is optional; defaults are documented. */
export type ChartA11yOptions = {
  /** Explicit mode. Inferred when omitted. */
  mode?: ChartA11yMode;
  /** Short accessible name. Falls back to `title`. */
  label?: string;
  /** Rendered chart title. Used as the name when `label` is absent. */
  title?: string;
  /** Long description. Falls back to the generated summary. */
  description?: string;
  /** True when marks can be focused. Promotes an inferred mode to `interactive`. */
  interactive?: boolean;
  /** Force `decorative` regardless of everything else. */
  decorative?: boolean;
};

/**
 * Chart-level attributes a host copies onto its root element.
 *
 * `role` is `'img'` for a static chart and `'application'` for an interactive
 * one; a grid of focusable marks is not an image. A decorative chart carries
 * `ariaHidden` and nothing else, so no name leaks through.
 */
export type ChartA11yModel = {
  mode: ChartA11yMode;
  role: 'img' | 'application' | 'presentation';
  ariaHidden: boolean;
  /** Absent when decorative. */
  label: string | undefined;
  /** Absent when decorative or when no description could be built. */
  description: string | undefined;
  /** True when `description` came from the generated summary. */
  descriptionGenerated: boolean;
};

/** Turns a raw value into display text. Must be deterministic. */
export type ChartValueFormatter = (value: number) => string;

/** Turns an x value into display text. Must be deterministic. */
export type ChartXFormatter = (value: ChartXValue) => string;

/** Notable point picked out of a series for the summary. */
export type ChartSignificantPoint = {
  kind: 'first' | 'last' | 'minimum' | 'maximum';
  pointId: string;
  pointIndex: number;
  x: ChartXValue;
  value: number;
};

/** Direction of travel from the first value to the last. */
export type ChartTrend = 'rising' | 'falling' | 'flat' | 'unknown';

/** Deterministic statistics for one visible series. */
export type ChartSeriesSummary = {
  seriesId: string;
  /** Display name. Falls back to the series id. */
  name: string;
  seriesIndex: number;
  pointCount: number;
  /** Points whose value is `null`. */
  missingCount: number;
  /** Absent when every value is missing. */
  minimum: ChartSignificantPoint | undefined;
  maximum: ChartSignificantPoint | undefined;
  first: ChartSignificantPoint | undefined;
  last: ChartSignificantPoint | undefined;
  trend: ChartTrend;
  /** Sentence describing this series alone. */
  text: string;
};

/** One annotation as it appears in the summary. */
export type ChartAnnotationSummary = {
  annotationId: string;
  tone: AnnotationTone;
  text: string;
};

/** The full generated description, kept as parts so hosts can re-compose it. */
export type ChartSummaryModel = {
  /** Chart kind plus series and point counts. */
  headline: string;
  /** Axis titles and ranges. Empty when no axis info was supplied. */
  axes: readonly string[];
  series: readonly ChartSeriesSummary[];
  annotations: readonly ChartAnnotationSummary[];
  /** Every part joined into one deterministic paragraph. */
  text: string;
};

/** A column of the table view. */
export type ChartTableColumn = {
  key: string;
  header: string;
  /** `'x'` for the category/time column, `'series'` for a value column. */
  kind: 'x' | 'series';
  /** Present on `'series'` columns. */
  seriesId?: string;
};

/** One row. `cells` is aligned to `columns`; a missing value is `null`. */
export type ChartTableRow = {
  key: string;
  cells: readonly (string | null)[];
};

/** Table-shaped data for a visually hidden table or a details view. */
export type ChartTableModel = {
  caption: string;
  columns: readonly ChartTableColumn[];
  rows: readonly ChartTableRow[];
};

/** Accessible name and description for one focusable mark. */
export type ChartPointDescription = {
  seriesId: string;
  pointId: string;
  /** Stable DOM id fragment: `<seriesId>-<pointId>`, sanitized. */
  key: string;
  label: string;
  /** Position within the series, announced as "3 of 12". */
  positionText: string;
};
