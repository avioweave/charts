import type { ChartColors } from './chart-colors.ts';
import { resolveChartColors } from './chart-colors.ts';
import { drawHorizontalGridLines } from './draw-grid.ts';
import { fillCanvasBackground } from './fill-canvas-background.ts';
import { getChartBounds } from './chart-bounds.ts';
import type { PrepareCanvasOptions } from './prepare-canvas.ts';
import { prepareCanvas } from './prepare-canvas.ts';
import type { SpectrumRendererInput } from './chart-renderer-types.ts';

function bandHue(
  index: number,
  count: number,
  hueStart: number,
  hueRange: number
): number {
  return hueStart + (index / Math.max(count - 1, 1)) * hueRange;
}

function drawBarsMode(
  context: CanvasRenderingContext2D,
  input: SpectrumRendererInput,
  chartBounds: ReturnType<typeof getChartBounds>
) {
  const { bands, peakHold, hueStart = 0, hueRange = 270 } = input;
  const barWidth = chartBounds.chartWidth / Math.max(bands.length, 1);

  bands.forEach((band, i) => {
    const hue = bandHue(i, bands.length, hueStart, hueRange);
    const barHeight = band.value * chartBounds.chartHeight;
    const x = chartBounds.padding.left + barWidth * i;
    const y = input.height - chartBounds.padding.bottom - barHeight;

    context.fillStyle = `hsl(${hue} 75% 55%)`;
    context.fillRect(
      x + 0.5,
      y,
      Math.max(1, barWidth - 1),
      Math.max(0, barHeight)
    );

    if (peakHold && band.peak !== undefined && band.peak > 0) {
      const peakY =
        input.height -
        chartBounds.padding.bottom -
        band.peak * chartBounds.chartHeight;
      context.fillStyle = `hsl(${hue} 90% 75%)`;
      context.fillRect(x + 0.5, peakY, Math.max(1, barWidth - 1), 2);
    }
  });
}

function drawCurveMode(
  context: CanvasRenderingContext2D,
  input: SpectrumRendererInput,
  chartBounds: ReturnType<typeof getChartBounds>
) {
  const { bands, hueStart = 0, hueRange = 270 } = input;
  if (bands.length === 0) return;

  const slotWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const baseline = input.height - chartBounds.padding.bottom;

  // Build gradient.
  const gradient = context.createLinearGradient(
    chartBounds.padding.left,
    0,
    chartBounds.padding.left + chartBounds.chartWidth,
    0
  );
  const steps = Math.max(bands.length, 2);
  for (let i = 0; i < steps; i++) {
    const hue = bandHue(i, steps, hueStart, hueRange);
    gradient.addColorStop(i / (steps - 1), `hsla(${hue} 75% 55% / 0.5)`);
  }

  // Compute point coordinates.
  const points = bands.map((band, i) => ({
    x: chartBounds.padding.left + slotWidth * i + slotWidth / 2,
    y: baseline - band.value * chartBounds.chartHeight,
  }));

  // Fill area with quadratic Bézier curves.
  context.beginPath();
  context.moveTo(points[0]!.x, baseline);
  context.lineTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const cpx = (prev.x + curr.x) / 2;
    context.quadraticCurveTo(prev.x, prev.y, cpx, (prev.y + curr.y) / 2);
    if (i === points.length - 1) {
      context.quadraticCurveTo(cpx, (prev.y + curr.y) / 2, curr.x, curr.y);
    }
  }
  context.lineTo(points[points.length - 1]!.x, baseline);
  context.closePath();
  context.fillStyle = gradient;
  context.fill();

  // Stroke line with quadratic Bézier.
  const strokeGradient = context.createLinearGradient(
    chartBounds.padding.left,
    0,
    chartBounds.padding.left + chartBounds.chartWidth,
    0
  );
  for (let i = 0; i < steps; i++) {
    const hue = bandHue(i, steps, hueStart, hueRange);
    strokeGradient.addColorStop(i / (steps - 1), `hsl(${hue} 75% 55%)`);
  }
  context.beginPath();
  context.moveTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const cpx = (prev.x + curr.x) / 2;
    context.quadraticCurveTo(prev.x, prev.y, cpx, (prev.y + curr.y) / 2);
    if (i === points.length - 1) {
      context.quadraticCurveTo(cpx, (prev.y + curr.y) / 2, curr.x, curr.y);
    }
  }
  context.strokeStyle = strokeGradient;
  context.lineWidth = 2;
  context.stroke();
}

