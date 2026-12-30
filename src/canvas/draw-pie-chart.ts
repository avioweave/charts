import type { ChartColors } from './chart-colors.ts';
import { resolveChartColors } from './chart-colors.ts';
import {
  pickSeriesColor,
  resolveChartSeriesPalette,
} from './chart-series-colors.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import { getChartBounds } from './chart-bounds.ts';
import {
  DEFAULT_LEGEND_WIDTH,
  layoutPieLegend,
  type PieLegendEntry,
} from './pie-legend.ts';
import type { PieChartRendererInput } from './chart-renderer-types.ts';
import { computePieSlices } from './pie-slices.ts';
import { getPieSliceLabelPoint, resolvePieRings } from './pie-rings.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import { prepareCanvas } from './prepare-canvas.ts';

const LABEL_FONT = '11px system-ui, sans-serif';
const LEGEND_FONT = '12px system-ui, sans-serif';
const DEFAULT_LAYER_GAP = 2;

export function drawPieChart(
  canvas: HTMLCanvasElement,
  options: PieChartRendererInput,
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
  fillCanvasBackground(
    context,
    options.width,
    options.height,
    resolvedColors.background
  );

  const palette =
    options.palette ??
    (resolvedColors.palette && resolvedColors.palette.length > 0
      ? resolvedColors.palette
      : resolveChartSeriesPalette(canvas));
  const bounds = getChartBounds(options.width, options.height);
  const legendWidth = options.legend ? DEFAULT_LEGEND_WIDTH : 0;
  const plotWidth = Math.max(0, bounds.chartWidth - legendWidth);
  const center = {
    x: bounds.padding.left + plotWidth / 2,
    y: bounds.padding.top + bounds.chartHeight / 2,
  };
  const radius = Math.max(0, Math.min(plotWidth, bounds.chartHeight) / 2);
  const rings = resolvePieRings(options.layers.length, {
    radius,
    innerRadiusRatio: options.innerRadiusRatio,
    gap: options.layerGap ?? DEFAULT_LAYER_GAP,
  });

  options.layers.forEach((layer, layerIndex) => {
    const ring = rings[layerIndex];
    if (!ring) {
      return;
    }
    const slices = computePieSlices(layer.values, {
      startAngle: options.startAngle,
    });

    slices.forEach((slice) => {
      if (slice.ratio <= 0) {
        return;
      }

      context.fillStyle =
        layer.colors?.[slice.index] ?? pickSeriesColor(palette, slice.index);
      context.beginPath();
      if (ring.innerRadius > 0) {
        context.arc(
          center.x,
          center.y,
          ring.innerRadius,
          slice.startAngle,
          slice.endAngle
        );
        context.arc(
          center.x,
          center.y,
          ring.outerRadius,
          slice.endAngle,
          slice.startAngle,
          true
        );
      } else {
        context.moveTo(center.x, center.y);
        context.arc(
          center.x,
          center.y,
          ring.outerRadius,
          slice.startAngle,
          slice.endAngle
        );
      }
      context.closePath();
      context.fill();

      const label = layer.labels?.[slice.index];
      if (!label) {
        return;
      }
      const point = getPieSliceLabelPoint(slice, ring, center);
      context.fillStyle = resolvedColors.background;
      context.font = LABEL_FONT;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, point.x, point.y);
    });
  });

  if (!options.legend) {
    return;
  }

  const entries: PieLegendEntry[] = (options.layers[0]?.labels ?? []).map(
    (label, index) => ({
      label,
      color:
        options.layers[0]?.colors?.[index] ?? pickSeriesColor(palette, index),
    })
  );
  const legend = layoutPieLegend(entries, {
    x: options.width - bounds.padding.right - DEFAULT_LEGEND_WIDTH,
    top: bounds.padding.top,
    availableHeight: bounds.chartHeight,
  });

  context.font = LEGEND_FONT;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  for (const item of legend.items) {
    context.fillStyle = item.color;
    context.fillRect(
      item.x,
      item.y - item.swatchSize / 2,
      item.swatchSize,
      item.swatchSize
    );
    context.fillStyle = resolvedColors.frame;
    context.fillText(item.label, item.x + item.swatchSize + 6, item.y);
  }
}
