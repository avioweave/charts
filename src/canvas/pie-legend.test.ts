import { describe, expect, it } from 'vitest';
import { layoutPieLegend } from './pie-legend.ts';

const ENTRIES = [
  { label: 'one', color: '#111' },
  { label: 'two', color: '#222' },
];

describe('layoutPieLegend', () => {
  it('returns nothing for no entries', () => {
    const layout = layoutPieLegend([], {
      x: 0,
      top: 0,
      availableHeight: 100,
    });
    expect(layout.items).toEqual([]);
    expect(layout.height).toBe(0);
  });

  it('centers the column in the available height', () => {
    const layout = layoutPieLegend(ENTRIES, {
      x: 200,
      top: 10,
      availableHeight: 100,
      rowHeight: 20,
    });
    expect(layout.height).toBe(40);
    expect(layout.items.map((item) => item.y)).toEqual([40, 60]);
    expect(layout.items.every((item) => item.x === 200)).toBe(true);
  });

  it('overflows downward rather than centering off the top', () => {
    const layout = layoutPieLegend(ENTRIES, {
      x: 0,
      top: 5,
      availableHeight: 10,
      rowHeight: 20,
    });
    expect(layout.items[0]!.y).toBe(5);
  });
});
