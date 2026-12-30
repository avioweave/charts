// src/chart-layout.ts
var DEFAULT_PADDING = {
  top: 16,
  right: 16,
  bottom: 32,
  left: 40
};
var NICE_STEPS = [1, 2, 2.5, 5, 10];
function resolvePadding(padding) {
  return {
    top: padding?.top ?? DEFAULT_PADDING.top,
    right: padding?.right ?? DEFAULT_PADDING.right,
    bottom: padding?.bottom ?? DEFAULT_PADDING.bottom,
    left: padding?.left ?? DEFAULT_PADDING.left
  };
}
function createPlotArea(options) {
  const padding = resolvePadding(options.padding);
  return {
    x: padding.left,
    y: padding.top,
    width: Math.max(0, options.width - padding.left - padding.right),
    height: Math.max(0, options.height - padding.top - padding.bottom)
  };
}
function extentOf(values) {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (min > max) return { min: 0, max: 1 };
  return { min, max };
}
function padDomain(domain, ratio = 0) {
  if (domain.min === domain.max) {
    const spread = Math.abs(domain.min) || 1;
    return { min: domain.min - spread / 2, max: domain.max + spread / 2 };
  }
  const amount = (domain.max - domain.min) * ratio;
  return { min: domain.min - amount, max: domain.max + amount };
}
function createLinearScale(domain, rangeMin, rangeMax) {
  const safeDomain = padDomain(domain);
  const domainSpan = safeDomain.max - safeDomain.min;
  const rangeSpan = rangeMax - rangeMin;
  return {
    domain: safeDomain,
    rangeMin,
    rangeMax,
    scale(value) {
      return rangeMin + (value - safeDomain.min) / domainSpan * rangeSpan;
    },
    invert(position) {
      if (rangeSpan === 0) return safeDomain.min;
      return safeDomain.min + (position - rangeMin) / rangeSpan * domainSpan;
    }
  };
}
function niceStep(rawStep) {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const step = NICE_STEPS.find((candidate) => normalized <= candidate) ?? 10;
  return step * magnitude;
}
function createTicks(domain, count = 5) {
  if (count < 1) return [];
  const safeDomain = padDomain(domain);
  const step = niceStep((safeDomain.max - safeDomain.min) / count);
  const start = Math.ceil(safeDomain.min / step) * step;
  const ticks = [];
  for (let value = start; value <= safeDomain.max + step / 1e6; value += step) {
    ticks.push(
      Number((Math.abs(value) < step / 1e6 ? 0 : value).toPrecision(12))
    );
  }
  return ticks;
}
function projectPoints(points, xScale, yScale) {
  return points.map((point) => ({
    x: xScale.scale(point.x),
    y: yScale.scale(point.y)
  }));
}
function toLinePath(points) {
  if (points.length === 0) return "";
  return points.map(
    (point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`
  ).join(" ");
}

// src/axis/compute-axis-domain.ts
function computeLinearDomain(values, config) {
  const finite = values.filter(Number.isFinite);
  const auto = finite.length > 0 ? extentOf(finite) : { min: 0, max: 1 };
  let min = config.min ?? auto.min;
  let max = config.max ?? auto.max;
  if (config.includeZero) {
    if (min > 0) min = 0;
    if (max < 0) max = 0;
  }
  if (min === max) {
    return padDomain({ min, max });
  }
  return { min, max };
}
function computeCategoryDomain(categories) {
  return { min: 0, max: Math.max(0, categories.length - 1) };
}
function computeTimeDomain(values, config) {
  const times = values.map((d) => d.getTime()).filter(Number.isFinite);
  const auto = times.length > 0 ? extentOf(times) : { min: 0, max: 1 };
  const min = config.min ?? auto.min;
  const max = config.max ?? auto.max;
  if (min === max) {
    return padDomain({ min, max });
  }
  return { min, max };
}

// src/axis/auto-domain.ts
function autoDomainFromSeries(seriesList, axis, config) {
  const values = [];
  for (const series of seriesList) {
    if (series.visible === false) continue;
    for (const point of series.points) {
      const v = axis === "x" ? point.x : point.y;
      if (v != null && Number.isFinite(v)) {
        values.push(v);
      }
    }
  }
  return computeLinearDomain(values, {
    min: config?.min,
    max: config?.max,
    includeZero: config?.includeZero
  });
}

// src/axis/compute-axis-ticks.ts
var DEFAULT_TICK_COUNT = 5;
function defaultLinearFormatter(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toPrecision(4);
  }
  return String(value);
}
function defaultTimeFormatter(value) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") {
    return new Date(value).toISOString().slice(0, 10);
  }
  return String(value);
}
function defaultCategoryFormatter(value) {
  return String(value);
}
function defaultFormatter(kind) {
  switch (kind) {
    case "time":
      return defaultTimeFormatter;
    case "category":
      return defaultCategoryFormatter;
    default:
      return defaultLinearFormatter;
  }
}
function computeLinearTicks(domain, scale, config) {
  const count = config.tickCount ?? DEFAULT_TICK_COUNT;
  const format = config.tickFormatter ?? defaultFormatter(config.domainKind);
  const values = createTicks(domain, count);
  return values.map((v) => ({
    value: v,
    label: format(v),
    position: scale.scale(v)
  }));
}
function computeCategoryTicks(categories, scale, config) {
  const format = config.tickFormatter ?? defaultCategoryFormatter;
  return categories.map((cat, i) => ({
    value: cat,
    label: format(cat),
    position: scale.scale(i)
  }));
}
function computeTimeTicks(domain, scale, config) {
  const count = config.tickCount ?? DEFAULT_TICK_COUNT;
  const format = config.tickFormatter ?? defaultTimeFormatter;
  const values = createTicks(domain, count);
  return values.map((v) => ({
    value: new Date(v),
    label: format(new Date(v)),
    position: scale.scale(v)
  }));
}

// src/axis/compute-axis-geometry.ts
var TITLE_HEIGHT = 16;
var LABEL_HEIGHT = 14;
var LABEL_WIDTH_PER_CHAR = 7;
function estimateLabelBounds(ticks, plotArea, position) {
  const maxLabelLength = ticks.reduce(
    (max, t) => Math.max(max, t.label.length),
    0
  );
  switch (position) {
    case "bottom":
      return {
        x: plotArea.x,
        y: plotArea.y + plotArea.height,
        width: plotArea.width,
        height: LABEL_HEIGHT
      };
    case "top":
      return {
        x: plotArea.x,
        y: plotArea.y - LABEL_HEIGHT,
        width: plotArea.width,
        height: LABEL_HEIGHT
      };
    case "left":
      return {
        x: plotArea.x - maxLabelLength * LABEL_WIDTH_PER_CHAR,
        y: plotArea.y,
        width: maxLabelLength * LABEL_WIDTH_PER_CHAR,
        height: plotArea.height
      };
    case "right":
      return {
        x: plotArea.x + plotArea.width,
        y: plotArea.y,
        width: maxLabelLength * LABEL_WIDTH_PER_CHAR,
        height: plotArea.height
      };
  }
}
function estimateTitleBounds(title, plotArea, position) {
  if (!title) return void 0;
  switch (position) {
    case "bottom":
      return {
        x: plotArea.x,
        y: plotArea.y + plotArea.height + LABEL_HEIGHT,
        width: plotArea.width,
        height: TITLE_HEIGHT
      };
    case "top":
      return {
        x: plotArea.x,
        y: plotArea.y - LABEL_HEIGHT - TITLE_HEIGHT,
        width: plotArea.width,
        height: TITLE_HEIGHT
      };
    case "left":
      return {
        x: 0,
        y: plotArea.y,
        width: TITLE_HEIGHT,
        height: plotArea.height
      };
    case "right":
      return {
        x: plotArea.x + plotArea.width + LABEL_HEIGHT,
        y: plotArea.y,
        width: TITLE_HEIGHT,
        height: plotArea.height
      };
  }
}
function resolveAxis(config, plotArea, values, defaultPosition) {
  if (!config) return void 0;
  const position = config.position ?? defaultPosition;
  const visible = config.visible !== false;
  const isHorizontal = position === "bottom" || position === "top";
  const rangeMin = isHorizontal ? plotArea.x : plotArea.y + plotArea.height;
  const rangeMax = isHorizontal ? plotArea.x + plotArea.width : plotArea.y;
  let scale;
  let ticks;
  switch (config.domainKind) {
    case "category": {
      const cats = config.categories ?? [];
      const domain = computeCategoryDomain(cats);
      scale = createLinearScale(domain, rangeMin, rangeMax);
      ticks = computeCategoryTicks(cats, scale, config);
      break;
    }
    case "time": {
      const domain = computeTimeDomain(
        values.map((v) => new Date(v)),
        config
      );
      scale = createLinearScale(domain, rangeMin, rangeMax);
      ticks = computeTimeTicks(domain, scale, config);
      break;
    }
    default: {
      const domain = computeLinearDomain(values, config);
      scale = createLinearScale(domain, rangeMin, rangeMax);
      ticks = computeLinearTicks(domain, scale, config);
      break;
    }
  }
  const labelBounds = estimateLabelBounds(ticks, plotArea, position);
  const titleBounds = estimateTitleBounds(config.title, plotArea, position);
  return {
    position,
    visible,
    ticks,
    scale,
    title: config.title,
    titleBounds,
    labelBounds
  };
}
function computeAxisGeometry(input, xValues = [], yValues = []) {
  return {
    xAxis: resolveAxis(input.xAxis, input.plotArea, xValues, "bottom"),
    yAxis: resolveAxis(input.yAxis, input.plotArea, yValues, "left")
  };
}

// src/axis/compute-grid-geometry.ts
function computeGridGeometry(plotArea, xAxis, yAxis) {
  const horizontalLines = [];
  const verticalLines = [];
  if (yAxis) {
    for (const tick of yAxis.ticks) {
      const y = tick.position;
      horizontalLines.push({
        x1: plotArea.x,
        y1: y,
        x2: plotArea.x + plotArea.width,
        y2: y,
        isZero: tick.value === 0
      });
    }
  }
  if (xAxis) {
    for (const tick of xAxis.ticks) {
      const x = tick.position;
      verticalLines.push({
        x1: x,
        y1: plotArea.y,
        x2: x,
        y2: plotArea.y + plotArea.height,
        isZero: tick.value === 0
      });
    }
  }
  return { horizontalLines, verticalLines };
}

// src/canvas/chart-colors.ts
var CHART_BACKGROUND = "#09101f";
var GRID_STROKE = "rgba(232, 238, 252, 0.12)";
var FRAME_STROKE = "rgba(232, 238, 252, 0.3)";
var MARKER_STROKE = "#f7c66a";
var CHART_POINT_FILL = "rgba(111, 194, 225, 0.58)";
function resolveChartColors(element) {
  const theme = typeof element?.closest === "function" ? element.closest(".kglab-theme") : null;
  if (!theme) {
    return {
      background: CHART_BACKGROUND,
      grid: GRID_STROKE,
      frame: FRAME_STROKE,
      marker: MARKER_STROKE,
      point: CHART_POINT_FILL
    };
  }
  const style = getComputedStyle(theme);
  return {
    background: style.getPropertyValue("--kglab-color-chart-bg").trim() || CHART_BACKGROUND,
    grid: style.getPropertyValue("--kglab-color-chart-grid").trim() || GRID_STROKE,
    frame: style.getPropertyValue("--kglab-color-chart-frame").trim() || FRAME_STROKE,
    marker: style.getPropertyValue("--kglab-color-chart-marker").trim() || MARKER_STROKE,
    point: style.getPropertyValue("--kglab-color-chart-point").trim() || CHART_POINT_FILL
  };
}

// src/canvas/chart-bounds.ts
var DEFAULT_CHART_PADDING = {
  top: 18,
  right: 18,
  bottom: 26,
  left: 18
};
function getChartBounds(width, height, padding = DEFAULT_CHART_PADDING) {
  return {
    chartWidth: width - padding.left - padding.right,
    chartHeight: height - padding.top - padding.bottom,
    padding
  };
}

// src/canvas/device-pixel-ratio.ts
function getDevicePixelRatio() {
  const ratio = globalThis.devicePixelRatio;
  return typeof ratio === "number" && ratio > 0 ? ratio : 1;
}

// src/canvas/prepare-canvas.ts
function prepareCanvas(canvas, width, height, options = {}) {
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const dpr = getDevicePixelRatio();
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  if (options.stretch) {
    canvas.style.width = "100%";
    canvas.style.height = "100%";
  } else {
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}

// src/canvas/observe-element-size.ts
function getFrameScheduler() {
  const scope = globalThis;
  if (typeof scope.requestAnimationFrame === "function" && typeof scope.cancelAnimationFrame === "function") {
    return {
      request: scope.requestAnimationFrame.bind(scope),
      cancel: scope.cancelAnimationFrame.bind(scope)
    };
  }
  return {
    request: (callback) => setTimeout(callback, 0),
    cancel: (handle) => clearTimeout(handle)
  };
}
function measureElement(element) {
  const box = element;
  return {
    width: Math.max(0, Math.floor(box.clientWidth ?? 0)),
    height: Math.max(0, Math.floor(box.clientHeight ?? 0))
  };
}
function observeElementSize(element, onResize, options = {}) {
  const scheduler = getFrameScheduler();
  const coalesce = options.coalesce ?? true;
  let lastWidth = -1;
  let lastHeight = -1;
  let frameHandle = 0;
  let isDisposed = false;
  const emit = () => {
    if (isDisposed) return;
    const size = measureElement(element);
    if (size.width === lastWidth && size.height === lastHeight) return;
    lastWidth = size.width;
    lastHeight = size.height;
    onResize(size);
  };
  const schedule = () => {
    if (isDisposed) return;
    if (!coalesce) {
      emit();
      return;
    }
    if (frameHandle !== 0) return;
    frameHandle = scheduler.request(() => {
      frameHandle = 0;
      emit();
    });
  };
  emit();
  const ResizeObserverCtor = globalThis.ResizeObserver;
  if (!ResizeObserverCtor) {
    return () => {
      isDisposed = true;
    };
  }
  const observer = new ResizeObserverCtor(schedule);
  observer.observe(element);
  return () => {
    if (isDisposed) return;
    isDisposed = true;
    observer.disconnect();
    if (frameHandle !== 0) {
      scheduler.cancel(frameHandle);
      frameHandle = 0;
    }
  };
}

// src/canvas/resolve-responsive-size.ts
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function resolveResponsiveSize(measured, options = {}) {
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
  const rawHeight = aspectRatio !== void 0 && aspectRatio > 0 ? width / aspectRatio : Math.floor(measured.height) || fallbackHeight;
  const height = clamp(
    Math.round(rawHeight),
    minHeight,
    Math.max(minHeight, maxHeight)
  );
  return { width, height };
}

// src/series/chart-series-colors.ts
var CHART_SERIES_VARIANTS = [
  "primary",
  "secondary",
  "success",
  "warning",
  "danger",
  "info",
  "accent",
  "highlight"
];
var CHART_SERIES_PALETTE = [
  "#6fc2e1",
  "#f7c66a",
  "#8ee08a",
  "#e98d8d",
  "#b79bf0",
  "#7fd8c4",
  "#f2a2d0",
  "#c9d46e"
];
var FALLBACK_COLOR = CHART_SERIES_PALETTE[0];
function pickSeriesColor(palette, index) {
  if (palette.length === 0) {
    return FALLBACK_COLOR;
  }
  const position = (index % palette.length + palette.length) % palette.length;
  return palette[position] ?? FALLBACK_COLOR;
}

// src/canvas/chart-series-colors.ts
var FALLBACK_COLOR2 = CHART_SERIES_PALETTE[0];
function resolveChartSeriesPalette(element) {
  const theme = typeof element?.closest === "function" ? element.closest(".kglab-theme") : null;
  if (!theme) {
    return CHART_SERIES_PALETTE;
  }
  const style = getComputedStyle(theme);
  return CHART_SERIES_VARIANTS.map(
    (variant, index) => style.getPropertyValue(`--kglab-color-${variant}`).trim() || (CHART_SERIES_PALETTE[index] ?? FALLBACK_COLOR2)
  );
}

// src/canvas/draw-grid.ts
function drawHorizontalGridLines(context, width, height, chartBounds, lineCount = 4, gridStroke) {
  context.strokeStyle = gridStroke ?? GRID_STROKE;
  context.lineWidth = 1;
  for (let index = 0; index <= lineCount; index += 1) {
    const y = chartBounds.padding.top + chartBounds.chartHeight * index / lineCount;
    context.beginPath();
    context.moveTo(chartBounds.padding.left, y);
    context.lineTo(width - chartBounds.padding.right, y);
    context.stroke();
  }
}
function drawVerticalGridLines(context, width, height, chartBounds, lineCount = 4, gridStroke) {
  context.strokeStyle = gridStroke ?? GRID_STROKE;
  context.lineWidth = 1;
  for (let index = 0; index <= lineCount; index += 1) {
    const x = chartBounds.padding.left + chartBounds.chartWidth * index / lineCount;
    context.beginPath();
    context.moveTo(x, chartBounds.padding.top);
    context.lineTo(x, height - chartBounds.padding.bottom);
    context.stroke();
  }
}
function drawGrid(context, width, height, chartBounds, divisions = 4, gridStroke) {
  context.strokeStyle = gridStroke ?? GRID_STROKE;
  context.lineWidth = 1;
  for (let index = 0; index <= divisions; index += 1) {
    const x = chartBounds.padding.left + chartBounds.chartWidth * index / divisions;
    const y = chartBounds.padding.top + chartBounds.chartHeight * index / divisions;
    context.beginPath();
    context.moveTo(x, chartBounds.padding.top);
    context.lineTo(x, height - chartBounds.padding.bottom);
    context.stroke();
    context.beginPath();
    context.moveTo(chartBounds.padding.left, y);
    context.lineTo(width - chartBounds.padding.right, y);
    context.stroke();
  }
}

// src/canvas/fill-canvas-background.ts
function fillCanvasBackground(context, width, height, background) {
  context.fillStyle = background ?? CHART_BACKGROUND;
  context.fillRect(0, 0, width, height);
}

// src/canvas/draw-bar-chart.ts
function resolveBarInput(input) {
  if (input.series && input.series.length > 0) {
    const visible = input.series.filter(
      (s) => s.visible !== false
    );
    const categorySet = /* @__PURE__ */ new Set();
    for (const s of visible) {
      for (const p of s.points) {
        categorySet.add(p.category);
      }
    }
    const categories2 = [...categorySet];
    const seriesList = visible.map((s) => {
      const values2 = /* @__PURE__ */ new Map();
      for (const p of s.points) {
        values2.set(p.category, { value: p.value, style: p.style });
      }
      return { values: values2, style: s.style };
    });
    return {
      categories: categories2,
      seriesList,
      isMultiSeries: input.series.length > 1
    };
  }
  const bars = input.bars ?? [];
  const categories = bars.map((_v, i) => String(i));
  const values = /* @__PURE__ */ new Map();
  bars.forEach((v, i) => values.set(String(i), { value: v }));
  return { categories, seriesList: [{ values }], isMultiSeries: false };
}
function resolveBarFill(point, series, palette, seriesIndex, isMultiSeries, colorByCategory, catIndex, catCount, hueStart, hueRange) {
  if (point.style?.color) return point.style.color;
  if (series.style?.color) return series.style.color;
  if (isMultiSeries) return pickSeriesColor(palette, seriesIndex);
  if (colorByCategory) return pickSeriesColor(palette, catIndex);
  const hue = hueStart - catIndex / Math.max(catCount - 1, 1) * hueRange;
  return `hsl(${hue} 72% 62%)`;
}
function getPointValue(series, cat, missingPolicy) {
  const point = series.values.get(cat);
  if (point?.value == null) {
    return missingPolicy === "skip" ? { value: 0, skip: true } : { value: 0, skip: false };
  }
  return { value: point.value, skip: false };
}
function drawBarChart(canvas, options, canvasOptions = {}, colors) {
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
  const palette = resolvedColors.palette && resolvedColors.palette.length > 0 ? resolvedColors.palette : CHART_SERIES_PALETTE;
  fillCanvasBackground(
    context,
    options.width,
    options.height,
    resolvedColors.background
  );
  const chartBounds = getChartBounds(options.width, options.height);
  const isHorizontal = options.orientation === "horizontal";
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
  const layout = options.layout ?? "grouped";
  const missingPolicy = options.missingValues ?? "zero";
  const categoryCount = Math.max(categories.length, 1);
  const seriesCount = Math.max(seriesList.length, 1);
  let maxPos = 0;
  let maxNeg = 0;
  if (layout === "stacked") {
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
  if (options.maxValue !== void 0) {
    maxPos = options.maxValue;
  }
  const span = maxPos + Math.abs(maxNeg);
  const normalizedSpan = span > 0 ? span : 1;
  const hueStart = options.hueStart ?? 198;
  const hueRange = options.hueRange ?? 52;
  const chartWidth = isHorizontal ? chartBounds.chartHeight : chartBounds.chartWidth;
  const chartHeight = isHorizontal ? chartBounds.chartWidth : chartBounds.chartHeight;
  const slotWidth = chartWidth / categoryCount;
  const baseline = options.height - chartBounds.padding.bottom;
  const zeroY = baseline - Math.abs(maxNeg) / normalizedSpan * (chartHeight - 2);
  const hBaseline = chartBounds.padding.left;
  const zeroX = hBaseline + Math.abs(maxNeg) / normalizedSpan * (chartHeight - 2);
  for (let catIndex = 0; catIndex < categories.length; catIndex += 1) {
    const cat = categories[catIndex];
    if (layout === "stacked") {
      let posStack = 0;
      let negStack = 0;
      for (let si = 0; si < seriesList.length; si += 1) {
        const series = seriesList[si];
        const { value, skip } = getPointValue(series, cat, missingPolicy);
        if (skip) continue;
        const barH = Math.abs(value) / normalizedSpan * (chartHeight - 2);
        if (barH === 0) {
          const point2 = series.values.get(cat) ?? { value };
          context.fillStyle = resolveBarFill(
            point2,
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
            const y = chartBounds.padding.top + slotWidth * catIndex + slotWidth * 0.1;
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
          const y = chartBounds.padding.top + slotWidth * catIndex + slotWidth * 0.1;
          if (value >= 0) {
            const posStackPx = posStack / normalizedSpan * (chartHeight - 2);
            context.fillRect(
              zeroX + posStackPx,
              y,
              Math.max(0, barH),
              slotWidth * 0.8
            );
          } else {
            const negStackPx = Math.abs(negStack) / normalizedSpan * (chartHeight - 2);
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
            const posStackPx = posStack / normalizedSpan * (chartHeight - 2);
            context.fillRect(
              x,
              zeroY - posStackPx - barH,
              Math.max(1, slotWidth - 1),
              Math.max(0, barH)
            );
          } else {
            const negStackPx = Math.abs(negStack) / normalizedSpan * (chartHeight - 2);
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
        const series = seriesList[si];
        const { value, skip } = getPointValue(series, cat, missingPolicy);
        if (skip) continue;
        const barH = Math.abs(value) / normalizedSpan * (chartHeight - 2);
        if (barH === 0) {
          const point2 = series.values.get(cat) ?? { value };
          context.fillStyle = resolveBarFill(
            point2,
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
            const y = chartBounds.padding.top + slotWidth * catIndex + subBarWidth * si + 0.5;
            context.fillRect(zeroX - 0.5, y, 1, Math.max(1, subBarWidth - 1));
          } else {
            const x = chartBounds.padding.left + slotWidth * catIndex + subBarWidth * si + 0.5;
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
          const y = chartBounds.padding.top + slotWidth * catIndex + subBarWidth * si + 0.5;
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
          const x = chartBounds.padding.left + slotWidth * catIndex + subBarWidth * si + 0.5;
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
  if (options.horizontalMarkerValue !== null && options.horizontalMarkerValue !== void 0) {
    const markerPixels = options.horizontalMarkerValue / normalizedSpan * (chartHeight - 2);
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
  if (options.verticalMarkerRatio !== null && options.verticalMarkerRatio !== void 0) {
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

// src/canvas/heatmap-ramp.ts
function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
function clampByte(value) {
  return Math.min(255, Math.max(0, value));
}
var DEFAULT_HEATMAP_RAMP = (value) => {
  const shade = Math.round(clamp01(value) * 255);
  return [
    shade,
    clampByte(240 - shade),
    clampByte(96 + Math.round(shade * 0.4))
  ];
};
var GRAYSCALE_HEATMAP_RAMP = (value) => {
  const shade = Math.round(clamp01(value) * 255);
  return [shade, shade, shade];
};

// src/canvas/resolve-heatmap-placement.ts
function resolveHeatmapPlacement(frameWidth, frameHeight, columns, rows, options = {}) {
  const gridWidth = Math.max(1, Math.floor(columns));
  const gridHeight = Math.max(1, Math.floor(rows));
  const fitted = Math.min(
    Math.floor(frameWidth / gridWidth),
    Math.floor(frameHeight / gridHeight)
  );
  const scale = Math.max(
    1,
    Math.floor(options.scale ?? (Number.isFinite(fitted) ? fitted : 1))
  );
  const width = gridWidth * scale;
  const height = gridHeight * scale;
  return {
    x: Math.round((frameWidth - width) / 2),
    y: Math.round((frameHeight - height) / 2),
    width,
    height,
    scale
  };
}

// src/canvas/heatmap-pixels.ts
function toHeatmapPixels(values, columns, rows, ramp = DEFAULT_HEATMAP_RAMP) {
  const width = Math.max(0, Math.floor(columns));
  const height = Math.max(0, Math.floor(rows));
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const [red, green, blue] = ramp(values[index] ?? 0);
    const offset = index * 4;
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    pixels[offset + 3] = 255;
  }
  return pixels;
}

// src/canvas/draw-heatmap.ts
function drawHeatmap(canvas, options, colors) {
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
    options.scale === void 0 ? {} : { scale: options.scale }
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
  const source = createSourceCanvas(canvas, columns, rows);
  const sourceContext = source?.getContext("2d");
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
function createSourceCanvas(canvas, width, height) {
  const document2 = canvas.ownerDocument;
  if (!document2 || typeof document2.createElement !== "function") {
    return null;
  }
  const source = document2.createElement("canvas");
  source.width = width;
  source.height = height;
  return source;
}

// src/canvas/line-area-geometry.ts
function computeLineAreaGeometry(series, plotArea, xScale, yScale, options = {}) {
  const {
    area = false,
    baseline = 0,
    markers: showMarkers = false,
    markerRadius = 3
  } = options;
  const segments = [];
  const areas = [];
  const allMarkers = [];
  const baselineY = yScale.scale(baseline);
  for (let seriesIndex = 0; seriesIndex < series.length; seriesIndex += 1) {
    const s = series[seriesIndex];
    if (s.visible === false) continue;
    let run = [];
    for (let pointIndex = 0; pointIndex < s.points.length; pointIndex += 1) {
      const point = s.points[pointIndex];
      if (point.y === null) {
        if (run.length > 0) {
          segments.push({
            seriesId: s.id,
            seriesIndex,
            points: run
          });
          if (area) {
            areas.push(buildAreaPolygon(s.id, seriesIndex, run, baselineY));
          }
          run = [];
        }
        continue;
      }
      const px = xScale.scale(point.x);
      const py = yScale.scale(point.y);
      const projected = {
        x: px,
        y: py,
        seriesId: s.id,
        seriesIndex,
        pointId: point.id,
        pointIndex
      };
      run.push(projected);
      if (showMarkers) {
        allMarkers.push({ ...projected, radius: markerRadius });
      }
    }
    if (run.length > 0) {
      segments.push({ seriesId: s.id, seriesIndex, points: run });
      if (area) {
        areas.push(buildAreaPolygon(s.id, seriesIndex, run, baselineY));
      }
    }
  }
  return { segments, areas, markers: allMarkers };
}
function buildAreaPolygon(seriesId, seriesIndex, upper, baselineY) {
  const lower = upper.map((point) => ({ x: point.x, y: baselineY })).reverse();
  return { seriesId, seriesIndex, upper, lower };
}
function segmentToPath(segment) {
  if (segment.points.length === 0) return "";
  return segment.points.map(
    (point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`
  ).join(" ");
}
function areaToPath(polygon) {
  if (polygon.upper.length === 0) return "";
  const forward = polygon.upper.map(
    (point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`
  ).join(" ");
  const backward = polygon.lower.map((point) => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" ");
  return `${forward} ${backward} Z`;
}

// src/canvas/draw-line-chart.ts
var SPARKLINE_PADDING = {
  top: 2,
  right: 2,
  bottom: 2,
  left: 2
};
function drawLineChart(canvas, input, canvasOptions = {}, colors) {
  const context = prepareCanvas(
    canvas,
    input.width,
    input.height,
    canvasOptions
  );
  if (!context) return null;
  const resolvedColors = colors ?? resolveChartColors(canvas);
  const palette = resolvedColors.palette && resolvedColors.palette.length > 0 ? resolvedColors.palette : resolveChartSeriesPalette(canvas);
  fillCanvasBackground(
    context,
    input.width,
    input.height,
    resolvedColors.background
  );
  const padding = input.sparkline ? SPARKLINE_PADDING : resolvePadding(input.padding);
  const plotArea = createPlotArea({
    width: input.width,
    height: input.height,
    padding
  });
  const allX = [];
  const allY = [];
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
      markerRadius: input.markerRadius
    }
  );
  for (const polygon of geometry.areas) {
    const color = pickSeriesColor(palette, polygon.seriesIndex);
    context.fillStyle = color;
    context.globalAlpha = 0.2;
    context.beginPath();
    for (let i = 0; i < polygon.upper.length; i += 1) {
      const p = polygon.upper[i];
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
    context.lineJoin = "round";
    context.lineCap = "round";
    context.beginPath();
    for (let i = 0; i < segment.points.length; i += 1) {
      const p = segment.points[i];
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

// src/canvas/pie-legend.ts
var DEFAULT_LEGEND_WIDTH = 108;
var DEFAULT_ROW_HEIGHT = 18;
var DEFAULT_SWATCH_SIZE = 10;
function layoutPieLegend(entries, options) {
  const rowHeight = options.rowHeight ?? DEFAULT_ROW_HEIGHT;
  const swatchSize = options.swatchSize ?? DEFAULT_SWATCH_SIZE;
  const width = options.width ?? DEFAULT_LEGEND_WIDTH;
  const height = entries.length * rowHeight;
  const offset = Math.max(0, (options.availableHeight - height) / 2);
  return {
    width,
    height,
    items: entries.map((entry, index) => ({
      ...entry,
      x: options.x,
      y: options.top + offset + index * rowHeight,
      swatchSize
    }))
  };
}

// src/canvas/pie-slices.ts
var DEFAULT_PIE_START_ANGLE = -Math.PI / 2;
function computePieSlices(values, options = {}) {
  const startAngle = options.startAngle ?? DEFAULT_PIE_START_ANGLE;
  const safeValues = values.map(
    (value) => Number.isFinite(value) && value > 0 ? value : 0
  );
  const total = safeValues.reduce((sum, value) => sum + value, 0);
  let cursor = startAngle;
  return safeValues.map((value, index) => {
    const ratio = total > 0 ? value / total : 0;
    const sliceStart = cursor;
    const sliceEnd = sliceStart + ratio * Math.PI * 2;
    cursor = sliceEnd;
    return {
      index,
      value,
      ratio,
      startAngle: sliceStart,
      endAngle: sliceEnd,
      midAngle: (sliceStart + sliceEnd) / 2
    };
  });
}

// src/canvas/pie-rings.ts
function resolvePieRings(layerCount, options) {
  const count = Math.max(0, Math.floor(layerCount));
  if (count === 0) {
    return [];
  }
  const radius = Math.max(0, options.radius);
  const innerRadius = Math.min(
    radius,
    Math.max(0, options.innerRadiusRatio ?? 0) * radius
  );
  const gap = Math.max(0, options.gap ?? 0);
  const usable = Math.max(0, radius - innerRadius - gap * (count - 1));
  const thickness = usable / count;
  const rings = [];
  let cursor = innerRadius;
  for (let index = 0; index < count; index += 1) {
    rings.push({ innerRadius: cursor, outerRadius: cursor + thickness });
    cursor += thickness + gap;
  }
  return rings;
}
function getPieSliceLabelPoint(slice, ring, center) {
  const radius = (ring.innerRadius + ring.outerRadius) / 2;
  return {
    x: center.x + Math.cos(slice.midAngle) * radius,
    y: center.y + Math.sin(slice.midAngle) * radius
  };
}

// src/canvas/draw-pie-chart.ts
var LABEL_FONT = "11px system-ui, sans-serif";
var LEGEND_FONT = "12px system-ui, sans-serif";
var DEFAULT_LAYER_GAP = 2;
function drawPieChart(canvas, options, canvasOptions = {}, colors) {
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
  const palette = options.palette ?? (resolvedColors.palette && resolvedColors.palette.length > 0 ? resolvedColors.palette : resolveChartSeriesPalette(canvas));
  const bounds = getChartBounds(options.width, options.height);
  const legendWidth = options.legend ? DEFAULT_LEGEND_WIDTH : 0;
  const plotWidth = Math.max(0, bounds.chartWidth - legendWidth);
  const center = {
    x: bounds.padding.left + plotWidth / 2,
    y: bounds.padding.top + bounds.chartHeight / 2
  };
  const radius = Math.max(0, Math.min(plotWidth, bounds.chartHeight) / 2);
  const rings = resolvePieRings(options.layers.length, {
    radius,
    innerRadiusRatio: options.innerRadiusRatio,
    gap: options.layerGap ?? DEFAULT_LAYER_GAP
  });
  options.layers.forEach((layer, layerIndex) => {
    const ring = rings[layerIndex];
    if (!ring) {
      return;
    }
    const slices = computePieSlices(layer.values, {
      startAngle: options.startAngle
    });
    slices.forEach((slice) => {
      if (slice.ratio <= 0) {
        return;
      }
      context.fillStyle = layer.colors?.[slice.index] ?? pickSeriesColor(palette, slice.index);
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
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(label, point.x, point.y);
    });
  });
  if (!options.legend) {
    return;
  }
  const entries = (options.layers[0]?.labels ?? []).map(
    (label, index) => ({
      label,
      color: options.layers[0]?.colors?.[index] ?? pickSeriesColor(palette, index)
    })
  );
  const legend = layoutPieLegend(entries, {
    x: options.width - bounds.padding.right - DEFAULT_LEGEND_WIDTH,
    top: bounds.padding.top,
    availableHeight: bounds.chartHeight
  });
  context.font = LEGEND_FONT;
  context.textAlign = "left";
  context.textBaseline = "middle";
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

// src/canvas/draw-scatter-plot.ts
function drawScatterPlot(canvas, options, canvasOptions = {}, colors) {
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
  const palette = resolvedColors.palette && resolvedColors.palette.length > 0 ? resolvedColors.palette : resolveChartSeriesPalette(canvas);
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
    const allX = [];
    const allY = [];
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
        const series = visible[si];
        const seriesColor = pickSeriesColor(palette, si);
        for (const point of series.points) {
          if (point.y === null) continue;
          const pointColor = point.style?.color ?? seriesColor;
          context.fillStyle = pointColor;
          const px = chartBounds.padding.left + (point.x - xMin) / xRange * chartBounds.chartWidth;
          const py = options.height - chartBounds.padding.bottom - (point.y - yMin) / yRange * chartBounds.chartHeight;
          context.fillRect(px - 1, py - 1, 3, 3);
        }
      }
    }
  } else {
    const points = options.points ?? [];
    context.fillStyle = resolvedColors.point;
    for (const point of points) {
      const x = chartBounds.padding.left + point.x * chartBounds.chartWidth;
      const y = options.height - chartBounds.padding.bottom - point.y * chartBounds.chartHeight;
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

// src/canvas/draw-spectrum.ts
function bandHue(index, count, hueStart, hueRange) {
  return hueStart + index / Math.max(count - 1, 1) * hueRange;
}
function drawBarsMode(context, input, chartBounds) {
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
    if (peakHold && band.peak !== void 0 && band.peak > 0) {
      const peakY = input.height - chartBounds.padding.bottom - band.peak * chartBounds.chartHeight;
      context.fillStyle = `hsl(${hue} 90% 75%)`;
      context.fillRect(x + 0.5, peakY, Math.max(1, barWidth - 1), 2);
    }
  });
}
function drawCurveMode(context, input, chartBounds) {
  const { bands, hueStart = 0, hueRange = 270 } = input;
  if (bands.length === 0) return;
  const slotWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const baseline = input.height - chartBounds.padding.bottom;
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
  const points = bands.map((band, i) => ({
    x: chartBounds.padding.left + slotWidth * i + slotWidth / 2,
    y: baseline - band.value * chartBounds.chartHeight
  }));
  context.beginPath();
  context.moveTo(points[0].x, baseline);
  context.lineTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.x + curr.x) / 2;
    context.quadraticCurveTo(prev.x, prev.y, cpx, (prev.y + curr.y) / 2);
    if (i === points.length - 1) {
      context.quadraticCurveTo(cpx, (prev.y + curr.y) / 2, curr.x, curr.y);
    }
  }
  context.lineTo(points[points.length - 1].x, baseline);
  context.closePath();
  context.fillStyle = gradient;
  context.fill();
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
  context.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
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
function drawMirrorMode(context, input, chartBounds) {
  const { bands, hueStart = 0, hueRange = 270 } = input;
  const barWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const center = chartBounds.padding.top + chartBounds.chartHeight / 2;
  bands.forEach((band, i) => {
    const hue = bandHue(i, bands.length, hueStart, hueRange);
    const halfHeight = band.value * chartBounds.chartHeight / 2;
    const x = chartBounds.padding.left + barWidth * i;
    context.fillStyle = `hsl(${hue} 75% 55%)`;
    context.fillRect(
      x + 0.5,
      center - halfHeight,
      Math.max(1, barWidth - 1),
      Math.max(0, halfHeight)
    );
    context.fillRect(
      x + 0.5,
      center,
      Math.max(1, barWidth - 1),
      Math.max(0, halfHeight)
    );
  });
}
function drawLabels(context, input, chartBounds, frameColor) {
  const { bands } = input;
  const barWidth = chartBounds.chartWidth / Math.max(bands.length, 1);
  const labelY = input.height - 2;
  context.fillStyle = frameColor;
  context.font = `${Math.min(10, barWidth * 0.8)}px sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "bottom";
  bands.forEach((band, i) => {
    const x = chartBounds.padding.left + barWidth * i + barWidth / 2;
    context.fillText(band.name, x, labelY);
  });
}
function drawDbScale(context, input, chartBounds, frameColor) {
  const minDb = input.minDb ?? -90;
  const maxDb = input.maxDb ?? 0;
  const steps = 5;
  context.fillStyle = frameColor;
  context.font = "9px sans-serif";
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    const y = input.height - chartBounds.padding.bottom - ratio * chartBounds.chartHeight;
    const label = `${Math.round(minDb + ratio * (maxDb - minDb))}`;
    context.fillText(label, chartBounds.padding.left - 4, y);
  }
}
function drawSpectrum(canvas, input, canvasOptions = {}, colors) {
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
  const mode = input.mode ?? "bars";
  if (mode === "curve") {
    drawCurveMode(context, input, chartBounds);
  } else if (mode === "mirror") {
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

// src/canvas/sample-scatter-points.ts
function sampleScatterPoints(points, targetCount) {
  const normalizedTargetCount = Math.max(1, Math.floor(targetCount));
  if (points.length <= normalizedTargetCount) {
    return [...points];
  }
  return Array.from({ length: normalizedTargetCount }, (_, index) => {
    const point = points[Math.min(
      points.length - 1,
      Math.floor(index * points.length / normalizedTargetCount)
    )];
    return point ?? { x: 0, y: 0 };
  });
}
var MAX_SCATTER_POINT_COUNT = 16384;
var SCATTER_POINT_DENSITY = 0.08;
function getScatterPointBudget(width, height) {
  return Math.min(
    MAX_SCATTER_POINT_COUNT,
    Math.floor(width * height * SCATTER_POINT_DENSITY)
  );
}

// src/canvas/compress-bar-series.ts
function compressBarSeries(bars, targetCount) {
  const normalizedTargetCount = Math.max(1, Math.floor(targetCount));
  if (bars.length <= normalizedTargetCount) {
    return [...bars];
  }
  const compressedBars = Array.from({ length: normalizedTargetCount }, () => 0);
  for (let index = 0; index < bars.length; index += 1) {
    const bucketIndex = Math.min(
      normalizedTargetCount - 1,
      Math.floor(index * normalizedTargetCount / bars.length)
    );
    compressedBars[bucketIndex] = (compressedBars[bucketIndex] ?? 0) + (bars[index] ?? 0);
  }
  return compressedBars;
}

// src/canvas/normalize-chart-input.ts
function sampleArray(items, targetCount) {
  const clamped = Math.max(1, Math.floor(targetCount));
  if (items.length <= clamped) return [...items];
  return Array.from({ length: clamped }, (_, i) => {
    const idx = Math.min(
      items.length - 1,
      Math.floor(i * items.length / clamped)
    );
    return items[idx];
  });
}
function selectRepresentativeCategories(categories, series, targetCount) {
  const clamped = Math.max(1, Math.floor(targetCount));
  if (categories.length <= clamped) return [...categories];
  const magnitudes = /* @__PURE__ */ new Map();
  for (const s of series) {
    for (const p of s.points) {
      const abs = Math.abs(p.value ?? 0);
      const prev = magnitudes.get(p.category) ?? 0;
      if (abs > prev) magnitudes.set(p.category, abs);
    }
  }
  const result = [];
  for (let bucket = 0; bucket < clamped; bucket++) {
    const lo = Math.floor(bucket * categories.length / clamped);
    const hi = Math.floor((bucket + 1) * categories.length / clamped);
    let bestCategory = categories[lo];
    let bestMagnitude = magnitudes.get(bestCategory) ?? 0;
    for (let i = lo + 1; i < hi; i++) {
      const cat = categories[i];
      const mag = magnitudes.get(cat) ?? 0;
      if (mag > bestMagnitude) {
        bestCategory = cat;
        bestMagnitude = mag;
      }
    }
    result.push(bestCategory);
  }
  return result;
}
function normalizeBarChartRendererInput(input) {
  if (input.series) {
    const maxBarCount2 = Math.max(1, Math.floor(input.width));
    const allCategories = /* @__PURE__ */ new Set();
    for (const s of input.series) {
      for (const p of s.points) allCategories.add(p.category);
    }
    if (allCategories.size <= maxBarCount2) return input;
    const sampled = selectRepresentativeCategories(
      [...allCategories],
      input.series,
      maxBarCount2
    );
    const allowed = new Set(sampled);
    return {
      ...input,
      series: input.series.map((s) => ({
        ...s,
        points: s.points.filter((p) => allowed.has(p.category))
      }))
    };
  }
  const bars = input.bars ?? [];
  const maxBarCount = Math.max(1, Math.floor(input.width));
  if (bars.length <= maxBarCount) {
    return input;
  }
  return {
    ...input,
    bars: compressBarSeries(bars, maxBarCount)
  };
}
function normalizeScatterPlotRendererInput(input) {
  if (input.series) {
    const totalPoints = input.series.reduce(
      (sum, s) => sum + s.points.length,
      0
    );
    const maxPointCount2 = Math.max(
      1,
      getScatterPointBudget(input.width, input.height)
    );
    if (totalPoints <= maxPointCount2) return input;
    const ratio = maxPointCount2 / totalPoints;
    return {
      ...input,
      series: input.series.map((s) => ({
        ...s,
        points: sampleArray(
          s.points,
          Math.max(1, Math.floor(s.points.length * ratio))
        )
      }))
    };
  }
  const points = input.points ?? [];
  const maxPointCount = Math.max(
    1,
    getScatterPointBudget(input.width, input.height)
  );
  if (points.length <= maxPointCount) {
    return input;
  }
  return {
    ...input,
    points: sampleScatterPoints(points, maxPointCount)
  };
}

// src/canvas/chart-spec-factories.ts
function createBarChartSpec(input) {
  return { kind: "bar", input };
}
function createScatterPlotSpec(input) {
  return { kind: "scatter", input };
}
function createHeatmapSpec(input) {
  return { kind: "heatmap", input };
}
function createPieChartSpec(input) {
  return { kind: "pie", input };
}
function createLineChartSpec(input) {
  return { kind: "line", input };
}
function createSpectrumChartSpec(input) {
  return { kind: "spectrum", input };
}
function renderChartSpec(canvas, spec, options = {}, colors) {
  if (spec.kind === "bar") {
    drawBarChart(
      canvas,
      normalizeBarChartRendererInput(spec.input),
      options,
      colors
    );
    return;
  }
  if (spec.kind === "heatmap") {
    drawHeatmap(canvas, spec.input, colors);
    return;
  }
  if (spec.kind === "pie") {
    drawPieChart(canvas, spec.input, options, colors);
    return;
  }
  if (spec.kind === "scatter") {
    drawScatterPlot(
      canvas,
      normalizeScatterPlotRendererInput(spec.input),
      options,
      colors
    );
    return;
  }
  if (spec.kind === "line") {
    drawLineChart(canvas, spec.input, options, colors);
    return;
  }
  if (spec.kind === "spectrum") {
    drawSpectrum(canvas, spec.input, options, colors);
    return;
  }
  const _exhaustive = spec;
  void _exhaustive;
}

// src/canvas/create-responsive-chart.ts
function createResponsiveChart(canvas, buildSpec, options = {}) {
  const { container, onResize, ...sizeOptions } = options;
  const target = container ?? canvas.parentElement ?? canvas;
  let currentBuildSpec = buildSpec;
  let currentSize = { width: 0, height: 0 };
  let isDisposed = false;
  const draw = (measured) => {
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
        target === canvas ? currentSize : { width: target.clientWidth, height: target.clientHeight }
      );
    },
    setSpec(nextBuildSpec) {
      if (isDisposed) return;
      currentBuildSpec = nextBuildSpec;
      renderChartSpec(canvas, currentBuildSpec(currentSize), {
        stretch: true
      });
    },
    getSize() {
      return currentSize;
    },
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      stopObserving();
    }
  };
}

// src/canvas/clear-canvas.ts
function clearCanvas(canvas) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  context.clearRect(0, 0, canvas.width, canvas.height);
}

