import { describe, expect, it } from 'vitest';
import { createLinearScale } from '../index.ts';
import {
  computeCategoryTicks,
  computeLinearTicks,
  computeTimeTicks,
} from './compute-axis-ticks.ts';

describe('computeLinearTicks', () => {
  it('generates ticks with labels and positions', () => {
    const scale = createLinearScale({ min: 0, max: 100 }, 0, 400);
    const ticks = computeLinearTicks({ min: 0, max: 100 }, scale, {
      domainKind: 'linear',
    });

    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(typeof tick.value).toBe('number');
      expect(typeof tick.label).toBe('string');
      expect(typeof tick.position).toBe('number');
    }
  });

  it('respects custom tick count', () => {
    const scale = createLinearScale({ min: 0, max: 100 }, 0, 400);
    const few = computeLinearTicks({ min: 0, max: 100 }, scale, {
      tickCount: 2,
      domainKind: 'linear',
    });
    const many = computeLinearTicks({ min: 0, max: 100 }, scale, {
      tickCount: 10,
      domainKind: 'linear',
    });

    expect(many.length).toBeGreaterThanOrEqual(few.length);
  });

  it('uses custom formatter', () => {
    const scale = createLinearScale({ min: 0, max: 10 }, 0, 100);
    const ticks = computeLinearTicks({ min: 0, max: 10 }, scale, {
      domainKind: 'linear',
      tickFormatter: (v) => `$${String(v)}`,
    });

    for (const tick of ticks) {
      expect(tick.label).toMatch(/^\$/);
    }
  });

  it('tick positions fall within scale range', () => {
    const scale = createLinearScale({ min: 0, max: 50 }, 10, 310);
    const ticks = computeLinearTicks({ min: 0, max: 50 }, scale, {
      domainKind: 'linear',
    });

    for (const tick of ticks) {
      expect(tick.position).toBeGreaterThanOrEqual(10 - 1);
      expect(tick.position).toBeLessThanOrEqual(310 + 1);
    }
  });
});

describe('computeCategoryTicks', () => {
  it('places one tick per category', () => {
    const cats = ['Mon', 'Tue', 'Wed'];
    const scale = createLinearScale({ min: 0, max: 2 }, 0, 200);
    const ticks = computeCategoryTicks(cats, scale, {});

    expect(ticks).toHaveLength(3);
    expect(ticks[0]!.label).toBe('Mon');
    expect(ticks[2]!.label).toBe('Wed');
  });

  it('returns empty for no categories', () => {
    const scale = createLinearScale({ min: 0, max: 0 }, 0, 100);
    const ticks = computeCategoryTicks([], scale, {});
    expect(ticks).toHaveLength(0);
  });

  it('uses custom formatter', () => {
    const cats = ['a', 'b'];
    const scale = createLinearScale({ min: 0, max: 1 }, 0, 100);
    const ticks = computeCategoryTicks(cats, scale, {
      tickFormatter: (v) => `[${String(v)}]`,
    });
    expect(ticks[0]!.label).toBe('[a]');
  });
});

describe('computeTimeTicks', () => {
  it('generates date ticks', () => {
    const t1 = new Date('2024-01-01').getTime();
    const t2 = new Date('2024-12-31').getTime();
    const scale = createLinearScale({ min: t1, max: t2 }, 0, 400);
    const ticks = computeTimeTicks({ min: t1, max: t2 }, scale, {});

    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.value).toBeInstanceOf(Date);
      expect(tick.label).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('uses custom formatter', () => {
    const t1 = new Date('2024-01-01').getTime();
    const t2 = new Date('2024-06-01').getTime();
    const scale = createLinearScale({ min: t1, max: t2 }, 0, 200);
    const ticks = computeTimeTicks({ min: t1, max: t2 }, scale, {
      tickFormatter: () => 'custom',
    });

    for (const tick of ticks) {
      expect(tick.label).toBe('custom');
    }
  });
});
