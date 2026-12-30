import type { ChartAnnotation } from '../annotation/annotation-types.ts';
import type {
  ChartXValue,
  XYChartSeries,
} from '../series/chart-series-types.ts';
import type {
  ChartAnnotationSummary,
  ChartSummaryModel,
  ChartValueFormatter,
  ChartXFormatter,
} from './a11y-types.ts';
import { formatChartValue, formatChartX } from './format-chart-value.ts';
import { countText, summarizeChartSeries } from './summarize-chart-series.ts';

/** Axis facts the summary can state without recomputing a scale. */
export type SummaryAxis = {
  title?: string;
  /** Rendered as "from X to Y". Both are needed or neither is used. */
  min?: ChartXValue;
  max?: ChartXValue;
  /** Appended to `min`/`max`, e.g. `'ms'`. */
  unit?: string;
};

export type BuildChartSummaryOptions = {
  /** Chart kind as a noun, e.g. `'line chart'`. Defaults to `'chart'`. */
  chartKind?: string;
  xAxis?: SummaryAxis;
  yAxis?: SummaryAxis;
  annotations?: readonly ChartAnnotation[];
  formatValue?: ChartValueFormatter;
  formatX?: ChartXFormatter;
  /** Unit appended to series values. */
  unit?: string;
  /** Included in the headline when supplied. */
  title?: string;
};

/**
 * Deterministic textual summary of a chart.
 *
 * Only **visible** series are summarized — a description that talks about a
 * series the sighted reader toggled off describes a different chart. Hidden
 * series are counted in the headline so the reader knows they exist.
 *
 * Output depends on data and options alone: no locale, no clock, no ordering
 * surprises. The same dataset summarizes identically on every machine.
 */
export function buildChartSummary<TX extends ChartXValue>(
  series: readonly XYChartSeries<TX>[],
  options: BuildChartSummaryOptions = {}
): ChartSummaryModel {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const visible = series.filter((entry) => entry.visible !== false);
  const hiddenCount = series.length - visible.length;

  const summaries = visible.map((entry, index) =>
    summarizeChartSeries(entry, index, {
      formatValue,
      formatX,
      unit: options.unit,
    })
  );

  const axes = [
    axisText('X axis', options.xAxis, formatX),
    axisText('Y axis', options.yAxis, formatX),
  ].filter((text): text is string => text !== undefined);

  const annotations = (options.annotations ?? [])
    .filter((annotation) => annotation.visible !== false)
    .map((annotation) => annotationSummary(annotation, formatX));

  const headline = buildHeadline(
    options.chartKind ?? 'chart',
    options.title,
    summaries.length,
    hiddenCount,
    summaries.reduce((total, entry) => total + entry.pointCount, 0)
  );

  const text = [
    headline,
    ...axes,
    ...summaries.map((entry) => entry.text),
    ...annotations.map((entry) => entry.text),
  ].join(' ');

  return { headline, axes, series: summaries, annotations, text };
}

function buildHeadline(
  chartKind: string,
  title: string | undefined,
  seriesCount: number,
  hiddenCount: number,
  pointCount: number
): string {
  const named =
    title === undefined || title.trim() === ''
      ? chartKind
      : `${chartKind} titled “${title.trim()}”`;

  if (seriesCount === 0) {
    return hiddenCount > 0
      ? `${capitalize(named)} with no visible series; ${countText(hiddenCount, 'series')} hidden.`
      : `${capitalize(named)} with no data.`;
  }

  const hidden =
    hiddenCount > 0 ? `, ${countText(hiddenCount, 'series')} hidden` : '';

  return (
    `${capitalize(named)} with ${seriesText(seriesCount)}` +
    ` and ${countText(pointCount, 'point')}${hidden}.`
  );
}

/** `series` is its own plural, so `countText` cannot be reused here. */
function seriesText(count: number): string {
  return `${count} series`;
}

function axisText(
  role: string,
  axis: SummaryAxis | undefined,
  formatX: ChartXFormatter
): string | undefined {
  if (axis === undefined) return undefined;

  const title = axis.title?.trim();
  const range =
    axis.min === undefined || axis.max === undefined
      ? undefined
      : rangeText(axis.min, axis.max, axis.unit, formatX);

  if (title === undefined || title === '') {
    return range === undefined ? undefined : `${role} ranges ${range}.`;
  }

  return range === undefined
    ? `${role}: ${title}.`
    : `${role}: ${title}, ${range}.`;
}

function rangeText(
  min: ChartXValue,
  max: ChartXValue,
  rawUnit: string | undefined,
  formatX: ChartXFormatter
): string {
  const unit = rawUnit === undefined || rawUnit === '' ? '' : ` ${rawUnit}`;

  return `from ${formatX(min)}${unit} to ${formatX(max)}${unit}`;
}

const TONE_TEXT = {
  neutral: 'Reference',
  info: 'Note',
  success: 'Target',
  warning: 'Warning',
  danger: 'Limit',
} as const;

function annotationSummary(
  annotation: ChartAnnotation,
  formatX: ChartXFormatter
): ChartAnnotationSummary {
  const tone = annotation.tone ?? 'neutral';
  const lead = TONE_TEXT[tone];
  const label = annotation.label?.text.trim();
  const named =
    label === undefined || label === '' ? lead : `${lead}: ${label}`;
  const where =
    annotation.kind === 'line'
      ? `at ${formatX(annotation.value)}`
      : `from ${formatX(annotation.from)} to ${formatX(annotation.to)}`;

  return {
    annotationId: annotation.id,
    tone,
    text: `${named} on the ${annotation.axis} axis ${where}.`,
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
