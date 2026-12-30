export type {
  ChartHit,
  ChartHitRect,
  ChartHitShape,
  ChartHitTarget,
  ChartInteractionState,
  ChartPointRef,
  ChartPointerPosition,
  ChartTooltipEntry,
  ChartTooltipModel,
} from './interaction-types.ts';

export { createHitTargets } from './create-hit-targets.ts';
export type {
  ChartProjection,
  ChartProjector,
  ChartValueReader,
  CreateHitTargetsOptions,
} from './create-hit-targets.ts';

export { hitTestChart, hitTestSharedX } from './hit-test-chart.ts';
export type { HitTestChartOptions } from './hit-test-chart.ts';

export {
  clearChartHover,
  createChartInteractionState,
  isChartPointSelected,
  isChartSeriesSelected,
  pruneChartInteractionState,
  setChartHover,
  setChartPointSelection,
  setChartSeriesSelection,
  toChartPointRef,
  toggleChartPointSelection,
  toggleChartSeriesSelection,
} from './chart-interaction-state.ts';

export { buildChartTooltipModel } from './chart-tooltip-model.ts';

export {
  createChartKeyboardOrder,
  moveChartFocus,
} from './chart-keyboard-order.ts';
export type { ChartFocusMove } from './chart-keyboard-order.ts';
