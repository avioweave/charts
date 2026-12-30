import type { ChartDomain, ChartScale } from '../chart-layout.ts';
import { createTicks } from '../chart-layout.ts';
import type {
  AxisConfig,
  AxisDomainKind,
  AxisTick,
  AxisTickFormatter,
} from './axis-types.ts';

const DEFAULT_TICK_COUNT = 5;

function defaultLinearFormatter(value: number | string | Date): string {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toPrecision(4);
  }
  return String(value);
}

function defaultTimeFormatter(value: number | string | Date): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'number') {
    return new Date(value).toISOString().slice(0, 10);
  }
  return String(value);
}

function defaultCategoryFormatter(value: number | string | Date): string {
  return String(value);
}

function defaultFormatter(kind: AxisDomainKind): AxisTickFormatter {
  switch (kind) {
    case 'time':
      return defaultTimeFormatter;
    case 'category':
      return defaultCategoryFormatter;
    default:
      return defaultLinearFormatter;
  }
}

export function computeLinearTicks(
  domain: ChartDomain,
  scale: ChartScale,
  config: Pick<AxisConfig, 'tickCount' | 'tickFormatter' | 'domainKind'>
): AxisTick[] {
  const count = config.tickCount ?? DEFAULT_TICK_COUNT;
  const format = config.tickFormatter ?? defaultFormatter(config.domainKind);
  const values = createTicks(domain, count);

  return values.map((v) => ({
    value: v,
    label: format(v),
    position: scale.scale(v),
  }));
}

export function computeCategoryTicks(
  categories: readonly string[],
  scale: ChartScale,
  config: Pick<AxisConfig, 'tickFormatter'>
): AxisTick[] {
  const format = config.tickFormatter ?? defaultCategoryFormatter;

  return categories.map((cat, i) => ({
    value: cat,
    label: format(cat),
    position: scale.scale(i),
  }));
}

export function computeTimeTicks(
  domain: ChartDomain,
  scale: ChartScale,
  config: Pick<AxisConfig, 'tickCount' | 'tickFormatter'>
): AxisTick[] {
  const count = config.tickCount ?? DEFAULT_TICK_COUNT;
  const format = config.tickFormatter ?? defaultTimeFormatter;
  const values = createTicks(domain, count);

  return values.map((v) => ({
    value: new Date(v),
    label: format(new Date(v)),
    position: scale.scale(v),
  }));
}
