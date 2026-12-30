export type PieRing = {
  innerRadius: number;
  outerRadius: number;
};

export type PieRingOptions = {
  /** Outer radius of the last layer. */
  radius: number;
  /** Hollow center of the first layer. Fraction of `radius`, 0 fills it. */
  innerRadiusRatio?: number;
  /** Blank pixels between layers. */
  gap?: number;
};

/**
 * Concentric bands, innermost first. Layers share the leftover radius evenly
 * so adding a breakout layer never starves the ones already drawn.
 */
export function resolvePieRings(
  layerCount: number,
  options: PieRingOptions
): PieRing[] {
  const count = Math.max(0, Math.floor(layerCount));
  if (count === 0) {
    return [];
  }

  const radius = Math.max(0, options.radius);
  const innerRadius = Math.min(
    radius,
    Math.max(0, options.innerRadiusRatio ?? 0) * radius
  );
  const gap = Math.max(0, options.gap ?? 0);
  const usable = Math.max(0, radius - innerRadius - gap * (count - 1));
  const thickness = usable / count;

  const rings: PieRing[] = [];
  let cursor = innerRadius;
  for (let index = 0; index < count; index += 1) {
    rings.push({ innerRadius: cursor, outerRadius: cursor + thickness });
    cursor += thickness + gap;
  }
  return rings;
}

/** Mid-band point at the slice's mid-angle, where a label reads best. */
export function getPieSliceLabelPoint(
  slice: { midAngle: number },
  ring: PieRing,
  center: { x: number; y: number }
) {
  const radius = (ring.innerRadius + ring.outerRadius) / 2;
  return {
    x: center.x + Math.cos(slice.midAngle) * radius,
    y: center.y + Math.sin(slice.midAngle) * radius,
  };
}
