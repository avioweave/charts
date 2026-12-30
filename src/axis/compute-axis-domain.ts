import type { ChartDomain } from '../chart-layout.ts';
import { extentOf, padDomain } from '../chart-layout.ts';
import type { AxisConfig } from './axis-types.ts';

export function computeLinearDomain(
  values: readonly number[],
  config: Pick<AxisConfig, 'min' | 'max' | 'includeZero'>
): ChartDomain {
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

/** Point scale: category 0 sits on the left edge, n-1 on the right. Bar charts need band centres with padding — see #28. */
export function computeCategoryDomain(
  categories: readonly string[]
): ChartDomain {
  return { min: 0, max: Math.max(0, categories.length - 1) };
}

export function computeTimeDomain(
  values: readonly Date[],
  config: Pick<AxisConfig, 'min' | 'max'>
): ChartDomain {
  const times = values.map((d) => d.getTime()).filter(Number.isFinite);
  const auto = times.length > 0 ? extentOf(times) : { min: 0, max: 1 };

  const min = config.min ?? auto.min;
  const max = config.max ?? auto.max;

  if (min === max) {
    return padDomain({ min, max });
  }

  return { min, max };
}
