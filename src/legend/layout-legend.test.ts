import { describe, expect, it } from 'vitest';
import type { LegendEntry } from './legend-types.ts';
import {
  DEFAULT_LEGEND_GAP,
  DEFAULT_LEGEND_ROW_HEIGHT,
  DEFAULT_LEGEND_SWATCH_GAP,
  DEFAULT_LEGEND_SWATCH_SIZE,
  layoutLegend,
} from './layout-legend.ts';

/** One unit per character; entry width is then chrome + label length. */
const measure = (text: string) => [...text].length;
const CHROME = DEFAULT_LEGEND_SWATCH_SIZE + DEFAULT_LEGEND_SWATCH_GAP;

function entry(id: string, label = id): LegendEntry {
  return {
    id: `legend:${id}`,
    seriesId: id,
    label,
    color: '#000000',
    marker: 'square',
    markerFill: 'solid',
    decoration: 'none',
    state: { hidden: false, hovered: false, focused: false, selected: false },
    interaction: {
      entryId: `legend:${id}`,
      seriesId: id,
      action: 'toggle',
      pressed: true,
    },
  };
}

describe('layoutLegend', () => {
  it('returns an empty layout for no entries', () => {
    expect(layoutLegend([])).toEqual({
      items: [],
      width: 0,
      height: 0,
      trackCount: 0,
      overflowCount: 0,
      direction: 'ltr',
    });
  });

  it('preserves entry order and identity', () => {
    const layout = layoutLegend([entry('a'), entry('b'), entry('c')], {
      measure,
    });

    expect(layout.items.map((item) => item.seriesId)).toEqual(['a', 'b', 'c']);
  });

  it('is deterministic across repeated calls', () => {
    const entries = [entry('alpha'), entry('beta'), entry('gamma')];
    const options = { measure, availableWidth: 60 };

    expect(layoutLegend(entries, options)).toEqual(
      layoutLegend(entries, options)
    );
  });

  describe('horizontal', () => {
    it('lays entries out left to right with a gap', () => {
      const layout = layoutLegend([entry('ab'), entry('cd')], { measure });

      expect(layout.items[0]!.x).toBe(0);
      expect(layout.items[1]!.x).toBe(CHROME + 2 + DEFAULT_LEGEND_GAP);
      expect(layout.trackCount).toBe(1);
    });

    it('keeps one row when nothing is wrapped', () => {
      const layout = layoutLegend([entry('a'), entry('b')], { measure });

      expect(layout.height).toBe(DEFAULT_LEGEND_ROW_HEIGHT);
      expect(layout.items.every((item) => item.y === 0)).toBe(true);
    });

    it('wraps to a second row when the width budget runs out', () => {
      const layout = layoutLegend([entry('ab'), entry('cd'), entry('ef')], {
        measure,
        availableWidth: 50,
        overflow: 'clip',
      });

      expect(layout.trackCount).toBe(2);
      expect(layout.items.map((item) => item.track)).toEqual([0, 0, 1]);
      expect(layout.items[2]!.y).toBeGreaterThan(layout.items[0]!.y);
    });

    it('never wraps without a width budget', () => {
      const layout = layoutLegend(
        Array.from({ length: 20 }, (_, index) => entry(`s${index}`)),
        { measure }
      );

      expect(layout.trackCount).toBe(1);
    });

    it('starts a row even when one entry alone exceeds the budget', () => {
      const layout = layoutLegend([entry('a'), entry('bbbbbbbbbb')], {
        measure,
        availableWidth: 20,
        overflow: 'clip',
      });

      expect(layout.items).toHaveLength(2);
      expect(layout.items[1]!.track).toBe(1);
    });
  });

  describe('vertical', () => {
    it('stacks entries downward', () => {
      const layout = layoutLegend([entry('a'), entry('b')], {
        measure,
        orientation: 'vertical',
      });

      expect(layout.items[0]!.y).toBe(0);
      expect(layout.items[1]!.y).toBe(
        DEFAULT_LEGEND_ROW_HEIGHT + DEFAULT_LEGEND_GAP
      );
      expect(layout.items.every((item) => item.x === 0)).toBe(true);
    });

    it('wraps into a second column when the height budget runs out', () => {
      const layout = layoutLegend([entry('a'), entry('b'), entry('c')], {
        measure,
        orientation: 'vertical',
        availableHeight: 2 * DEFAULT_LEGEND_ROW_HEIGHT + DEFAULT_LEGEND_GAP,
      });

      expect(layout.trackCount).toBe(2);
      expect(layout.items.map((item) => item.track)).toEqual([0, 0, 1]);
      expect(layout.items[2]!.x).toBeGreaterThan(0);
    });

    it('gives every entry in a column the same width', () => {
      const layout = layoutLegend([entry('a'), entry('bbbb')], {
        measure,
        orientation: 'vertical',
      });

      expect(layout.items[0]!.width).toBe(layout.items[1]!.width);
      expect(layout.items[0]!.width).toBe(CHROME + 4);
    });
  });

  describe('alignment', () => {
    it('left-aligns by default', () => {
      const layout = layoutLegend([entry('a')], {
        measure,
        availableWidth: 100,
      });

      expect(layout.items[0]!.x).toBe(0);
    });

    it('centers a row within the available width', () => {
      const layout = layoutLegend([entry('a')], {
        measure,
        availableWidth: 100,
        align: 'center',
      });

      expect(layout.items[0]!.x).toBe((100 - (CHROME + 1)) / 2);
    });

    it('end-aligns a row against the right edge', () => {
      const layout = layoutLegend([entry('a')], {
        measure,
        availableWidth: 100,
        align: 'end',
      });

      expect(layout.items[0]!.x).toBe(100 - (CHROME + 1));
    });

    it('centers a column within the available height', () => {
      const layout = layoutLegend([entry('a')], {
        measure,
        orientation: 'vertical',
        availableHeight: 100,
        align: 'center',
      });

      expect(layout.items[0]!.y).toBe((100 - DEFAULT_LEGEND_ROW_HEIGHT) / 2);
    });

    it('ignores alignment when content overflows the budget', () => {
      const layout = layoutLegend([entry('a')], {
        measure,
        availableWidth: 2,
        align: 'center',
        overflow: 'clip',
      });

      expect(layout.items[0]!.x).toBe(0);
    });
  });

  describe('marker and label placement', () => {
    it('puts the swatch on the leading edge and the label after it', () => {
      const layout = layoutLegend([entry('ab')], { measure });
      const item = layout.items[0]!;

      expect(item.markerX).toBe(0);
      expect(item.markerSize).toBe(DEFAULT_LEGEND_SWATCH_SIZE);
      expect(item.labelX).toBe(CHROME);
    });

    it('centers the swatch vertically in its row', () => {
      const layout = layoutLegend([entry('a')], { measure });
      const item = layout.items[0]!;

      expect(item.markerY).toBe(
        (DEFAULT_LEGEND_ROW_HEIGHT - DEFAULT_LEGEND_SWATCH_SIZE) / 2
      );
    });

    it('grows a row to fit a wrapped label', () => {
      const layout = layoutLegend([entry('a', 'one two three four')], {
        measure,
        availableWidth: CHROME + 7,
        overflow: 'wrap',
        lineHeight: 14,
      });
      const item = layout.items[0]!;

      expect(item.lines.length).toBeGreaterThan(1);
      expect(item.height).toBe(item.lines.length * 14);
    });
  });

  describe('rtl', () => {
    it('mirrors x so the first entry sits at the right edge', () => {
      const layout = layoutLegend([entry('ab'), entry('cd')], {
        measure,
        direction: 'rtl',
        availableWidth: 100,
      });

      expect(layout.direction).toBe('rtl');
      expect(layout.items[0]!.x).toBeGreaterThan(layout.items[1]!.x);
      expect(layout.items[0]!.x + layout.items[0]!.width).toBe(100);
    });

    it('reports the same width as ltr for identical input', () => {
      const options = { measure, availableWidth: 100 } as const;
      const ltr = layoutLegend([entry('ab'), entry('cd')], {
        ...options,
        direction: 'ltr',
      });
      const rtl = layoutLegend([entry('ab'), entry('cd')], {
        ...options,
        direction: 'rtl',
      });

      expect(rtl.width).toBe(ltr.width);
      expect(rtl.height).toBe(ltr.height);
    });

    it('reports the same width as ltr when availableWidth is unset', () => {
      const ltr = layoutLegend([entry('ab'), entry('cd')], {
        measure,
        direction: 'ltr',
      });
      const rtl = layoutLegend([entry('ab'), entry('cd')], {
        measure,
        direction: 'rtl',
      });

      expect(rtl.width).toBe(ltr.width);
    });

    it('puts the swatch on the right of its own box', () => {
      const layout = layoutLegend([entry('ab')], {
        measure,
        direction: 'rtl',
        availableWidth: 100,
      });
      const item = layout.items[0]!;

      expect(item.markerX).toBe(
        item.x + item.width - DEFAULT_LEGEND_SWATCH_SIZE
      );
      expect(item.labelX).toBeLessThan(item.markerX);
    });

    it('keeps every item inside the box', () => {
      const layout = layoutLegend([entry('ab'), entry('cd'), entry('ef')], {
        measure,
        direction: 'rtl',
        availableWidth: 100,
      });

      for (const item of layout.items) {
        expect(item.x).toBeGreaterThanOrEqual(0);
        expect(item.x + item.width).toBeLessThanOrEqual(100);
      }
    });

    it('truncates the same characters as ltr, only placed differently', () => {
      const options = {
        measure,
        availableWidth: CHROME + 5,
        overflow: 'ellipsis-end' as const,
      };
      const ltr = layoutLegend([entry('a', 'Temperature')], options);
      const rtl = layoutLegend([entry('a', 'Temperature')], {
        ...options,
        direction: 'rtl' as const,
      });

      expect(rtl.items[0]!.lines).toEqual(ltr.items[0]!.lines);
      expect(rtl.items[0]!.labelX).not.toBe(ltr.items[0]!.labelX);
    });
  });

  describe('overflow modes', () => {
    it('truncates a label wider than the column and flags it', () => {
      const layout = layoutLegend([entry('a', 'Temperature')], {
        measure,
        availableWidth: CHROME + 4,
        overflow: 'ellipsis-end',
      });

      expect(layout.items[0]!.truncated).toBe(true);
      expect(layout.items[0]!.lines[0]).toBe('Tem…');
    });

    it('does not flag a wrapped label as truncated', () => {
      const layout = layoutLegend([entry('a', 'one two')], {
        measure,
        availableWidth: CHROME + 3,
        overflow: 'wrap',
      });

      expect(layout.items[0]!.truncated).toBe(false);
      expect(layout.items[0]!.lines).toEqual(['one', 'two']);
    });

    it('respects maxEntryWidth even with room to spare', () => {
      const layout = layoutLegend([entry('a', 'Temperature')], {
        measure,
        availableWidth: 500,
        maxEntryWidth: CHROME + 4,
        overflow: 'ellipsis-end',
      });

      expect(layout.items[0]!.width).toBeLessThanOrEqual(CHROME + 4);
      expect(layout.items[0]!.truncated).toBe(true);
    });
  });

  describe('entry cap', () => {
    it('drops entries past maxEntries and counts them', () => {
      const layout = layoutLegend([entry('a'), entry('b'), entry('c')], {
        measure,
        maxEntries: 2,
      });

      expect(layout.items).toHaveLength(2);
      expect(layout.overflowCount).toBe(1);
    });

    it('reports every entry as overflow for a cap of zero', () => {
      const layout = layoutLegend([entry('a')], { measure, maxEntries: 0 });

      expect(layout.items).toEqual([]);
      expect(layout.overflowCount).toBe(1);
    });

    it('counts nothing as overflow without a cap', () => {
      expect(layoutLegend([entry('a')], { measure }).overflowCount).toBe(0);
    });
  });

  describe('state passthrough', () => {
    it('carries state, interaction, and decoration onto the item', () => {
      const hidden: LegendEntry = {
        ...entry('a'),
        markerFill: 'hollow',
        decoration: 'strikethrough',
        state: {
          hidden: true,
          hovered: false,
          focused: true,
          selected: true,
        },
      };
      const item = layoutLegend([hidden], { measure }).items[0]!;

      expect(item.state.hidden).toBe(true);
      expect(item.state.focused).toBe(true);
      expect(item.markerFill).toBe('hollow');
      expect(item.decoration).toBe('strikethrough');
      expect(item.interaction.seriesId).toBe('a');
    });
  });

  describe('tiny containers', () => {
    it('keeps the swatch and drops the label when only the swatch fits', () => {
      const layout = layoutLegend([entry('a', 'Temperature')], {
        measure,
        availableWidth: 1,
        overflow: 'ellipsis-end',
      });
      const item = layout.items[0]!;

      // The entry is never dropped; the caller learns the label is gone.
      expect(layout.items).toHaveLength(1);
      expect(item.lines).toEqual(['']);
      expect(item.truncated).toBe(true);
      expect(item.markerSize).toBe(DEFAULT_LEGEND_SWATCH_SIZE);
    });

    it('gives every entry its own row when the width is zero', () => {
      const layout = layoutLegend([entry('a'), entry('b')], {
        measure,
        availableWidth: 0,
        overflow: 'clip',
      });

      expect(layout.trackCount).toBe(2);
    });

    it('handles a zero-height budget for a vertical legend', () => {
      const layout = layoutLegend([entry('a'), entry('b')], {
        measure,
        orientation: 'vertical',
        availableHeight: 0,
      });

      expect(layout.trackCount).toBe(2);
    });
  });

  describe('long and duplicate labels', () => {
    it('handles a very long label without wrapping the legend box', () => {
      const layout = layoutLegend([entry('a', 'x'.repeat(500))], {
        measure,
        availableWidth: CHROME + 10,
        overflow: 'ellipsis-end',
      });

      expect(layout.trackCount).toBe(1);
      expect(layout.items[0]!.width).toBeLessThanOrEqual(CHROME + 10);
    });

    it('keeps duplicate labels at distinct positions', () => {
      const layout = layoutLegend([entry('a', 'Load'), entry('b', 'Load')], {
        measure,
      });

      expect(layout.items[0]!.x).not.toBe(layout.items[1]!.x);
      expect(layout.items[0]!.id).not.toBe(layout.items[1]!.id);
    });
  });

  describe('mixed marker types', () => {
    it('lays out entries with different markers identically', () => {
      const square = entry('a');
      const circle = { ...entry('b'), marker: 'circle' as const };
      const line = { ...entry('c'), marker: 'line' as const };
      const layout = layoutLegend([square, circle, line], { measure });

      expect(layout.items.map((item) => item.marker)).toEqual([
        'square',
        'circle',
        'line',
      ]);
      expect(new Set(layout.items.map((item) => item.markerSize)).size).toBe(1);
    });
  });
});
