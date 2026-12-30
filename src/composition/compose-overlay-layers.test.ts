import { describe, expect, it } from 'vitest';
import {
  CHART_LAYER_Z,
  composeOverlayLayers,
} from './compose-overlay-layers.ts';

const plot = { x: 10, y: 10, width: 100, height: 50 };
const chart = { x: 0, y: 0, width: 200, height: 100 };

describe('composeOverlayLayers', () => {
  it('returns nothing when no layers are declared', () => {
    expect(composeOverlayLayers(undefined, plot, chart)).toEqual([]);
    expect(composeOverlayLayers([], plot, chart)).toEqual([]);
  });

  it('defaults a layer to the plot region', () => {
    const [layer] = composeOverlayLayers([{ name: 'tooltip' }], plot, chart);

    expect(layer?.region).toEqual(plot);
  });

  it('gives chart-extent layers the full chart rectangle', () => {
    const [layer] = composeOverlayLayers(
      [{ name: 'watermark', extent: 'chart' }],
      plot,
      chart
    );

    expect(layer?.region).toEqual(chart);
  });

  it('uses the known z for built-in layer names', () => {
    const layers = composeOverlayLayers(
      [{ name: 'tooltip' }, { name: 'grid' }, { name: 'selection' }],
      plot,
      chart
    );

    expect(layers.map((layer) => layer.name)).toEqual([
      'grid',
      'selection',
      'tooltip',
    ]);
    expect(layers.map((layer) => layer.z)).toEqual([
      CHART_LAYER_Z.grid,
      CHART_LAYER_Z.selection,
      CHART_LAYER_Z.tooltip,
    ]);
  });

  it('places unknown layers in front of the built-ins, in order', () => {
    const layers = composeOverlayLayers(
      [{ name: 'sparks' }, { name: 'confetti' }, { name: 'grid' }],
      plot,
      chart
    );

    expect(layers.map((layer) => layer.name)).toEqual([
      'grid',
      'sparks',
      'confetti',
    ]);
  });

  it('honours an explicit z over the name lookup', () => {
    const layers = composeOverlayLayers(
      [{ name: 'tooltip', z: 1 }, { name: 'grid' }],
      plot,
      chart
    );

    expect(layers.map((layer) => layer.name)).toEqual(['tooltip', 'grid']);
  });

  it('does not treat inherited object keys as known layers', () => {
    const [layer] = composeOverlayLayers([{ name: 'toString' }], plot, chart);

    expect(layer?.z).toBe(80);
  });
});
