// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createResponsiveChart } from './create-responsive-chart.ts';
import { createBarChartSpec } from './chart-spec-factories.ts';

type ObserverInstance = {
  callback: () => void;
  disconnect: ReturnType<typeof vi.fn>;
};

const instances: ObserverInstance[] = [];

function installResizeObserver() {
  const original = (globalThis as Record<string, unknown>).ResizeObserver;

  (globalThis as Record<string, unknown>).ResizeObserver = class {
    observe = vi.fn();
    disconnect = vi.fn();

    constructor(callback: () => void) {
      instances.push({ callback, disconnect: this.disconnect });
    }
  };

  return () => {
    (globalThis as Record<string, unknown>).ResizeObserver = original;
  };
}

function makeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
  };
}

function mount(width: number, height: number) {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  const context = makeContext();

  vi.spyOn(canvas, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  );

  Object.defineProperty(container, 'clientWidth', {
    value: width,
    configurable: true,
  });
  Object.defineProperty(container, 'clientHeight', {
    value: height,
    configurable: true,
  });

  container.append(canvas);
  document.body.append(container);

  return { container, canvas, context };
}

function resize(container: HTMLElement, width: number, height: number) {
  Object.defineProperty(container, 'clientWidth', {
    value: width,
    configurable: true,
  });
  Object.defineProperty(container, 'clientHeight', {
    value: height,
    configurable: true,
  });
}

afterEach(() => {
  instances.length = 0;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('createResponsiveChart', () => {
  it('draws at the container size on creation', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(640, 300);
    const buildSpec = vi.fn((size: { width: number; height: number }) =>
      createBarChartSpec({ ...size, bars: [1, 2, 3] })
    );

    const chart = createResponsiveChart(canvas, buildSpec, { container });

    expect(buildSpec).toHaveBeenCalledWith({ width: 640, height: 300 });
    expect(chart.getSize()).toEqual({ width: 640, height: 300 });

    chart.dispose();
    restore();
  });

  it('defaults to the canvas parent as the container', () => {
    const restore = installResizeObserver();
    const { canvas } = mount(500, 250);

    const chart = createResponsiveChart(canvas, (size) =>
      createBarChartSpec({ ...size, bars: [1] })
    );

    expect(chart.getSize()).toEqual({ width: 500, height: 250 });

    chart.dispose();
    restore();
  });

  it('stretches the canvas so CSS controls its box', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(640, 300);

    const chart = createResponsiveChart(
      canvas,
      (size) => createBarChartSpec({ ...size, bars: [1] }),
      { container }
    );

    expect(canvas.style.width).toBe('100%');
    expect(canvas.style.height).toBe('100%');

    chart.dispose();
    restore();
  });

  it('redraws at the new size when the container resizes', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(400, 200);
    const buildSpec = vi.fn((size: { width: number; height: number }) =>
      createBarChartSpec({ ...size, bars: [1, 2] })
    );

    const chart = createResponsiveChart(canvas, buildSpec, {
      container,
    });

    resize(container, 900, 450);
    instances[0]?.callback();
    chart.redraw();

    expect(buildSpec).toHaveBeenLastCalledWith({ width: 900, height: 450 });
    expect(chart.getSize()).toEqual({ width: 900, height: 450 });

    chart.dispose();
    restore();
  });

  it('rebuilds the spec on resize so data is renormalized, not stretched', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(800, 300);
    const widths: number[] = [];

    const chart = createResponsiveChart(
      canvas,
      (size) => {
        widths.push(size.width);
        return createBarChartSpec({ ...size, bars: [1, 2, 3, 4] });
      },
      { container }
    );

    resize(container, 200, 300);
    chart.redraw();

    expect(widths).toEqual([800, 200]);

    chart.dispose();
    restore();
  });

  it('reports each rendered size through onResize', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(300, 150);
    const onResize = vi.fn();

    const chart = createResponsiveChart(
      canvas,
      (size) => createBarChartSpec({ ...size, bars: [1] }),
      { container, onResize }
    );

    expect(onResize).toHaveBeenCalledWith({ width: 300, height: 150 });

    chart.dispose();
    restore();
  });

  it('applies size options such as a minimum width', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(50, 0);

    const chart = createResponsiveChart(
      canvas,
      (size) => createBarChartSpec({ ...size, bars: [1] }),
      { container, minWidth: 320, fallbackHeight: 180 }
    );

    expect(chart.getSize()).toEqual({ width: 320, height: 180 });

    chart.dispose();
    restore();
  });

  it('applies an aspect ratio to the rendered size', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(600, 999);

    const chart = createResponsiveChart(
      canvas,
      (size) => createBarChartSpec({ ...size, bars: [1] }),
      { container, aspectRatio: 2 }
    );

    expect(chart.getSize()).toEqual({ width: 600, height: 300 });

    chart.dispose();
    restore();
  });

  it('draws a replacement spec at the current size', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(640, 300);
    const chart = createResponsiveChart(
      canvas,
      (size) => createBarChartSpec({ ...size, bars: [1] }),
      { container }
    );

    const nextSpec = vi.fn((size: { width: number; height: number }) =>
      createBarChartSpec({ ...size, bars: [9, 9] })
    );

    chart.setSpec(nextSpec);

    expect(nextSpec).toHaveBeenCalledWith({ width: 640, height: 300 });

    chart.dispose();
    restore();
  });

  it('stops redrawing once disposed', () => {
    const restore = installResizeObserver();
    const { container, canvas } = mount(400, 200);
    const buildSpec = vi.fn((size: { width: number; height: number }) =>
      createBarChartSpec({ ...size, bars: [1] })
    );

    const chart = createResponsiveChart(canvas, buildSpec, { container });
    const callsBefore = buildSpec.mock.calls.length;

    chart.dispose();
    resize(container, 1000, 500);
    chart.redraw();
    chart.setSpec(buildSpec);

    expect(buildSpec.mock.calls.length).toBe(callsBefore);
    expect(instances[0]?.disconnect).toHaveBeenCalled();

    restore();
  });
});
