import { describe, expect, it } from 'vitest';
import type {
  LegendEntry,
  LegendItem,
  LegendLayout,
  LegendMarkerShape,
} from './legend-types.ts';
import { LEGEND_MARKER_SHAPES } from './legend-types.ts';
import { createLegendEntries } from './create-legend-entries.ts';
import { layoutLegend } from './layout-legend.ts';

type Expect<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

/**
 * Type tests. Each entry fails to compile unless its assertion resolves to
 * `true`; the tuple exists so the assertions are also referenced at runtime.
 */
const typeAssertions: [
  // A laid-out item is an entry plus geometry, so nothing is lost in layout.
  Expect<LegendItem extends LegendEntry ? true : false>,
  // Every shape in the cycle is a declared marker shape.
  Expect<
    Equal<
      (typeof LEGEND_MARKER_SHAPES)[number] extends LegendMarkerShape
        ? true
        : false,
      true
    >
  >,
  // The layout reports the direction it was laid out in.
  Expect<Equal<LegendLayout['direction'], 'ltr' | 'rtl'>>,
  // Entries are read-only to the renderer.
  Expect<Equal<LegendLayout['items'], readonly LegendItem[]>>,
] = [true, true, true, true];

describe('legend types', () => {
  it('compiles its type assertions', () => {
    expect(typeAssertions.every(Boolean)).toBe(true);
  });

  it('exposes every declared shape in the cycle', () => {
    const shapes: readonly LegendMarkerShape[] = [
      'square',
      'circle',
      'line',
      'triangle',
      'diamond',
    ];

    expect([...LEGEND_MARKER_SHAPES].sort()).toEqual([...shapes].sort());
  });

  it('carries an entry through layout unchanged apart from geometry', () => {
    const [entry] = createLegendEntries([
      { id: 'cpu', name: 'CPU', points: [] },
    ]);
    const item = layoutLegend([entry!]).items[0]!;

    for (const key of Object.keys(entry!) as (keyof LegendEntry)[]) {
      expect(item[key]).toEqual(entry![key]);
    }
  });
});
