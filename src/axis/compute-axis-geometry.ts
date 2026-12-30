import type { ChartPlotArea, ChartScale } from '../chart-layout.ts';
import { createLinearScale } from '../chart-layout.ts';
import type {
  AxisConfig,
  AxisGeometry,
  AxisLayoutInput,
  AxisTick,
} from './axis-types.ts';
import {
  computeCategoryDomain,
  computeLinearDomain,
  computeTimeDomain,
} from './compute-axis-domain.ts';
import {
  computeCategoryTicks,
  computeLinearTicks,
  computeTimeTicks,
} from './compute-axis-ticks.ts';

const TITLE_HEIGHT = 16;
const LABEL_HEIGHT = 14;
const LABEL_WIDTH_PER_CHAR = 7;

function estimateLabelBounds(
  ticks: readonly AxisTick[],
  plotArea: ChartPlotArea,
  position: 'bottom' | 'top' | 'left' | 'right'
): { x: number; y: number; width: number; height: number } {
  const maxLabelLength = ticks.reduce(
    (max, t) => Math.max(max, t.label.length),
    0
  );

  switch (position) {
    case 'bottom':
      return {
        x: plotArea.x,
        y: plotArea.y + plotArea.height,
        width: plotArea.width,
        height: LABEL_HEIGHT,
      };
    case 'top':
      return {
        x: plotArea.x,
        y: plotArea.y - LABEL_HEIGHT,
        width: plotArea.width,
        height: LABEL_HEIGHT,
      };
    case 'left':
      return {
        x: plotArea.x - maxLabelLength * LABEL_WIDTH_PER_CHAR,
        y: plotArea.y,
        width: maxLabelLength * LABEL_WIDTH_PER_CHAR,
        height: plotArea.height,
      };
    case 'right':
      return {
        x: plotArea.x + plotArea.width,
        y: plotArea.y,
        width: maxLabelLength * LABEL_WIDTH_PER_CHAR,
        height: plotArea.height,
      };
  }
}

function estimateTitleBounds(
  title: string | undefined,
  plotArea: ChartPlotArea,
  position: 'bottom' | 'top' | 'left' | 'right'
): { x: number; y: number; width: number; height: number } | undefined {
  if (!title) return undefined;

  switch (position) {
    case 'bottom':
      return {
        x: plotArea.x,
        y: plotArea.y + plotArea.height + LABEL_HEIGHT,
        width: plotArea.width,
        height: TITLE_HEIGHT,
      };
    case 'top':
      return {
        x: plotArea.x,
        y: plotArea.y - LABEL_HEIGHT - TITLE_HEIGHT,
        width: plotArea.width,
        height: TITLE_HEIGHT,
      };
    case 'left':
      return {
        x: 0,
        y: plotArea.y,
        width: TITLE_HEIGHT,
        height: plotArea.height,
      };
    case 'right':
      return {
        x: plotArea.x + plotArea.width + LABEL_HEIGHT,
        y: plotArea.y,
        width: TITLE_HEIGHT,
        height: plotArea.height,
      };
  }
}

function resolveAxis(
  config: AxisConfig | undefined,
  plotArea: ChartPlotArea,
  values: readonly number[],
  defaultPosition: 'bottom' | 'left'
): AxisGeometry | undefined {
  if (!config) return undefined;

  const position = config.position ?? defaultPosition;
  const visible = config.visible !== false;
  const isHorizontal = position === 'bottom' || position === 'top';

  const rangeMin = isHorizontal ? plotArea.x : plotArea.y + plotArea.height;
  const rangeMax = isHorizontal ? plotArea.x + plotArea.width : plotArea.y;

  let scale: ChartScale;
  let ticks: AxisTick[];

  switch (config.domainKind) {
    case 'category': {
      const cats = config.categories ?? [];
      const domain = computeCategoryDomain(cats);
      scale = createLinearScale(domain, rangeMin, rangeMax);
      ticks = computeCategoryTicks(cats, scale, config);
      break;
    }
    case 'time': {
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
    labelBounds,
  };
}

export function computeAxisGeometry(
  input: AxisLayoutInput,
  xValues: readonly number[] = [],
  yValues: readonly number[] = []
): {
  xAxis: AxisGeometry | undefined;
  yAxis: AxisGeometry | undefined;
} {
  return {
    xAxis: resolveAxis(input.xAxis, input.plotArea, xValues, 'bottom'),
    yAxis: resolveAxis(input.yAxis, input.plotArea, yValues, 'left'),
  };
}
