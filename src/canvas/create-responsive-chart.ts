import type { ChartRendererSpec } from './chart-renderer-types.ts';
import type { ElementSize } from './observe-element-size.ts';
import type { ResponsiveSizeOptions } from './resolve-responsive-size.ts';
import { observeElementSize } from './observe-element-size.ts';
import { renderChartSpec } from './chart-spec-factories.ts';
import { resolveResponsiveSize } from './resolve-responsive-size.ts';

export type ResponsiveChartOptions = ResponsiveSizeOptions & {
  /**
   * Element whose size drives the chart. Defaults to the canvas parent, which
   * is what you want when the canvas is stretched to fill a wrapper.
   */
  container?: Element | null;
  /** Called after each redraw with the size actually rendered. */
  onResize?: (size: ElementSize) => void;
};

export type ResponsiveChartHandle = {
  /** Redraw at the current container size. */
  redraw: () => void;
  /** Draw a different spec, reusing the current size. */
  setSpec: (buildSpec: (size: ElementSize) => ChartRendererSpec) => void;
  /** Size most recently rendered. */
  getSize: () => ElementSize;
  /** Stop observing and release the observer. */
  dispose: () => void;
};

/**
 * Keep a canvas chart sized to its container.
 *
 * `buildSpec` receives the resolved render size and returns the spec to draw,
 * so data normalization (bar compression, scatter point budget) is recomputed
 * for the new size rather than being stretched from a stale bitmap.
 *
 * The canvas is drawn in stretch mode, so its CSS box is controlled by the
 * container while the backing store matches the device pixel ratio.
 */
export function createResponsiveChart(
  canvas: HTMLCanvasElement,
  buildSpec: (size: ElementSize) => ChartRendererSpec,
  options: ResponsiveChartOptions = {}
): ResponsiveChartHandle {
  const { container, onResize, ...sizeOptions } = options;
  const target = container ?? canvas.parentElement ?? canvas;

  let currentBuildSpec = buildSpec;
  let currentSize: ElementSize = { width: 0, height: 0 };
  let isDisposed = false;

  const draw = (measured: ElementSize) => {
    if (isDisposed) return;

    const size = resolveResponsiveSize(measured, sizeOptions);
    currentSize = size;

    renderChartSpec(canvas, currentBuildSpec(size), { stretch: true });
    onResize?.(size);
  };

  const stopObserving = observeElementSize(target, draw);

  return {
    redraw() {
      if (isDisposed) return;

      draw(
        target === canvas
          ? currentSize
          : { width: target.clientWidth, height: target.clientHeight }
      );
    },
    setSpec(nextBuildSpec) {
      if (isDisposed) return;

      currentBuildSpec = nextBuildSpec;
      renderChartSpec(canvas, currentBuildSpec(currentSize), {
        stretch: true,
      });
    },
    getSize() {
      return currentSize;
    },
    dispose() {
      if (isDisposed) return;

      isDisposed = true;
      stopObserving();
    },
  };
}
