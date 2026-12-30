/** Value at a grid cell. Column and row are zero-based. */
export type HeatmapSampler = (column: number, row: number) => number;

/**
 * Evaluate a sampler over every cell of a grid, row-major.
 *
 * The caller owns what the coordinates mean — a hash window, a density bucket,
 * a texture lookup. This layer only walks the grid.
 */
export function sampleHeatmapGrid(
  sampler: HeatmapSampler,
  columns: number,
  rows: number
): number[] {
  const width = Math.max(0, Math.floor(columns));
  const height = Math.max(0, Math.floor(rows));
  const values = new Array<number>(width * height);

  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      values[row * width + column] = sampler(column, row);
    }
  }

  return values;
}
