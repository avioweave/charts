import { describe, expect, it } from 'vitest';
import { createLinearScale } from '../chart-layout.ts';
import { computeAnnotationGeometry } from './compute-annotation-geometry.ts';
import type {
  AnnotationLayoutInput,
  AnnotationLineGeometry,
  AnnotationRangeGeometry,
  ChartAnnotation,
} from './annotation-types.ts';

const plotArea = { x: 40, y: 16, width: 200, height: 100 };

/** y: 0 at the bottom (116), 100 at the top (16). x: 0 at 40, 10 at 240. */
const input: AnnotationLayoutInput = {
  plotArea,
  xScale: createLinearScale({ min: 0, max: 10 }, 40, 240),
  yScale: createLinearScale({ min: 0, max: 100 }, 116, 16),
};

function lineAt(annotations: readonly ChartAnnotation[]) {
  const result = computeAnnotationGeometry(annotations, input);
  return result.annotations[0] as AnnotationLineGeometry;
}

describe('computeAnnotationGeometry — reference lines', () => {
  it('spans the plot width for a y annotation', () => {
    const line = lineAt([{ kind: 'line', id: 'goal', axis: 'y', value: 50 }]);

    expect(line.position).toBe(66);
    expect({ x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2 }).toEqual({
      x1: 40,
      y1: 66,
      x2: 240,
      y2: 66,
    });
    expect(line.clipped).toBe(false);
  });

  it('spans the plot height for an x annotation', () => {
    const line = lineAt([{ kind: 'line', id: 'patch', axis: 'x', value: 5 }]);

    expect(line.position).toBe(140);
    expect({ x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2 }).toEqual({
      x1: 140,
      y1: 16,
      x2: 140,
      y2: 116,
    });
  });

  it('places a zero threshold on the axis, not at the plot floor', () => {
    const zero = lineAt([{ kind: 'line', id: 'zero', axis: 'y', value: 0 }]);
    expect(zero.position).toBe(116);
  });

  it('handles a negative threshold inside a signed domain', () => {
    const signed = computeAnnotationGeometry(
      [{ kind: 'line', id: 'debt', axis: 'y', value: -50 }],
      {
        plotArea,
        yScale: createLinearScale({ min: -100, max: 100 }, 116, 16),
      }
    );

    const line = signed.annotations[0] as AnnotationLineGeometry;
    expect(line.position).toBe(91);
    expect(line.clipped).toBe(false);
  });

  it('defaults tone to neutral and line style to dashed', () => {
    const line = lineAt([{ kind: 'line', id: 'plain', axis: 'y', value: 20 }]);
    expect(line.tone).toBe('neutral');
    expect(line.lineStyle).toBe('dashed');
  });

  it('resolves a Date against a time scale', () => {
    const from = Date.UTC(2026, 0, 1);
    const to = Date.UTC(2026, 0, 11);
    const result = computeAnnotationGeometry(
      [
        {
          kind: 'line',
          id: 'launch',
          axis: 'x',
          value: new Date(Date.UTC(2026, 0, 6)),
        },
      ],
      { plotArea, xScale: createLinearScale({ min: from, max: to }, 40, 240) }
    );

    expect((result.annotations[0] as AnnotationLineGeometry).position).toBe(
      140
    );
  });

  it('resolves a category against the axis category order', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'line', id: 'mar', axis: 'x', value: 'mar' }],
      {
        plotArea,
        xScale: createLinearScale({ min: 0, max: 3 }, 40, 240),
        xCategories: ['jan', 'feb', 'mar', 'apr'],
      }
    );

    expect(
      (result.annotations[0] as AnnotationLineGeometry).position
    ).toBeCloseTo(40 + (200 * 2) / 3, 10);
  });

  it('drops a category that is not on the axis', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'line', id: 'dec', axis: 'x', value: 'dec' }],
      {
        plotArea,
        xScale: createLinearScale({ min: 0, max: 3 }, 40, 240),
        xCategories: ['jan', 'feb'],
      }
    );

    expect(result.annotations).toHaveLength(0);
    expect(result.droppedAnnotationIds).toEqual(['dec']);
  });
});

describe('computeAnnotationGeometry — out of range', () => {
  const above: ChartAnnotation = {
    kind: 'line',
    id: 'over',
    axis: 'y',
    value: 500,
  };

  it('clips to the plot edge and flags it by default', () => {
    const line = lineAt([above]);
    expect(line.position).toBe(16);
    expect(line.clipped).toBe(true);
  });

  it('hides rather than clips when asked', () => {
    const result = computeAnnotationGeometry(
      [{ ...above, outOfRange: 'hide' }],
      input
    );

    expect(result.annotations).toHaveLength(0);
    expect(result.droppedAnnotationIds).toEqual(['over']);
  });

  it('leaves the position outside the plot for extend', () => {
    const line = lineAt([{ ...above, outOfRange: 'extend' }]);
    expect(line.position).toBeLessThan(plotArea.y);
    expect(line.clipped).toBe(false);
  });

  it('keeps an annotation sitting exactly on the low plot edge', () => {
    const ceiling: ChartAnnotation = {
      kind: 'line',
      id: 'ceiling',
      axis: 'y',
      value: 100,
      outOfRange: 'hide',
    };
    const result = computeAnnotationGeometry([ceiling], input);
    const line = result.annotations[0] as AnnotationLineGeometry;

    expect(line.position).toBe(plotArea.y);
    expect(line.clipped).toBe(false);
    expect(result.droppedAnnotationIds).toEqual([]);
  });

  it('keeps an annotation sitting exactly on the high plot edge', () => {
    const floor: ChartAnnotation = {
      kind: 'line',
      id: 'floor',
      axis: 'y',
      value: 0,
      outOfRange: 'hide',
    };
    const result = computeAnnotationGeometry([floor], input);
    const line = result.annotations[0] as AnnotationLineGeometry;

    expect(line.position).toBe(plotArea.y + plotArea.height);
    expect(line.clipped).toBe(false);
    expect(result.droppedAnnotationIds).toEqual([]);
  });

  it('lets a per-annotation setting beat the input default', () => {
    const result = computeAnnotationGeometry(
      [above, { ...above, id: 'over-2', outOfRange: 'clip' }],
      { ...input, outOfRange: 'hide' }
    );

    expect(result.annotations.map((a) => a.id)).toEqual(['over-2']);
    expect(result.droppedAnnotationIds).toEqual(['over']);
  });
});

