import { getDevicePixelRatio } from './device-pixel-ratio.ts';

export type PrepareCanvasOptions = {
  /**
   * When true the canvas CSS size is left to the stylesheet (set to 100%)
   * instead of being pinned to the drawing size in pixels. Use this when the
   * canvas is sized by its container, so a layout change does not fight the
   * inline width and height.
   */
  stretch?: boolean;
};

export function prepareCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  options: PrepareCanvasOptions = {}
) {
  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  const dpr = getDevicePixelRatio();
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));

  if (options.stretch) {
    canvas.style.width = '100%';
    canvas.style.height = '100%';
  } else {
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}
