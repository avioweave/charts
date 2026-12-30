import type { ChartValueFormatter, ChartXFormatter } from './a11y-types.ts';

/** Text stand-in for a `null` value. Never announced as "0". */
export const MISSING_VALUE_TEXT = 'no data';

/**
 * Default numeric text: up to three decimals, trailing zeros trimmed.
 *
 * Locale-free on purpose. `toLocaleString` would make the same chart summarize
 * differently per machine and break snapshot tests in CI.
 */
export const formatChartValue: ChartValueFormatter = (value) => {
  if (!Number.isFinite(value)) return MISSING_VALUE_TEXT;
  if (Number.isInteger(value)) return String(value);

  return String(Number(value.toFixed(3)));
};

/**
 * Default x text: a date renders as its UTC calendar day.
 *
 * Same reasoning as the axis time formatter — `toLocaleDateString` labels a
 * UTC midnight as the previous day west of Greenwich.
 */
export const formatChartX: ChartXFormatter = (value) => {
  if (value instanceof Date) {
    const time = value.getTime();

    return Number.isNaN(time)
      ? MISSING_VALUE_TEXT
      : value.toISOString().slice(0, 10);
  }
  if (typeof value === 'number') return formatChartValue(value);

  return value;
};
