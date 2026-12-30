import type {
  ChartXValue,
  XYChartSeries,
} from '../series/chart-series-types.ts';
import type {
  ChartTableColumn,
  ChartTableModel,
  ChartTableRow,
  ChartValueFormatter,
  ChartXFormatter,
} from './a11y-types.ts';
import { formatChartValue, formatChartX } from './format-chart-value.ts';
import { seriesName } from './summarize-chart-series.ts';

export type BuildChartDataTableOptions = {
  caption?: string;
  /** Header for the x column. Defaults to the x axis title or `'X'`. */
  xHeader?: string;
  formatValue?: ChartValueFormatter;
  formatX?: ChartXFormatter;
  /** Include series with `visible: false`. Defaults to false. */
  includeHidden?: boolean;
};

/**
 * Table-shaped view of the data: one row per distinct x, one column per series.
 *
 * A missing value stays `null` rather than becoming `'0'` or `''` — the host
 * decides whether an empty cell reads as "no data" text or an empty `<td>`, and
 * collapsing it here would make a gap indistinguishable from a real zero.
 *
 * Row order is first-seen x order across series, so a series that starts later
 * lines up under the same x as everything else instead of appending its own
 * block.
 */
export function buildChartDataTable<TX extends ChartXValue>(
  series: readonly XYChartSeries<TX>[],
  options: BuildChartDataTableOptions = {}
): ChartTableModel {
  const formatValue = options.formatValue ?? formatChartValue;
  const formatX = options.formatX ?? formatChartX;
  const included =
    options.includeHidden === true
      ? series
      : series.filter((entry) => entry.visible !== false);

  const columns: ChartTableColumn[] = [
    { key: 'x', header: options.xHeader ?? 'X', kind: 'x' },
    ...included.map((entry): ChartTableColumn => ({
      key: entry.id,
      header: seriesName(entry),
      kind: 'series',
      seriesId: entry.id,
    })),
  ];

  const order: string[] = [];
  const byKey = new Map<string, { label: string; cells: (string | null)[] }>();

  included.forEach((entry, seriesIndex) => {
    for (const point of entry.points) {
      const label = formatX(point.x);
      let row = byKey.get(label);
      if (row === undefined) {
        row = { label, cells: included.map(() => null) };
        byKey.set(label, row);
        order.push(label);
      }
      row.cells[seriesIndex] =
        point.y === null || !Number.isFinite(point.y)
          ? null
          : formatValue(point.y);
    }
  });

  const rows: ChartTableRow[] = order.map((key) => {
    const row = byKey.get(key);

    return { key, cells: [row?.label ?? key, ...(row?.cells ?? [])] };
  });

  return {
    caption: options.caption ?? 'Chart data',
    columns,
    rows,
  };
}