// src/canvas/paint-canvas.ts
function paintCanvas(canvas, width, height, renderPixel) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = renderPixel(x, y);
      const offset = (y * width + x) * 4;
      image.data[offset] = red;
      image.data[offset + 1] = green;
      image.data[offset + 2] = blue;
      image.data[offset + 3] = 255;
    }
  }
  const dpr = getDevicePixelRatio();
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.imageSmoothingEnabled = false;
  context.putImageData(image, 0, 0);
}

// src/canvas/sample-heatmap-grid.ts
function sampleHeatmapGrid(sampler, columns, rows) {
  const width = Math.max(0, Math.floor(columns));
  const height = Math.max(0, Math.floor(rows));
  const values = new Array(width * height);
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      values[row * width + column] = sampler(column, row);
    }
  }
  return values;
}

// src/canvas/chart-renderer-factories.ts
function createBarChartRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createBarChartSpec(input));
  };
}
function createScatterPlotRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createScatterPlotSpec(input));
  };
}
function createHeatmapRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createHeatmapSpec(input));
  };
}
function createPieChartRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createPieChartSpec(input));
  };
}
function createLineChartRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createLineChartSpec(input));
  };
}
function createSpectrumChartRenderer(input) {
  return (canvas) => {
    renderChartSpec(canvas, createSpectrumChartSpec(input));
  };
}
function createChartRendererMap(specs) {
  const renderers = {};
  for (const id in specs) {
    const spec = specs[id];
    renderers[id] = spec.kind === "bar" ? createBarChartRenderer(spec.input) : spec.kind === "heatmap" ? createHeatmapRenderer(spec.input) : spec.kind === "pie" ? createPieChartRenderer(spec.input) : spec.kind === "line" ? createLineChartRenderer(spec.input) : spec.kind === "spectrum" ? createSpectrumChartRenderer(spec.input) : createScatterPlotRenderer(spec.input);
  }
  return renderers;
}

