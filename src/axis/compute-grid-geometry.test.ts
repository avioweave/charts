import { describe, expect, it } from 'vitest';
import type { ChartPlotArea } from '../index.ts';
import { computeAxisGeometry } from './compute-axis-geometry.ts';
import { computeGridGeometry } from './compute-grid-geometry.ts';

const plotArea: ChartPlotArea = { x: 40, y: 16, width: 320, height: 200 };

describe('computeGridGeometry', () => {
  it('returns empty grid when no axes', () => {
    const grid = computeGridGeometry(plotArea);
    expect(grid.horizontalLines).toHaveLength(0);
    expect(grid.verticalLines).toHaveLength(0);
  });

  it('creates horizontal lines from y axis ticks', () => {
    const { yAxis } = computeAxisGeometry(
      {
        plotArea,
        yAxis: { position: 'left', domainKind: 'linear' },
      },
      [],
      [0, 100]
    );

    const grid = computeGridGeometry(plotArea, undefined, yAxis);

    expect(grid.horizontalLines.length).toBeGreaterThan(0);
    for (const line of grid.horizontalLines) {
      expect(line.x1).toBe(plotArea.x);
      expect(line.x2).toBe(plotArea.x + plotArea.width);
    }
  });

  it('creates vertical lines from x axis ticks', () => {
    const { xAxis } = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear' },
      },
      [0, 100]
    );

    const grid = computeGridGeometry(plotArea, xAxis);

    expect(grid.verticalLines.length).toBeGreaterThan(0);
    for (const line of grid.verticalLines) {
      expect(line.y1).toBe(plotArea.y);
      expect(line.y2).toBe(plotArea.y + plotArea.height);
    }
  });

  it('marks zero line', () => {
    const { yAxis } = computeAxisGeometry(
      {
        plotArea,
        yAxis: {
          position: 'left',
          domainKind: 'linear',
          includeZero: true,
        },
      },
      [],
      [-10, 10]
    );

    const grid = computeGridGeometry(plotArea, undefined, yAxis);
    const zeroLines = grid.horizontalLines.filter((l) => l.isZero);

    expect(zeroLines.length).toBe(1);
  });

  it('no zero line when domain does not cross zero', () => {
    const { yAxis } = computeAxisGeometry(
      {
        plotArea,
        yAxis: { position: 'left', domainKind: 'linear' },
      },
      [],
      [5, 10]
    );

    const grid = computeGridGeometry(plotArea, undefined, yAxis);
    const zeroLines = grid.horizontalLines.filter((l) => l.isZero);

    expect(zeroLines).toHaveLength(0);
  });

  it('creates both horizontal and vertical when both axes present', () => {
    const { xAxis, yAxis } = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear' },
        yAxis: { position: 'left', domainKind: 'linear' },
      },
      [0, 10],
      [0, 50]
    );

    const grid = computeGridGeometry(plotArea, xAxis, yAxis);

    expect(grid.horizontalLines.length).toBeGreaterThan(0);
    expect(grid.verticalLines.length).toBeGreaterThan(0);
  });
});
