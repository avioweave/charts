import { describe, expect, it } from 'vitest';
import type {
  ChartSeries,
  XYChartPoint,
} from '../series/chart-series-types.ts';
import { createExtremaAnnotations } from './create-extrema-annotations.ts';

function series(
  id: string,
  ys: readonly (number | null)[],
  visible?: boolean
): ChartSeries<XYChartPoint> {
  return {
    id,
    visible,
    points: ys.map((y, i) => ({ id: `${id}-${i}`, x: i, y })),
  };
}

describe('createExtremaAnnotations', () => {
  it('marks the low and high across every visible series', () => {
    const result = createExtremaAnnotations([
      series('a', [10, 40]),
      series('b', [-5, 90]),
    ]);

    expect(result.map((a) => [a.id, a.value])).toEqual([
      ['record-min', -5],
      ['record-max', 90],
    ]);
  });

  it('returns reference lines, not a bespoke shape', () => {
    const [min] = createExtremaAnnotations([series('a', [1, 2])]);

    expect(min).toMatchObject({ kind: 'line', axis: 'y', lineStyle: 'dotted' });
  });

  it('skips null and non-finite y values', () => {
    const result = createExtremaAnnotations([
      series('a', [null, 7, Number.NaN, 3]),
    ]);

    expect(result.map((a) => a.value)).toEqual([3, 7]);
  });

  it('yields nothing when there is no plottable data', () => {
    expect(createExtremaAnnotations([])).toEqual([]);
    expect(createExtremaAnnotations([series('a', [])])).toEqual([]);
    expect(createExtremaAnnotations([series('a', [null, null])])).toEqual([]);
  });

  it('collapses a single-point series onto one value twice', () => {
    expect(
      createExtremaAnnotations([series('a', [42])]).map((a) => a.value)
    ).toEqual([42, 42]);
  });

  it('ignores hidden series unless asked to include them', () => {
    const list = [series('a', [10, 20]), series('b', [500], false)];

    expect(createExtremaAnnotations(list).map((a) => a.value)).toEqual([
      10, 20,
    ]);
    expect(
      createExtremaAnnotations(list, { includeHidden: true }).map(
        (a) => a.value
      )
    ).toEqual([10, 500]);
  });

  it('takes an id prefix, labels, and tones', () => {
    const [min, max] = createExtremaAnnotations([series('a', [1, 9])], {
      idPrefix: 'score',
      minLabel: 'worst',
      maxLabel: 'best',
      minTone: 'danger',
      maxTone: 'success',
    });

    expect(min).toMatchObject({
      id: 'score-min',
      tone: 'danger',
      label: { text: 'worst' },
    });
    expect(max).toMatchObject({
      id: 'score-max',
      tone: 'success',
      label: { text: 'best' },
    });
  });

  it('omits the label entirely when none is given', () => {
    expect(
      createExtremaAnnotations([series('a', [1, 9])])[0]?.label
    ).toBeUndefined();
  });
});
