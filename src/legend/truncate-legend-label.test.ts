import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CHAR_WIDTH,
  ELLIPSIS,
  estimateTextWidth,
  truncateLegendLabel,
} from './truncate-legend-label.ts';

/** One unit per character keeps the arithmetic in these tests obvious. */
const measure = (text: string) => [...text].length;

describe('estimateTextWidth', () => {
  it('counts code points, not UTF-16 units', () => {
    expect(estimateTextWidth('ab')).toBe(2 * DEFAULT_CHAR_WIDTH);
    expect(estimateTextWidth('😀')).toBe(DEFAULT_CHAR_WIDTH);
  });

  it('measures the empty string as zero', () => {
    expect(estimateTextWidth('')).toBe(0);
  });
});

describe('truncateLegendLabel', () => {
  it('leaves a label that fits alone', () => {
    expect(truncateLegendLabel('CPU', 10, 'ellipsis-end', measure)).toEqual({
      lines: ['CPU'],
      truncated: false,
    });
  });

  it('treats an exact fit as untruncated', () => {
    expect(
      truncateLegendLabel('CPU', 3, 'ellipsis-end', measure).truncated
    ).toBe(false);
  });

  it('returns an empty line for an empty label', () => {
    expect(truncateLegendLabel('', 10, 'clip', measure)).toEqual({
      lines: [''],
      truncated: false,
    });
  });

  it('reports truncation for a non-positive width', () => {
    expect(truncateLegendLabel('CPU', 0, 'clip', measure)).toEqual({
      lines: [''],
      truncated: true,
    });
  });

  describe('clip', () => {
    it('keeps the longest leading run that fits', () => {
      expect(truncateLegendLabel('Temperature', 4, 'clip', measure)).toEqual({
        lines: ['Temp'],
        truncated: true,
      });
    });
  });

  describe('ellipsis-end', () => {
    it('cuts the tail and appends the marker', () => {
      const result = truncateLegendLabel(
        'Temperature',
        5,
        'ellipsis-end',
        measure
      );

      expect(result.lines).toEqual([`Temp${ELLIPSIS}`]);
      expect(measure(result.lines[0]!)).toBeLessThanOrEqual(5);
      expect(result.truncated).toBe(true);
    });

    it('emits the marker alone when only it fits', () => {
      expect(
        truncateLegendLabel('Temperature', 1, 'ellipsis-end', measure).lines
      ).toEqual([ELLIPSIS]);
    });

    it('yields the marker alone when not even it fits', () => {
      expect(
        truncateLegendLabel('Temperature', 0.5, 'ellipsis-end', measure).lines
      ).toEqual([ELLIPSIS]);
    });
  });

  describe('ellipsis-start', () => {
    it('cuts the head and prepends the marker', () => {
      const result = truncateLegendLabel(
        'Temperature',
        5,
        'ellipsis-start',
        measure
      );

      expect(result.lines).toEqual([`${ELLIPSIS}ture`]);
      expect(result.truncated).toBe(true);
    });

    it('keeps the distinguishing tail of similar labels', () => {
      const a = truncateLegendLabel(
        'sensor-north-01',
        6,
        'ellipsis-start',
        measure
      );
      const b = truncateLegendLabel(
        'sensor-north-02',
        6,
        'ellipsis-start',
        measure
      );

      expect(a.lines[0]).not.toBe(b.lines[0]);
    });
  });

  describe('rtl', () => {
    const rtl = 'מדידת טמפרטורה';

    it('cuts from the logical end for ellipsis-end', () => {
      const result = truncateLegendLabel(rtl, 6, 'ellipsis-end', measure);

      expect(result.lines[0]!.endsWith(ELLIPSIS)).toBe(true);
      expect(rtl.startsWith(result.lines[0]!.slice(0, -1))).toBe(true);
    });

    it('cuts from the logical start for ellipsis-start', () => {
      const result = truncateLegendLabel(rtl, 6, 'ellipsis-start', measure);

      expect(result.lines[0]!.startsWith(ELLIPSIS)).toBe(true);
      expect(rtl.endsWith(result.lines[0]!.slice(1))).toBe(true);
    });

    it('wraps on whitespace like any other script', () => {
      const result = truncateLegendLabel(rtl, 8, 'wrap', measure);

      expect(result.lines).toEqual(['מדידת', 'טמפרטורה']);
    });
  });

  describe('wrap', () => {
    it('breaks on whitespace and is not marked truncated', () => {
      expect(
        truncateLegendLabel('cpu load average', 8, 'wrap', measure)
      ).toEqual({ lines: ['cpu load', 'average'], truncated: false });
    });

    it('collapses runs of whitespace', () => {
      expect(
        truncateLegendLabel('cpu   load', 20, 'wrap', measure).lines
      ).toEqual(['cpu   load']);
    });

    it('breaks a single word wider than the column', () => {
      expect(
        truncateLegendLabel('supercalifragilistic', 7, 'wrap', measure).lines
      ).toEqual(['superca', 'lifragi', 'listic']);
    });

    it('never drops characters when wrapping', () => {
      const label = 'supercalifragilistic expialidocious';
      const { lines } = truncateLegendLabel(label, 7, 'wrap', measure);

      expect(lines.join('')).toBe(label.replace(/\s+/g, ''));
    });

    it('emits one character per line when the column fits only one', () => {
      expect(truncateLegendLabel('abc', 1, 'wrap', measure).lines).toEqual([
        'a',
        'b',
        'c',
      ]);
    });

    it('makes progress when a single character is wider than the column', () => {
      const wide = (text: string) => [...text].length * 10;
      const { lines } = truncateLegendLabel('abc', 5, 'wrap', wide);

      expect(lines).toEqual(['a', 'b', 'c']);
    });
  });
});
