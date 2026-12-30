import { describe, expect, it } from 'vitest';
import { createLinearScale, createPlotArea } from '../index.ts';
import type { XYChartSeries } from '../series/chart-series-types.ts';
import {
  areaToPath,
  computeLineAreaGeometry,
  segmentToPath,
} from './line-area-geometry.ts';

const plotArea = createPlotArea({ width: 100, height: 100 });
const xScale = createLinearScale(
  { min: 0, max: 10 },
  plotArea.x,
  plotArea.x + plotArea.width
);
const yScale = createLinearScale(
  { min: 0, max: 10 },
  plotArea.y + plotArea.height,
  plotArea.y
);

function xy(id: string, points: [number, number | null][]): XYChartSeries {
  return {
    id,
    points: points.map(([x, y], i) => ({ id: `${id}:${i}`, x, y })),
  };
}

describe('computeLineAreaGeometry', () => {
  it('returns empty geometry for no series', () => {
    const result = computeLineAreaGeometry([], plotArea, xScale, yScale);

    expect(result.segments).toEqual([]);
    expect(result.areas).toEqual([]);
    expect(result.markers).toEqual([]);
  });

  it('returns empty geometry for a series with no points', () => {
    const result = computeLineAreaGeometry(
      [xy('a', [])],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toEqual([]);
  });

  it('produces one segment for a continuous series', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [5, 5],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.seriesId).toBe('a');
    expect(result.segments[0]!.points).toHaveLength(3);
  });

  it('splits a segment at a null y value', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [5, null],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(2);
    expect(result.segments[0]!.points).toHaveLength(1);
    expect(result.segments[1]!.points).toHaveLength(1);
  });

  it('handles leading nulls', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, null],
          [5, 5],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.points).toHaveLength(1);
  });

  it('handles trailing nulls', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [5, null],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.points).toHaveLength(1);
  });

  it('handles all-null series', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, null],
          [5, null],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(0);
  });

  it('produces a single-point segment', () => {
    const result = computeLineAreaGeometry(
      [xy('a', [[5, 5]])],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.points).toHaveLength(1);
  });

  it('handles multiple series', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
        xy('b', [
          [0, 5],
          [10, 5],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(2);
    expect(result.segments[0]!.seriesIndex).toBe(0);
    expect(result.segments[1]!.seriesIndex).toBe(1);
  });

  it('assigns correct point ids', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments[0]!.points[0]!.pointId).toBe('a:0');
    expect(result.segments[0]!.points[1]!.pointId).toBe('a:1');
  });

  it('does not produce areas by default', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.areas).toHaveLength(0);
  });

  it('produces areas when requested', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale,
      { area: true }
    );

    expect(result.areas).toHaveLength(1);
    expect(result.areas[0]!.upper).toHaveLength(2);
    expect(result.areas[0]!.lower).toHaveLength(2);
  });

  it('area lower points are reversed and at the baseline', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 5],
          [10, 5],
        ]),
      ],
      plotArea,
      xScale,
      yScale,
      { area: true, baseline: 0 }
    );

    const polygon = result.areas[0]!;
    const baselineY = yScale.scale(0);

    expect(polygon.lower[0]!.y).toBe(baselineY);
    expect(polygon.lower[1]!.y).toBe(baselineY);
    expect(polygon.lower[0]!.x).toBe(polygon.upper[1]!.x);
    expect(polygon.lower[1]!.x).toBe(polygon.upper[0]!.x);
  });

  it('splits areas at null gaps', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [5, null],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale,
      { area: true }
    );

    expect(result.areas).toHaveLength(2);
  });

  it('does not produce markers by default', () => {
    const result = computeLineAreaGeometry(
      [xy('a', [[0, 0]])],
      plotArea,
      xScale,
      yScale
    );

    expect(result.markers).toHaveLength(0);
  });

  it('produces markers when requested', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale,
      { markers: true, markerRadius: 5 }
    );

    expect(result.markers).toHaveLength(2);
    expect(result.markers[0]!.radius).toBe(5);
    expect(result.markers[0]!.pointId).toBe('a:0');
  });

  it('does not produce markers for null points', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 0],
          [5, null],
          [10, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale,
      { markers: true }
    );

    expect(result.markers).toHaveLength(2);
  });

  it('handles negative values', () => {
    const negScale = createLinearScale(
      { min: -10, max: 10 },
      plotArea.y + plotArea.height,
      plotArea.y
    );
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, -5],
          [10, 5],
        ]),
      ],
      plotArea,
      xScale,
      negScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.points[0]!.y).toBeGreaterThan(
      result.segments[0]!.points[1]!.y
    );
  });

  it('handles very large values without crashing', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [0, 1e21],
          [1e21, -1e21],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
  });

  it('skips a hidden series and produces no geometry for it', () => {
    const result = computeLineAreaGeometry(
      [
        {
          ...xy('a', [
            [0, 0],
            [10, 10],
          ]),
          visible: false,
        },
      ],
      plotArea,
      xScale,
      yScale,
      { area: true, markers: true }
    );

    expect(result.segments).toHaveLength(0);
    expect(result.areas).toHaveLength(0);
    expect(result.markers).toHaveLength(0);
  });

  it('keeps seriesIndex anchored when an earlier series is hidden', () => {
    const result = computeLineAreaGeometry(
      [
        {
          ...xy('a', [
            [0, 0],
            [10, 10],
          ]),
          visible: false,
        },
        xy('b', [
          [0, 5],
          [10, 5],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.seriesId).toBe('b');
    expect(result.segments[0]!.seriesIndex).toBe(1);
  });

  it('handles repeated X values', () => {
    const result = computeLineAreaGeometry(
      [
        xy('a', [
          [5, 0],
          [5, 5],
          [5, 10],
        ]),
      ],
      plotArea,
      xScale,
      yScale
    );

    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]!.points).toHaveLength(3);
    const xs = result.segments[0]!.points.map((p) => p.x);
    expect(xs[0]).toBe(xs[1]);
  });
});

