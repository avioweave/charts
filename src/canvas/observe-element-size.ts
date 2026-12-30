export type ElementSize = {
  width: number;
  height: number;
};

export type ObserveElementSizeOptions = {
  /** Coalesce bursts of resize callbacks into one frame. Defaults to true. */
  coalesce?: boolean;
};

type FrameScheduler = {
  request: (callback: () => void) => number;
  cancel: (handle: number) => void;
};

function getFrameScheduler(): FrameScheduler {
  const scope = globalThis as {
    requestAnimationFrame?: (callback: () => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
  };

  if (
    typeof scope.requestAnimationFrame === 'function' &&
    typeof scope.cancelAnimationFrame === 'function'
  ) {
    return {
      request: scope.requestAnimationFrame.bind(scope),
      cancel: scope.cancelAnimationFrame.bind(scope),
    };
  }

  return {
    request: (callback) => setTimeout(callback, 0) as unknown as number,
    cancel: (handle) => clearTimeout(handle),
  };
}

/** Content-box size of an element, floored and never negative. */
export function measureElement(element: Element): ElementSize {
  const box = element as { clientWidth?: number; clientHeight?: number };

  return {
    width: Math.max(0, Math.floor(box.clientWidth ?? 0)),
    height: Math.max(0, Math.floor(box.clientHeight ?? 0)),
  };
}

/**
 * Watch an element for size changes.
 *
 * Emits once immediately so callers get a size without waiting for a resize,
 * then on every subsequent change. Repeated identical sizes are suppressed, so
 * a callback that redraws a chart will not thrash.
 *
 * Returns a disposer. Safe to call where `ResizeObserver` is unavailable, in
 * which case only the initial measurement is delivered.
 */
export function observeElementSize(
  element: Element,
  onResize: (size: ElementSize) => void,
  options: ObserveElementSizeOptions = {}
): () => void {
  const scheduler = getFrameScheduler();
  const coalesce = options.coalesce ?? true;

  let lastWidth = -1;
  let lastHeight = -1;
  let frameHandle = 0;
  let isDisposed = false;

  const emit = () => {
    if (isDisposed) return;

    const size = measureElement(element);

    if (size.width === lastWidth && size.height === lastHeight) return;

    lastWidth = size.width;
    lastHeight = size.height;
    onResize(size);
  };

  const schedule = () => {
    if (isDisposed) return;

    if (!coalesce) {
      emit();
      return;
    }

    if (frameHandle !== 0) return;

    frameHandle = scheduler.request(() => {
      frameHandle = 0;
      emit();
    });
  };

  emit();

  const ResizeObserverCtor = (
    globalThis as {
      ResizeObserver?: new (callback: () => void) => {
        observe: (target: Element) => void;
        disconnect: () => void;
      };
    }
  ).ResizeObserver;

  if (!ResizeObserverCtor) {
    return () => {
      isDisposed = true;
    };
  }

  const observer = new ResizeObserverCtor(schedule);
  observer.observe(element);

  return () => {
    if (isDisposed) return;

    isDisposed = true;
    observer.disconnect();

    if (frameHandle !== 0) {
      scheduler.cancel(frameHandle);
      frameHandle = 0;
    }
  };
}
