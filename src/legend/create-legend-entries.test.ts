import { describe, expect, it } from 'vitest';
import type { ChartSeries } from '../series/chart-series-types.ts';
import { CHART_SERIES_PALETTE } from '../series/chart-series-colors.ts';
import {
  createLegendEntries,
  pickMarkerShape,
} from './create-legend-entries.ts';

function series(
  id: string,
  extra: Partial<ChartSeries<unknown>> = {}
): ChartSeries<unknown> {
  return { id, points: [], ...extra };
}

describe('createLegendEntries', () => {
  it('returns nothing for no series', () => {
    expect(createLegendEntries([])).toEqual([]);
  });

  it('builds an entry from an id alone, with no explicit color', () => {
    const [entry] = createLegendEntries([series('cpu')]);

    expect(entry!.id).toBe('legend:cpu');
    expect(entry!.seriesId).toBe('cpu');
    expect(entry!.label).toBe('cpu');
    expect(entry!.color).toBe(CHART_SERIES_PALETTE[0]);
    expect(entry!.marker).toBe('square');
  });

  it('prefers name over id for the label', () => {
    const [entry] = createLegendEntries([series('cpu', { name: 'CPU load' })]);

    expect(entry!.label).toBe('CPU load');
  });

  it('cycles palette colors across series', () => {
    const entries = createLegendEntries([
      series('a'),
      series('b'),
      series('c'),
    ]);

    expect(entries.map((entry) => entry.color)).toEqual([
      CHART_SERIES_PALETTE[0],
      CHART_SERIES_PALETTE[1],
      CHART_SERIES_PALETTE[2],
    ]);
  });

  it('honors an explicit style color over the palette', () => {
    const [entry] = createLegendEntries([
      series('a', { style: { color: '#ff0000' } }),
    ]);

    expect(entry!.color).toBe('#ff0000');
  });

  it('lets an override win over the style color', () => {
    const [entry] = createLegendEntries(
      [series('a', { style: { color: '#ff0000' } })],
      { overrides: { a: { color: '#00ff00', label: 'Renamed' } } }
    );

    expect(entry!.color).toBe('#00ff00');
    expect(entry!.label).toBe('Renamed');
  });

  it('accepts a themed palette', () => {
    const entries = createLegendEntries([series('a'), series('b')], {
      palette: ['#111111', '#222222'],
    });

    expect(entries.map((entry) => entry.color)).toEqual(['#111111', '#222222']);
  });

  it('falls back to the built-in palette when given an empty one', () => {
    const [entry] = createLegendEntries([series('a')], { palette: [] });

    expect(entry!.color).toBe(CHART_SERIES_PALETTE[0]);
  });

  it('drops duplicate series ids, first wins', () => {
    const entries = createLegendEntries([
      series('a', { name: 'First' }),
      series('a', { name: 'Second' }),
    ]);

    expect(entries).toHaveLength(1);
    expect(entries[0]!.label).toBe('First');
  });

  it('keeps distinct ids with duplicate display names apart', () => {
    const entries = createLegendEntries([
      series('a', { name: 'Load' }),
      series('b', { name: 'Load' }),
    ]);

    expect(entries.map((entry) => entry.label)).toEqual(['Load', 'Load']);
    expect(entries.map((entry) => entry.id)).toEqual(['legend:a', 'legend:b']);
  });

  it('marks a hidden series without relying on color', () => {
    const [entry] = createLegendEntries([series('a', { visible: false })]);

    expect(entry!.state.hidden).toBe(true);
    expect(entry!.markerFill).toBe('hollow');
    expect(entry!.decoration).toBe('strikethrough');
  });

  it('treats omitted visible as visible', () => {
    const [entry] = createLegendEntries([series('a')]);

    expect(entry!.state.hidden).toBe(false);
    expect(entry!.markerFill).toBe('solid');
    expect(entry!.decoration).toBe('none');
  });

  it('reports hovered, focused, and selected independently', () => {
    const entries = createLegendEntries(
      [series('a'), series('b'), series('c')],
      {
        hoveredSeriesId: 'a',
        focusedSeriesId: 'b',
        selectedSeriesIds: ['c'],
      }
    );

    expect(entries[0]!.state).toMatchObject({ hovered: true, focused: false });
    expect(entries[1]!.state).toMatchObject({ hovered: false, focused: true });
    expect(entries[2]!.state).toMatchObject({ selected: true });
  });

  it('reports toggle pressed from visibility', () => {
    const entries = createLegendEntries([
      series('a'),
      series('b', { visible: false }),
    ]);

    expect(entries[0]!.interaction).toEqual({
      entryId: 'legend:a',
      seriesId: 'a',
      action: 'toggle',
      pressed: true,
    });
    expect(entries[1]!.interaction.pressed).toBe(false);
  });

  it('reports select pressed from selection', () => {
    const entries = createLegendEntries([series('a'), series('b')], {
      action: 'select',
      selectedSeriesIds: ['b'],
    });

    expect(entries[0]!.interaction.pressed).toBe(false);
    expect(entries[1]!.interaction.pressed).toBe(true);
  });

  it('carries override metadata and omits it otherwise', () => {
    const [withMeta, without] = createLegendEntries(
      [series('a'), series('b')],
      { overrides: { a: { metadata: { unit: 'ms' } } } }
    );

    expect(withMeta!.metadata).toEqual({ unit: 'ms' });
    expect('metadata' in without!).toBe(false);
  });
});

describe('pickMarkerShape', () => {
  it('keeps one shape while the palette has not wrapped', () => {
    const shapes = Array.from({ length: 8 }, (_, index) =>
      pickMarkerShape(index, 8)
    );

    expect(new Set(shapes).size).toBe(1);
    expect(shapes[0]).toBe('square');
  });

  it('changes shape once colors repeat, so twins stay distinguishable', () => {
    expect(pickMarkerShape(0, 8)).toBe('square');
    expect(pickMarkerShape(8, 8)).toBe('circle');
    expect(pickMarkerShape(16, 8)).toBe('triangle');
  });

  it('cycles shapes rather than running out', () => {
    expect(pickMarkerShape(40, 8)).toBe('square');
  });

  it('falls back to per-index shapes for an empty palette', () => {
    expect(pickMarkerShape(0, 0)).toBe('square');
    expect(pickMarkerShape(1, 0)).toBe('circle');
  });
});

describe('marker shape and color together', () => {
  it('gives a color twin a different shape', () => {
    const entries = createLegendEntries(
      Array.from({ length: 9 }, (_, index) => series(`s${index}`))
    );

    expect(entries[8]!.color).toBe(entries[0]!.color);
    expect(entries[8]!.marker).not.toBe(entries[0]!.marker);
  });
});