// src/spectrum/spectrum-types.ts
var DEFAULT_FREQUENCY_BANDS = [
  { name: "subBass", minHz: 20, maxHz: 60 },
  { name: "bass", minHz: 60, maxHz: 250 },
  { name: "lowMid", minHz: 250, maxHz: 500 },
  { name: "mid", minHz: 500, maxHz: 2e3 },
  { name: "upperMid", minHz: 2e3, maxHz: 4e3 },
  { name: "presence", minHz: 4e3, maxHz: 6e3 },
  { name: "treble", minHz: 6e3, maxHz: 2e4 }
];

// src/spectrum/analyze-spectrum.ts
function binFrequency(index, fftSize, sampleRate) {
  return index * sampleRate / fftSize;
}
function aggregateBand(data, band, fftSize, sampleRate, minDb, maxDb) {
  let sum = 0;
  let count = 0;
  let bandPeak = -Infinity;
  const binCount = fftSize / 2;
  for (let i = 0; i < binCount && i < data.length; i++) {
    const freq = binFrequency(i, fftSize, sampleRate);
    if (freq < band.minHz) continue;
    if (freq >= band.maxHz) break;
    const db = data[i];
    bandPeak = Math.max(bandPeak, db);
    sum += Math.pow(10, db / 10);
    count++;
  }
  if (count === 0) {
    return { value: 0, peakDb: minDb };
  }
  const rmsDb = 10 * Math.log10(sum / count);
  const range = maxDb - minDb;
  const normalized = range > 0 ? Math.max(0, Math.min(1, (rmsDb - minDb) / range)) : 0;
  return { value: normalized, peakDb: bandPeak };
}
function analyzeSpectrum(frequencyData, options) {
  const minDb = options.minDecibels ?? -90;
  const maxDb = options.maxDecibels ?? 0;
  const bands = options.bands ?? DEFAULT_FREQUENCY_BANDS;
  const range = maxDb - minDb;
  if (frequencyData.length === 0) {
    return {
      bands: bands.map((b) => ({
        name: b.name,
        minHz: b.minHz,
        maxHz: b.maxHz,
        value: 0,
        peak: 0,
        heldMs: 0
      })),
      peakDb: minDb,
      rmsDb: minDb,
      dominantFrequency: 0,
      clipping: false
    };
  }
  let globalPeak = -Infinity;
  let globalSum = 0;
  let dominantBin = 0;
  let dominantDb = -Infinity;
  for (let i = 0; i < frequencyData.length; i++) {
    const db = frequencyData[i];
    globalPeak = Math.max(globalPeak, db);
    globalSum += Math.pow(10, db / 10);
    if (db > dominantDb) {
      dominantDb = db;
      dominantBin = i;
    }
  }
  const globalRmsDb = 10 * Math.log10(globalSum / frequencyData.length);
  const dominantFrequency = binFrequency(
    dominantBin,
    options.fftSize,
    options.sampleRate
  );
  const spectrumBands = bands.map((band) => {
    const { value, peakDb } = aggregateBand(
      frequencyData,
      band,
      options.fftSize,
      options.sampleRate,
      minDb,
      maxDb
    );
    const peakNorm = range > 0 ? Math.max(0, Math.min(1, (peakDb - minDb) / range)) : 0;
    return {
      name: band.name,
      minHz: band.minHz,
      maxHz: band.maxHz,
      value,
      peak: peakNorm,
      heldMs: 0
    };
  });
  return {
    bands: spectrumBands,
    peakDb: globalPeak,
    rmsDb: globalRmsDb,
    dominantFrequency,
    clipping: globalPeak >= maxDb
  };
}

// src/spectrum/smooth-spectrum.ts
function smoothSpectrum(current, previous, options) {
  if (!previous) {
    return current;
  }
  const defaultSmoothing = options.smoothing ?? 0.85;
  const attack = options.attack ?? defaultSmoothing;
  const release = options.release ?? defaultSmoothing;
  const peakHoldMs = options.peakHoldMs ?? 1e3;
  const peakDecayRate = options.peakDecayRate ?? 1e-3;
  const dt = options.deltaMs;
  const bands = current.bands.map((band, i) => {
    const prev = previous.bands[i];
    if (!prev) return band;
    const coeff = band.value >= prev.value ? attack : release;
    const smoothedValue = prev.value + (1 - coeff) * (band.value - prev.value);
    let peak;
    let heldMs;
    if (band.value >= prev.peak) {
      peak = band.value;
      heldMs = 0;
    } else {
      const accumulated = (prev.heldMs ?? 0) + dt;
      if (accumulated < peakHoldMs) {
        peak = prev.peak;
        heldMs = accumulated;
      } else {
        const overflowMs = accumulated - peakHoldMs;
        const decayMs = (prev.heldMs ?? 0) >= peakHoldMs ? dt : overflowMs;
        peak = Math.max(band.value, prev.peak - peakDecayRate * decayMs);
        heldMs = accumulated;
      }
    }
    return {
      ...band,
      value: smoothedValue,
      peak,
      heldMs
    };
  });
  return {
    ...current,
    bands
  };
}

// src/series/create-chart-series.ts
function autoPointId(seriesId, index) {
  return `${seriesId}:${index}`;
}
function createChartSeries(id, points, rest = {}) {
  return { id, points, ...rest };
}
function createXYPoints(seriesId, pairs) {
  return pairs.map(([x, y], index) => ({
    id: autoPointId(seriesId, index),
    x,
    y
  }));
}
function createCategoryPoints(seriesId, categories, values) {
  return categories.map((category, index) => ({
    id: autoPointId(seriesId, index),
    category,
    value: values[index] ?? null
  }));
}
function createSlicePoints(seriesId, values, labels) {
  return values.map((value, index) => {
    const label = labels?.[index];
    return {
      id: autoPointId(seriesId, index),
      value,
      ...label === void 0 ? {} : { label }
    };
  });
}
function createMatrixCells(seriesId, values, columns, rows) {
  const cells = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      cells.push({
        id: autoPointId(seriesId, index),
        column,
        row,
        value: values[index] ?? null
      });
    }
  }
  return cells;
}

