import { describe, expect, it } from 'vitest';

import {
  createAnimationScheduler,
  type FrameHost,
} from './create-animation-scheduler.ts';

/** A frame callback that does nothing but keep the loop alive. */
const noop = (): void => undefined;

type FakeHost = FrameHost & {
  /** Run the pending frame, if any. */
  flush: (now: number) => boolean;
  cancelled: number[];
  requested: number;
};

const createFakeHost = (): FakeHost => {
  let pending: ((now: number) => void) | undefined;
  let nextHandle = 1;
  const cancelled: number[] = [];
  let requested = 0;

  return {
    get requested() {
      return requested;
    },
    cancelled,
    requestFrame: (callback) => {
      pending = callback;
      requested += 1;
      return nextHandle++;
    },
    cancelFrame: (handle) => {
      cancelled.push(handle);
      pending = undefined;
    },
    flush: (now) => {
      const callback = pending;
      if (callback === undefined) return false;

      pending = undefined;
      callback(now);
      return true;
    },
  };
};

describe('createAnimationScheduler', () => {
  it('runs frames until the callback returns false', () => {
    const host = createFakeHost();
    const seen: number[] = [];

    const scheduler = createAnimationScheduler({
      host,
      onFrame: (now) => {
        seen.push(now);
        return seen.length < 3;
      },
    });

    scheduler.start();
    expect(host.flush(16)).toBe(true);
    expect(host.flush(32)).toBe(true);
    expect(host.flush(48)).toBe(true);

    expect(seen).toEqual([16, 32, 48]);
    expect(scheduler.isRunning()).toBe(false);
    expect(host.flush(64)).toBe(false);
  });

  it('keeps looping when the callback returns undefined', () => {
    const host = createFakeHost();
    let frames = 0;

    const scheduler = createAnimationScheduler({
      host,
      onFrame: () => {
        frames += 1;
      },
    });

    scheduler.start();
    host.flush(1);
    host.flush(2);

    expect(frames).toBe(2);
    expect(scheduler.isRunning()).toBe(true);
  });

  it('does not stack loops when started twice', () => {
    const host = createFakeHost();

    const scheduler = createAnimationScheduler({ host, onFrame: noop });

    scheduler.start();
    scheduler.start();

    expect(host.requested).toBe(1);
  });

  it('cancels the pending frame on stop', () => {
    const host = createFakeHost();

    const scheduler = createAnimationScheduler({ host, onFrame: noop });

    scheduler.start();
    scheduler.stop();

    expect(host.cancelled).toEqual([1]);
    expect(scheduler.isRunning()).toBe(false);
    expect(host.flush(10)).toBe(false);
  });

  it('tolerates stop without start', () => {
    const host = createFakeHost();
    const scheduler = createAnimationScheduler({ host, onFrame: noop });

    expect(() => {
      scheduler.stop();
      scheduler.stop();
    }).not.toThrow();
    expect(host.cancelled).toEqual([]);
  });

  it('lets onFrame stop the loop from inside a frame', () => {
    const host = createFakeHost();
    let frames = 0;

    const scheduler: { current?: ReturnType<typeof createAnimationScheduler> } =
      {};

    scheduler.current = createAnimationScheduler({
      host,
      onFrame: () => {
        frames += 1;
        scheduler.current?.stop();
      },
    });

    scheduler.current.start();
    host.flush(5);

    expect(frames).toBe(1);
    expect(scheduler.current.isRunning()).toBe(false);
    expect(host.flush(6)).toBe(false);
  });

  it('cannot be restarted after dispose', () => {
    const host = createFakeHost();
    let frames = 0;

    const scheduler = createAnimationScheduler({
      host,
      onFrame: () => {
        frames += 1;
      },
    });

    scheduler.start();
    scheduler.dispose();
    scheduler.start();

    expect(scheduler.isRunning()).toBe(false);
    expect(host.flush(1)).toBe(false);
    expect(frames).toBe(0);
  });

  it('ignores a frame that lands after dispose', () => {
    const host = createFakeHost();
    let frames = 0;

    const scheduler = createAnimationScheduler({
      host,
      onFrame: () => {
        frames += 1;
      },
    });

    scheduler.start();
    const pending = host.flush;
    scheduler.dispose();

    // The host already cancelled, but a real rAF can still deliver one late
    // callback; it must be a no-op rather than restarting the loop.
    expect(pending(1)).toBe(false);
    expect(frames).toBe(0);
  });
});
