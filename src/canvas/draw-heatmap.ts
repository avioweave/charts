import type { HeatmapRamp } from './heatmap-ramp.ts';
import type { HeatmapPlacementOptions } from './resolve-heatmap-placement.ts';
import { DEFAULT_HEATMAP_RAMP } from './heatmap-ramp.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import { prepareCanvas } from './prepare-canvas.ts';
import type { ChartColors } from './chart-colors.ts';
import { resolveChartColors } from './chart-colors.ts';
import { resolveHeatmapPlacement } from './resolve-heatmap-placement.ts';
import { toHeatmapPixels } from './heatmap-pixels.ts';

export type DrawHeatmapOptions = HeatmapPlacementOptions & {
  width: number;
  height: number;
  /** Row-major grid of values, conventionally 0..1. */
  values: readonly number[];
  columns: number;
  rows: number;
  /** Value to RGB. Defaults to the shade ramp foundation already uses. */
  ramp?: HeatmapRamp;
};

/**
 * Paint a value grid centered inside the canvas at an integer cell scale.
 *
 * One `ImageData` is built at grid resolution and blown up with smoothing
 * off, so a cell stays a crisp square instead of being blurred into its
 * neighbors. Nothing here knows where the values came from.
 */
export function drawHeatmap(
  canvas: HTMLCanvasElement,
  options: DrawHeatmapOptions,
  colors?: ChartColors
) {
  const context = prepareCanvas(canvas, options.width, options.height);
  if (!context) {
    return;
  }

  const resolvedColors = colors ?? resolveChartColors(canvas);
  fillCanvasBackground(
    context,
    options.width,
    options.height,
    resolvedColors.background
  );

  const columns = Math.max(0, Math.floor(options.columns));
  const rows = Math.max(0, Math.floor(options.rows));
  if (columns === 0 || rows === 0) {
    return;
  }

  const placement = resolveHeatmapPlacement(
    options.width,
    options.height,
    columns,
    rows,
    options.scale === undefined ? {} : { scale: options.scale }
  );

  const image = context.createImageData(columns, rows);
  image.data.set(
    toHeatmapPixels(
      options.values,
      columns,
      rows,
      options.ramp ?? DEFAULT_HEATMAP_RAMP
    )
  );

  context.imageSmoothingEnabled = false;

  if (placement.scale === 1) {
    context.putImageData(image, placement.x, placement.y);
    return;
  }

  // putImageData ignores scaling, so the grid goes through a bitmap first.
  const source = createSourceCanvas(canvas, columns, rows);
  const sourceContext = source?.getContext('2d');
  if (!source || !sourceContext) {
    context.putImageData(image, placement.x, placement.y);
    return;
  }

  sourceContext.putImageData(image, 0, 0);
  context.drawImage(
    source,
    placement.x,
    placement.y,
    placement.width,
    placement.height
  );
}

function createSourceCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): HTMLCanvasElement | null {
  const document = canvas.ownerDocument as Document | null;
  if (!document || typeof document.createElement !== 'function') {
    return null;
  }

  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  return source;
}
