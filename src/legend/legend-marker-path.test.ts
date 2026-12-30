import { describe, expect, it } from 'vitest';
import { LEGEND_MARKER_SHAPES } from './legend-types.ts';
import { legendMarkerPath } from './legend-marker-path.ts';

describe('legendMarkerPath', () => {
  it('closes every shape', () => {
    for (const shape of LEGEND_MARKER_SHAPES) {
      expect(legendMarkerPath(shape, 0, 0, 10).endsWith('Z')).toBe(true);
    }
  });

  it('gives every shape a distinct path', () => {
    const paths = LEGEND_MARKER_SHAPES.map((shape) =>
      legendMarkerPath(shape, 0, 0, 10)
    );

    expect(new Set(paths).size).toBe(LEGEND_MARKER_SHAPES.length);
  });

  it('stays inside its box', () => {
    for (const shape of LEGEND_MARKER_SHAPES) {
      const numbers = legendMarkerPath(shape, 4, 6, 10)
        .match(/-?\d+(\.\d+)?/g)!
        .map(Number);

      for (const value of numbers) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(16);
      }
    }
  });

  it('draws a square as an axis-aligned box', () => {
    expect(legendMarkerPath('square', 0, 0, 10)).toBe(
      'M0,0 L10,0 L10,10 L0,10 Z'
    );
  });

  it('draws a triangle apex-up and centered', () => {
    expect(legendMarkerPath('triangle', 0, 0, 10)).toBe('M5,0 L10,10 L0,10 Z');
  });

  it('draws a diamond on the box midpoints', () => {
    expect(legendMarkerPath('diamond', 0, 0, 10)).toBe(
      'M5,0 L10,5 L5,10 L0,5 Z'
    );
  });

  it('draws a line as a thin centered bar', () => {
    expect(legendMarkerPath('line', 0, 0, 8)).toBe('M0,3 L8,3 L8,5 L0,5 Z');
  });

  it('keeps the line bar at least a pixel thick for tiny markers', () => {
    expect(legendMarkerPath('line', 0, 0, 2)).toBe(
      'M0,0.5 L2,0.5 L2,1.5 L0,1.5 Z'
    );
  });

  it('draws a circle with two arcs', () => {
    expect(legendMarkerPath('circle', 0, 0, 10)).toBe(
      'M0,5 A5,5 0 1 0 10,5 A5,5 0 1 0 0,5 Z'
    );
  });

  it('offsets by x and y', () => {
    expect(legendMarkerPath('square', 3, 4, 2)).toBe('M3,4 L5,4 L5,6 L3,6 Z');
  });
});
