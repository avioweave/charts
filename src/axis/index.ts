export type {
  AxisConfig,
  AxisDomainKind,
  AxisGeometry,
  AxisLayoutInput,
  AxisPosition,
  AxisTick,
  AxisTickFormatter,
  GridGeometry,
  GridLine,
} from './axis-types.ts';

export { autoDomainFromSeries } from './auto-domain.ts';
export {
  computeCategoryDomain,
  computeLinearDomain,
  computeTimeDomain,
} from './compute-axis-domain.ts';
export {
  computeCategoryTicks,
  computeLinearTicks,
  computeTimeTicks,
} from './compute-axis-ticks.ts';
export { computeAxisGeometry } from './compute-axis-geometry.ts';
export { computeGridGeometry } from './compute-grid-geometry.ts';
