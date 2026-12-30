// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVisibilityScheduler } from './create-visibility-scheduler.ts';

// ---------------------------------------------------------------------------
// Mock IntersectionObserver
// ---------------------------------------------------------------------------

type IOCallback = (entries: { isIntersecting: boolean }[]) => void;

let ioInstances: { callback: IOCallback; elements: Element[]; dead: boolean }[];

class MockIntersectionObserver {
  private instance: {
    callback: IOCallback;
    elements: Element[];
    dead: boolean;
  };

  constructor(callback: IOCallback) {
    this.instance = { callback, elements: [], dead: false };
    ioInstances.push(this.instance);
  }

  observe(element: Element) {
    this.instance.elements.push(element);
  }

  disconnect() {
    this.instance.elements.length = 0;
    this.instance.dead = true;
  }
}

function triggerIntersection(index: number, isIntersecting: boolean) {
  const instance = ioInstances[index];
  if (!instance || instance.dead) return;
  instance.callback([{ isIntersecting }]);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let rafCallbacks: Map<number, FrameRequestCallback>;
let nextRafId: number;

function flushRaf(now = 0) {
  const cbs = new Map(rafCallbacks);
  rafCallbacks.clear();
  for (const cb of cbs.values()) {
    cb(now);
  }
}

beforeEach(() => {
  ioInstances = [];
  rafCallbacks = new Map();
  nextRafId = 1;

  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafCallbacks.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    rafCallbacks.delete(id);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function createElement(): Element {
  return document.createElement('div');
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('createVisibilityScheduler', () => {
  it('does not fire until started', () => {
    const cb = vi.fn();
    createVisibilityScheduler(createElement(), cb);
    flushRaf(16);
    expect(cb).not.toHaveBeenCalled();
  });

  it('fires the callback on each animation frame after start', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();

    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith(expect.any(Number));

    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('stops firing after stop()', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();
    flushRaf(16);
    scheduler.stop();
    flushRaf(32);

    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('reports isActive correctly', () => {
    const scheduler = createVisibilityScheduler(createElement(), vi.fn());
    expect(scheduler.isActive).toBe(false);

    scheduler.start();
    expect(scheduler.isActive).toBe(true);

    scheduler.stop();
    expect(scheduler.isActive).toBe(false);
  });

  it('pauses when the element goes offscreen', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);

    // Simulate going offscreen.
    triggerIntersection(0, false);
    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(1);

    // Simulate coming back onscreen.
    triggerIntersection(0, true);
    flushRaf(48);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('pauses when the document becomes hidden', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);

    // Simulate document hidden.
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(1);

    // Restore visibility.
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    flushRaf(48);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('does not pause on visibility change when pauseWhenHidden is false', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb, {
      pauseWhenHidden: false,
    });
    scheduler.start();
    flushRaf(16);

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    flushRaf(32);

    // Should still fire because pauseWhenHidden is false.
    expect(cb).toHaveBeenCalledTimes(2);

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });

    scheduler.dispose();
  });

  it('respects fpsCap by skipping frames that arrive too soon', () => {
    const cb = vi.fn();
    // Cap at 30 FPS = ~33ms between frames.
    const scheduler = createVisibilityScheduler(createElement(), cb, {
      fpsCap: 30,
    });
    scheduler.start();

    // First frame always fires.
    flushRaf(0);
    expect(cb).toHaveBeenCalledTimes(1);

    // 10ms later — too soon, should skip.
    flushRaf(10);
    expect(cb).toHaveBeenCalledTimes(1);

    // 34ms later — enough time has passed.
    flushRaf(34);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('start is idempotent while already running', () => {
    const scheduler = createVisibilityScheduler(createElement(), vi.fn());
    scheduler.start();
    scheduler.start(); // Should not double-schedule.
    expect(rafCallbacks.size).toBe(1);
    scheduler.dispose();
  });

  it('works without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);

    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);
    scheduler.dispose();
  });

  // --- Blocker 1: stop() must not destroy pause behaviour ---

  it('restores pause behaviour after stop(); start()', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);

    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);

    // Stop and restart.
    scheduler.stop();
    scheduler.start();

    // IO pause should still work.
    triggerIntersection(0, false);
    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(1);

    // IO resume should still work.
    triggerIntersection(0, true);
    flushRaf(48);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('restores visibility-change pause after stop(); start()', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);

    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);

    scheduler.stop();
    scheduler.start();

    // Document hidden should still pause.
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(1);

    // Restore visibility should resume.
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    flushRaf(48);
    expect(cb).toHaveBeenCalledTimes(2);

    scheduler.dispose();
  });

  it('dispose() makes triggerIntersection a no-op', () => {
    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();
    flushRaf(16);
    expect(cb).toHaveBeenCalledTimes(1);

    scheduler.dispose();

    // Triggering intersection on a disposed observer should be a no-op.
    triggerIntersection(0, false);
    triggerIntersection(0, true);
    flushRaf(32);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  // --- Blocker 2a: Starting offscreen must not produce negative elapsed ---

  it('first elapsed is non-negative when started while offscreen', () => {
    const elapsed: number[] = [];
    const scheduler = createVisibilityScheduler(createElement(), (e) =>
      elapsed.push(e)
    );

    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(100_000) // start()
      .mockReturnValueOnce(100_500) // resume (IO into view)
      .mockReturnValue(100_500);

    // Element is offscreen before start.
    triggerIntersection(0, false);

    scheduler.start();

    // No frame should be scheduled while offscreen.
    flushRaf(100_016);
    expect(elapsed).toHaveLength(0);

    // Scroll into view at perf.now()=100_500.
    triggerIntersection(0, true);
    flushRaf(100_516);
    expect(elapsed).toHaveLength(1);
    expect(elapsed[0]).toBeGreaterThanOrEqual(0);

    scheduler.dispose();
  });

  // --- Blocker: starting with document already hidden must not fire ---

  it('does not fire when constructed with visibilityState already hidden', () => {
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
      configurable: true,
    });

    const cb = vi.fn();
    const scheduler = createVisibilityScheduler(createElement(), cb);
    scheduler.start();

    expect(document.visibilityState).toBe('hidden');
    expect(scheduler.isActive).toBe(false);

    flushRaf(16);
    flushRaf(32);
    expect(cb).not.toHaveBeenCalled();

    // Becoming visible should resume normally.
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(scheduler.isActive).toBe(true);
    flushRaf(48);
    expect(cb).toHaveBeenCalledTimes(1);

    scheduler.dispose();
  });

  // --- Blocker 2: Elapsed time must be monotonic across pause/resume ---

  it('elapsed time is monotonic across IO pause/resume', () => {
    const elapsed: number[] = [];
    const scheduler = createVisibilityScheduler(createElement(), (e) =>
      elapsed.push(e)
    );

    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(100) // start()
      .mockReturnValueOnce(200) // pause (IO offscreen)
      .mockReturnValueOnce(500) // resume (IO back onscreen)
      .mockReturnValue(500); // fallback

    scheduler.start();

    // Frame at t=116 -> elapsed = 116 - 100 - 0 = 16
    flushRaf(116);
    expect(elapsed).toHaveLength(1);
    expect(elapsed[0]).toBe(16);

    // Go offscreen at perf.now()=200, then come back at perf.now()=500
    triggerIntersection(0, false);
    triggerIntersection(0, true);

    // Frame at t=516 -> elapsed = 516 - 100 - 300 = 116
    flushRaf(516);
    expect(elapsed).toHaveLength(2);
    expect(elapsed[1]).toBeGreaterThan(elapsed[0]!);

    scheduler.dispose();
  });

  it('elapsed time is monotonic across visibility pause/resume', () => {
    const elapsed: number[] = [];
    const scheduler = createVisibilityScheduler(createElement(), (e) =>
      elapsed.push(e)
    );

    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(100) // start()
      .mockReturnValueOnce(200) // pause (doc hidden)
      .mockReturnValueOnce(500) // resume (doc visible)
      .mockReturnValue(500); // fallback

    scheduler.start();

    flushRaf(116);
    expect(elapsed).toHaveLength(1);
    expect(elapsed[0]).toBe(16);

    // Go hidden
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));

    // Restore
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));

    flushRaf(516);
    expect(elapsed).toHaveLength(2);
    expect(elapsed[1]).toBeGreaterThan(elapsed[0]!);

    scheduler.dispose();
  });
});
