import { describe, expect, it } from 'vitest';
import {
  autoPointId,
  createCategoryPoints,
  createChartSeries,
  createMatrixCells,
  createSlicePoints,
  createXYPoints,
} from './create-chart-series.ts';

describe('autoPointId', () => {
  it('joins the series id and index', () => {
    expect(autoPointId('a', 2)).toBe('a:2');
  });
});

describe('createChartSeries', () => {
  it('wraps points with an id', () => {
    const series = createChartSeries('a', [{ id: 'p', value: 1 }]);

    expect(series).toEqual({ id: 'a', points: [{ id: 'p', value: 1 }] });
  });

  it('carries the extra fields', () => {
    const series = createChartSeries('a', [], {
      name: 'A',
      visible: false,
      style: { variant: 'primary' },
      metadata: { unit: 'kg' },
    });

    expect(series.name).toBe('A');
    expect(series.visible).toBe(false);
    expect(series.style).toEqual({ variant: 'primary' });
    expect(series.metadata).toEqual({ unit: 'kg' });
  });
});

describe('createXYPoints', () => {
  it('is empty for no pairs', () => {
    expect(createXYPoints('a', [])).toEqual([]);
  });

  it('numbers ids from the series id', () => {
    expect(createXYPoints('a', [[0, 1] as const])).toEqual([
      { id: 'a:0', x: 0, y: 1 },
    ]);
  });

  it('keeps null y', () => {
    expect(createXYPoints('a', [[0, null] as const])[0]!.y).toBeNull();
  });

  it('accepts date x values', () => {
    const at = new Date(5);

    expect(createXYPoints<Date>('a', [[at, 1] as const])[0]!.x).toBe(at);
  });
});

describe('createCategoryPoints', () => {
  it('pairs categories with values', () => {
    expect(createCategoryPoints('a', ['n', 's'], [1, 2])).toEqual([
      { id: 'a:0', category: 'n', value: 1 },
      { id: 'a:1', category: 's', value: 2 },
    ]);
  });

  it('reads a short value list as missing', () => {
    expect(createCategoryPoints('a', ['n', 's'], [1])[1]!.value).toBeNull();
  });
});

describe('createSlicePoints', () => {
  it('omits label when none is supplied', () => {
    expect(createSlicePoints('a', [1])[0]).toEqual({ id: 'a:0', value: 1 });
  });

  it('attaches labels positionally', () => {
    expect(createSlicePoints('a', [1, 2], ['one'])[0]!.label).toBe('one');
    expect(createSlicePoints('a', [1, 2], ['one'])[1]!.label).toBeUndefined();
  });
});

describe('createMatrixCells', () => {
  it('walks row-major', () => {
    const cells = createMatrixCells('a', [1, 2, 3, 4], 2, 2);

    expect(cells.map((cell) => [cell.column, cell.row, cell.value])).toEqual([
      [0, 0, 1],
      [1, 0, 2],
      [0, 1, 3],
      [1, 1, 4],
    ]);
  });

  it('reads a short grid as missing cells', () => {
    expect(createMatrixCells('a', [1], 2, 1)[1]!.value).toBeNull();
  });

  it('ignores values past the grid size', () => {
    expect(createMatrixCells('a', [1, 2, 3], 1, 2)).toHaveLength(2);
  });

  it('is empty for a zero-row grid', () => {
    expect(createMatrixCells('a', [1], 2, 0)).toEqual([]);
  });
});
