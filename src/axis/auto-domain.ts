import type { ChartDomain } from '../chart-layout.ts';
import type {
  ChartSeries,
  XYChartPoint,
} from '../series/chart-series-types.ts';
import { computeLinearDomain } from './compute-axis-domain.ts';

export function autoDomainFromSeries<TX extends number>(
  seriesList: readonly ChartSeries<XYChartPoint<TX>>[],
  axis: 'x' | 'y',
  config?: { min?: number; max?: number; includeZero?: boolean }
): ChartDomain {
  const values: number[] = [];

  for (const series of seriesList) {
    if (series.visible === false) continue;
    for (const point of series.points) {
      const v = axis === 'x' ? point.x : point.y;
      if (v != null && Number.isFinite(v)) {
        values.push(v);
      }
    }
  }

  return computeLinearDomain(values, {
    min: config?.min,
    max: config?.max,
    includeZero: config?.includeZero,
  });
}
