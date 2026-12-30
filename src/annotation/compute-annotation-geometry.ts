import type { ChartPlotArea, ChartScale } from '../chart-layout.ts';
import { computeAnnotationLabelBounds } from './annotation-label-bounds.ts';
import { resolveAnnotationValue } from './resolve-annotation-value.ts';
import type {
  AnnotationAxis,
  AnnotationGeometry,
  AnnotationGeometryResult,
  AnnotationLayoutInput,
  AnnotationOutOfRange,
  ChartAnnotation,
} from './annotation-types.ts';

type AxisSetup = {
  scale: ChartScale;
  categories?: readonly string[];
  /** Pixel bounds of the plot along this axis, low value first. */
  min: number;
  max: number;
};

function axisSetup(
  axis: AnnotationAxis,
  input: AnnotationLayoutInput
): AxisSetup | undefined {
  const { plotArea } = input;

  if (axis === 'x') {
    if (!input.xScale) return undefined;
    return {
      scale: input.xScale,
      categories: input.xCategories,
      min: plotArea.x,
      max: plotArea.x + plotArea.width,
    };
  }

  if (!input.yScale) return undefined;
  return {
    scale: input.yScale,
    categories: input.yCategories,
    min: plotArea.y,
    max: plotArea.y + plotArea.height,
  };
}

function isOutside(position: number, setup: AxisSetup): boolean {
  return position < setup.min || position > setup.max;
}

function clampToPlot(position: number, setup: AxisSetup): number {
  return Math.min(Math.max(position, setup.min), setup.max);
}

function spanGeometry(
  axis: AnnotationAxis,
  low: number,
  high: number,
  plotArea: ChartPlotArea
): { x: number; y: number; width: number; height: number } {
  if (axis === 'y') {
    return {
      x: plotArea.x,
      y: low,
      width: plotArea.width,
      height: high - low,
    };
  }

  return {
    x: low,
    y: plotArea.y,
    width: high - low,
    height: plotArea.height,
  };
}

/**
 * Resolve annotations into pixel geometry against a chart's own scales.
 *
 * Nothing here changes a domain: `outOfRange: 'extend'` means "leave the
 * position where the scale put it, outside the plot if need be" and assumes the
 * caller already widened the domain with `extendDomainForAnnotations`. `'clip'`
 * pulls coordinates back to the plot edge and flags `clipped`; `'hide'` drops
 * the annotation. Input order is preserved so overlapping annotations stack
 * predictably, and a repeated id keeps its first occurrence.
 */
export function computeAnnotationGeometry<TMeta = unknown>(
  annotations: readonly ChartAnnotation<TMeta>[],
  input: AnnotationLayoutInput
): AnnotationGeometryResult<TMeta> {
  const fallbackOutOfRange: AnnotationOutOfRange = input.outOfRange ?? 'clip';
  const seen = new Set<string>();
  const duplicateAnnotationIds: string[] = [];
  const droppedAnnotationIds: string[] = [];
  const resolved: AnnotationGeometry<TMeta>[] = [];

  for (const annotation of annotations) {
    if (seen.has(annotation.id)) {
      duplicateAnnotationIds.push(annotation.id);
      continue;
    }
    seen.add(annotation.id);

    if (annotation.visible === false) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }

    const setup = axisSetup(annotation.axis, input);
    if (!setup) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }

    const outOfRange = annotation.outOfRange ?? fallbackOutOfRange;
    const tone = annotation.tone ?? 'neutral';
    const values =
      annotation.kind === 'line'
        ? [annotation.value]
        : [annotation.from, annotation.to];
    const positions: number[] = [];

    for (const value of values) {
      const resolved = resolveAnnotationValue(value, setup.categories);
      if (resolved === undefined) break;
      positions.push(setup.scale.scale(resolved));
    }

    if (positions.length !== values.length) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }
    const outside = positions.some((p) => isOutside(p, setup));

    if (outside && outOfRange === 'hide') {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }

    const clipping = outside && outOfRange === 'clip';
    const placed = clipping
      ? positions.map((p) => clampToPlot(p, setup))
      : positions;

    if (annotation.kind === 'line') {
      const [position = 0] = placed;
      const span = spanGeometry(
        annotation.axis,
        position,
        position,
        input.plotArea
      );

      resolved.push({
        kind: 'line',
        id: annotation.id,
        axis: annotation.axis,
        tone,
        lineStyle: annotation.lineStyle ?? 'dashed',
        position,
        x1: span.x,
        y1: span.y,
        x2: span.x + span.width,
        y2: span.y + span.height,
        label: annotation.label,
        labelBounds: annotation.label
          ? computeAnnotationLabelBounds(
              annotation.label,
              annotation.axis,
              position,
              position,
              input.plotArea
            )
          : undefined,
        clipped: clipping,
        metadata: annotation.metadata,
      });
      continue;
    }

    const [first = 0, second = 0] = placed;
    const start = Math.min(first, second);
    const end = Math.max(first, second);

    // Clipping can collapse a band that lies entirely off one edge. A
    // zero-width rectangle pinned to the edge would read as a real band.
    if (clipping && start === end) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }

    const span = spanGeometry(annotation.axis, start, end, input.plotArea);

    resolved.push({
      kind: 'range',
      id: annotation.id,
      axis: annotation.axis,
      tone,
      start,
      end,
      ...span,
      label: annotation.label,
      labelBounds: annotation.label
        ? computeAnnotationLabelBounds(
            annotation.label,
            annotation.axis,
            start,
            end,
            input.plotArea
          )
        : undefined,
      clipped: clipping,
      metadata: annotation.metadata,
    });
  }

  return {
    annotations: resolved,
    duplicateAnnotationIds,
    droppedAnnotationIds,
  };
}
