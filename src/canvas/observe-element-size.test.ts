// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureElement, observeElementSize } from './observe-element-size.ts';

type ObserverInstance = {
  callback: () => void;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

const instances: ObserverInstance[] = [];

function installResizeObserver() {
  const original = (globalThis as Record<string, unknown>).ResizeObserver;

  (globalThis as Record<string, unknown>).ResizeObserver = class {
    constructor(callback: () => void) {
      instances.push({
        callback,
        observe: vi.fn(),
        disconnect: vi.fn(),
      });
      const instance = instances.at(-1)!;
      this.observe = instance.observe;
      this.disconnect = instance.disconnect;
    }

    observe: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  };

  return () => {
    (globalThis as Record<string, unknown>).ResizeObserver = original;
  };
}

function makeElement(width: number, height: number) {
  const element = document.createElement('div');

  Object.defineProperty(element, 'clientWidth', {
    value: width,
    configurable: true,
  });
  Object.defineProperty(element, 'clientHeight', {
    value: height,
    configurable: true,
  });

  return element;
}

function resize(element: HTMLElement, width: number, height: number) {
  Object.defineProperty(element, 'clientWidth', {
    value: width,
    configurable: true,
  });
  Object.defineProperty(element, 'clientHeight', {
    value: height,
    configurable: true,
  });
}

afterEach(() => {
  instances.length = 0;
  vi.restoreAllMocks();
});

describe('measureElement', () => {
  it('floors fractional sizes', () => {
    expect(measureElement(makeElement(300.7, 150.9))).toEqual({
      width: 300,
      height: 150,
    });
  });

  it('never reports a negative size', () => {
    expect(measureElement(makeElement(-10, -5))).toEqual({
      width: 0,
      height: 0,
    });
  });

  it('treats a missing size as zero', () => {
    expect(measureElement({} as Element)).toEqual({ width: 0, height: 0 });
  });
});

describe('observeElementSize', () => {
  it('emits the current size immediately', () => {
    const restore = installResizeObserver();
    const onResize = vi.fn();

    const dispose = observeElementSize(makeElement(640, 480), onResize);

    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalledWith({ width: 640, height: 480 });

    dispose();
    restore();
  });

  it('observes the element it was given', () => {
    const restore = installResizeObserver();
    const element = makeElement(100, 100);

    const dispose = observeElementSize(element, vi.fn());

    expect(instances[0]?.observe).toHaveBeenCalledWith(element);

    dispose();
    restore();
  });

  it('emits again when the size changes', () => {
    const restore = installResizeObserver();
    const element = makeElement(200, 100);
    const onResize = vi.fn();

    const dispose = observeElementSize(element, onResize, {
      coalesce: false,
    });

    resize(element, 400, 100);
    instances[0]?.callback();

    expect(onResize).toHaveBeenCalledTimes(2);
    expect(onResize).toHaveBeenLastCalledWith({ width: 400, height: 100 });

    dispose();
    restore();
  });

  it('suppresses repeated identical sizes', () => {
    const restore = installResizeObserver();
    const element = makeElement(200, 100);
    const onResize = vi.fn();

    const dispose = observeElementSize(element, onResize, {
      coalesce: false,
    });

    instances[0]?.callback();
    instances[0]?.callback();

    expect(onResize).toHaveBeenCalledTimes(1);

    dispose();
    restore();
  });

  it('coalesces a burst of resizes into one frame', async () => {
    const restore = installResizeObserver();
    const element = makeElement(200, 100);
    const onResize = vi.fn();

    const dispose = observeElementSize(element, onResize);

    resize(element, 300, 100);
    instances[0]?.callback();
    resize(element, 400, 100);
    instances[0]?.callback();
    resize(element, 500, 100);
    instances[0]?.callback();

    expect(onResize).toHaveBeenCalledTimes(1);

    await new Promise((resolve) => setTimeout(resolve, 32));

    expect(onResize).toHaveBeenCalledTimes(2);
    expect(onResize).toHaveBeenLastCalledWith({ width: 500, height: 100 });

    dispose();
    restore();
  });

  it('stops emitting after disposal', async () => {
    const restore = installResizeObserver();
    const element = makeElement(200, 100);
    const onResize = vi.fn();

    const dispose = observeElementSize(element, onResize);

    dispose();
    resize(element, 900, 100);
    instances[0]?.callback();

    await new Promise((resolve) => setTimeout(resolve, 32));

    expect(onResize).toHaveBeenCalledTimes(1);
    expect(instances[0]?.disconnect).toHaveBeenCalled();

    restore();
  });

  it('disconnects only once for repeated disposal', () => {
    const restore = installResizeObserver();

    const dispose = observeElementSize(makeElement(10, 10), vi.fn());

    dispose();
    dispose();

    expect(instances[0]?.disconnect).toHaveBeenCalledTimes(1);

    restore();
  });

  it('still reports an initial size without ResizeObserver', () => {
    const original = (globalThis as Record<string, unknown>).ResizeObserver;
    delete (globalThis as Record<string, unknown>).ResizeObserver;

    const onResize = vi.fn();
    const dispose = observeElementSize(makeElement(320, 200), onResize);

    expect(onResize).toHaveBeenCalledWith({ width: 320, height: 200 });
    expect(() => dispose()).not.toThrow();

    (globalThis as Record<string, unknown>).ResizeObserver = original;
  });
});
