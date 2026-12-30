/** The two functions a frame loop needs, injected so tests can fake them. */
export type FrameHost = {
  /** Returns a handle the host can cancel. */
  requestFrame: (callback: (now: number) => void) => number;
  cancelFrame: (handle: number) => void;
};

export type AnimationScheduler = {
  /** Idempotent: calling it while running does not stack loops. */
  start: () => void;
  /** Stops the loop. Safe to call when not running. */
  stop: () => void;
  isRunning: () => boolean;
  /** Stops the loop and refuses to start again. */
  dispose: () => void;
};

export type CreateAnimationSchedulerOptions = {
  host: FrameHost;
  /** Return `false` to stop the loop, e.g. once the controller has settled. */
  onFrame: (now: number) => boolean | void;
};

/**
 * A frame loop with the platform pushed out to the edge.
 *
 * `requestAnimationFrame` lives in the consumer; the library only ever sees
 * "give me a callback with a timestamp". That keeps the loop testable and
 * keeps `stop`/`dispose` honest — a disposed scheduler cannot resurrect
 * itself after a component unmounts.
 */
export function createAnimationScheduler(
  options: CreateAnimationSchedulerOptions
): AnimationScheduler {
  const { host, onFrame } = options;

  let handle: number | undefined;
  let running = false;
  let disposed = false;

  const stop = (): void => {
    running = false;

    if (handle === undefined) return;

    host.cancelFrame(handle);
    handle = undefined;
  };

  const tick = (now: number): void => {
    // The handle is spent the moment the host calls back. Clearing it first
    // means a `stop()` from inside `onFrame` has nothing stale to cancel; the
    // `running` flag is what actually keeps the loop from rescheduling.
    handle = undefined;
    if (disposed || !running) return;

    if (onFrame(now) === false) {
      running = false;
      return;
    }

    if (disposed || !running || handle !== undefined) return;

    handle = host.requestFrame(tick);
  };

  const start = (): void => {
    if (disposed || running) return;

    running = true;
    handle = host.requestFrame(tick);
  };

  return {
    start,
    stop,
    isRunning: () => running,
    dispose: () => {
      stop();
      disposed = true;
    },
  };
}