// src/series/normalize-chart-series.ts
function isVisible(series) {
  return series.visible !== false;
}
function normalizeChartSeries(series, options = {}) {
  const seenSeriesIds = /* @__PURE__ */ new Set();
  const duplicateSeriesIds = [];
  const duplicatePointIds = [];
  const resolved = [];
  for (const candidate of series) {
    if (seenSeriesIds.has(candidate.id)) {
      duplicateSeriesIds.push(candidate.id);
      continue;
    }
    seenSeriesIds.add(candidate.id);
    if (!options.includeHidden && !isVisible(candidate)) continue;
    const seenPointIds = /* @__PURE__ */ new Set();
    const points = [];
    let dropped = false;
    for (const point of candidate.points) {
      if (seenPointIds.has(point.id)) {
        duplicatePointIds.push(`${candidate.id}/${point.id}`);
        dropped = true;
        continue;
      }
      seenPointIds.add(point.id);
      points.push(point);
    }
    resolved.push(dropped ? { ...candidate, points } : candidate);
  }
  return { series: resolved, duplicateSeriesIds, duplicatePointIds };
}
function toSeriesValues(series, missing = "zero") {
  const values = [];
  for (const point of series.points) {
    if (point.value === null) {
      if (missing === "skip") continue;
      values.push(0);
      continue;
    }
    values.push(point.value);
  }
  return values;
}

// src/series/update-chart-series.ts
function updateChartSeries(series, id, update) {
  const index = series.findIndex((candidate) => candidate.id === id);
  if (index === -1) return series;
  const current = series[index];
  const next = update(current);
  if (next === current) return series;
  const result = series.slice();
  result[index] = next;
  return result;
}
function updateChartPoint(series, pointId, update) {
  const index = series.points.findIndex((point) => point.id === pointId);
  if (index === -1) return series;
  const current = series.points[index];
  const next = update(current);
  if (next === current) return series;
  const points = series.points.slice();
  points[index] = next;
  return { ...series, points };
}
function upsertChartSeries(series, next) {
  const index = series.findIndex((candidate) => candidate.id === next.id);
  if (index === -1) return [...series, next];
  return updateChartSeries(series, next.id, () => next);
}
function setChartSeriesVisibility(series, id, visible) {
  return updateChartSeries(
    series,
    id,
    (current) => current.visible === visible ? current : { ...current, visible }
  );
}

// src/series/chart-x-values.ts
function getChartXKind(value) {
  if (typeof value === "number") return "number";
  if (value instanceof Date) return "time";
  return "category";
}
function resolveChartXKind(points) {
  const first = points[0];
  return first === void 0 ? "number" : getChartXKind(first.x);
}
function collectCategoryDomain(seriesPoints) {
  const domain = [];
  const seen = /* @__PURE__ */ new Set();
  for (const points of seriesPoints) {
    for (const point of points) {
      const key2 = String(point.x);
      if (seen.has(key2)) continue;
      seen.add(key2);
      domain.push(key2);
    }
  }
  return domain;
}
function toChartXNumber(value, categoryDomain = []) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? null : time;
  }
  const index = categoryDomain.indexOf(value);
  return index === -1 ? null : index;
}

// src/series/chart-series-adapters.ts
function toCategorySeries(input, seriesId = "bars") {
  const bars = input.bars ?? [];
  return {
    id: seriesId,
    points: createCategoryPoints(
      seriesId,
      bars.map((_value, index) => String(index)),
      bars
    )
  };
}
function toCategorySeriesList(input) {
  if (input.series) {
    return [...input.series];
  }
  return [toCategorySeries(input)];
}
function toBarValues(series, missing = "zero") {
  return toSeriesValues(series, missing);
}
function toXYSeries(input, seriesId = "points") {
  const points = input.points ?? [];
  return {
    id: seriesId,
    points: points.map((point, index) => ({
      id: autoPointId(seriesId, index),
      x: point.x,
      y: point.y
    }))
  };
}
function toXYSeriesList(input) {
  if (input.series) {
    return [...input.series];
  }
  return [toXYSeries(input)];
}
function toScatterPoints(series) {
  const points = [];
  for (const point of series.points) {
    if (point.y === null) continue;
    points.push({ x: point.x, y: point.y });
  }
  return points;
}
function toSliceSeries(layer, seriesId = "slices") {
  const colors = layer.colors;
  return {
    id: seriesId,
    points: createSlicePoints(seriesId, layer.values, layer.labels).map(
      (point, index) => {
        const color = colors?.[index];
        return color === void 0 ? point : { ...point, style: { color } };
      }
    )
  };
}
function toSliceSeriesList(input) {
  return input.layers.map(
    (layer, index) => toSliceSeries(layer, `layer:${index}`)
  );
}
function toPieChartLayer(series, missing = "zero") {
  const kept = series.points.filter(
    (point) => missing !== "skip" || point.value !== null
  );
  const labels = kept.map((point) => point.label ?? "");
  const colors = kept.map((point) => point.style?.color ?? "");
  return {
    values: kept.map((point) => point.value ?? 0),
    ...labels.some((label) => label !== "") ? { labels } : {},
    ...colors.every((color) => color !== "") ? { colors } : {}
  };
}
function toMatrixSeries(input, seriesId = "cells") {
  return {
    id: seriesId,
    columns: input.columns,
    rows: input.rows,
    points: createMatrixCells(
      seriesId,
      input.values,
      input.columns,
      input.rows
    )
  };
}
function toMatrixValues(series) {
  const values = new Array(series.columns * series.rows).fill(0);
  for (const point of series.points) {
    if (point.value === null) continue;
    if (point.column < 0 || point.column >= series.columns) continue;
    if (point.row < 0 || point.row >= series.rows) continue;
    values[point.row * series.columns + point.column] = point.value;
  }
  return values;
}

// src/interaction/create-hit-targets.ts
var DEFAULT_RADIUS = 8;
function createHitTargets(series, project, options = {}) {
  const {
    radius = DEFAULT_RADIUS,
    includeHidden = false,
    value = defaultValue
  } = options;
  const targets = [];
  for (let seriesIndex = 0; seriesIndex < series.length; seriesIndex += 1) {
    const current = series[seriesIndex];
    if (!includeHidden && current.visible === false) continue;
    for (let pointIndex = 0; pointIndex < current.points.length; pointIndex += 1) {
      const point = current.points[pointIndex];
      const projected = project(point, pointIndex, current, seriesIndex);
      if (!projected) continue;
      targets.push(
        toTarget(current, seriesIndex, point, pointIndex, projected, {
          radius,
          value: value(point)
        })
      );
    }
  }
  return targets;
}
function toTarget(series, seriesIndex, point, pointIndex, projected, resolved) {
  const shared = {
    seriesId: series.id,
    seriesIndex,
    pointId: point.id,
    pointIndex,
    value: resolved.value,
    xValue: readXValue(point),
    seriesName: series.name,
    label: point.label,
    metadata: point.metadata
  };
  if (isRect(projected)) {
    return {
      ...shared,
      shape: "rect",
      x: projected.x + projected.width / 2,
      y: projected.y + projected.height / 2,
      radius: 0,
      rect: projected
    };
  }
  return {
    ...shared,
    shape: "point",
    x: projected.x,
    y: projected.y,
    radius: resolved.radius
  };
}
function isRect(projection) {
  return "width" in projection && "height" in projection;
}
function defaultValue(point) {
  const record = point;
  if (typeof record.y === "number" || record.y === null) return record.y;
  if (typeof record.value === "number" || record.value === null) {
    return record.value;
  }
  return null;
}
function readXValue(point) {
  const record = point;
  if (typeof record.x === "number" || typeof record.x === "string" || record.x instanceof Date) {
    return record.x;
  }
  if (typeof record.category === "string") return record.category;
  return void 0;
}

// src/interaction/hit-test-chart.ts
function hitTestChart(targets, position, options = {}) {
  let best = null;
  for (const target of targets) {
    const distance = distanceTo(target, position);
    const limit = options.maxDistance ?? target.radius;
    if (distance > limit) continue;
    const wins = best === null || distance < best.distance || distance === best.distance && breaksTie(target, best);
    if (wins) best = { target, distance };
  }
  return best;
}
function hitTestSharedX(targets, x, options = {}) {
  if (targets.length === 0) return [];
  const tolerance = options.tolerance ?? Number.POSITIVE_INFINITY;
  let columnX = null;
  let columnDistance = Number.POSITIVE_INFINITY;
  for (const target of targets) {
    const distance = Math.abs(target.x - x);
    if (distance > tolerance) continue;
    if (distance < columnDistance) {
      columnDistance = distance;
      columnX = target.x;
    }
  }
  if (columnX === null) return [];
  return targets.filter((target) => target.x === columnX).sort(
    (a, b) => a.seriesIndex - b.seriesIndex || a.pointIndex - b.pointIndex || compareId(a, b)
  );
}
function distanceTo(target, position) {
  if (target.rect) {
    const dx = Math.max(
      target.rect.x - position.x,
      0,
      position.x - (target.rect.x + target.rect.width)
    );
    const dy = Math.max(
      target.rect.y - position.y,
      0,
      position.y - (target.rect.y + target.rect.height)
    );
    return Math.hypot(dx, dy);
  }
  return Math.hypot(target.x - position.x, target.y - position.y);
}
function breaksTie(candidate, best) {
  if (candidate.seriesIndex !== best.target.seriesIndex) {
    return candidate.seriesIndex < best.target.seriesIndex;
  }
  return candidate.pointIndex < best.target.pointIndex;
}
function compareId(a, b) {
  return a.pointId < b.pointId ? -1 : a.pointId > b.pointId ? 1 : 0;
}

// src/interaction/chart-interaction-state.ts
var EMPTY = {
  hovered: null,
  selectedPoints: [],
  selectedSeries: []
};
function createChartInteractionState() {
  return EMPTY;
}
function setChartHover(state, point) {
  if (samePoint(state.hovered, point)) return state;
  return { ...state, hovered: point ? normalize(point) : null };
}
function clearChartHover(state) {
  return setChartHover(state, null);
}
function toggleChartPointSelection(state, point) {
  const index = state.selectedPoints.findIndex(
    (entry) => samePoint(entry, point)
  );
  const selectedPoints = index === -1 ? [...state.selectedPoints, normalize(point)] : state.selectedPoints.filter((_, at) => at !== index);
  return { ...state, selectedPoints };
}
function setChartPointSelection(state, points) {
  const selectedPoints = [];
  for (const point of points) {
    if (selectedPoints.some((entry) => samePoint(entry, point))) continue;
    selectedPoints.push(normalize(point));
  }
  if (sameRefs(state.selectedPoints, selectedPoints)) return state;
  return { ...state, selectedPoints };
}
function toggleChartSeriesSelection(state, seriesId) {
  const selectedSeries = state.selectedSeries.includes(seriesId) ? state.selectedSeries.filter((id) => id !== seriesId) : [...state.selectedSeries, seriesId];
  return { ...state, selectedSeries };
}
function setChartSeriesSelection(state, seriesIds) {
  const selectedSeries = [...new Set(seriesIds)];
  const unchanged = selectedSeries.length === state.selectedSeries.length && selectedSeries.every((id, at) => state.selectedSeries[at] === id);
  if (unchanged) return state;
  return { ...state, selectedSeries };
}
function isChartPointSelected(state, point) {
  return state.selectedPoints.some((entry) => samePoint(entry, point));
}
function isChartSeriesSelected(state, seriesId) {
  return state.selectedSeries.includes(seriesId);
}
function pruneChartInteractionState(state, targets) {
  const live = new Set(targets.map((target) => key(target)));
  const liveSeries = new Set(targets.map((target) => target.seriesId));
  const selectedPoints = state.selectedPoints.filter(
    (point) => live.has(key(point))
  );
  const selectedSeries = state.selectedSeries.filter(
    (id) => liveSeries.has(id)
  );
  const hovered = state.hovered && live.has(key(state.hovered)) ? state.hovered : null;
  const unchanged = hovered === state.hovered && selectedPoints.length === state.selectedPoints.length && selectedSeries.length === state.selectedSeries.length;
  if (unchanged) return state;
  return { hovered, selectedPoints, selectedSeries };
}
function toChartPointRef(target) {
  return { seriesId: target.seriesId, pointId: target.pointId };
}
function normalize(point) {
  return { seriesId: point.seriesId, pointId: point.pointId };
}
function samePoint(a, b) {
  if (a === null || b === null) return a === b;
  return a.seriesId === b.seriesId && a.pointId === b.pointId;
}
function sameRefs(a, b) {
  return a.length === b.length && a.every((entry, at) => samePoint(entry, b[at]));
}
function key(point) {
  return JSON.stringify([point.seriesId, point.pointId]);
}

// src/interaction/chart-tooltip-model.ts
function buildChartTooltipModel(targets) {
  if (targets.length === 0) return null;
  const entries = targets.map((target) => ({
    seriesId: target.seriesId,
    seriesName: target.seriesName,
    pointId: target.pointId,
    label: target.label,
    value: target.value,
    x: target.x,
    y: target.y,
    metadata: target.metadata
  }));
  const first = targets[0];
  const shared = targets.every(
    (target) => sameXValue(target.xValue, first.xValue)
  );
  return {
    xValue: shared ? first.xValue : void 0,
    x: first.x,
    y: entries.reduce((top, entry) => Math.min(top, entry.y), first.y),
    entries
  };
}
function sameXValue(a, b) {
  if (a instanceof Date && b instanceof Date)
    return a.getTime() === b.getTime();
  return a === b;
}

// src/interaction/chart-keyboard-order.ts
function createChartKeyboardOrder(targets) {
  return [...targets].sort(
    (a, b) => a.seriesIndex - b.seriesIndex || a.pointIndex - b.pointIndex || compareText(a.pointId, b.pointId)
  );
}
function moveChartFocus(order, current, move) {
  if (order.length === 0) return null;
  if (move === "first") return order[0];
  if (move === "last") return order[order.length - 1];
  const at = current === null ? -1 : indexOfRef(order, current);
  if (at === -1) return order[0];
  if (move === "next") return order[Math.min(at + 1, order.length - 1)];
  if (move === "previous") return order[Math.max(at - 1, 0)];
  return moveAcrossSeries(order, at, move === "next-series" ? 1 : -1);
}
function moveAcrossSeries(order, at, step) {
  const from = order[at];
  const seriesIndexes = [
    ...new Set(order.map((target) => target.seriesIndex))
  ].sort((a, b) => a - b);
  const seriesAt = seriesIndexes.indexOf(from.seriesIndex);
  const nextSeries = seriesIndexes[Math.min(Math.max(seriesAt + step, 0), seriesIndexes.length - 1)];
  if (nextSeries === from.seriesIndex) return from;
  const candidates = order.filter(
    (target) => target.seriesIndex === nextSeries
  );
  const aligned = candidates.find(
    (target) => target.pointIndex === from.pointIndex
  );
  return aligned ?? candidates[candidates.length - 1];
}
function indexOfRef(order, ref) {
  return order.findIndex(
    (target) => target.seriesId === ref.seriesId && target.pointId === ref.pointId
  );
}
function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// src/legend/legend-types.ts
var LEGEND_MARKER_SHAPES = [
  "square",
  "circle",
  "triangle",
  "diamond",
  "line"
];

// src/legend/legend-marker-path.ts
function legendMarkerPath(shape, x, y, size) {
  const half = size / 2;
  const cx = x + half;
  const cy = y + half;
  if (shape === "circle") {
    return [
      `M${x},${cy}`,
      `A${half},${half} 0 1 0 ${x + size},${cy}`,
      `A${half},${half} 0 1 0 ${x},${cy}`,
      "Z"
    ].join(" ");
  }
  if (shape === "triangle") {
    return `M${cx},${y} L${x + size},${y + size} L${x},${y + size} Z`;
  }
  if (shape === "diamond") {
    return `M${cx},${y} L${x + size},${cy} L${cx},${y + size} L${x},${cy} Z`;
  }
  if (shape === "line") {
    const thickness = Math.max(1, size / 4);
    const top = cy - thickness / 2;
    return `M${x},${top} L${x + size},${top} L${x + size},${top + thickness} L${x},${top + thickness} Z`;
  }
  return `M${x},${y} L${x + size},${y} L${x + size},${y + size} L${x},${y + size} Z`;
}

// src/legend/create-legend-entries.ts
var EMPTY_STATE = {
  hidden: false,
  hovered: false,
  focused: false,
  selected: false
};
function pickMarkerShape(index, paletteLength) {
  const cycle = paletteLength > 0 ? Math.floor(index / paletteLength) : index;
  const position = (cycle % LEGEND_MARKER_SHAPES.length + LEGEND_MARKER_SHAPES.length) % LEGEND_MARKER_SHAPES.length;
  return LEGEND_MARKER_SHAPES[position] ?? "square";
}
function createLegendEntries(series, options = {}) {
  const palette = options.palette && options.palette.length > 0 ? options.palette : CHART_SERIES_PALETTE;
  const overrides = options.overrides ?? {};
  const selected = new Set(options.selectedSeriesIds ?? []);
  const action = options.action ?? "toggle";
  const seen = /* @__PURE__ */ new Set();
  const entries = [];
  series.forEach((item, index) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    const override = overrides[item.id] ?? {};
    const hidden = item.visible === false;
    const state = {
      ...EMPTY_STATE,
      hidden,
      hovered: options.hoveredSeriesId === item.id,
      focused: options.focusedSeriesId === item.id,
      selected: selected.has(item.id)
    };
    entries.push({
      id: `legend:${item.id}`,
      seriesId: item.id,
      label: override.label ?? item.name ?? item.id,
      color: override.color ?? item.style?.color ?? pickSeriesColor(palette, index),
      marker: override.marker ?? pickMarkerShape(index, palette.length),
      markerFill: hidden ? "hollow" : "solid",
      decoration: hidden ? "strikethrough" : "none",
      state,
      interaction: {
        entryId: `legend:${item.id}`,
        seriesId: item.id,
        action,
        pressed: action === "toggle" ? !hidden : state.selected
      },
      ...override.metadata === void 0 ? {} : { metadata: override.metadata }
    });
  });
  return entries;
}

