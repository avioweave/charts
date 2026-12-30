import type {
  ChartSeries,
  ChartXValue,
  XYChartPoint,
} from '../series/chart-series-types.ts';
import type {
  AnnotationLabel,
  AnnotationTone,
  ReferenceLineAnnotation,
} from './annotation-types.ts';

export type ExtremaOptions = {
  /** Defaults to `'record'`, giving ids `record-min` and `record-max`. */
  idPrefix?: string;
  minLabel?: string;
  maxLabel?: string;
  minTone?: AnnotationTone;
  maxTone?: AnnotationTone;
  /** Include series with `visible: false`. Defaults to false. */
  includeHidden?: boolean;
};

function line(
  id: string,
  value: number,
  tone: AnnotationTone,
  text: string | undefined
): ReferenceLineAnnotation {
  const label: AnnotationLabel | undefined = text ? { text } : undefined;

  return {
    kind: 'line',
    id,
    axis: 'y',
    value,
    tone,
    lineStyle: 'dotted',
    label,
  };
}

/**
 * Low and high water marks across a series list, as ordinary reference lines.
 *
 * Not a separate rendering system — the result goes through
 * `computeAnnotationGeometry` like any other annotation. Missing (`null`) and
 * non-finite y values are skipped; a list with nothing plottable yields no
 * annotations rather than a pair pinned to zero.
 */
export function createExtremaAnnotations<TX extends ChartXValue = number>(
  seriesList: readonly ChartSeries<XYChartPoint<TX>>[],
  options: ExtremaOptions = {}
): ReferenceLineAnnotation[] {
  const prefix = options.idPrefix ?? 'record';
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (const series of seriesList) {
    if (series.visible === false && !options.includeHidden) continue;
    for (const point of series.points) {
      const y = point.y;
      if (y === null || !Number.isFinite(y)) continue;
      if (y < min) min = y;
      if (y > max) max = y;
    }
  }

  if (min > max) return [];

  return [
    line(`${prefix}-min`, min, options.minTone ?? 'neutral', options.minLabel),
    line(`${prefix}-max`, max, options.maxTone ?? 'success', options.maxLabel),
  ];
}
