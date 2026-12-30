import type {
  CategoryValuePoint,
  ChartSeries,
  ChartXValue,
  MatrixCellPoint,
  SlicePoint,
  XYChartPoint,
} from './chart-series-types.ts';

/** Deterministic point id for generated data: `<seriesId>:<index>`. */
export function autoPointId(seriesId: string, index: number): string {
  return `${seriesId}:${index}`;
}

/** Wrap points in a series without repeating the id/name boilerplate. */
export function createChartSeries<TPoint>(
  id: string,
  points: readonly TPoint[],
  rest: Omit<ChartSeries<TPoint>, 'id' | 'points'> = {}
): ChartSeries<TPoint> {
  return { id, points, ...rest };
}

/** XY points from raw pairs. Ids come from `autoPointId` unless supplied. */
export function createXYPoints<TX extends ChartXValue = number>(
  seriesId: string,
  pairs: readonly (readonly [TX, number | null])[]
): XYChartPoint<TX>[] {
  return pairs.map(([x, y], index) => ({
    id: autoPointId(seriesId, index),
    x,
    y,
  }));
}

/** Category points from parallel category/value arrays. */
export function createCategoryPoints(
  seriesId: string,
  categories: readonly string[],
  values: readonly (number | null)[]
): CategoryValuePoint[] {
  return categories.map((category, index) => ({
    id: autoPointId(seriesId, index),
    category,
    value: values[index] ?? null,
  }));
}

/** Slice points from values, with optional parallel labels. */
export function createSlicePoints(
  seriesId: string,
  values: readonly (number | null)[],
  labels?: readonly string[]
): SlicePoint[] {
  return values.map((value, index) => {
    const label = labels?.[index];

    return {
      id: autoPointId(seriesId, index),
      value,
      ...(label === undefined ? {} : { label }),
    };
  });
}

/** Matrix cells from a row-major grid. Length beyond `columns * rows` is ignored. */
export function createMatrixCells(
  seriesId: string,
  values: readonly (number | null)[],
  columns: number,
  rows: number
): MatrixCellPoint[] {
  const cells: MatrixCellPoint[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;

      cells.push({
        id: autoPointId(seriesId, index),
        column,
        row,
        value: values[index] ?? null,
      });
    }
  }

  return cells;
}