// src/legend/truncate-legend-label.ts
var ELLIPSIS = "\u2026";
var DEFAULT_CHAR_WIDTH = 7;
function estimateTextWidth(text) {
  return [...text].length * DEFAULT_CHAR_WIDTH;
}
function truncateLegendLabel(label, maxWidth, overflow, measure = estimateTextWidth) {
  if (label === "") return { lines: [""], truncated: false };
  if (maxWidth <= 0) return { lines: [""], truncated: true };
  if (measure(label) <= maxWidth) return { lines: [label], truncated: false };
  if (overflow === "clip") {
    return { lines: [fitFromEnd(label, maxWidth, measure)], truncated: true };
  }
  if (overflow === "wrap") {
    return { lines: wrapLabel(label, maxWidth, measure), truncated: false };
  }
  const fromStart = overflow === "ellipsis-start";
  return {
    lines: [withEllipsis(label, maxWidth, measure, fromStart)],
    truncated: true
  };
}
function fitFromEnd(label, maxWidth, measure) {
  const chars = [...label];
  let kept = "";
  for (const char of chars) {
    const next = kept + char;
    if (measure(next) > maxWidth) break;
    kept = next;
  }
  return kept;
}
function withEllipsis(label, maxWidth, measure, fromStart) {
  if (measure(ELLIPSIS) > maxWidth) return ELLIPSIS;
  const chars = [...label];
  let kept = [];
  for (let count = 1; count <= chars.length; count += 1) {
    const slice = fromStart ? chars.slice(chars.length - count) : chars.slice(0, count);
    const candidate = fromStart ? ELLIPSIS + slice.join("") : slice.join("") + ELLIPSIS;
    if (measure(candidate) > maxWidth) break;
    kept = slice;
  }
  const body = kept.join("");
  return fromStart ? ELLIPSIS + body : body + ELLIPSIS;
}
function wrapLabel(label, maxWidth, measure) {
  const lines = [];
  let current = "";
  for (const word of label.split(/\s+/).filter((part) => part !== "")) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current !== "") lines.push(current);
    if (measure(word) <= maxWidth) {
      current = word;
      continue;
    }
    let remainder = word;
    while (measure(remainder) > maxWidth) {
      const head = fitFromEnd(remainder, maxWidth, measure);
      if (head === "") {
        const chars = [...remainder];
        lines.push(chars[0] ?? "");
        remainder = chars.slice(1).join("");
        continue;
      }
      lines.push(head);
      remainder = remainder.slice(head.length);
    }
    current = remainder;
  }
  if (current !== "") lines.push(current);
  return lines.length > 0 ? lines : [""];
}

// src/legend/layout-legend.ts
var DEFAULT_LEGEND_SWATCH_SIZE = 10;
var DEFAULT_LEGEND_ROW_HEIGHT = 18;
var DEFAULT_LEGEND_LINE_HEIGHT = 14;
var DEFAULT_LEGEND_GAP = 12;
var DEFAULT_LEGEND_SWATCH_GAP = 6;
function resolve(options) {
  return {
    orientation: options.orientation ?? "horizontal",
    direction: options.direction ?? "ltr",
    align: options.align ?? "start",
    availableWidth: options.availableWidth ?? Number.POSITIVE_INFINITY,
    availableHeight: options.availableHeight ?? Number.POSITIVE_INFINITY,
    overflow: options.overflow ?? "ellipsis-end",
    maxEntryWidth: options.maxEntryWidth ?? Number.POSITIVE_INFINITY,
    swatchSize: options.swatchSize ?? DEFAULT_LEGEND_SWATCH_SIZE,
    swatchGap: options.swatchGap ?? DEFAULT_LEGEND_SWATCH_GAP,
    gap: options.gap ?? DEFAULT_LEGEND_GAP,
    trackGap: options.trackGap ?? options.gap ?? DEFAULT_LEGEND_GAP,
    lineHeight: options.lineHeight ?? DEFAULT_LEGEND_LINE_HEIGHT,
    rowHeight: options.rowHeight ?? DEFAULT_LEGEND_ROW_HEIGHT,
    maxEntries: options.maxEntries ?? Number.POSITIVE_INFINITY,
    measure: options.measure ?? estimateTextWidth
  };
}
var EMPTY_LAYOUT = {
  items: [],
  width: 0,
  height: 0,
  trackCount: 0,
  overflowCount: 0
};
function layoutLegend(entries, options = {}) {
  const config = resolve(options);
  if (entries.length === 0) {
    return { ...EMPTY_LAYOUT, direction: config.direction };
  }
  const kept = Number.isFinite(config.maxEntries) ? entries.slice(0, Math.max(0, config.maxEntries)) : entries;
  const overflowCount = entries.length - kept.length;
  if (kept.length === 0) {
    return { ...EMPTY_LAYOUT, direction: config.direction, overflowCount };
  }
  const measured = kept.map((entry) => measureEntry(entry, config));
  const tracks = config.orientation === "horizontal" ? packHorizontal(measured, config) : packVertical(measured, config);
  const placed = config.orientation === "horizontal" ? placeHorizontal(tracks, config) : placeVertical(tracks, config);
  const width = placed.reduce(
    (max, item) => Math.max(max, item.x + item.width),
    0
  );
  const height = placed.reduce(
    (max, item) => Math.max(max, item.y + item.height),
    0
  );
  const boxWidth = Number.isFinite(config.availableWidth) ? Math.max(width, config.availableWidth) : width;
  return {
    items: config.direction === "rtl" ? mirror(placed, boxWidth, config) : placed,
    // `boxWidth` in both directions: it is the box the items are positioned
    // within, and RTL mirrors against it. Reporting the tight content width in
    // LTR only would make `width` depend on `direction` for identical input.
    width: boxWidth,
    height,
    trackCount: tracks.length,
    overflowCount,
    direction: config.direction
  };
}
function measureEntry(entry, config) {
  const chrome = config.swatchSize + config.swatchGap;
  const budget = Math.min(
    config.maxEntryWidth,
    Number.isFinite(config.availableWidth) ? config.availableWidth : Infinity
  );
  const labelBudget = Number.isFinite(budget) ? budget - chrome : Infinity;
  const { lines, truncated } = Number.isFinite(labelBudget) ? truncateLegendLabel(
    entry.label,
    labelBudget,
    config.overflow,
    config.measure
  ) : { lines: [entry.label], truncated: false };
  const labelWidth = lines.reduce(
    (max, line2) => Math.max(max, config.measure(line2)),
    0
  );
  return {
    entry,
    lines,
    truncated,
    width: chrome + labelWidth,
    height: Math.max(
      config.rowHeight,
      config.swatchSize,
      lines.length * config.lineHeight
    )
  };
}
function packHorizontal(measured, config) {
  const tracks = [];
  let current = [];
  let used = 0;
  for (const item of measured) {
    const advance = current.length === 0 ? item.width : config.gap + item.width;
    if (current.length > 0 && used + advance > config.availableWidth) {
      tracks.push(current);
      current = [item];
      used = item.width;
      continue;
    }
    current.push(item);
    used += advance;
  }
  if (current.length > 0) tracks.push(current);
  return tracks;
}
function packVertical(measured, config) {
  const tracks = [];
  let current = [];
  let used = 0;
  for (const item of measured) {
    const advance = current.length === 0 ? item.height : config.gap + item.height;
    if (current.length > 0 && used + advance > config.availableHeight) {
      tracks.push(current);
      current = [item];
      used = item.height;
      continue;
    }
    current.push(item);
    used += advance;
  }
  if (current.length > 0) tracks.push(current);
  return tracks;
}
function alignOffset(align, content, available) {
  if (!Number.isFinite(available) || available <= content) return 0;
  if (align === "center") return (available - content) / 2;
  if (align === "end") return available - content;
  return 0;
}
function placeHorizontal(tracks, config) {
  const items = [];
  let y = 0;
  for (let track = 0; track < tracks.length; track += 1) {
    const row = tracks[track] ?? [];
    const rowWidth = row.reduce((sum, item) => sum + item.width, 0) + config.gap * Math.max(0, row.length - 1);
    const rowHeight = row.reduce((max, item) => Math.max(max, item.height), 0);
    let x = alignOffset(config.align, rowWidth, config.availableWidth);
    for (const item of row) {
      items.push(toItem(item, x, y, item.width, rowHeight, track, config));
      x += item.width + config.gap;
    }
    y += rowHeight + (track < tracks.length - 1 ? config.trackGap : 0);
  }
  return items;
}
function placeVertical(tracks, config) {
  const items = [];
  let x = 0;
  for (let track = 0; track < tracks.length; track += 1) {
    const column = tracks[track] ?? [];
    const columnWidth = column.reduce(
      (max, item) => Math.max(max, item.width),
      0
    );
    const columnHeight = column.reduce((sum, item) => sum + item.height, 0) + config.gap * Math.max(0, column.length - 1);
    let y = alignOffset(config.align, columnHeight, config.availableHeight);
    for (const item of column) {
      items.push(toItem(item, x, y, columnWidth, item.height, track, config));
      y += item.height + config.gap;
    }
    x += columnWidth + (track < tracks.length - 1 ? config.trackGap : 0);
  }
  return items;
}
function toItem(measured, x, y, width, height, track, config) {
  const textHeight = measured.lines.length * config.lineHeight;
  return {
    ...measured.entry,
    x,
    y,
    width,
    height,
    markerX: x,
    markerY: y + (height - config.swatchSize) / 2,
    markerSize: config.swatchSize,
    labelX: x + config.swatchSize + config.swatchGap,
    labelY: y + (height - textHeight) / 2,
    lines: measured.lines,
    truncated: measured.truncated,
    track
  };
}
function mirror(items, boxWidth, config) {
  return items.map((item) => {
    const x = boxWidth - (item.x + item.width);
    return {
      ...item,
      x,
      markerX: x + item.width - config.swatchSize,
      labelX: x + item.width - config.swatchSize - config.swatchGap
    };
  });
}

// src/annotation/annotation-label-bounds.ts
var ANNOTATION_LABEL_HEIGHT = 14;
var ANNOTATION_LABEL_WIDTH_PER_CHAR = 7;
function estimateAnnotationLabelSize(text) {
  return {
    width: text.length * ANNOTATION_LABEL_WIDTH_PER_CHAR,
    height: ANNOTATION_LABEL_HEIGHT
  };
}
function clampSpan(start, size, min, max) {
  if (size >= max - min) return min;
  return Math.min(Math.max(start, min), max - size);
}
function computeAnnotationLabelBounds(label, axis, low, high, plotArea) {
  const { width, height } = estimateAnnotationLabelSize(label.text);
  const placement = label.placement ?? "end";
  const side = label.side ?? "before";
  const isBand = high > low;
  const plotRight = plotArea.x + plotArea.width;
  const plotBottom = plotArea.y + plotArea.height;
  if (axis === "y") {
    const spanStart2 = placement === "start" ? plotArea.x : placement === "middle" ? plotArea.x + (plotArea.width - width) / 2 : plotRight - width;
    const top = isBand ? side === "before" ? low : high - height : side === "before" ? low - height : high;
    return {
      x: clampSpan(spanStart2, width, plotArea.x, plotRight),
      y: clampSpan(top, height, plotArea.y, plotBottom),
      width,
      height
    };
  }
  const spanStart = placement === "start" ? plotArea.y : placement === "middle" ? plotArea.y + (plotArea.height - height) / 2 : plotBottom - height;
  const left = isBand ? side === "before" ? low : high - width : side === "before" ? low - width : high;
  return {
    x: clampSpan(left, width, plotArea.x, plotRight),
    y: clampSpan(spanStart, height, plotArea.y, plotBottom),
    width,
    height
  };
}

// src/annotation/resolve-annotation-value.ts
function resolveAnnotationValue(value, categories) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : void 0;
  }
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : void 0;
  }
  const index = categories?.indexOf(value) ?? -1;
  return index < 0 ? void 0 : index;
}

// src/annotation/compute-annotation-geometry.ts
function axisSetup(axis, input) {
  const { plotArea } = input;
  if (axis === "x") {
    if (!input.xScale) return void 0;
    return {
      scale: input.xScale,
      categories: input.xCategories,
      min: plotArea.x,
      max: plotArea.x + plotArea.width
    };
  }
  if (!input.yScale) return void 0;
  return {
    scale: input.yScale,
    categories: input.yCategories,
    min: plotArea.y,
    max: plotArea.y + plotArea.height
  };
}
function isOutside(position, setup) {
  return position < setup.min || position > setup.max;
}
function clampToPlot(position, setup) {
  return Math.min(Math.max(position, setup.min), setup.max);
}
function spanGeometry(axis, low, high, plotArea) {
  if (axis === "y") {
    return {
      x: plotArea.x,
      y: low,
      width: plotArea.width,
      height: high - low
    };
  }
  return {
    x: low,
    y: plotArea.y,
    width: high - low,
    height: plotArea.height
  };
}
function computeAnnotationGeometry(annotations, input) {
  const fallbackOutOfRange = input.outOfRange ?? "clip";
  const seen = /* @__PURE__ */ new Set();
  const duplicateAnnotationIds = [];
  const droppedAnnotationIds = [];
  const resolved = [];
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
    const tone = annotation.tone ?? "neutral";
    const values = annotation.kind === "line" ? [annotation.value] : [annotation.from, annotation.to];
    const positions = [];
    for (const value of values) {
      const resolved2 = resolveAnnotationValue(value, setup.categories);
      if (resolved2 === void 0) break;
      positions.push(setup.scale.scale(resolved2));
    }
    if (positions.length !== values.length) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }
    const outside = positions.some((p) => isOutside(p, setup));
    if (outside && outOfRange === "hide") {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }
    const clipping = outside && outOfRange === "clip";
    const placed = clipping ? positions.map((p) => clampToPlot(p, setup)) : positions;
    if (annotation.kind === "line") {
      const [position = 0] = placed;
      const span2 = spanGeometry(
        annotation.axis,
        position,
        position,
        input.plotArea
      );
      resolved.push({
        kind: "line",
        id: annotation.id,
        axis: annotation.axis,
        tone,
        lineStyle: annotation.lineStyle ?? "dashed",
        position,
        x1: span2.x,
        y1: span2.y,
        x2: span2.x + span2.width,
        y2: span2.y + span2.height,
        label: annotation.label,
        labelBounds: annotation.label ? computeAnnotationLabelBounds(
          annotation.label,
          annotation.axis,
          position,
          position,
          input.plotArea
        ) : void 0,
        clipped: clipping,
        metadata: annotation.metadata
      });
      continue;
    }
    const [first = 0, second = 0] = placed;
    const start = Math.min(first, second);
    const end = Math.max(first, second);
    if (clipping && start === end) {
      droppedAnnotationIds.push(annotation.id);
      continue;
    }
    const span = spanGeometry(annotation.axis, start, end, input.plotArea);
    resolved.push({
      kind: "range",
      id: annotation.id,
      axis: annotation.axis,
      tone,
      start,
      end,
      ...span,
      label: annotation.label,
      labelBounds: annotation.label ? computeAnnotationLabelBounds(
        annotation.label,
        annotation.axis,
        start,
        end,
        input.plotArea
      ) : void 0,
      clipped: clipping,
      metadata: annotation.metadata
    });
  }
  return {
    annotations: resolved,
    duplicateAnnotationIds,
    droppedAnnotationIds
  };
}

// src/annotation/extend-domain-for-annotations.ts
function extendDomainForAnnotations(domain, annotations, axis, options = {}) {
  const fallback = options.outOfRange ?? "clip";
  let min = domain.min;
  let max = domain.max;
  for (const annotation of annotations) {
    if (annotation.axis !== axis) continue;
    if (annotation.visible === false) continue;
    if ((annotation.outOfRange ?? fallback) !== "extend") continue;
    const values = annotation.kind === "line" ? [annotation.value] : [annotation.from, annotation.to];
    for (const value of values) {
      const resolved = resolveAnnotationValue(value, options.categories);
      if (resolved === void 0) continue;
      if (resolved < min) min = resolved;
      if (resolved > max) max = resolved;
    }
  }
  if (min === domain.min && max === domain.max) return domain;
  return { min, max };
}

// src/annotation/annotation-helpers.ts
function toLabel(label) {
  if (label === void 0) return void 0;
  return typeof label === "string" ? { text: label } : label;
}
function createThresholdAnnotation(id, value, options = {}) {
  return {
    kind: "line",
    id,
    axis: options.axis ?? "y",
    value,
    tone: options.tone ?? "warning",
    lineStyle: "dashed",
    label: toLabel(options.label),
    metadata: options.metadata
  };
}
function createGoalAnnotation(id, value, options = {}) {
  return {
    kind: "line",
    id,
    axis: options.axis ?? "y",
    value,
    tone: options.tone ?? "success",
    lineStyle: "dashed",
    label: toLabel(options.label),
    metadata: options.metadata
  };
}
function createEventMarkerAnnotation(id, value, options = {}) {
  return {
    kind: "line",
    id,
    axis: options.axis ?? "x",
    value,
    tone: options.tone ?? "info",
    lineStyle: "solid",
    label: toLabel(options.label) ?? void 0,
    metadata: options.metadata
  };
}
function createBandAnnotation(id, from, to, options = {}) {
  return {
    kind: "range",
    id,
    axis: options.axis ?? "y",
    from,
    to,
    tone: options.tone ?? "info",
    label: toLabel(options.label),
    metadata: options.metadata
  };
}

// src/annotation/create-extrema-annotations.ts
function line(id, value, tone, text) {
  const label = text ? { text } : void 0;
  return {
    kind: "line",
    id,
    axis: "y",
    value,
    tone,
    lineStyle: "dotted",
    label
  };
}
function createExtremaAnnotations(seriesList, options = {}) {
  const prefix = options.idPrefix ?? "record";
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const series of seriesList) {
    if (series.visible === false && !options.includeHidden) continue;
    for (const point of series.points) {
      const y = point.y;
      if (y === null || !Number.isFinite(y)) continue;
      if (y < min) min = y;
      if (y > max) max = y;
    }
  }
  if (min > max) return [];
  return [
    line(`${prefix}-min`, min, options.minTone ?? "neutral", options.minLabel),
    line(`${prefix}-max`, max, options.maxTone ?? "success", options.maxLabel)
  ];
}

