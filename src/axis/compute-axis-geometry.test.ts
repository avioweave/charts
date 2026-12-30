import { describe, expect, it } from 'vitest';
import type { ChartPlotArea } from '../index.ts';
import { computeAxisGeometry } from './compute-axis-geometry.ts';

const plotArea: ChartPlotArea = { x: 40, y: 16, width: 320, height: 200 };

describe('computeAxisGeometry', () => {
  it('returns undefined for omitted axes', () => {
    const result = computeAxisGeometry({ plotArea });
    expect(result.xAxis).toBeUndefined();
    expect(result.yAxis).toBeUndefined();
  });

  it('computes linear x axis', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear' },
      },
      [0, 10, 20]
    );

    expect(result.xAxis).toBeDefined();
    expect(result.xAxis!.position).toBe('bottom');
    expect(result.xAxis!.visible).toBe(true);
    expect(result.xAxis!.ticks.length).toBeGreaterThan(0);
    expect(result.xAxis!.scale).toBeDefined();
  });

  it('computes linear y axis', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        yAxis: { position: 'left', domainKind: 'linear' },
      },
      [],
      [-5, 0, 15]
    );

    expect(result.yAxis).toBeDefined();
    expect(result.yAxis!.position).toBe('left');
    expect(result.yAxis!.ticks.length).toBeGreaterThan(0);
  });

  it('computes category x axis', () => {
    const result = computeAxisGeometry({
      plotArea,
      xAxis: {
        position: 'bottom',
        domainKind: 'category',
        categories: ['A', 'B', 'C'],
      },
    });

    expect(result.xAxis!.ticks).toHaveLength(3);
    expect(result.xAxis!.ticks[0]!.label).toBe('A');
    expect(result.xAxis!.ticks[2]!.label).toBe('C');
  });

  it('computes time x axis', () => {
    const t1 = new Date('2024-01-01').getTime();
    const t2 = new Date('2024-12-31').getTime();
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'time' },
      },
      [t1, t2]
    );

    expect(result.xAxis!.ticks.length).toBeGreaterThan(0);
    for (const tick of result.xAxis!.ticks) {
      expect(tick.value).toBeInstanceOf(Date);
    }
  });

  it('handles hidden axis', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear', visible: false },
      },
      [0, 100]
    );

    expect(result.xAxis!.visible).toBe(false);
    expect(result.xAxis!.ticks.length).toBeGreaterThan(0);
  });

  it('includes title bounds when title is set', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: {
          position: 'bottom',
          domainKind: 'linear',
          title: 'Time (s)',
        },
      },
      [0, 10]
    );

    expect(result.xAxis!.title).toBe('Time (s)');
    expect(result.xAxis!.titleBounds).toBeDefined();
    expect(result.xAxis!.titleBounds!.width).toBeGreaterThan(0);
  });

  it('has no title bounds when title is omitted', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear' },
      },
      [0, 10]
    );

    expect(result.xAxis!.titleBounds).toBeUndefined();
  });

  it('respects explicit min/max', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        yAxis: {
          position: 'left',
          domainKind: 'linear',
          min: -100,
          max: 100,
        },
      },
      [],
      [5, 10]
    );

    expect(result.yAxis!.scale.domain.min).toBeLessThanOrEqual(-100);
    expect(result.yAxis!.scale.domain.max).toBeGreaterThanOrEqual(100);
  });

  it('preserves zero with includeZero', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        yAxis: {
          position: 'left',
          domainKind: 'linear',
          includeZero: true,
        },
      },
      [],
      [5, 10]
    );

    expect(result.yAxis!.scale.domain.min).toBeLessThanOrEqual(0);
  });

  it('handles empty values with defaults', () => {
    const result = computeAxisGeometry({
      plotArea,
      xAxis: { position: 'bottom', domainKind: 'linear' },
      yAxis: { position: 'left', domainKind: 'linear' },
    });

    expect(result.xAxis!.ticks.length).toBeGreaterThan(0);
    expect(result.yAxis!.ticks.length).toBeGreaterThan(0);
  });

  it('narrow layout still produces valid geometry', () => {
    const narrow: ChartPlotArea = { x: 5, y: 5, width: 20, height: 20 };
    const result = computeAxisGeometry(
      {
        plotArea: narrow,
        xAxis: { position: 'bottom', domainKind: 'linear' },
      },
      [0, 100]
    );

    expect(result.xAxis!.ticks.length).toBeGreaterThan(0);
  });

  it('computes both axes together', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'bottom', domainKind: 'linear' },
        yAxis: { position: 'left', domainKind: 'linear', includeZero: true },
      },
      [0, 10, 20],
      [-5, 15]
    );

    expect(result.xAxis).toBeDefined();
    expect(result.yAxis).toBeDefined();
    expect(result.yAxis!.scale.domain.min).toBeLessThanOrEqual(0);
  });

  it('x axis at top position', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        xAxis: { position: 'top', domainKind: 'linear' },
      },
      [0, 10]
    );

    expect(result.xAxis!.position).toBe('top');
    expect(result.xAxis!.labelBounds.y).toBeLessThan(plotArea.y);
  });

  it('y axis at right position', () => {
    const result = computeAxisGeometry(
      {
        plotArea,
        yAxis: { position: 'right', domainKind: 'linear' },
      },
      [],
      [0, 10]
    );

    expect(result.yAxis!.position).toBe('right');
    expect(result.yAxis!.labelBounds.x).toBe(plotArea.x + plotArea.width);
  });
});
