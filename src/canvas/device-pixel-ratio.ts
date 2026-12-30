/** Device pixel ratio, defaulting to 1 outside a browser. */
export function getDevicePixelRatio(): number {
  const ratio = (globalThis as { devicePixelRatio?: number }).devicePixelRatio;

  return typeof ratio === 'number' && ratio > 0 ? ratio : 1;
}
