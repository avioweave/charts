/**
 * Chart layout primitives (padding, plot area, domains, and scales).
 *
 * Kept out of `index.ts` so canvas renderers can import these value exports
 * directly without creating a circular dependency through the barrel file
 * (`index.ts` re-exports `canvas/index.ts`, which re-exports the renderers).
 */

export type ChartPoint = {
  x: number;
  y: number;
};

export type ChartDomain = {
  min: number;
  max: number;
};

export type ChartPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ChartPlotArea = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ChartLayoutOptions = {
  width: number;
  height: number;
  padding?: Partial<ChartPadding>;
};

export type ChartScale = {
  domain: ChartDomain;
  rangeMin: number;
  rangeMax: number;
  scale(value: number): number;
  invert(position: number): number;
};

export const DEFAULT_PADDING: ChartPadding = {
  top: 16,
  right: 16,
  bottom: 32,
  left: 40,
};

const NICE_STEPS = [1, 2, 2.5, 5, 10] as const;

/** Resolve partial padding against the shared defaults. */
export function resolvePadding(padding?: Partial<ChartPadding>): ChartPadding {
  return {
    top: padding?.top ?? DEFAULT_PADDING.top,
    right: padding?.right ?? DEFAULT_PADDING.right,
    bottom: padding?.bottom ?? DEFAULT_PADDING.bottom,
    left: padding?.left ?? DEFAULT_PADDING.left,
  };
}

/** Inner drawing rectangle for a chart of the given size. Never negative. */
export function createPlotArea(options: ChartLayoutOptions): ChartPlotArea {
  const padding = resolvePadding(options.padding);

  return {
    x: padding.left,
    y: padding.top,
    width: Math.max(0, options.width - padding.left - padding.right),
    height: Math.max(0, options.height - padding.top - padding.bottom),
  };
}

/** Min/max of the supplied values. Empty input yields a unit domain. */
export function extentOf(values: Iterable<number>): ChartDomain {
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

/** Widen a zero-width domain so scales stay invertible. */
export function padDomain(domain: ChartDomain, ratio = 0): ChartDomain {
  if (domain.min === domain.max) {
    const spread = Math.abs(domain.min) || 1;

    return { min: domain.min - spread / 2, max: domain.max + spread / 2 };
  }

  const amount = (domain.max - domain.min) * ratio;

  return { min: domain.min - amount, max: domain.max + amount };
}

/** Linear scale mapping a domain onto a pixel range. */
export function createLinearScale(
  domain: ChartDomain,
  rangeMin: number,
  rangeMax: number
): ChartScale {
  const safeDomain = padDomain(domain);
  const domainSpan = safeDomain.max - safeDomain.min;
  const rangeSpan = rangeMax - rangeMin;

  return {
    domain: safeDomain,
    rangeMin,
    rangeMax,
    scale(value) {
      return rangeMin + ((value - safeDomain.min) / domainSpan) * rangeSpan;
    },
    invert(position) {
      if (rangeSpan === 0) return safeDomain.min;

      return safeDomain.min + ((position - rangeMin) / rangeSpan) * domainSpan;
    },
  };
}

/** Round a raw step up to the nearest 1/2/2.5/5/10 magnitude. */
export function niceStep(rawStep: number): number {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1;

  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const step = NICE_STEPS.find((candidate) => normalized <= candidate) ?? 10;

  return step * magnitude;
}

/** Evenly spaced, human-readable tick values covering the domain. */
export function createTicks(domain: ChartDomain, count = 5): number[] {
  if (count < 1) return [];

  const safeDomain = padDomain(domain);
  const step = niceStep((safeDomain.max - safeDomain.min) / count);
  const start = Math.ceil(safeDomain.min / step) * step;
  const ticks: number[] = [];

  for (let value = start; value <= safeDomain.max + step / 1e6; value += step) {
    ticks.push(
      Number((Math.abs(value) < step / 1e6 ? 0 : value).toPrecision(12))
    );
  }

  return ticks;
}

/** Project data points into plot-area pixel coordinates. */
export function projectPoints(
  points: readonly ChartPoint[],
  xScale: ChartScale,
  yScale: ChartScale
): ChartPoint[] {
  return points.map((point) => ({
    x: xScale.scale(point.x),
    y: yScale.scale(point.y),
  }));
}

/** SVG path data for a polyline through the projected points. */
export function toLinePath(points: readonly ChartPoint[]): string {
  if (points.length === 0) return '';

  return points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
    )
    .join(' ');
}