describe('segmentToPath', () => {
  it('returns empty for no points', () => {
    expect(segmentToPath({ seriesId: 'a', seriesIndex: 0, points: [] })).toBe(
      ''
    );
  });

  it('builds M/L path', () => {
    const path = segmentToPath({
      seriesId: 'a',
      seriesIndex: 0,
      points: [
        {
          x: 10,
          y: 20,
          seriesId: 'a',
          seriesIndex: 0,
          pointId: 'a:0',
          pointIndex: 0,
        },
        {
          x: 30,
          y: 40,
          seriesId: 'a',
          seriesIndex: 0,
          pointId: 'a:1',
          pointIndex: 1,
        },
      ],
    });

    expect(path).toBe('M10.00,20.00 L30.00,40.00');
  });
});

describe('areaToPath', () => {
  it('returns empty for no points', () => {
    expect(
      areaToPath({ seriesId: 'a', seriesIndex: 0, upper: [], lower: [] })
    ).toBe('');
  });

  it('builds a closed path', () => {
    const path = areaToPath({
      seriesId: 'a',
      seriesIndex: 0,
      upper: [
        {
          x: 10,
          y: 20,
          seriesId: 'a',
          seriesIndex: 0,
          pointId: 'a:0',
          pointIndex: 0,
        },
        {
          x: 30,
          y: 40,
          seriesId: 'a',
          seriesIndex: 0,
          pointId: 'a:1',
          pointIndex: 1,
        },
      ],
      lower: [
        { x: 30, y: 50 },
        { x: 10, y: 50 },
      ],
    });

    expect(path).toContain('M10.00,20.00');
    expect(path).toContain('L30.00,40.00');
    expect(path).toContain('L30.00,50.00');
    expect(path).toContain('L10.00,50.00');
    expect(path).toContain('Z');
  });
});