function drawMirrorMode(
  context: CanvasRenderingContext2D,
  input: SpectrumRendererInput,
  chartBounds: ReturnType<typeof getChartBounds>
) {
  const { bands, hueStart = 0, hueRange = 270 } = input;
  const barWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const center = chartBounds.padding.top + chartBounds.chartHeight / 2;

  bands.forEach((band, i) => {
    const hue = bandHue(i, bands.length, hueStart, hueRange);
    const halfHeight = (band.value * chartBounds.chartHeight) / 2;
    const x = chartBounds.padding.left + barWidth * i;

    context.fillStyle = `hsl(${hue} 75% 55%)`;
    // Upper half.
    context.fillRect(
      x + 0.5,
      center - halfHeight,
      Math.max(1, barWidth - 1),
      Math.max(0, halfHeight)
    );
    // Lower half.
    context.fillRect(
      x + 0.5,
      center,
      Math.max(1, barWidth - 1),
      Math.max(0, halfHeight)
    );
  });
}

function drawLabels(
  context: CanvasRenderingContext2D,
  input: SpectrumRendererInput,
  chartBounds: ReturnType<typeof getChartBounds>,
  frameColor: string
) {
  const { bands } = input;
  const barWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const labelY = input.height - 2;

  context.fillStyle = frameColor;
  context.font = `${Math.min(10, barWidth * 0.8)}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'bottom';

  bands.forEach((band, i) => {
    const x = chartBounds.padding.left + barWidth * i + barWidth / 2;
    context.fillText(band.name, x, labelY);
  });
}

function drawDbScale(
  context: CanvasRenderingContext2D,
  input: SpectrumRendererInput,
  chartBounds: ReturnType<typeof getChartBounds>,
  frameColor: string
) {
  const minDb = input.minDb ?? -90;
  const maxDb = input.maxDb ?? 0;
  const steps = 5;
  context.fillStyle = frameColor;
  context.font = '9px sans-serif';
  context.textAlign = 'right';
  context.textBaseline = 'middle';

  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    const y =
      input.height -
      chartBounds.padding.bottom -
      ratio * chartBounds.chartHeight;
    const label = `${Math.round(minDb + ratio * (maxDb - minDb))}`;
    context.fillText(label, chartBounds.padding.left - 4, y);
  }
}

export function drawSpectrum(
  canvas: HTMLCanvasElement,
  input: SpectrumRendererInput,
  canvasOptions: PrepareCanvasOptions = {},
  colors?: ChartColors
) {
  const context = prepareCanvas(
    canvas,
    input.width,
    input.height,
    canvasOptions
  );
  if (!context) return;

  const resolvedColors = colors ?? resolveChartColors(canvas);
  fillCanvasBackground(
    context,
    input.width,
    input.height,
    resolvedColors.background
  );
  const chartBounds = getChartBounds(input.width, input.height);
  drawHorizontalGridLines(
    context,
    input.width,
    input.height,
    chartBounds,
    4,
    resolvedColors.grid
  );

  const mode = input.mode ?? 'bars';

  if (mode === 'curve') {
    drawCurveMode(context, input, chartBounds);
  } else if (mode === 'mirror') {
    drawMirrorMode(context, input, chartBounds);
  } else {
    drawBarsMode(context, input, chartBounds);
  }

  if (input.labels) {
    drawLabels(context, input, chartBounds, resolvedColors.frame);
  }

  if (input.dbScale) {
    drawDbScale(context, input, chartBounds, resolvedColors.frame);
  }

  // Baseline frame.
  context.strokeStyle = resolvedColors.frame;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(
    chartBounds.padding.left,
    input.height - chartBounds.padding.bottom + 0.5
  );
  context.lineTo(
    input.width - chartBounds.padding.right,
    input.height - chartBounds.padding.bottom + 0.5
  );
  context.stroke();
}
