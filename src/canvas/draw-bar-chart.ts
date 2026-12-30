import type { ChartColors } from './chart-colors.ts';
import type { BarChartRendererInput } from './chart-renderer-types.ts';
import type {
  CategoryChartSeries,
  ChartSeriesStyle,
  ChartPointStyle,
} from '../series/chart-series-types.ts';
import { resolveChartColors } from './chart-colors.ts';
import {
  CHART_SERIES_PALETTE,
  pickSeriesColor,
} from './chart-series-colors.ts';
import { drawHorizontalGridLines, drawVerticalGridLines } from './draw-grid.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import { getChartBounds } from './chart-bounds.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import { prepareCanvas } from './prepare-canvas.ts';

type ResolvedPoint = {
  value: number | null;
  style?: ChartPointStyle;
};

type ResolvedSeries = {
  values: Map<string, ResolvedPoint>;
  style?: ChartSeriesStyle;
};

function resolveBarInput(input: BarChartRendererInput): {
  categories: string[];
  seriesList: ResolvedSeries[];
  isMultiSeries: boolean;
} {
  if (input.series && input.series.length > 0) {
    const visible = input.series.filter(
      (s): s is CategoryChartSeries => s.visible !== false
    );
    const categorySet = new Set<string>();
    for (const s of visible) {
      for (const p of s.points) {
        categorySet.add(p.category);
      }
    }
    const categories = [...categorySet];
    const seriesList: ResolvedSeries[] = visible.map((s) => {
      const values = new Map<string, ResolvedPoint>();
      for (const p of s.points) {
        values.set(p.category, { value: p.value, style: p.style });
      }
      return { values, style: s.style };
    });
    return {
      categories,
      seriesList,
      isMultiSeries: input.series.length > 1,
    };
  }

  const bars = input.bars ?? [];
  const categories = bars.map((_v, i) => String(i));
  const values = new Map<string, ResolvedPoint>();
  bars.forEach((v, i) => values.set(String(i), { value: v }));
  return { categories, seriesList: [{ values }], isMultiSeries: false };
}

function resolveBarFill(
  point: ResolvedPoint,
  series: ResolvedSeries,
  palette: readonly string[],
  seriesIndex: number,
  isMultiSeries: boolean,
  colorByCategory: boolean,
  catIndex: number,
  catCount: number,
  hueStart: number,
  hueRange: number
): string {
  if (point.style?.color) return point.style.color;
  if (series.style?.color) return series.style.color;
  if (isMultiSeries) return pickSeriesColor(palette, seriesIndex);
  if (colorByCategory) return pickSeriesColor(palette, catIndex);
  const hue = hueStart - (catIndex / Math.max(catCount - 1, 1)) * hueRange;
  return `hsl(${hue} 72% 62%)`;
}

function getPointValue(
  series: ResolvedSeries,
  cat: string,
  missingPolicy: 'zero' | 'skip'
): { value: number; skip: boolean } {
  const point = series.values.get(cat);
  if (point?.value == null) {
    return missingPolicy === 'skip'
      ? { value: 0, skip: true }
      : { value: 0, skip: false };
  }
  return { value: point.value, skip: false };
}

