import type { LegendMarkerShape } from './legend-types.ts';

/**
 * SVG/canvas path for a legend marker inside the box at (x, y, size, size).
 *
 * Geometry only — stroke, fill, and the hollow treatment for hidden series are
 * the renderer's call. `line` returns a thin horizontal bar so line charts can
 * show a stroke sample rather than a block.
 */
export function legendMarkerPath(
  shape: LegendMarkerShape,
  x: number,
  y: number,
  size: number
): string {
  const half = size / 2;
  const cx = x + half;
  const cy = y + half;

  if (shape === 'circle') {
    // Two arcs, so the path closes without depending on an <ellipse> element.
    return [
      `M${x},${cy}`,
      `A${half},${half} 0 1 0 ${x + size},${cy}`,
      `A${half},${half} 0 1 0 ${x},${cy}`,
      'Z',
    ].join(' ');
  }

  if (shape === 'triangle') {
    return `M${cx},${y} L${x + size},${y + size} L${x},${y + size} Z`;
  }

  if (shape === 'diamond') {
    return `M${cx},${y} L${x + size},${cy} L${cx},${y + size} L${x},${cy} Z`;
  }

  if (shape === 'line') {
    const thickness = Math.max(1, size / 4);
    const top = cy - thickness / 2;

    return `M${x},${top} L${x + size},${top} L${x + size},${top + thickness} L${x},${top + thickness} Z`;
  }

  return `M${x},${y} L${x + size},${y} L${x + size},${y + size} L${x},${y + size} Z`;
}
