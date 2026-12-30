export type {
  CategoryChartSeries,
  CategoryValuePoint,
  ChartDataset,
  ChartEmphasis,
  ChartPointBase,
  ChartPointStyle,
  ChartSeries,
  ChartSeriesStyle,
  ChartXValue,
  MatrixCellPoint,
  MatrixChartSeries,
  MissingValuePolicy,
  SliceChartSeries,
  SlicePoint,
  XYChartPoint,
  XYChartSeries,
} from './chart-series-types.ts';

export {
  autoPointId,
  createCategoryPoints,
  createChartSeries,
  createMatrixCells,
  createSlicePoints,
  createXYPoints,
} from './create-chart-series.ts';

export {
  normalizeChartSeries,
  toSeriesValues,
} from './normalize-chart-series.ts';
export type {
  NormalizeChartSeriesOptions,
  NormalizedChartSeries,
} from './normalize-chart-series.ts';

export {
  setChartSeriesVisibility,
  updateChartPoint,
  updateChartSeries,
  upsertChartSeries,
} from './update-chart-series.ts';

export {
  collectCategoryDomain,
  getChartXKind,
  resolveChartXKind,
  toChartXNumber,
} from './chart-x-values.ts';
export type { ChartXKind } from './chart-x-values.ts';

export {
  CHART_SERIES_PALETTE,
  CHART_SERIES_VARIANTS,
  pickSeriesColor,
} from './chart-series-colors.ts';
export type { ChartSeriesVariant } from './chart-series-colors.ts';

export {
  toBarValues,
  toCategorySeries,
  toCategorySeriesList,
  toMatrixSeries,
  toMatrixValues,
  toPieChartLayer,
  toSliceSeries,
  toSliceSeriesList,
  toScatterPoints,
  toXYSeries,
  toXYSeriesList,
} from './chart-series-adapters.ts';
