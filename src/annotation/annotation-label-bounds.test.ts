import { describe, expect, it } from 'vitest';
import {
  ANNOTATION_LABEL_HEIGHT,
  ANNOTATION_LABEL_WIDTH_PER_CHAR,
  computeAnnotationLabelBounds,
  estimateAnnotationLabelSize,
} from './annotation-label-bounds.ts';

const plotArea = { x: 40, y: 16, width: 200, height: 100 };
const width = (text: string) => text.length * ANNOTATION_LABEL_WIDTH_PER_CHAR;

describe('estimateAnnotationLabelSize', () => {
  it('scales with the character count', () => {
    expect(estimateAnnotationLabelSize('goal')).toEqual({
      width: width('goal'),
      height: ANNOTATION_LABEL_HEIGHT,
    });
  });
});

describe('computeAnnotationLabelBounds — y annotations', () => {
  it('defaults to the end of the span, above the line', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'goal' },
      'y',
      66,
      66,
      plotArea
    );

    expect(bounds).toEqual({
      x: 240 - width('goal'),
      y: 66 - ANNOTATION_LABEL_HEIGHT,
      width: width('goal'),
      height: ANNOTATION_LABEL_HEIGHT,
    });
  });

  it('puts the label below the line for side "after"', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'goal', side: 'after' },
      'y',
      66,
      66,
      plotArea
    );

    expect(bounds.y).toBe(66);
  });

  it('anchors placement start and middle along the plot width', () => {
    const start = computeAnnotationLabelBounds(
      { text: 'goal', placement: 'start' },
      'y',
      66,
      66,
      plotArea
    );
    const middle = computeAnnotationLabelBounds(
      { text: 'goal', placement: 'middle' },
      'y',
      66,
      66,
      plotArea
    );

    expect(start.x).toBe(40);
    expect(middle.x).toBe(40 + (200 - width('goal')) / 2);
  });

  it('keeps the box inside the plot when the line sits on an edge', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'ceiling' },
      'y',
      16,
      16,
      plotArea
    );

    expect(bounds.y).toBe(16);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(116);
  });

  it('places a band label inside the band on the requested edge', () => {
    const before = computeAnnotationLabelBounds(
      { text: 'safe' },
      'y',
      56,
      96,
      plotArea
    );
    const after = computeAnnotationLabelBounds(
      { text: 'safe', side: 'after' },
      'y',
      56,
      96,
      plotArea
    );

    expect(before.y).toBe(56);
    expect(after.y).toBe(96 - ANNOTATION_LABEL_HEIGHT);
  });
});

describe('computeAnnotationLabelBounds — x annotations', () => {
  it('defaults to the bottom of the span, left of the line', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'patch' },
      'x',
      140,
      140,
      plotArea
    );

    expect(bounds).toEqual({
      x: 140 - width('patch'),
      y: 116 - ANNOTATION_LABEL_HEIGHT,
      width: width('patch'),
      height: ANNOTATION_LABEL_HEIGHT,
    });
  });

  it('puts the label right of the line for side "after"', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'patch', side: 'after' },
      'x',
      140,
      140,
      plotArea
    );

    expect(bounds.x).toBe(140);
  });

  it('anchors placement along the plot height', () => {
    const start = computeAnnotationLabelBounds(
      { text: 'patch', placement: 'start' },
      'x',
      140,
      140,
      plotArea
    );

    expect(start.y).toBe(16);
  });

  it('pins the box to the plot when the label is wider than the plot', () => {
    const bounds = computeAnnotationLabelBounds(
      { text: 'a label far wider than two hundred pixels of plot' },
      'x',
      140,
      140,
      plotArea
    );

    expect(bounds.x).toBe(40);
  });
});