export function drawBarChart(
  canvas: HTMLCanvasElement,
  options: BarChartRendererInput,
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
  const colorByCategory = options.colorByCategory ?? false;
  const palette =
    resolvedColors.palette && resolvedColors.palette.length > 0
      ? resolvedColors.palette
      : CHART_SERIES_PALETTE;
  fillCanvasBackground(
    context,
    options.width,
    options.height,
    resolvedColors.background
  );
  const chartBounds = getChartBounds(options.width, options.height);
  const isHorizontal = options.orientation === 'horizontal';

  if (isHorizontal) {
    drawVerticalGridLines(
      context,
      options.width,
      options.height,
      chartBounds,
      4,
      resolvedColors.grid
    );
  } else {
    drawHorizontalGridLines(
      context,
      options.width,
      options.height,
      chartBounds,
      4,
      resolvedColors.grid
    );
  }

  const { categories, seriesList, isMultiSeries } = resolveBarInput(options);
  const layout = options.layout ?? 'grouped';
  const missingPolicy = options.missingValues ?? 'zero';

  const categoryCount = Math.max(categories.length, 1);
  const seriesCount = Math.max(seriesList.length, 1);

  let maxPos = 0;
  let maxNeg = 0;

  if (layout === 'stacked') {
    for (const cat of categories) {
      let pos = 0;
      let neg = 0;
      for (const s of seriesList) {
        const { value, skip } = getPointValue(s, cat, missingPolicy);
        if (skip) continue;
        if (value >= 0) pos += value;
        else neg += value;
      }
      maxPos = Math.max(maxPos, pos);
      maxNeg = Math.min(maxNeg, neg);
    }
  } else {
    for (const s of seriesList) {
      for (const rp of s.values.values()) {
        if (rp.value !== null) {
          if (rp.value >= 0) maxPos = Math.max(maxPos, rp.value);
          else maxNeg = Math.min(maxNeg, rp.value);
        }
      }
    }
  }

  if (options.maxValue !== undefined) {
    maxPos = options.maxValue;
  }

  const span = maxPos + Math.abs(maxNeg);
  const normalizedSpan = span > 0 ? span : 1;

  const hueStart = options.hueStart ?? 198;
  const hueRange = options.hueRange ?? 52;

  const chartWidth = isHorizontal
    ? chartBounds.chartHeight
    : chartBounds.chartWidth;
  const chartHeight = isHorizontal
    ? chartBounds.chartWidth
    : chartBounds.chartHeight;

  const slotWidth = chartWidth / categoryCount;
  const baseline = options.height - chartBounds.padding.bottom;

  const zeroY =
    baseline - (Math.abs(maxNeg) / normalizedSpan) * (chartHeight - 2);

  const hBaseline = chartBounds.padding.left;
  const zeroX =
    hBaseline + (Math.abs(maxNeg) / normalizedSpan) * (chartHeight - 2);

  for (let catIndex = 0; catIndex < categories.length; catIndex += 1) {
    const cat = categories[catIndex]!;

    if (layout === 'stacked') {
      let posStack = 0;
      let negStack = 0;

      for (let si = 0; si < seriesList.length; si += 1) {
        const series = seriesList[si]!;
        const { value, skip } = getPointValue(series, cat, missingPolicy);
        if (skip) continue;

        const barH = (Math.abs(value) / normalizedSpan) * (chartHeight - 2);

        if (barH === 0) {
          const point = series.values.get(cat) ?? { value };
          context.fillStyle = resolveBarFill(
            point,
            series,
            palette,
            si,
            isMultiSeries,
            colorByCategory,
            catIndex,
            categories.length,
            hueStart,
            hueRange
          );
          if (isHorizontal) {
            const y =
              chartBounds.padding.top + slotWidth * catIndex + slotWidth * 0.1;
            context.fillRect(zeroX - 0.5, y, 1, slotWidth * 0.8);
          } else {
            const x = chartBounds.padding.left + slotWidth * catIndex + 0.5;
            context.fillRect(x, zeroY - 0.5, Math.max(1, slotWidth - 1), 1);
          }
          continue;
        }

        const point = series.values.get(cat) ?? { value };
        context.fillStyle = resolveBarFill(
          point,
          series,
          palette,
          si,
          isMultiSeries,
          colorByCategory,
          catIndex,
          categories.length,
          hueStart,
          hueRange
        );

        if (isHorizontal) {
          const y =
            chartBounds.padding.top + slotWidth * catIndex + slotWidth * 0.1;
          if (value >= 0) {
            const posStackPx = (posStack / normalizedSpan) * (chartHeight - 2);
            context.fillRect(
              zeroX + posStackPx,
              y,
              Math.max(0, barH),
              slotWidth * 0.8
            );
          } else {
            const negStackPx =
              (Math.abs(negStack) / normalizedSpan) * (chartHeight - 2);
            context.fillRect(
              zeroX - negStackPx - barH,
              y,
              Math.max(0, barH),
              slotWidth * 0.8
            );
          }
        } else {
          const x = chartBounds.padding.left + slotWidth * catIndex + 0.5;
          if (value >= 0) {
            const posStackPx = (posStack / normalizedSpan) * (chartHeight - 2);
            context.fillRect(
              x,
              zeroY - posStackPx - barH,
              Math.max(1, slotWidth - 1),
              Math.max(0, barH)
            );
          } else {
            const negStackPx =
              (Math.abs(negStack) / normalizedSpan) * (chartHeight - 2);
            context.fillRect(
              x,
              zeroY + negStackPx,
              Math.max(1, slotWidth - 1),
              Math.max(0, barH)
            );
          }
        }

        if (value >= 0) posStack += value;
        else negStack += value;
      }
    } else {
      const subBarWidth = slotWidth / seriesCount;

      for (let si = 0; si < seriesList.length; si += 1) {
        const series = seriesList[si]!;
        const { value, skip } = getPointValue(series, cat, missingPolicy);
        if (skip) continue;

        const barH = (Math.abs(value) / normalizedSpan) * (chartHeight - 2);

        if (barH === 0) {
          const point = series.values.get(cat) ?? { value };
          context.fillStyle = resolveBarFill(
            point,
            series,
            palette,
            si,
            isMultiSeries,
            colorByCategory,
            catIndex,
            categories.length,
            hueStart,
            hueRange
          );
          if (isHorizontal) {
            const y =
              chartBounds.padding.top +
              slotWidth * catIndex +
              subBarWidth * si +
              0.5;
            context.fillRect(zeroX - 0.5, y, 1, Math.max(1, subBarWidth - 1));
          } else {
            const x =
              chartBounds.padding.left +
              slotWidth * catIndex +
              subBarWidth * si +
              0.5;
            context.fillRect(x, zeroY - 0.5, Math.max(1, subBarWidth - 1), 1);
          }
          continue;
        }

        const point = series.values.get(cat) ?? { value };
        context.fillStyle = resolveBarFill(
          point,
          series,
          palette,
          si,
          isMultiSeries,
          colorByCategory,
          catIndex,
          categories.length,
          hueStart,
          hueRange
        );

        if (isHorizontal) {
          const y =
            chartBounds.padding.top +
            slotWidth * catIndex +
            subBarWidth * si +
            0.5;
          if (value >= 0) {
            context.fillRect(
              zeroX,
              y,
              Math.max(0, barH),
              Math.max(1, subBarWidth - 1)
            );
          } else {
            context.fillRect(
              zeroX - barH,
              y,
              Math.max(0, barH),
              Math.max(1, subBarWidth - 1)
            );
          }
        } else {
          const x =
            chartBounds.padding.left +
            slotWidth * catIndex +
            subBarWidth * si +
            0.5;
          if (value >= 0) {
            context.fillRect(
              x,
              zeroY - barH,
              Math.max(1, subBarWidth - 1),
              Math.max(0, barH)
            );
          } else {
            context.fillRect(
              x,
              zeroY,
              Math.max(1, subBarWidth - 1),
              Math.max(0, barH)
            );
          }
        }
      }
    }
  }

  if (
    options.horizontalMarkerValue !== null &&
    options.horizontalMarkerValue !== undefined
  ) {
    const markerPixels =
      (options.horizontalMarkerValue / normalizedSpan) * (chartHeight - 2);
    if (isHorizontal) {
      const x = zeroX + markerPixels;
      context.strokeStyle = resolvedColors.marker;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, chartBounds.padding.top);
      context.lineTo(x, options.height - chartBounds.padding.bottom);
      context.stroke();
    } else {
      const y = zeroY - markerPixels;
      context.strokeStyle = resolvedColors.marker;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(chartBounds.padding.left, y);
      context.lineTo(options.width - chartBounds.padding.right, y);
      context.stroke();
    }
  }

  if (
    options.verticalMarkerRatio !== null &&
    options.verticalMarkerRatio !== undefined
  ) {
    const ratio = Math.max(0, Math.min(1, options.verticalMarkerRatio));
    if (isHorizontal) {
      const y = chartBounds.padding.top + ratio * chartBounds.chartHeight;
      context.strokeStyle = resolvedColors.marker;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(chartBounds.padding.left, y);
      context.lineTo(options.width - chartBounds.padding.right, y);
      context.stroke();
    } else {
      const x = chartBounds.padding.left + ratio * chartBounds.chartWidth;
      context.strokeStyle = resolvedColors.marker;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, chartBounds.padding.top);
      context.lineTo(x, options.height - chartBounds.padding.bottom);
      context.stroke();
    }
  }

  context.strokeStyle = resolvedColors.frame;
  context.lineWidth = 1;
  if (isHorizontal) {
    context.beginPath();
    context.moveTo(zeroX + 0.5, chartBounds.padding.top);
    context.lineTo(zeroX + 0.5, options.height - chartBounds.padding.bottom);
    context.stroke();
  } else {
    context.beginPath();
    context.moveTo(chartBounds.padding.left, zeroY + 0.5);
    context.lineTo(options.width - chartBounds.padding.right, zeroY + 0.5);
    context.stroke();
  }
}