describe('computeAnnotationGeometry — ranges', () => {
  it('builds a rectangle across the plot for a y band', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'range', id: 'safe', axis: 'y', from: 20, to: 60 }],
      input
    );
    const band = result.annotations[0] as AnnotationRangeGeometry;

    expect({
      x: band.x,
      y: band.y,
      width: band.width,
      height: band.height,
    }).toEqual({ x: 40, y: 56, width: 200, height: 40 });
    expect(band.start).toBe(56);
    expect(band.end).toBe(96);
  });

  it('orders edges by pixel position regardless of from/to order', () => {
    const forward = computeAnnotationGeometry(
      [{ kind: 'range', id: 'a', axis: 'y', from: 20, to: 60 }],
      input
    ).annotations[0] as AnnotationRangeGeometry;
    const reversed = computeAnnotationGeometry(
      [{ kind: 'range', id: 'a', axis: 'y', from: 60, to: 20 }],
      input
    ).annotations[0] as AnnotationRangeGeometry;

    expect(reversed.start).toBe(forward.start);
    expect(reversed.end).toBe(forward.end);
  });

  it('clips a band that only partly overlaps the plot', () => {
    const band = computeAnnotationGeometry(
      [{ kind: 'range', id: 'hot', axis: 'y', from: 80, to: 400 }],
      input
    ).annotations[0] as AnnotationRangeGeometry;

    expect(band.y).toBe(16);
    expect(band.height).toBe(20);
    expect(band.clipped).toBe(true);
  });

  it('drops a band that lies entirely outside rather than collapsing it', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'range', id: 'far', axis: 'y', from: 300, to: 400 }],
      input
    );

    expect(result.annotations).toHaveLength(0);
    expect(result.droppedAnnotationIds).toEqual(['far']);
  });

  it('keeps a zero-width band that is genuinely in range', () => {
    const band = computeAnnotationGeometry(
      [{ kind: 'range', id: 'pin', axis: 'y', from: 50, to: 50 }],
      input
    ).annotations[0] as AnnotationRangeGeometry;

    expect(band.height).toBe(0);
    expect(band.clipped).toBe(false);
  });
});

describe('computeAnnotationGeometry — identity and ordering', () => {
  it('keeps input order for overlapping annotations', () => {
    const result = computeAnnotationGeometry(
      [
        { kind: 'range', id: 'band', axis: 'y', from: 10, to: 90 },
        { kind: 'line', id: 'goal', axis: 'y', value: 50 },
        { kind: 'line', id: 'cap', axis: 'y', value: 50 },
      ],
      input
    );

    expect(result.annotations.map((a) => a.id)).toEqual([
      'band',
      'goal',
      'cap',
    ]);
  });

  it('keeps the first of a repeated id and reports the rest', () => {
    const result = computeAnnotationGeometry(
      [
        { kind: 'line', id: 'goal', axis: 'y', value: 10 },
        { kind: 'line', id: 'goal', axis: 'y', value: 90 },
      ],
      input
    );

    expect(result.annotations).toHaveLength(1);
    expect((result.annotations[0] as AnnotationLineGeometry).position).toBe(
      106
    );
    expect(result.duplicateAnnotationIds).toEqual(['goal']);
  });

  it('drops explicitly hidden annotations', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'line', id: 'off', axis: 'y', value: 50, visible: false }],
      input
    );

    expect(result.annotations).toHaveLength(0);
    expect(result.droppedAnnotationIds).toEqual(['off']);
  });

  it('drops an annotation whose axis has no scale', () => {
    const result = computeAnnotationGeometry(
      [{ kind: 'line', id: 'orphan', axis: 'x', value: 5 }],
      { plotArea, yScale: input.yScale }
    );

    expect(result.annotations).toHaveLength(0);
    expect(result.droppedAnnotationIds).toEqual(['orphan']);
  });

  it('returns empty results for an empty chart', () => {
    const result = computeAnnotationGeometry([], input);

    expect(result.annotations).toEqual([]);
    expect(result.duplicateAnnotationIds).toEqual([]);
    expect(result.droppedAnnotationIds).toEqual([]);
  });

  it('carries metadata through untouched', () => {
    const metadata = { source: 'season-3' };
    const result = computeAnnotationGeometry(
      [{ kind: 'line', id: 'm', axis: 'y', value: 50, metadata }],
      input
    );

    expect(result.annotations[0]?.metadata).toBe(metadata);
  });
});