// src/composition/compose-chart-text.ts
var DEFAULT_COMPOSITION_GAP = 8;
var DEFAULT_TITLE_LINE_HEIGHT = 20;
var DEFAULT_SUBTITLE_LINE_HEIGHT = 14;
function normalizeChartText(value) {
  if (value === void 0) return void 0;
  const options = typeof value === "string" ? { text: value } : value;
  return options.text === "" ? void 0 : options;
}
function composeChartText(options, x, y, width, lineHeight, measure) {
  const overflow = options.overflow ?? "wrap";
  const fitted = truncateLegendLabel(options.text, width, overflow, measure);
  const maxLines = options.maxLines ?? Number.POSITIVE_INFINITY;
  const lines = fitted.lines.length > maxLines ? fitted.lines.slice(0, Math.max(0, maxLines)) : fitted.lines;
  return {
    x,
    y,
    width,
    height: lines.length * lineHeight,
    lines,
    truncated: fitted.truncated || lines.length < fitted.lines.length
  };
}

// src/composition/compose-overlay-layers.ts
var CHART_LAYER_Z = {
  background: 0,
  grid: 10,
  annotation: 20,
  series: 30,
  overlay: 40,
  selection: 50,
  tooltip: 60,
  effects: 70
};
var CUSTOM_LAYER_Z = 80;
function composeOverlayLayers(overlays, plot, chart) {
  if (overlays === void 0 || overlays.length === 0) return [];
  return overlays.map((overlay, index) => ({
    name: overlay.name,
    z: overlay.z ?? knownZ(overlay.name) ?? CUSTOM_LAYER_Z + index,
    region: overlay.extent === "chart" ? chart : plot
  })).sort((a, b) => a.z - b.z);
}
function knownZ(name) {
  return Object.hasOwn(CHART_LAYER_Z, name) ? CHART_LAYER_Z[name] : void 0;
}

// src/composition/compose-chart-layout.ts
var DEFAULT_MIN_PLOT_WIDTH = 96;
var DEFAULT_MIN_PLOT_HEIGHT = 64;
var DEFAULT_LEGEND_SIZE_RATIO = 0.3;
function composeChartLayout(options) {
  const steps = degradations(options);
  let attempt = compose(options, []);
  for (let index = 0; index < steps.length && !attempt.fits; index += 1) {
    const applied = steps.slice(0, index + 1).filter((step) => step.applies);
    if (applied.length === 0) continue;
    attempt = compose(
      options,
      applied.map((step) => step.adjustment)
    );
  }
  return attempt.layout;
}
function degradations(options) {
  const placement = options.legend?.placement ?? "right";
  const hasLegend = (options.legend?.entries.length ?? 0) > 0 && placement !== "none";
  return [
    {
      adjustment: "legend-moved-to-bottom",
      applies: hasLegend && (placement === "left" || placement === "right")
    },
    { adjustment: "legend-hidden", applies: hasLegend },
    {
      adjustment: "subtitle-hidden",
      applies: normalizeChartText(options.subtitle) !== void 0
    },
    {
      adjustment: "title-hidden",
      applies: normalizeChartText(options.title) !== void 0
    }
  ];
}
function compose(options, adjustments) {
  const measure = options.measure ?? estimateTextWidth;
  const direction = options.direction ?? "ltr";
  const minPlotWidth = options.minPlotWidth ?? DEFAULT_MIN_PLOT_WIDTH;
  const minPlotHeight = options.minPlotHeight ?? DEFAULT_MIN_PLOT_HEIGHT;
  const content = createPlotArea({
    width: options.width,
    height: options.height,
    padding: options.padding
  });
  let cursorY = content.y;
  let remainingHeight = content.height;
  const title = adjustments.includes("title-hidden") ? void 0 : normalizeChartText(options.title);
  const subtitle = adjustments.includes("subtitle-hidden") ? void 0 : normalizeChartText(options.subtitle);
  let titleRegion;
  let subtitleRegion;
  if (title !== void 0) {
    titleRegion = composeChartText(
      title,
      content.x,
      cursorY,
      content.width,
      title.lineHeight ?? DEFAULT_TITLE_LINE_HEIGHT,
      measure
    );
    const consumed = titleRegion.height + (title.gap ?? DEFAULT_COMPOSITION_GAP);
    cursorY += consumed;
    remainingHeight -= consumed;
  }
  if (subtitle !== void 0) {
    subtitleRegion = composeChartText(
      subtitle,
      content.x,
      cursorY,
      content.width,
      subtitle.lineHeight ?? DEFAULT_SUBTITLE_LINE_HEIGHT,
      measure
    );
    const consumed = subtitleRegion.height + (subtitle.gap ?? DEFAULT_COMPOSITION_GAP);
    cursorY += consumed;
    remainingHeight -= consumed;
  }
  const body = {
    x: content.x,
    y: cursorY,
    width: content.width,
    height: Math.max(0, remainingHeight)
  };
  const legend = composeLegend(
    options.legend,
    adjustments,
    body,
    direction,
    measure
  );
  const plotBox = legend === void 0 ? body : legend.rest;
  const reserved = applyOverlayReservations(plotBox, options.overlays);
  const plot = reserved;
  const overlays = composeOverlayLayers(options.overlays, plot, {
    x: 0,
    y: 0,
    width: options.width,
    height: options.height
  });
  return {
    layout: {
      width: options.width,
      height: options.height,
      content,
      title: titleRegion,
      subtitle: subtitleRegion,
      legend: legend?.region,
      plot,
      overlays,
      adjustments,
      direction
    },
    fits: plot.width >= minPlotWidth && plot.height >= minPlotHeight
  };
}
function composeLegend(options, adjustments, body, direction, measure) {
  if (options === void 0 || options.entries.length === 0) return void 0;
  if (adjustments.includes("legend-hidden")) return void 0;
  const requested = options.placement ?? "right";
  if (requested === "none") return void 0;
  const placement = adjustments.includes(
    "legend-moved-to-bottom"
  ) ? "bottom" : requested;
  const gap = options.gap ?? DEFAULT_COMPOSITION_GAP;
  const ratio = options.maxSizeRatio ?? DEFAULT_LEGEND_SIZE_RATIO;
  const vertical = placement === "left" || placement === "right";
  const budget = vertical ? Math.max(0, body.width * ratio) : Math.max(0, body.height * ratio);
  const layout = layoutLegend(options.entries, {
    orientation: vertical ? "vertical" : "horizontal",
    direction,
    availableWidth: vertical ? budget : body.width,
    availableHeight: vertical ? body.height : void 0,
    maxEntryWidth: vertical ? budget : void 0,
    overflow: options.overflow,
    maxEntries: options.maxEntries,
    measure
  });
  const size = vertical ? Math.min(layout.width, budget) : Math.min(layout.height, budget);
  const span = size + gap;
  if (vertical) {
    const width = Math.min(size, body.width);
    const onLeft = placement === "left";
    return {
      region: {
        x: onLeft ? body.x : body.x + Math.max(0, body.width - width),
        y: body.y,
        width,
        height: body.height,
        layout,
        placement
      },
      rest: {
        x: onLeft ? body.x + Math.min(span, body.width) : body.x,
        y: body.y,
        width: Math.max(0, body.width - span),
        height: body.height
      }
    };
  }
  const height = Math.min(size, body.height);
  const onTop = placement === "top";
  return {
    region: {
      x: body.x,
      y: onTop ? body.y : body.y + Math.max(0, body.height - height),
      width: body.width,
      height,
      layout,
      placement
    },
    rest: {
      x: body.x,
      y: onTop ? body.y + Math.min(span, body.height) : body.y,
      width: body.width,
      height: Math.max(0, body.height - span)
    }
  };
}
function applyOverlayReservations(box, overlays) {
  if (overlays === void 0) return box;
  let region = box;
  for (const overlay of overlays) {
    if (overlay.reserve === void 0) continue;
    const inset = resolvePaddingLike(overlay.reserve);
    region = {
      x: region.x + inset.left,
      y: region.y + inset.top,
      width: Math.max(0, region.width - inset.left - inset.right),
      height: Math.max(0, region.height - inset.top - inset.bottom)
    };
  }
  return region;
}
function resolvePaddingLike(reserve) {
  return {
    top: reserve?.top ?? 0,
    right: reserve?.right ?? 0,
    bottom: reserve?.bottom ?? 0,
    left: reserve?.left ?? 0
  };
}

// src/transition/easing.ts
var clamp012 = (t) => t < 0 ? 0 : t > 1 ? 1 : t;
var EASING_FUNCTIONS = {
  linear: (t) => clamp012(t),
  easeInQuad: (t) => clamp012(t) ** 2,
  easeOutQuad: (t) => 1 - (1 - clamp012(t)) ** 2,
  easeInOutQuad: (t) => {
    const p = clamp012(t);
    return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
  },
  easeInCubic: (t) => clamp012(t) ** 3,
  easeOutCubic: (t) => 1 - (1 - clamp012(t)) ** 3,
  easeInOutCubic: (t) => {
    const p = clamp012(t);
    return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
  }
};
var DEFAULT_EASING = "easeOutCubic";
function resolveEasing(easing) {
  if (typeof easing === "function") return easing;
  if (easing !== void 0 && Object.hasOwn(EASING_FUNCTIONS, easing)) {
    return EASING_FUNCTIONS[easing];
  }
  return EASING_FUNCTIONS[DEFAULT_EASING];
}

// src/transition/resolve-transition-config.ts
var DEFAULT_TRANSITION = {
  enabled: true,
  duration: 300,
  delay: 0,
  decorative: false
};
var nonNegative = (value, fallback) => {
  if (value === void 0 || !Number.isFinite(value)) return fallback;
  return value < 0 ? 0 : value;
};
function resolveTransitionConfig(options = {}) {
  const { base, override, reducedMotion = false } = options;
  const reducedDuration = nonNegative(options.reducedMotionDuration, 0);
  const enabled = override?.enabled ?? base?.enabled ?? DEFAULT_TRANSITION.enabled;
  const decorative = override?.decorative ?? base?.decorative ?? DEFAULT_TRANSITION.decorative;
  const duration = nonNegative(
    override?.duration ?? base?.duration,
    DEFAULT_TRANSITION.duration
  );
  const delay = nonNegative(
    override?.delay ?? base?.delay,
    DEFAULT_TRANSITION.delay
  );
  const easing = resolveEasing(override?.easing ?? base?.easing);
  if (!reducedMotion) {
    return { enabled, duration, delay, easing, decorative };
  }
  if (decorative) {
    return { enabled: false, duration: 0, delay: 0, easing, decorative };
  }
  return {
    enabled,
    duration: Math.min(duration, reducedDuration),
    delay: 0,
    easing,
    decorative
  };
}
function isInstantTransition(config) {
  return !config.enabled || config.duration <= 0;
}

// src/transition/transition-progress.ts
function computeRawProgress(timeline, now) {
  const { startedAt, config } = timeline;
  if (isInstantTransition(config)) return 1;
  const elapsed = now - startedAt - config.delay;
  if (elapsed <= 0) return 0;
  if (elapsed >= config.duration) return 1;
  return elapsed / config.duration;
}
function computeTransitionProgress(timeline, now) {
  const raw = computeRawProgress(timeline, now);
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  const eased = timeline.config.easing(raw);
  return Number.isFinite(eased) ? eased : raw;
}
function isTimelineSettled(timeline, now) {
  return computeRawProgress(timeline, now) >= 1;
}
function timelineEndsAt(timeline) {
  if (isInstantTransition(timeline.config)) return timeline.startedAt;
  return timeline.startedAt + timeline.config.delay + timeline.config.duration;
}

// src/transition/diff-transition-marks.ts
function indexById(marks) {
  const byId = /* @__PURE__ */ new Map();
  for (const mark of marks) {
    if (!byId.has(mark.id)) byId.set(mark.id, mark);
  }
  return byId;
}
function diffTransitionMarks(previous, next) {
  const previousById = indexById(previous);
  const nextById = indexById(next);
  const entries = [];
  const entered = [];
  const updated = [];
  const exited = [];
  for (const [id, mark] of nextById) {
    const from = previousById.get(id);
    if (from === void 0) {
      entered.push(id);
      entries.push({ id, phase: "enter", to: mark });
      continue;
    }
    updated.push(id);
    entries.push({ id, phase: "update", from, to: mark });
  }
  for (const [id, mark] of previousById) {
    if (nextById.has(id)) continue;
    exited.push(id);
    entries.push({ id, phase: "exit", from: mark });
  }
  return { entries, entered, updated, exited };
}

// src/transition/interpolate-mark-values.ts
function lerp(from, to, t) {
  return from + (to - from) * t;
}
function interpolateMarkValues(from, to, t) {
  const values = {};
  for (const [key2, target] of Object.entries(to)) {
    const start = Object.hasOwn(from, key2) ? from[key2] : void 0;
    values[key2] = start === void 0 ? target : lerp(start, target, t);
  }
  for (const [key2, start] of Object.entries(from)) {
    if (Object.hasOwn(to, key2)) continue;
    values[key2] = start;
  }
  return values;
}

// src/transition/create-transition-controller.ts
var sampleEntry = (entry, now) => {
  const progress = computeTransitionProgress(entry.timeline, now);
  const settled = progress >= 1;
  return {
    id: entry.id,
    phase: entry.phase === "exit" || !settled ? entry.phase : "stable",
    progress,
    appearance: lerp(entry.appearanceFrom, entry.appearanceTo, progress),
    values: interpolateMarkValues(entry.from, entry.to, progress),
    ...entry.metadata === void 0 ? {} : { metadata: entry.metadata }
  };
};
var instant = (config) => ({
  ...config,
  duration: 0,
  delay: 0
});
function createTransitionController(options = {}) {
  const {
    transition,
    transitionFor,
    reducedMotion = false,
    reducedMotionDuration,
    animateInitial = true,
    animateExit = true
  } = options;
  let entries = /* @__PURE__ */ new Map();
  let started = false;
  const configFor = (mark) => resolveTransitionConfig({
    base: transition,
    override: mark === void 0 ? void 0 : transitionFor?.(mark),
    reducedMotion,
    ...reducedMotionDuration === void 0 ? {} : { reducedMotionDuration }
  });
  const currentTargets = () => {
    const targets = [];
    for (const entry of entries.values()) {
      if (entry.target !== void 0) targets.push(entry.target);
    }
    return targets;
  };
  const prune = (now) => {
    for (const [id, entry] of entries) {
      if (entry.phase !== "exit") continue;
      if (isTimelineSettled(entry.timeline, now)) entries.delete(id);
    }
  };
  const update = (marks, now) => {
    prune(now);
    const sampled = /* @__PURE__ */ new Map();
    for (const [id, entry] of entries) sampled.set(id, sampleEntry(entry, now));
    const diff = diffTransitionMarks(currentTargets(), marks);
    const next = /* @__PURE__ */ new Map();
    for (const change of diff.entries) {
      if (change.phase === "exit") continue;
      const mark = change.to;
      if (mark === void 0) continue;
      const previous = sampled.get(mark.id);
      const config = configFor(mark);
      const timelineConfig = !started && !animateInitial ? instant(config) : config;
      next.set(mark.id, {
        id: mark.id,
        phase: change.phase,
        // Continuing from the sampled state is what makes an interrupted
        // update look like a course correction instead of a reset.
        from: previous?.values ?? mark.values,
        to: mark.values,
        appearanceFrom: previous?.appearance ?? (change.phase === "enter" ? 0 : 1),
        appearanceTo: 1,
        ...mark.metadata === void 0 ? {} : { metadata: mark.metadata },
        timeline: { startedAt: now, config: timelineConfig },
        target: mark
      });
    }
    for (const change of diff.entries) {
      if (change.phase !== "exit") continue;
      const existing = entries.get(change.id);
      if (existing === void 0) continue;
      const previous = sampled.get(change.id);
      const config = configFor(existing.target);
      const timelineConfig = animateExit ? config : instant(config);
      if (isInstantTransition(timelineConfig)) continue;
      next.set(change.id, {
        ...existing,
        phase: "exit",
        // An exiting mark holds its position and fades; moving it as well
        // reads as data changing when the data is simply gone.
        from: previous?.values ?? existing.to,
        to: previous?.values ?? existing.to,
        appearanceFrom: previous?.appearance ?? 1,
        appearanceTo: 0,
        timeline: { startedAt: now, config: timelineConfig },
        target: void 0
      });
    }
    entries = next;
    started = true;
  };
  const sample = (now) => {
    const marks = [];
    let settled = true;
    for (const entry of entries.values()) {
      const isSettledEntry = isTimelineSettled(entry.timeline, now);
      if (entry.phase === "exit" && isSettledEntry) continue;
      if (!isSettledEntry) settled = false;
      marks.push(sampleEntry(entry, now));
    }
    return { marks, settled };
  };
  const settlesAt = () => {
    let latest;
    for (const entry of entries.values()) {
      const endsAt = timelineEndsAt(entry.timeline);
      if (latest === void 0 || endsAt > latest) latest = endsAt;
    }
    return latest;
  };
  const finish = (now) => {
    for (const [id, entry] of entries) {
      if (entry.phase === "exit") {
        entries.delete(id);
        continue;
      }
      entries.set(id, {
        ...entry,
        from: entry.to,
        appearanceFrom: entry.appearanceTo,
        timeline: { startedAt: now, config: instant(entry.timeline.config) }
      });
    }
  };
  const dispose = () => {
    entries = /* @__PURE__ */ new Map();
    started = false;
  };
  return {
    update,
    sample,
    isSettled: (now) => sample(now).settled,
    settlesAt,
    finish,
    dispose
  };
}

// src/transition/create-animation-scheduler.ts
function createAnimationScheduler(options) {
  const { host, onFrame } = options;
  let handle;
  let running = false;
  let disposed = false;
  const stop = () => {
    running = false;
    if (handle === void 0) return;
    host.cancelFrame(handle);
    handle = void 0;
  };
  const tick = (now) => {
    handle = void 0;
    if (disposed || !running) return;
    if (onFrame(now) === false) {
      running = false;
      return;
    }
    if (disposed || !running || handle !== void 0) return;
    handle = host.requestFrame(tick);
  };
  const start = () => {
    if (disposed || running) return;
    running = true;
    handle = host.requestFrame(tick);
  };
  return {
    start,
    stop,
    isRunning: () => running,
    dispose: () => {
      stop();
      disposed = true;
    }
  };
}

