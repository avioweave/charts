import type {
  VisibilityScheduler,
  VisibilitySchedulerCallback,
  VisibilitySchedulerOptions,
} from './scheduling-types.ts';

/**
 * Create an animation scheduler that pauses when the target element scrolls
 * offscreen (via `IntersectionObserver`) or the document becomes hidden (via
 * the `visibilitychange` event).
 *
 * The callback receives the elapsed time in milliseconds since the loop
 * started, excluding time spent paused. Elapsed values are monotonically
 * increasing across pause/resume cycles.
 */
export function createVisibilityScheduler(
  element: Element,
  callback: VisibilitySchedulerCallback,
  options: VisibilitySchedulerOptions = {}
): VisibilityScheduler {
  const { fpsCap, pauseWhenHidden = true } = options;
  const minFrameInterval = fpsCap !== undefined ? 1000 / fpsCap : 0;

  let running = false;
  let visible = true;
  let documentVisible = pauseWhenHidden
    ? document.visibilityState !== 'hidden'
    : true;
  let rafHandle = 0;
  let startTime = 0;
  let lastFrameTime = -Infinity;
  let pausedTotal = 0;
  let pausedAt = 0;

  const shouldRun = () => running && visible && documentVisible;

  const tick = (now: number) => {
    rafHandle = 0;

    if (!shouldRun()) return;

    if (minFrameInterval > 0 && now - lastFrameTime < minFrameInterval) {
      rafHandle = requestAnimationFrame(tick);
      return;
    }

    lastFrameTime = now;
    callback(now - startTime - pausedTotal);

    if (shouldRun()) {
      rafHandle = requestAnimationFrame(tick);
    }
  };

  const scheduleFrame = () => {
    if (rafHandle !== 0 || !shouldRun()) return;
    rafHandle = requestAnimationFrame(tick);
  };

  const cancelFrame = () => {
    if (rafHandle !== 0) {
      cancelAnimationFrame(rafHandle);
      rafHandle = 0;
    }
  };

  // --- IntersectionObserver ---

  const IntersectionObserverCtor = (
    globalThis as {
      IntersectionObserver?: typeof IntersectionObserver;
    }
  ).IntersectionObserver;

  const intersectionObserver = IntersectionObserverCtor
    ? new IntersectionObserverCtor((entries) => {
        const last = entries[entries.length - 1];
        if (!last) return;

        const wasRunning = shouldRun();
        visible = last.isIntersecting;
        const nowRunning = shouldRun();

        if (wasRunning && !nowRunning) {
          pausedAt = performance.now();
          cancelFrame();
        } else if (!wasRunning && nowRunning) {
          pausedTotal += performance.now() - pausedAt;
          lastFrameTime = -Infinity;
          scheduleFrame();
        }
      })
    : null;

  intersectionObserver?.observe(element);

  // --- visibilitychange ---

  const onVisibilityChange = () => {
    const wasRunning = shouldRun();
    documentVisible = document.visibilityState !== 'hidden';
    const nowRunning = shouldRun();

    if (wasRunning && !nowRunning) {
      pausedAt = performance.now();
      cancelFrame();
    } else if (!wasRunning && nowRunning) {
      pausedTotal += performance.now() - pausedAt;
      lastFrameTime = -Infinity;
      scheduleFrame();
    }
  };

  if (pauseWhenHidden) {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  // --- Public API ---

  const scheduler: VisibilityScheduler = {
    start() {
      if (running) return;
      running = true;
      startTime = performance.now();
      lastFrameTime = -Infinity;
      pausedTotal = 0;
      pausedAt = shouldRun() ? 0 : performance.now();
      scheduleFrame();
    },

    stop() {
      running = false;
      cancelFrame();
    },

    dispose() {
      running = false;
      cancelFrame();
      intersectionObserver?.disconnect();
      if (pauseWhenHidden) {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    },

    get isActive() {
      return shouldRun();
    },
  };

  return scheduler;
}
