import { describe, expect, it } from 'vitest';
import { extendDomainForAnnotations } from './extend-domain-for-annotations.ts';
import type { ChartAnnotation } from './annotation-types.ts';

const domain = { min: 0, max: 100 };

describe('extendDomainForAnnotations', () => {
  it('widens for an extend annotation past the top', () => {
    const annotations: ChartAnnotation[] = [
      {
        kind: 'line',
        id: 'record',
        axis: 'y',
        value: 180,
        outOfRange: 'extend',
      },
    ];

    expect(extendDomainForAnnotations(domain, annotations, 'y')).toEqual({
      min: 0,
      max: 180,
    });
  });

  it('widens downward for a negative threshold', () => {
    const annotations: ChartAnnotation[] = [
      { kind: 'line', id: 'debt', axis: 'y', value: -40, outOfRange: 'extend' },
    ];

    expect(extendDomainForAnnotations(domain, annotations, 'y')).toEqual({
      min: -40,
      max: 100,
    });
  });

  it('covers both edges of a range', () => {
    const annotations: ChartAnnotation[] = [
      {
        kind: 'range',
        id: 'era',
        axis: 'y',
        from: -20,
        to: 140,
        outOfRange: 'extend',
      },
    ];

    expect(extendDomainForAnnotations(domain, annotations, 'y')).toEqual({
      min: -20,
      max: 140,
    });
  });

  it('ignores clipped, hidden, and other-axis annotations', () => {
    const annotations: ChartAnnotation[] = [
      { kind: 'line', id: 'clip', axis: 'y', value: 500 },
      { kind: 'line', id: 'hide', axis: 'y', value: 500, outOfRange: 'hide' },
      {
        kind: 'line',
        id: 'off',
        axis: 'y',
        value: 500,
        outOfRange: 'extend',
        visible: false,
      },
      { kind: 'line', id: 'x', axis: 'x', value: 500, outOfRange: 'extend' },
    ];

    expect(extendDomainForAnnotations(domain, annotations, 'y')).toBe(domain);
  });

  it('honours an input-level extend default', () => {
    const annotations: ChartAnnotation[] = [
      { kind: 'line', id: 'record', axis: 'y', value: 180 },
    ];

    expect(
      extendDomainForAnnotations(domain, annotations, 'y', {
        outOfRange: 'extend',
      })
    ).toEqual({ min: 0, max: 180 });
  });

  it('keeps reference identity when nothing moves', () => {
    const annotations: ChartAnnotation[] = [
      {
        kind: 'line',
        id: 'inside',
        axis: 'y',
        value: 50,
        outOfRange: 'extend',
      },
    ];

    expect(extendDomainForAnnotations(domain, annotations, 'y')).toBe(domain);
    expect(extendDomainForAnnotations(domain, [], 'y')).toBe(domain);
  });

  it('resolves category values against the supplied order', () => {
    const annotations: ChartAnnotation[] = [
      {
        kind: 'line',
        id: 'apr',
        axis: 'x',
        value: 'apr',
        outOfRange: 'extend',
      },
    ];

    expect(
      extendDomainForAnnotations({ min: 0, max: 2 }, annotations, 'x', {
        categories: ['jan', 'feb', 'mar', 'apr'],
      })
    ).toEqual({ min: 0, max: 3 });
  });

  it('skips values it cannot resolve', () => {
    const annotations: ChartAnnotation[] = [
      {
        kind: 'line',
        id: 'dec',
        axis: 'x',
        value: 'dec',
        outOfRange: 'extend',
      },
    ];

    expect(
      extendDomainForAnnotations({ min: 0, max: 2 }, annotations, 'x', {
        categories: ['jan'],
      })
    ).toEqual({ min: 0, max: 2 });
  });
});
