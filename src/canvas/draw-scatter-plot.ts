import type { ChartColors } from './chart-colors.ts';
import type { ScatterPlotRendererInput } from './chart-renderer-types.ts';
import { resolveChartColors } from './chart-colors.ts';
import {
  resolveChartSeriesPalette,
  pickSeriesColor,
} from './chart-series-colors.ts';
import { getChartBounds } from './chart-bounds.ts';
import { drawGrid } from './draw-grid.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import { prepareCanvas } from './prepare-canvas.ts';

export function drawScatterPlot(
  canvas: HTMLCanvasElement,
  options: ScatterPlotRendererInput,
  canvasOptions: PrepareCanvasOptions = {},
  colors?: ChartColors
) {
  const context = prepareCanvas(
    canvas,
    options.width,
    options.height,
    canvasOptions
  );
  if (!context) {
    return;
  }

  const resolvedColors = colors ?? resolveChartColors(canvas);
  const palette =
    resolvedColors.palette && resolvedColors.palette.length > 0
      ? resolvedColors.palette
      : resolveChartSeriesPalette(canvas);
  fillCanvasBackground(
    context,
    options.width,
    options.height,
    resolvedColors.background
  );
  const chartBounds = getChartBounds(options.width, options.height);
  drawGrid(
    context,
    options.width,
    options.height,
    chartBounds,
    4,
    resolvedColors.grid
  );

  if (options.series && options.series.length > 0) {
    const visible = options.series.filter((s) => s.visible !== false);

    const allX: number[] = [];
    const allY: number[] = [];
    for (const s of visible) {
      for (const p of s.points) {
        if (p.y === null) continue;
        allX.push(p.x);
        allY.push(p.y);
      }
    }

    if (allX.length > 0) {
      const xMin = Math.min(...allX);
      const xMax = Math.max(...allX);
      const yMin = Math.min(...allY);
      const yMax = Math.max(...allY);
      const xRange = xMax - xMin || 1;
      const yRange = yMax - yMin || 1;

      for (let si = 0; si < visible.length; si += 1) {
        const series = visible[si]!;
        const seriesColor = pickSeriesColor(palette, si);

        for (const point of series.points) {
          if (point.y === null) continue;

          const pointColor = point.style?.color ?? seriesColor;
          context.fillStyle = pointColor;

          const px =
            chartBounds.padding.left +
            ((point.x - xMin) / xRange) * chartBounds.chartWidth;
          const py =
            options.height -
            chartBounds.padding.bottom -
            ((point.y - yMin) / yRange) * chartBounds.chartHeight;
          context.fillRect(px - 1, py - 1, 3, 3);
        }
      }
    }
  } else {
    const points = options.points ?? [];
    context.fillStyle = resolvedColors.point;
    for (const point of points) {
      const x = chartBounds.padding.left + point.x * chartBounds.chartWidth;
      const y =
        options.height -
        chartBounds.padding.bottom -
        point.y * chartBounds.chartHeight;
      context.fillRect(x, y, 2, 2);
    }
  }

  context.strokeStyle = resolvedColors.frame;
  context.lineWidth = 1;
  context.strokeRect(
    chartBounds.padding.left,
    chartBounds.padding.top,
    chartBounds.chartWidth,
    chartBounds.chartHeight
  );
}
