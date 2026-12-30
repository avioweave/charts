import type { ElementSize } from './observe-element-size.ts';

export type ResponsiveSizeOptions = {
  /** Smallest width to render. Defaults to 1. */
  minWidth?: number;
  /** Smallest height to render. Defaults to 1. */
  minHeight?: number;
  /** Largest width to render. Unbounded by default. */
  maxWidth?: number;
  /** Largest height to render. Unbounded by default. */
  maxHeight?: number;
  /**
   * Width divided by height. When set, height is derived from the measured
   * width, so the chart keeps its shape as the container changes.
   */
  aspectRatio?: number;
  /** Fallback height used when the container reports none. Defaults to 150. */
  fallbackHeight?: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Turn a measured container size into the size a chart should render at.
 *
 * Applies minimums, optional maximums, and an optional aspect ratio. Height
 * falls back to a default when the container is height-less, which is the
 * common case for a block-level chart in a flow layout.
 */
export function resolveResponsiveSize(
  measured: ElementSize,
  options: ResponsiveSizeOptions = {}
): ElementSize {
  const minWidth = Math.max(1, options.minWidth ?? 1);
  const minHeight = Math.max(1, options.minHeight ?? 1);
  const maxWidth = options.maxWidth ?? Number.POSITIVE_INFINITY;
  const maxHeight = options.maxHeight ?? Number.POSITIVE_INFINITY;
  const fallbackHeight = options.fallbackHeight ?? 150;

  const width = clamp(
    Math.floor(measured.width) || minWidth,
    minWidth,
    Math.max(minWidth, maxWidth)
  );

  const aspectRatio = options.aspectRatio;
  const rawHeight =
    aspectRatio !== undefined && aspectRatio > 0
      ? width / aspectRatio
      : Math.floor(measured.height) || fallbackHeight;

  const height = clamp(
    Math.round(rawHeight),
    minHeight,
    Math.max(minHeight, maxHeight)
  );

  return { width, height };
}
