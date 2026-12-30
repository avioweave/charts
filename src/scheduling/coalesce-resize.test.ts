// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coalesceResize } from './coalesce-resize.ts';

// ---------------------------------------------------------------------------
// Mock ResizeObserver
// ---------------------------------------------------------------------------

type ROCallback = (
  entries: { target: Element; contentRect: DOMRect }[]
) => void;

let roInstances: {
  callback: ROCallback;
  elements: Element[];
}[];

class MockResizeObserver {
  private instance: { callback: ROCallback; elements: Element[] };

  constructor(callback: ROCallback) {
    this.instance = { callback, elements: [] };
    roInstances.push(this.instance);
  }

  observe(element: Element) {
    this.instance.elements.push(element);
  }

  disconnect() {
    this.instance.elements.length = 0;
  }
}

function triggerResize(
  observerIndex: number,
  element: Element,
  width: number,
  height: number
) {
  roInstances[observerIndex]?.callback([
    {
      target: element,
      contentRect: { x: 0, y: 0, width, height } as DOMRect,
    },
  ]);
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  roInstances = [];
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', MockResizeObserver);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('coalesceResize', () => {
  it('debounces multiple resize events into one callback', () => {
    const onResize = vi.fn();
    const handle = coalesceResize(onResize, { debounceMs: 50 });
    const el = document.createElement('div');
    handle.observe(el);

    // Fire three resizes in quick succession.
    triggerResize(0, el, 100, 50);
    triggerResize(0, el, 200, 100);
    triggerResize(0, el, 300, 150);

    // Not called yet — still debouncing.
    expect(onResize).not.toHaveBeenCalled();

    // Advance past the debounce window.
    vi.advanceTimersByTime(50);

    // Called once with the latest size.
    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalledWith(el, 300, 150);

    handle.disconnect();
  });

  it('fires separately for distinct elements', () => {
    const onResize = vi.fn();
    const handle = coalesceResize(onResize, { debounceMs: 50 });
    const el1 = document.createElement('div');
    const el2 = document.createElement('span');
    handle.observe(el1);
    handle.observe(el2);

    triggerResize(0, el1, 100, 50);
    triggerResize(0, el2, 200, 100);

    vi.advanceTimersByTime(50);

    expect(onResize).toHaveBeenCalledTimes(2);
    expect(onResize).toHaveBeenCalledWith(el1, 100, 50);
    expect(onResize).toHaveBeenCalledWith(el2, 200, 100);

    handle.disconnect();
  });

  it('disconnect cancels pending callbacks', () => {
    const onResize = vi.fn();
    const handle = coalesceResize(onResize, { debounceMs: 50 });
    const el = document.createElement('div');
    handle.observe(el);

    triggerResize(0, el, 100, 50);
    handle.disconnect();

    vi.advanceTimersByTime(100);
    expect(onResize).not.toHaveBeenCalled();
  });

  it('uses the default debounce when no option is provided', () => {
    const onResize = vi.fn();
    const handle = coalesceResize(onResize);
    const el = document.createElement('div');
    handle.observe(el);

    triggerResize(0, el, 100, 50);

    // Default is 100ms.
    vi.advanceTimersByTime(99);
    expect(onResize).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onResize).toHaveBeenCalledTimes(1);

    handle.disconnect();
  });

  it('works without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    const onResize = vi.fn();
    const handle = coalesceResize(onResize);
    const el = document.createElement('div');

    // Should not throw.
    handle.observe(el);
    handle.disconnect();

    expect(onResize).not.toHaveBeenCalled();
  });
});
