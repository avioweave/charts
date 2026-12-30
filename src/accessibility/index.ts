export type {
  ChartA11yMode,
  ChartA11yModel,
  ChartA11yOptions,
  ChartAnnotationSummary,
  ChartPointDescription,
  ChartSeriesSummary,
  ChartSignificantPoint,
  ChartSummaryModel,
  ChartTableColumn,
  ChartTableModel,
  ChartTableRow,
  ChartTrend,
  ChartValueFormatter,
  ChartXFormatter,
} from './a11y-types.ts';

export {
  MISSING_VALUE_TEXT,
  formatChartValue,
  formatChartX,
} from './format-chart-value.ts';

export { resolveChartA11yModel } from './resolve-chart-a11y-model.ts';

export { summarizeChartSeries } from './summarize-chart-series.ts';
export type { SummarizeSeriesOptions } from './summarize-chart-series.ts';

export { buildChartSummary } from './build-chart-summary.ts';
export type {
  BuildChartSummaryOptions,
  SummaryAxis,
} from './build-chart-summary.ts';

export { buildChartDataTable } from './build-chart-data-table.ts';
export type { BuildChartDataTableOptions } from './build-chart-data-table.ts';

export {
  describeChartPoint,
  describeChartPoints,
} from './describe-chart-point.ts';
export type { DescribeChartPointsOptions } from './describe-chart-point.ts';

export { createChartAnnouncer } from './create-chart-announcer.ts';
export type {
  ChartAnnouncement,
  ChartAnnouncer,
  ChartAnnouncerInput,
  ChartAnnouncerOptions,
} from './create-chart-announcer.ts';
