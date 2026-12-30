import type {
  ChartRegion,
  OverlayLayer,
  OverlayLayerOptions,
} from './composition-types.ts';

/**
 * Paint order for the layers a chart draws by default.
 *
 * Named layers keep canvas, SVG, and DOM renderers agreeing on what sits in
 * front of what. Custom layers land after these unless they set their own `z`.
 */
export const CHART_LAYER_Z = {
  background: 0,
  grid: 10,
  annotation: 20,
  series: 30,
  overlay: 40,
  selection: 50,
  tooltip: 60,
  effects: 70,
} as const;

const CUSTOM_LAYER_Z = 80;

/** Place overlay layers on their region and sort back to front. */
export function composeOverlayLayers(
  overlays: readonly OverlayLayerOptions[] | undefined,
  plot: ChartRegion,
  chart: ChartRegion
): readonly OverlayLayer[] {
  if (overlays === undefined || overlays.length === 0) return [];

  return overlays
    .map((overlay, index) => ({
      name: overlay.name,
      z: overlay.z ?? knownZ(overlay.name) ?? CUSTOM_LAYER_Z + index,
      region: overlay.extent === 'chart' ? chart : plot,
    }))
    .sort((a, b) => a.z - b.z);
}

function knownZ(name: string): number | undefined {
  // `in` would match `toString` and hand back a function as the z index.
  return Object.hasOwn(CHART_LAYER_Z, name)
    ? CHART_LAYER_Z[name as keyof typeof CHART_LAYER_Z]
    : undefined;
}