// src/transition/create-manual-clock.ts
function createManualClock(startTime = 0) {
  let time = startTime;
  return {
    now: () => time,
    advance: (milliseconds) => {
      time += milliseconds;
      return time;
    },
    set: (next) => {
      time = next;
      return time;
    }
  };
}

// src/theme/chart-themes.ts
var MIDNIGHT_THEME = {
  name: "midnight",
  background: "#09101f",
  surface: "#111b2e",
  grid: "rgba(232, 238, 252, 0.12)",
  frame: "rgba(232, 238, 252, 0.3)",
  axis: "rgba(232, 238, 252, 0.65)",
  text: "#e8eefc",
  marker: "#f7c66a",
  point: "rgba(111, 194, 225, 0.58)",
  positive: "#8ee08a",
  negative: "#e98d8d",
  warning: "#f7c66a",
  selection: "rgba(111, 194, 225, 0.3)",
  glow: "rgba(111, 194, 225, 0.15)",
  palette: [
    "#6fc2e1",
    "#f7c66a",
    "#8ee08a",
    "#e98d8d",
    "#b79bf0",
    "#7fd8c4",
    "#f2a2d0",
    "#c9d46e"
  ]
};
var DAYLIGHT_THEME = {
  name: "daylight",
  background: "#ffffff",
  surface: "#f5f6f8",
  grid: "rgba(30, 40, 60, 0.1)",
  frame: "rgba(30, 40, 60, 0.25)",
  axis: "rgba(30, 40, 60, 0.7)",
  text: "#1e283c",
  marker: "#d4850a",
  point: "rgba(40, 120, 180, 0.6)",
  positive: "#2e8b3a",
  negative: "#c13030",
  warning: "#d4850a",
  selection: "rgba(40, 120, 180, 0.2)",
  glow: "rgba(40, 120, 180, 0.1)",
  palette: [
    "#2878b4",
    "#d4850a",
    "#2e8b3a",
    "#c13030",
    "#7b4db8",
    "#1a9e7e",
    "#c94898",
    "#8b9a20"
  ]
};
var EMBER_THEME = {
  name: "ember",
  background: "#1a0e0a",
  surface: "#251510",
  grid: "rgba(255, 180, 120, 0.1)",
  frame: "rgba(255, 180, 120, 0.25)",
  axis: "rgba(255, 200, 150, 0.6)",
  text: "#ffd8b8",
  marker: "#ff9040",
  point: "rgba(255, 140, 60, 0.55)",
  positive: "#80cc60",
  negative: "#ff5040",
  warning: "#ffb040",
  selection: "rgba(255, 140, 60, 0.25)",
  glow: "rgba(255, 100, 30, 0.15)",
  palette: [
    "#ff8c3c",
    "#ffb840",
    "#ff5c40",
    "#e0604c",
    "#cc8844",
    "#ff704c",
    "#d49030",
    "#b86040"
  ]
};
var FOREST_THEME = {
  name: "forest",
  background: "#0a1410",
  surface: "#122018",
  grid: "rgba(160, 220, 180, 0.1)",
  frame: "rgba(160, 220, 180, 0.25)",
  axis: "rgba(180, 230, 200, 0.6)",
  text: "#c8e8d4",
  marker: "#e8d060",
  point: "rgba(80, 200, 140, 0.55)",
  positive: "#60d880",
  negative: "#d85050",
  warning: "#e8d060",
  selection: "rgba(80, 200, 140, 0.25)",
  glow: "rgba(60, 180, 120, 0.15)",
  palette: [
    "#50c88c",
    "#e8d060",
    "#40a8e0",
    "#d87050",
    "#90b848",
    "#60d8b0",
    "#c890e0",
    "#a8c848"
  ]
};
var BUILTIN_THEMES = /* @__PURE__ */ new Map([
  ["midnight", MIDNIGHT_THEME],
  ["daylight", DAYLIGHT_THEME],
  ["ember", EMBER_THEME],
  ["forest", FOREST_THEME]
]);
var DEFAULT_THEME = { ...MIDNIGHT_THEME };

// src/theme/resolve-chart-theme.ts
var CSS_PREFIX = "--kgchart-";
var TOKEN_KEYS = [
  "background",
  "surface",
  "grid",
  "frame",
  "axis",
  "text",
  "marker",
  "point",
  "positive",
  "negative",
  "warning",
  "selection",
  "glow"
];
function resolveChartTheme(source, base) {
  const fallback = base ?? DEFAULT_THEME;
  if (source == null) return fallback;
  if (typeof source === "string") {
    return BUILTIN_THEMES.get(source) ?? fallback;
  }
  if (typeof source.closest === "function") {
    return resolveFromElement(source, fallback);
  }
  return mergeTheme(fallback, source);
}
function resolveFromElement(element, fallback) {
  const themed = element.closest(".kgchart-theme") ?? element.closest(".kglab-theme");
  if (!themed) return fallback;
  const style = getComputedStyle(themed);
  const result = {};
  for (const key2 of TOKEN_KEYS) {
    const value = style.getPropertyValue(`${CSS_PREFIX}${key2}`).trim();
    result[key2] = value || fallback[key2];
  }
  const palette = resolvePaletteFromCSS(style, fallback.palette);
  return {
    ...fallback,
    ...result,
    name: style.getPropertyValue(`${CSS_PREFIX}name`).trim() || fallback.name,
    palette
  };
}
function resolvePaletteFromCSS(style, fallback) {
  return CHART_SERIES_VARIANTS.map((variant, i) => {
    const value = style.getPropertyValue(`${CSS_PREFIX}series-${variant}`).trim();
    if (value) return value;
    return fallback[i] ?? fallback[0] ?? "#6fc2e1";
  });
}
function mergeTheme(base, partial) {
  const merged = { ...base };
  for (const key2 of TOKEN_KEYS) {
    const value = partial[key2];
    if (value !== void 0) {
      merged[key2] = value;
    }
  }
  if (partial.name !== void 0) merged.name = partial.name;
  if (partial.palette !== void 0) merged.palette = partial.palette;
  if (partial.seriesStyles !== void 0) {
    merged.seriesStyles = { ...base.seriesStyles, ...partial.seriesStyles };
  }
  return merged;
}
function resolveSeriesStyle(theme, index, overrides) {
  const variantKey = CHART_SERIES_VARIANTS[index % CHART_SERIES_VARIANTS.length];
  const themeStyle = theme.seriesStyles?.[variantKey];
  const palette = theme.palette;
  const color = palette.length > 0 ? palette[(index % palette.length + palette.length) % palette.length] : "#6fc2e1";
  return {
    color,
    lineWidth: 2,
    dashPattern: [],
    fillOpacity: 0.3,
    pointStyle: "circle",
    pointSize: 4,
    barOpacity: 1,
    ...themeStyle,
    ...overrides
  };
}
function applyPointOverride(base, override) {
  return {
    ...base,
    ...override.color !== void 0 ? { color: override.color } : {},
    ...override.pointStyle !== void 0 ? { pointStyle: override.pointStyle } : {},
    ...override.pointSize !== void 0 ? { pointSize: override.pointSize } : {}
  };
}
function themeToChartColors(theme) {
  return {
    background: theme.background,
    grid: theme.grid,
    frame: theme.frame,
    marker: theme.marker,
    point: theme.point,
    palette: theme.palette
  };
}
function themeToCSSProperties(theme) {
  const props = {};
  props[`${CSS_PREFIX}name`] = theme.name;
  for (const key2 of TOKEN_KEYS) {
    props[`${CSS_PREFIX}${key2}`] = theme[key2];
  }
  for (let i = 0; i < CHART_SERIES_VARIANTS.length; i++) {
    const variant = CHART_SERIES_VARIANTS[i];
    props[`${CSS_PREFIX}series-${variant}`] = theme.palette[i] ?? theme.palette[0] ?? "";
  }
  return props;
}

// src/accessibility/format-chart-value.ts
var MISSING_VALUE_TEXT = "no data";
var formatChartValue = (value) => {
  if (!Number.isFinite(value)) return MISSING_VALUE_TEXT;
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(3)));
};
var formatChartX = (value) => {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? MISSING_VALUE_TEXT : value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") return formatChartValue(value);
  return value;
};

// src/accessibility/resolve-chart-a11y-model.ts
function resolveChartA11yModel(options = {}, summary) {
  const label = firstText(options.label, options.title);
  const explicit = firstText(options.description);
  const generated = explicit === void 0 ? firstText(summary) : void 0;
  const description = explicit ?? generated;
  const mode = resolveMode(options, label, description);
  if (mode === "decorative") {
    return {
      mode,
      role: "presentation",
      ariaHidden: true,
      label: void 0,
      description: void 0,
      descriptionGenerated: false
    };
  }
  return {
    mode,
    role: mode === "interactive" ? "application" : "img",
    ariaHidden: false,
    label,
    description,
    descriptionGenerated: generated !== void 0
  };
}
function resolveMode(options, label, description) {
  if (options.decorative === true) return "decorative";
  if (options.mode !== void 0) return options.mode;
  if (options.interactive === true) return "interactive";
  return label === void 0 && description === void 0 ? "decorative" : "summary";
}
function firstText(...candidates) {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed !== void 0 && trimmed !== "") return trimmed;
  }
  return void 0;
}

