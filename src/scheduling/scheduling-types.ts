/** Options for the visibility-aware animation scheduler. */
export type VisibilitySchedulerOptions = {
  /**
   * Maximum frames per second. When set, the scheduler skips frames that
   * arrive sooner than `1000 / fpsCap` milliseconds after the previous one.
   */
  fpsCap?: number;

  /**
   * Pause the loop when `document.visibilityState` is `"hidden"`.
   * Defaults to `true`.
   */
  pauseWhenHidden?: boolean;
};

/** Handle returned by `createVisibilityScheduler`. */
export type VisibilityScheduler = {
  /** Start the animation loop. Idempotent while running. */
  start: () => void;

  /**
   * Stop the animation loop without tearing down observers or listeners.
   * The scheduler can be restarted with `start()`. Safe to call when
   * already stopped.
   */
  stop: () => void;

  /**
   * Stop the loop and release all resources (IntersectionObserver, event
   * listeners). The scheduler cannot be meaningfully restarted after
   * `dispose()`.
   */
  dispose: () => void;

  /** Whether the loop is currently active and not paused. */
  readonly isActive: boolean;
};

/** Callback invoked on each animation frame with elapsed time in ms. */
export type VisibilitySchedulerCallback = (elapsed: number) => void;

/** Options for the resize coalescer. */
export type CoalesceResizeOptions = {
  /**
   * Debounce window in milliseconds. Resize notifications that arrive within
   * this window are merged into one callback at the end. Defaults to 100.
   */
  debounceMs?: number;
};

/** Handle returned by `coalesceResize`. */
export type CoalesceResizeHandle = {
  /** Begin observing an element for size changes. */
  observe: (element: Element) => void;

  /** Stop observing all elements and release resources. */
  disconnect: () => void;
};
