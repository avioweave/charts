import type { ChartPadding } from '../chart-layout.ts';
import {
  extentOf,
  padDomain,
  createLinearScale,
  createPlotArea,
  resolvePadding,
} from '../chart-layout.ts';
import type { ChartColors } from './chart-colors.ts';
import { resolveChartColors } from './chart-colors.ts';
import type { LineChartRendererInput } from './chart-renderer-types.ts';
import {
  resolveChartSeriesPalette,
  pickSeriesColor,
} from './chart-series-colors.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import { drawHorizontalGridLines } from './draw-grid.ts';
import { getChartBounds } from './chart-bounds.ts';
import { prepareCanvas } from './prepare-canvas.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import {
  computeLineAreaGeometry,
  type LineAreaGeometry,
} from './line-area-geometry.ts';

const SPARKLINE_PADDING: ChartPadding = {
  top: 2,
  right: 2,
  bottom: 2,
  left: 2,
};

export function drawLineChart(
  canvas: HTMLCanvasElement,
  input: LineChartRendererInput,
  canvasOptions: PrepareCanvasOptions = {},
  colors?: ChartColors
): LineAreaGeometry | null {
  const context = prepareCanvas(
    canvas,
    input.width,
    input.height,
    canvasOptions
  );
  if (!context) return null;

  const resolvedColors = colors ?? resolveChartColors(canvas);
  const palette =
    resolvedColors.palette && resolvedColors.palette.length > 0
      ? resolvedColors.palette
      : resolveChartSeriesPalette(canvas);

  fillCanvasBackground(
    context,
    input.width,
    input.height,
    resolvedColors.background
  );

  const padding = input.sparkline
    ? SPARKLINE_PADDING
    : resolvePadding(input.padding);
  const plotArea = createPlotArea({
    width: input.width,
    height: input.height,
    padding,
  });

  const allX: number[] = [];
  const allY: number[] = [];
  for (const s of input.series) {
    if (s.visible === false) continue;
    for (const point of s.points) {
      if (point.y === null) continue;
      allX.push(point.x);
      allY.push(point.y);
    }
  }

  if (input.area) {
    allY.push(input.baseline ?? 0);
  }

  if (allX.length === 0) {
    if (!input.sparkline) {
      const chartBounds = getChartBounds(input.width, input.height, padding);
      drawHorizontalGridLines(
        context,
        input.width,
        input.height,
        chartBounds,
        4,
        resolvedColors.grid
      );
    }
    return { segments: [], areas: [], markers: [] };
  }

  const xDomain = extentOf(allX);
  const yDomain = padDomain(extentOf(allY), 0.05);
  const xScale = createLinearScale(
    xDomain,
    plotArea.x,
    plotArea.x + plotArea.width
  );
  const yScale = createLinearScale(
    yDomain,
    plotArea.y + plotArea.height,
    plotArea.y
  );

  if (!input.sparkline) {
    const chartBounds = getChartBounds(input.width, input.height, padding);
    drawHorizontalGridLines(
      context,
      input.width,
      input.height,
      chartBounds,
      4,
      resolvedColors.grid
    );
  }

  const geometry = computeLineAreaGeometry(
    input.series,
    plotArea,
    xScale,
    yScale,
    {
      area: input.area,
      baseline: input.baseline,
      markers: input.markers,
      markerRadius: input.markerRadius,
    }
  );

  for (const polygon of geometry.areas) {
    const color = pickSeriesColor(palette, polygon.seriesIndex);
    context.fillStyle = color;
    context.globalAlpha = 0.2;
    context.beginPath();
    for (let i = 0; i < polygon.upper.length; i += 1) {
      const p = polygon.upper[i]!;
      if (i === 0) context.moveTo(p.x, p.y);
      else context.lineTo(p.x, p.y);
    }
    for (const p of polygon.lower) {
      context.lineTo(p.x, p.y);
    }
    context.closePath();
    context.fill();
    context.globalAlpha = 1;
  }

  for (const segment of geometry.segments) {
    const color = pickSeriesColor(palette, segment.seriesIndex);
    context.strokeStyle = color;
    context.lineWidth = input.sparkline ? 1.5 : 2;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.beginPath();
    for (let i = 0; i < segment.points.length; i += 1) {
      const p = segment.points[i]!;
      if (i === 0) context.moveTo(p.x, p.y);
      else context.lineTo(p.x, p.y);
    }
    context.stroke();
  }

  for (const marker of geometry.markers) {
    const color = pickSeriesColor(palette, marker.seriesIndex);
    context.fillStyle = color;
    context.beginPath();
    context.arc(marker.x, marker.y, marker.radius, 0, Math.PI * 2);
    context.fill();
  }

  if (!input.sparkline) {
    context.strokeStyle = resolvedColors.frame;
    context.lineWidth = 1;
    context.strokeRect(plotArea.x, plotArea.y, plotArea.width, plotArea.height);
  }

  return geometry;
}
