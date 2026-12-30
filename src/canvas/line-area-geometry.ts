import type { ChartPlotArea, ChartScale } from '../index.ts';
import type { XYChartSeries } from '../series/chart-series-types.ts';

/** A continuous run of non-null points projected into pixel space. */
export type LineSegment = {
  seriesId: string;
  seriesIndex: number;
  points: readonly ProjectedPoint[];
};

/** A pixel-space point with the series/point ids needed for hit testing. */
export type ProjectedPoint = {
  x: number;
  y: number;
  seriesId: string;
  seriesIndex: number;
  pointId: string;
  pointIndex: number;
};

/** Area polygon: the forward path plus the baseline-closing return path. */
export type AreaPolygon = {
  seriesId: string;
  seriesIndex: number;
  upper: readonly ProjectedPoint[];
  lower: readonly { x: number; y: number }[];
};

/** Optional marker drawn at each data point. */
export type PointMarker = ProjectedPoint & {
  radius: number;
};

export type LineAreaGeometry = {
  segments: readonly LineSegment[];
  areas: readonly AreaPolygon[];
  markers: readonly PointMarker[];
};

export type LineAreaOptions = {
  area?: boolean;
  /** Y value the area closes against. Defaults to 0. */
  baseline?: number;
  markers?: boolean;
  markerRadius?: number;
};

/**
 * Project one or more XY series into line segments, area polygons, and markers.
 *
 * Null y values split a line into separate segments and leave gaps in the area.
 * Each segment and polygon carries its series index so the renderer can color
 * by palette position.
 */
export function computeLineAreaGeometry(
  series: readonly XYChartSeries[],
  plotArea: ChartPlotArea,
  xScale: ChartScale,
  yScale: ChartScale,
  options: LineAreaOptions = {}
): LineAreaGeometry {
  const {
    area = false,
    baseline = 0,
    markers: showMarkers = false,
    markerRadius = 3,
  } = options;

  const segments: LineSegment[] = [];
  const areas: AreaPolygon[] = [];
  const allMarkers: PointMarker[] = [];
  const baselineY = yScale.scale(baseline);

  for (let seriesIndex = 0; seriesIndex < series.length; seriesIndex += 1) {
    const s = series[seriesIndex]!;
    if (s.visible === false) continue;
    let run: ProjectedPoint[] = [];

    for (let pointIndex = 0; pointIndex < s.points.length; pointIndex += 1) {
      const point = s.points[pointIndex]!;

      if (point.y === null) {
        if (run.length > 0) {
          segments.push({
            seriesId: s.id,
            seriesIndex,
            points: run,
          });
          if (area) {
            areas.push(buildAreaPolygon(s.id, seriesIndex, run, baselineY));
          }
          run = [];
        }
        continue;
      }

      const px = xScale.scale(point.x);
      const py = yScale.scale(point.y);
      const projected: ProjectedPoint = {
        x: px,
        y: py,
        seriesId: s.id,
        seriesIndex,
        pointId: point.id,
        pointIndex,
      };

      run.push(projected);

      if (showMarkers) {
        allMarkers.push({ ...projected, radius: markerRadius });
      }
    }

    if (run.length > 0) {
      segments.push({ seriesId: s.id, seriesIndex, points: run });
      if (area) {
        areas.push(buildAreaPolygon(s.id, seriesIndex, run, baselineY));
      }
    }
  }

  return { segments, areas, markers: allMarkers };
}

function buildAreaPolygon(
  seriesId: string,
  seriesIndex: number,
  upper: readonly ProjectedPoint[],
  baselineY: number
): AreaPolygon {
  const lower = upper.map((point) => ({ x: point.x, y: baselineY })).reverse();

  return { seriesId, seriesIndex, upper, lower };
}

/** SVG/canvas path string for a line segment. */
export function segmentToPath(segment: LineSegment): string {
  if (segment.points.length === 0) return '';

  return segment.points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
    )
    .join(' ');
}

/** SVG/canvas path string for an area polygon (upper + baseline return). */
export function areaToPath(polygon: AreaPolygon): string {
  if (polygon.upper.length === 0) return '';

  const forward = polygon.upper
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
    )
    .join(' ');

  const backward = polygon.lower
    .map((point) => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(' ');

  return `${forward} ${backward} Z`;
}