// src/accessibility/summarize-chart-series.ts
function summarizeChartSeries(series, seriesIndex, options = {}) {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const name = seriesName(series);
  const points = series.points;
  let missingCount = 0;
  let minimum;
  let maximum;
  let first;
  let last;
  points.forEach((point, pointIndex) => {
    if (point.y === null || !Number.isFinite(point.y)) {
      missingCount += 1;
      return;
    }
    const value = point.y;
    first ??= toSignificant("first", point, pointIndex, value);
    last = toSignificant("last", point, pointIndex, value);
    if (minimum === void 0 || value < minimum.value) {
      minimum = toSignificant("minimum", point, pointIndex, value);
    }
    if (maximum === void 0 || value > maximum.value) {
      maximum = toSignificant("maximum", point, pointIndex, value);
    }
  });
  const trend = resolveTrend(first, last);
  const summary = {
    seriesId: series.id,
    name,
    seriesIndex,
    pointCount: points.length,
    missingCount,
    minimum,
    maximum,
    first,
    last,
    trend
  };
  return {
    ...summary,
    text: seriesText(summary, formatValue, formatX, options.unit)
  };
}
function seriesName(series) {
  const trimmed = series.name?.trim();
  return trimmed === void 0 || trimmed === "" ? series.id : trimmed;
}
function toSignificant(kind, point, pointIndex, value) {
  return { kind, pointId: point.id, pointIndex, x: point.x, value };
}
function resolveTrend(first, last) {
  if (first === void 0 || last === void 0) return "unknown";
  if (first.pointIndex === last.pointIndex) return "unknown";
  if (last.value > first.value) return "rising";
  if (last.value < first.value) return "falling";
  return "flat";
}
var TREND_TEXT = {
  rising: "rising",
  falling: "falling",
  flat: "flat",
  unknown: ""
};
function seriesText(summary, formatValue, formatX, unit) {
  const { name, pointCount, missingCount, minimum, maximum, first, last } = summary;
  if (minimum === void 0 || maximum === void 0 || first === void 0 || last === void 0) {
    return `${name}: no data across ${countText(pointCount, "point")}.`;
  }
  const parts = [`${name}: ${countText(pointCount, "point")}`];
  const trend = TREND_TEXT[summary.trend];
  if (trend !== "") parts.push(trend);
  parts.push(
    `from ${withUnit(formatValue(first.value), unit)} to ${withUnit(formatValue(last.value), unit)}`
  );
  parts.push(
    `low ${withUnit(formatValue(minimum.value), unit)} at ${formatX(minimum.x)}`
  );
  parts.push(
    `high ${withUnit(formatValue(maximum.value), unit)} at ${formatX(maximum.x)}`
  );
  if (missingCount > 0) {
    parts.push(`${countText(missingCount, "point")} missing`);
  }
  return `${parts.join(", ")}.`;
}
function withUnit(text, unit) {
  return unit === void 0 || unit === "" ? text : `${text} ${unit}`;
}
function countText(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

// src/accessibility/build-chart-summary.ts
function buildChartSummary(series, options = {}) {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const visible = series.filter((entry) => entry.visible !== false);
  const hiddenCount = series.length - visible.length;
  const summaries = visible.map(
    (entry, index) => summarizeChartSeries(entry, index, {
      formatValue,
      formatX,
      unit: options.unit
    })
  );
  const axes = [
    axisText("X axis", options.xAxis, formatX),
    axisText("Y axis", options.yAxis, formatX)
  ].filter((text2) => text2 !== void 0);
  const annotations = (options.annotations ?? []).filter((annotation) => annotation.visible !== false).map((annotation) => annotationSummary(annotation, formatX));
  const headline = buildHeadline(
    options.chartKind ?? "chart",
    options.title,
    summaries.length,
    hiddenCount,
    summaries.reduce((total, entry) => total + entry.pointCount, 0)
  );
  const text = [
    headline,
    ...axes,
    ...summaries.map((entry) => entry.text),
    ...annotations.map((entry) => entry.text)
  ].join(" ");
  return { headline, axes, series: summaries, annotations, text };
}
function buildHeadline(chartKind, title, seriesCount, hiddenCount, pointCount) {
  const named = title === void 0 || title.trim() === "" ? chartKind : `${chartKind} titled \u201C${title.trim()}\u201D`;
  if (seriesCount === 0) {
    return hiddenCount > 0 ? `${capitalize(named)} with no visible series; ${countText(hiddenCount, "series")} hidden.` : `${capitalize(named)} with no data.`;
  }
  const hidden = hiddenCount > 0 ? `, ${countText(hiddenCount, "series")} hidden` : "";
  return `${capitalize(named)} with ${seriesText2(seriesCount)} and ${countText(pointCount, "point")}${hidden}.`;
}
function seriesText2(count) {
  return `${count} series`;
}
function axisText(role, axis, formatX) {
  if (axis === void 0) return void 0;
  const title = axis.title?.trim();
  const range = axis.min === void 0 || axis.max === void 0 ? void 0 : rangeText(axis.min, axis.max, axis.unit, formatX);
  if (title === void 0 || title === "") {
    return range === void 0 ? void 0 : `${role} ranges ${range}.`;
  }
  return range === void 0 ? `${role}: ${title}.` : `${role}: ${title}, ${range}.`;
}
function rangeText(min, max, rawUnit, formatX) {
  const unit = rawUnit === void 0 || rawUnit === "" ? "" : ` ${rawUnit}`;
  return `from ${formatX(min)}${unit} to ${formatX(max)}${unit}`;
}
var TONE_TEXT = {
  neutral: "Reference",
  info: "Note",
  success: "Target",
  warning: "Warning",
  danger: "Limit"
};
function annotationSummary(annotation, formatX) {
  const tone = annotation.tone ?? "neutral";
  const lead = TONE_TEXT[tone];
  const label = annotation.label?.text.trim();
  const named = label === void 0 || label === "" ? lead : `${lead}: ${label}`;
  const where = annotation.kind === "line" ? `at ${formatX(annotation.value)}` : `from ${formatX(annotation.from)} to ${formatX(annotation.to)}`;
  return {
    annotationId: annotation.id,
    tone,
    text: `${named} on the ${annotation.axis} axis ${where}.`
  };
}
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// src/accessibility/build-chart-data-table.ts
function buildChartDataTable(series, options = {}) {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const included = options.includeHidden === true ? series : series.filter((entry) => entry.visible !== false);
  const columns = [
    { key: "x", header: options.xHeader ?? "X", kind: "x" },
    ...included.map((entry) => ({
      key: entry.id,
      header: seriesName(entry),
      kind: "series",
      seriesId: entry.id
    }))
  ];
  const order = [];
  const byKey = /* @__PURE__ */ new Map();
  included.forEach((entry, seriesIndex) => {
    for (const point of entry.points) {
      const label = formatX(point.x);
      let row = byKey.get(label);
      if (row === void 0) {
        row = { label, cells: included.map(() => null) };
        byKey.set(label, row);
        order.push(label);
      }
      row.cells[seriesIndex] = point.y === null || !Number.isFinite(point.y) ? null : formatValue(point.y);
    }
  });
  const rows = order.map((key2) => {
    const row = byKey.get(key2);
    return { key: key2, cells: [row?.label ?? key2, ...row?.cells ?? []] };
  });
  return {
    caption: options.caption ?? "Chart data",
    columns,
    rows
  };
}

// src/accessibility/describe-chart-point.ts
function describeChartPoints(series, options = {}) {
  const name = seriesName(series);
  const total = series.points.length;
  return series.points.map(
    (point, index) => describePoint(series.id, name, point, index, total, options)
  );
}
function describeChartPoint(series, pointIndex, options = {}) {
  const point = series.points[pointIndex];
  if (point === void 0) return void 0;
  return describePoint(
    series.id,
    seriesName(series),
    point,
    pointIndex,
    series.points.length,
    options
  );
}
function describePoint(seriesId, name, point, pointIndex, total, options) {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const valueText = point.y === null || !Number.isFinite(point.y) ? MISSING_VALUE_TEXT : withUnit2(formatValue(point.y), options.unit);
  const positionText = `${pointIndex + 1} of ${total}`;
  const pointLabel = point.label?.trim();
  const where = pointLabel === void 0 || pointLabel === "" ? formatX(point.x) : pointLabel;
  return {
    seriesId,
    pointId: point.id,
    key: toIdFragment(
      [options.idPrefix, seriesId, point.id].filter((part) => part !== void 0 && part !== "").join("-")
    ),
    label: `${name}, ${where}, ${valueText}, ${positionText}`,
    positionText
  };
}
function withUnit2(text, unit) {
  return unit === void 0 || unit === "" ? text : `${text} ${unit}`;
}
function toIdFragment(text) {
  return text.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
}

// src/accessibility/create-chart-announcer.ts
var DEFAULT_MIN_INTERVAL_MS = 1e3;
var DEFAULT_MIN_CHANGE_RATIO = 0.05;
function createChartAnnouncer(options = {}) {
  const minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
  const minChangeRatio = options.minChangeRatio ?? DEFAULT_MIN_CHANGE_RATIO;
  const politeness = options.politeness ?? "polite";
  let lastText = null;
  let lastValues;
  let lastTime = null;
  let pending = null;
  const emit = (input, now) => {
    lastText = input.text;
    lastValues = input.values;
    lastTime = now;
    pending = null;
    return { text: input.text, politeness, time: now };
  };
  return {
    update(input) {
      if (!isSignificant(input, lastText, lastValues, minChangeRatio)) {
        return null;
      }
      if (lastTime !== null && input.now - lastTime < minIntervalMs) {
        pending = input;
        return null;
      }
      return emit(input, input.now);
    },
    flush(now) {
      if (pending === null) return null;
      if (lastTime !== null && now - lastTime < minIntervalMs) return null;
      return emit(pending, now);
    },
    reset() {
      lastText = null;
      lastValues = void 0;
      lastTime = null;
      pending = null;
    }
  };
}
function isSignificant(input, lastText, lastValues, minChangeRatio) {
  if (lastText === null) return true;
  if (input.text === lastText) return false;
  if (input.values === void 0 || lastValues === void 0) return true;
  if (input.values.length !== lastValues.length) return true;
  return input.values.some(
    (value, index) => movedEnough(lastValues[index], value, minChangeRatio)
  );
}
function movedEnough(previous, next, minChangeRatio) {
  if (previous === void 0) return true;
  if (previous === next) return false;
  if (minChangeRatio <= 0) return true;
  const scale = Math.abs(previous);
  return scale === 0 ? Math.abs(next) > 0 : Math.abs(next - previous) / scale >= minChangeRatio;
}

// src/scheduling/coalesce-resize.ts
var DEFAULT_DEBOUNCE_MS = 100;
function coalesceResize(onResize, options = {}) {
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  let timer = null;
  let pending = /* @__PURE__ */ new Map();
  const flush = () => {
    timer = null;
    const batch = pending;
    pending = /* @__PURE__ */ new Map();
    for (const [element, size] of batch) {
      onResize(element, size.width, size.height);
    }
  };
  const ResizeObserverCtor = globalThis.ResizeObserver;
  const observer = ResizeObserverCtor ? new ResizeObserverCtor((entries) => {
    for (const entry of entries) {
      const box = entry.contentRect;
      pending.set(entry.target, {
        width: box.width,
        height: box.height
      });
    }
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(flush, debounceMs);
  }) : null;
  return {
    observe(element) {
      observer?.observe(element);
    },
    disconnect() {
      observer?.disconnect();
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pending.clear();
    }
  };
}

// src/scheduling/create-visibility-scheduler.ts
function createVisibilityScheduler(element, callback, options = {}) {
  const { fpsCap, pauseWhenHidden = true } = options;
  const minFrameInterval = fpsCap !== void 0 ? 1e3 / fpsCap : 0;
  let running = false;
  let visible = true;
  let documentVisible = pauseWhenHidden ? document.visibilityState !== "hidden" : true;
  let rafHandle = 0;
  let startTime = 0;
  let lastFrameTime = -Infinity;
  let pausedTotal = 0;
  let pausedAt = 0;
  const shouldRun = () => running && visible && documentVisible;
  const tick = (now) => {
    rafHandle = 0;
    if (!shouldRun()) return;
    if (minFrameInterval > 0 && now - lastFrameTime < minFrameInterval) {
      rafHandle = requestAnimationFrame(tick);
      return;
    }
    lastFrameTime = now;
    callback(now - startTime - pausedTotal);
    if (shouldRun()) {
      rafHandle = requestAnimationFrame(tick);
    }
  };
  const scheduleFrame = () => {
    if (rafHandle !== 0 || !shouldRun()) return;
    rafHandle = requestAnimationFrame(tick);
  };
  const cancelFrame = () => {
    if (rafHandle !== 0) {
      cancelAnimationFrame(rafHandle);
      rafHandle = 0;
    }
  };
  const IntersectionObserverCtor = globalThis.IntersectionObserver;
  const intersectionObserver = IntersectionObserverCtor ? new IntersectionObserverCtor((entries) => {
    const last = entries[entries.length - 1];
    if (!last) return;
    const wasRunning = shouldRun();
    visible = last.isIntersecting;
    const nowRunning = shouldRun();
    if (wasRunning && !nowRunning) {
      pausedAt = performance.now();
      cancelFrame();
    } else if (!wasRunning && nowRunning) {
      pausedTotal += performance.now() - pausedAt;
      lastFrameTime = -Infinity;
      scheduleFrame();
    }
  }) : null;
  intersectionObserver?.observe(element);
  const onVisibilityChange = () => {
    const wasRunning = shouldRun();
    documentVisible = document.visibilityState !== "hidden";
    const nowRunning = shouldRun();
    if (wasRunning && !nowRunning) {
      pausedAt = performance.now();
      cancelFrame();
    } else if (!wasRunning && nowRunning) {
      pausedTotal += performance.now() - pausedAt;
      lastFrameTime = -Infinity;
      scheduleFrame();
    }
  };
  if (pauseWhenHidden) {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }
  const scheduler = {
    start() {
      if (running) return;
      running = true;
      startTime = performance.now();
      lastFrameTime = -Infinity;
      pausedTotal = 0;
      pausedAt = shouldRun() ? 0 : performance.now();
      scheduleFrame();
    },
    stop() {
      running = false;
      cancelFrame();
    },
    dispose() {
      running = false;
      cancelFrame();
      intersectionObserver?.disconnect();
      if (pauseWhenHidden) {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    },
    get isActive() {
      return shouldRun();
    }
  };
  return scheduler;
}

// src/effects/resolve-effects.ts
var TONE_COLORS = {
  positive: "#4caf50",
  negative: "#f44336",
  warning: "#ff9800",
  neutral: "#6fc2e1",
  record: "#ffd700"
};
var FEEDBACK_LABELS = {
  increase: "\u25B2",
  decrease: "\u25BC",
  record: "\u2605",
  "threshold-crossing": "\u26A0"
};
function clamp2(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function resolveEffects(effects, timeMs, width, height) {
  const out = {
    glows: [],
    pulseScale: 1,
    pulseOpacity: 1,
    sparks: [],
    scanLineY: null,
    gradientStops: null,
    feedbackLabel: null,
    feedbackTone: "neutral"
  };
  if (!effects) return out;
  if (effects.glow?.enabled) {
    out.glows.push(resolveGlow(effects.glow));
  }
  if (effects.pulse?.enabled) {
    const dur = effects.pulse.durationMs ?? 600;
    const maxScale = effects.pulse.scale ?? 1.15;
    const phase = dur > 0 ? timeMs % dur / dur : 0;
    const t = Math.sin(phase * Math.PI);
    out.pulseScale = 1 + (maxScale - 1) * t;
    out.pulseOpacity = 1 - 0.15 * t;
  }
  if (effects.scanLine?.enabled) {
    const speed = effects.scanLine.speed ?? 0.05;
    const period = height > 0 ? height / Math.max(1e-3, speed) : 1e3;
    out.scanLineY = period > 0 ? timeMs % period / period * height : 0;
  }
  if (effects.gradientFill?.enabled) {
    const tone = effects.gradientFill.opacity ?? 0.3;
    const alpha = clamp2(tone, 0, 1);
    const dir = effects.gradientFill.direction ?? "vertical";
    if (dir === "vertical") {
      out.gradientStops = [
        `rgba(111, 194, 225, ${alpha})`,
        `rgba(111, 194, 225, 0)`
      ];
    } else {
      out.gradientStops = [
        `rgba(111, 194, 225, 0)`,
        `rgba(111, 194, 225, ${alpha})`
      ];
    }
  }
  if (effects.changeFeedback) {
    const fb = effects.changeFeedback;
    out.feedbackTone = fb.tone ?? toneFromKind(fb.kind);
    out.feedbackLabel = FEEDBACK_LABELS[fb.kind] ?? null;
    if (fb.kind === "record" && fb.markIndex !== void 0) {
      out.sparks.push(
        buildSparkDescriptor(
          fb.markIndex,
          width,
          height,
          timeMs,
          out.feedbackTone
        )
      );
    }
  }
  return out;
}
function resolveGlow(glow) {
  const strength = clamp2(glow.strength ?? 0.5, 0, 1);
  const color = glow.color ?? TONE_COLORS[glow.tone ?? "neutral"];
  return {
    blur: 4 + strength * 12,
    color,
    passes: strength > 0.7 ? 2 : 1
  };
}
function toneFromKind(kind) {
  if (kind === "increase") return "positive";
  if (kind === "decrease") return "negative";
  if (kind === "record") return "record";
  return "warning";
}
function buildSparkDescriptor(markIndex, width, height, timeMs, tone) {
  const count = 8;
  const x = width > 0 ? (markIndex * 37 + 11) % width : width / 2;
  const y = height * 0.3;
  return { x, y, count, seed: timeMs * 7 + markIndex * 13 | 0, tone };
}
function resolveReducedMotionEffects(effects) {
  const out = {
    glows: [],
    pulseScale: 1,
    pulseOpacity: 1,
    sparks: [],
    scanLineY: null,
    gradientStops: null,
    feedbackLabel: null,
    feedbackTone: "neutral"
  };
  if (!effects) return out;
  if (effects.glow?.enabled) {
    out.glows.push(resolveGlow(effects.glow));
  }
  if (effects.gradientFill?.enabled) {
    const alpha = clamp2(effects.gradientFill.opacity ?? 0.3, 0, 1);
    out.gradientStops = [
      `rgba(111, 194, 225, ${alpha})`,
      `rgba(111, 194, 225, 0)`
    ];
  }
  if (effects.changeFeedback) {
    const fb = effects.changeFeedback;
    out.feedbackTone = fb.tone ?? toneFromKind(fb.kind);
    out.feedbackLabel = FEEDBACK_LABELS[fb.kind] ?? null;
  }
  return out;
}

// src/effects/apply-glow.ts
function applyGlow(ctx, glows, drawFn) {
  if (glows.length === 0) {
    drawFn();
    return;
  }
  ctx.save();
  for (const glow of glows) {
    for (let pass = 0; pass < glow.passes; pass++) {
      ctx.shadowBlur = glow.blur;
      ctx.shadowColor = glow.color;
      drawFn();
    }
  }
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.restore();
}

// src/effects/draw-scan-line.ts
function drawScanLine(ctx, y, width, opacity) {
  if (opacity <= 0) return;
  ctx.save();
  const gradient = ctx.createLinearGradient(0, y - 4, 0, y + 4);
  gradient.addColorStop(0, `rgba(111, 194, 225, 0)`);
  gradient.addColorStop(0.5, `rgba(111, 194, 225, ${opacity})`);
  gradient.addColorStop(1, `rgba(111, 194, 225, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, y - 4, width, 8);
  ctx.restore();
}

// src/effects/draw-change-feedback.ts
function drawChangeFeedback(ctx, x, y, label, tone, scale) {
  ctx.save();
  const color = TONE_COLORS[tone];
  const fontSize = Math.round(14 * scale);
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = color;
  ctx.fillText(label, x, y - 4);
  ctx.restore();
}

// src/index.ts
function createBars(values, plotArea, yScale, gapRatio = 0.2) {
  if (values.length === 0) return [];
  const slot = plotArea.width / values.length;
  const width = Math.max(0, slot * (1 - gapRatio));
  const baseline = yScale.scale(
    Math.min(Math.max(0, yScale.domain.min), yScale.domain.max)
  );
  return values.map((value, index) => {
    const top = yScale.scale(value);
    return {
      x: plotArea.x + slot * index + (slot - width) / 2,
      y: Math.min(top, baseline),
      width,
      height: Math.abs(baseline - top),
      value
    };
  });
}
export {
  ANNOTATION_LABEL_HEIGHT,
  ANNOTATION_LABEL_WIDTH_PER_CHAR,
  BUILTIN_THEMES,
  CHART_BACKGROUND,
  CHART_LAYER_Z,
  CHART_POINT_FILL,
  CHART_SERIES_PALETTE,
  CHART_SERIES_VARIANTS,
  DAYLIGHT_THEME,
  DEFAULT_CHART_PADDING,
  DEFAULT_CHAR_WIDTH,
  DEFAULT_COMPOSITION_GAP,
  DEFAULT_EASING,
  DEFAULT_FREQUENCY_BANDS,
  DEFAULT_HEATMAP_RAMP,
  DEFAULT_LEGEND_GAP,
  DEFAULT_LEGEND_LINE_HEIGHT,
  DEFAULT_LEGEND_ROW_HEIGHT,
  DEFAULT_LEGEND_SIZE_RATIO,
  DEFAULT_LEGEND_SWATCH_GAP,
  DEFAULT_LEGEND_SWATCH_SIZE,
  DEFAULT_LEGEND_WIDTH,
  DEFAULT_MIN_PLOT_HEIGHT,
  DEFAULT_MIN_PLOT_WIDTH,
  DEFAULT_PADDING,
  DEFAULT_PIE_START_ANGLE,
  DEFAULT_SUBTITLE_LINE_HEIGHT,
  DEFAULT_THEME,
  DEFAULT_TITLE_LINE_HEIGHT,
  DEFAULT_TRANSITION,
  EASING_FUNCTIONS,
  ELLIPSIS,
  EMBER_THEME,
  FOREST_THEME,
  FRAME_STROKE,
  GRAYSCALE_HEATMAP_RAMP,
  GRID_STROKE,
  LEGEND_MARKER_SHAPES,
  MARKER_STROKE,
  MIDNIGHT_THEME,
  MISSING_VALUE_TEXT,
  TONE_COLORS,
  analyzeSpectrum,
  applyGlow,
  applyPointOverride,
  areaToPath,
  autoDomainFromSeries,
  autoPointId,
  buildChartDataTable,
  buildChartSummary,
  buildChartTooltipModel,
  clearCanvas,
  clearChartHover,
  coalesceResize,
  collectCategoryDomain,
  composeChartLayout,
  composeChartText,
  composeOverlayLayers,
  compressBarSeries,
  computeAnnotationGeometry,
  computeAnnotationLabelBounds,
  computeAxisGeometry,
  computeCategoryDomain,
  computeCategoryTicks,
  computeGridGeometry,
  computeLineAreaGeometry,
  computeLinearDomain,
  computeLinearTicks,
  computePieSlices,
  computeRawProgress,
  computeTimeDomain,
  computeTimeTicks,
  computeTransitionProgress,
  createAnimationScheduler,
  createBandAnnotation,
  createBarChartRenderer,
  createBarChartSpec,
  createBars,
  createCategoryPoints,
  createChartAnnouncer,
  createChartInteractionState,
  createChartKeyboardOrder,
  createChartRendererMap,
  createChartSeries,
  createEventMarkerAnnotation,
  createExtremaAnnotations,
  createGoalAnnotation,
  createHeatmapRenderer,
  createHeatmapSpec,
  createHitTargets,
  createLegendEntries,
  createLineChartRenderer,
  createLineChartSpec,
  createLinearScale,
  createManualClock,
  createMatrixCells,
  createPieChartRenderer,
  createPieChartSpec,
  createPlotArea,
  createResponsiveChart,
  createScatterPlotRenderer,
  createScatterPlotSpec,
  createSlicePoints,
  createSpectrumChartRenderer,
  createSpectrumChartSpec,
  createThresholdAnnotation,
  createTicks,
  createTransitionController,
  createVisibilityScheduler,
  createXYPoints,
  describeChartPoint,
  describeChartPoints,
  diffTransitionMarks,
  drawBarChart,
  drawChangeFeedback,
  drawGrid,
  drawHeatmap,
  drawHorizontalGridLines,
  drawLineChart,
  drawPieChart,
  drawScanLine,
  drawScatterPlot,
  drawSpectrum,
  drawVerticalGridLines,
  estimateAnnotationLabelSize,
  estimateTextWidth,
  extendDomainForAnnotations,
  extentOf,
  fillCanvasBackground,
  formatChartValue,
  formatChartX,
  getChartBounds,
  getChartXKind,
  getPieSliceLabelPoint,
  getScatterPointBudget,
  hitTestChart,
  hitTestSharedX,
  interpolateMarkValues,
  isChartPointSelected,
  isChartSeriesSelected,
  isInstantTransition,
  isTimelineSettled,
  layoutLegend,
  layoutPieLegend,
  legendMarkerPath,
  lerp,
  measureElement,
  moveChartFocus,
  niceStep,
  normalizeBarChartRendererInput,
  normalizeChartSeries,
  normalizeChartText,
  normalizeScatterPlotRendererInput,
  observeElementSize,
  padDomain,
  paintCanvas,
  pickMarkerShape,
  pickSeriesColor,
  prepareCanvas,
  projectPoints,
  pruneChartInteractionState,
  renderChartSpec,
  resolveAnnotationValue,
  resolveChartA11yModel,
  resolveChartColors,
  resolveChartSeriesPalette,
  resolveChartTheme,
  resolveChartXKind,
  resolveEasing,
  resolveEffects,
  resolveHeatmapPlacement,
  resolvePadding,
  resolvePieRings,
  resolveReducedMotionEffects,
  resolveResponsiveSize,
  resolveSeriesStyle,
  resolveTransitionConfig,
  sampleHeatmapGrid,
  sampleScatterPoints,
  segmentToPath,
  setChartHover,
  setChartPointSelection,
  setChartSeriesSelection,
  setChartSeriesVisibility,
  smoothSpectrum,
  summarizeChartSeries,
  themeToCSSProperties,
  themeToChartColors,
  timelineEndsAt,
  toBarValues,
  toCategorySeries,
  toCategorySeriesList,
  toChartPointRef,
  toChartXNumber,
  toHeatmapPixels,
  toLinePath,
  toMatrixSeries,
  toMatrixValues,
  toPieChartLayer,
  toScatterPoints,
  toSeriesValues,
  toSliceSeries,
  toSliceSeriesList,
  toXYSeries,
  toXYSeriesList,
  toggleChartPointSelection,
  toggleChartSeriesSelection,
  truncateLegendLabel,
  updateChartPoint,
  updateChartSeries,
  upsertChartSeries
};
