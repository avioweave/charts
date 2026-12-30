import type { ChartPlotArea } from '../chart-layout.ts';
import type {
  AnnotationAxis,
  AnnotationBounds,
  AnnotationLabel,
} from './annotation-types.ts';

/** Matches the axis module's estimate so labels line up across both layers. */
export const ANNOTATION_LABEL_HEIGHT = 14;
export const ANNOTATION_LABEL_WIDTH_PER_CHAR = 7;

export function estimateAnnotationLabelSize(text: string): {
  width: number;
  height: number;
} {
  return {
    width: text.length * ANNOTATION_LABEL_WIDTH_PER_CHAR,
    height: ANNOTATION_LABEL_HEIGHT,
  };
}

/** Keep a label box inside the plot area so renderers never clip the text. */
function clampSpan(
  start: number,
  size: number,
  min: number,
  max: number
): number {
  if (size >= max - min) return min;
  return Math.min(Math.max(start, min), max - size);
}

/**
 * Bounds for a label on an annotation spanning the plot.
 *
 * `placement` runs along the annotation's own span — horizontally for a y
 * annotation, vertically for an x one. `side` picks which side of `low`/`high`
 * the box sits on. A line passes the same position for both edges; a range
 * passes its two edges and the label lands inside the band.
 */
export function computeAnnotationLabelBounds(
  label: AnnotationLabel,
  axis: AnnotationAxis,
  low: number,
  high: number,
  plotArea: ChartPlotArea
): AnnotationBounds {
  const { width, height } = estimateAnnotationLabelSize(label.text);
  const placement = label.placement ?? 'end';
  const side = label.side ?? 'before';
  const isBand = high > low;

  const plotRight = plotArea.x + plotArea.width;
  const plotBottom = plotArea.y + plotArea.height;

  if (axis === 'y') {
    const spanStart =
      placement === 'start'
        ? plotArea.x
        : placement === 'middle'
          ? plotArea.x + (plotArea.width - width) / 2
          : plotRight - width;

    // Inside a band; clear of the line otherwise.
    const top = isBand
      ? side === 'before'
        ? low
        : high - height
      : side === 'before'
        ? low - height
        : high;

    return {
      x: clampSpan(spanStart, width, plotArea.x, plotRight),
      y: clampSpan(top, height, plotArea.y, plotBottom),
      width,
      height,
    };
  }

  const spanStart =
    placement === 'start'
      ? plotArea.y
      : placement === 'middle'
        ? plotArea.y + (plotArea.height - height) / 2
        : plotBottom - height;

  const left = isBand
    ? side === 'before'
      ? low
      : high - width
    : side === 'before'
      ? low - width
      : high;

  return {
    x: clampSpan(left, width, plotArea.x, plotRight),
    y: clampSpan(spanStart, height, plotArea.y, plotBottom),
    width,
    height,
  };
}
