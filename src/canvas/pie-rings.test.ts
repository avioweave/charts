import { describe, expect, it } from 'vitest';
import { getPieSliceLabelPoint, resolvePieRings } from './pie-rings.ts';

describe('resolvePieRings', () => {
  it('returns nothing for zero layers', () => {
    expect(resolvePieRings(0, { radius: 100 })).toEqual([]);
  });

  it('fills to the center by default', () => {
    expect(resolvePieRings(1, { radius: 50 })).toEqual([
      { innerRadius: 0, outerRadius: 50 },
    ]);
  });

  it('leaves a hollow center when asked', () => {
    expect(resolvePieRings(1, { radius: 50, innerRadiusRatio: 0.4 })).toEqual([
      { innerRadius: 20, outerRadius: 50 },
    ]);
  });

  it('shares the leftover radius evenly across layers', () => {
    const rings = resolvePieRings(2, { radius: 100, gap: 10 });
    expect(rings).toEqual([
      { innerRadius: 0, outerRadius: 45 },
      { innerRadius: 55, outerRadius: 100 },
    ]);
  });

  it('never produces a negative band when the gap eats the radius', () => {
    const rings = resolvePieRings(3, { radius: 10, gap: 20 });
    for (const ring of rings) {
      expect(ring.outerRadius).toBe(ring.innerRadius);
    }
  });

  it('clamps an inner ratio above one to the outer radius', () => {
    expect(resolvePieRings(1, { radius: 30, innerRadiusRatio: 2 })).toEqual([
      { innerRadius: 30, outerRadius: 30 },
    ]);
  });
});

describe('getPieSliceLabelPoint', () => {
  it('sits mid-band at the slice mid-angle', () => {
    const point = getPieSliceLabelPoint(
      { midAngle: 0 },
      { innerRadius: 10, outerRadius: 30 },
      { x: 100, y: 50 }
    );
    expect(point.x).toBeCloseTo(120);
    expect(point.y).toBeCloseTo(50);
  });

  it('follows the angle around the circle', () => {
    const point = getPieSliceLabelPoint(
      { midAngle: Math.PI / 2 },
      { innerRadius: 0, outerRadius: 20 },
      { x: 0, y: 0 }
    );
    expect(point.x).toBeCloseTo(0);
    expect(point.y).toBeCloseTo(10);
  });
});
