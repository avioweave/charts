import type {
  CoalesceResizeHandle,
  CoalesceResizeOptions,
} from './scheduling-types.ts';

const DEFAULT_DEBOUNCE_MS = 100;

/**
 * Wrap `ResizeObserver` with debounce/coalesce so resize bursts collapse
 * into a single callback at the trailing edge of the burst.
 *
 * Returns an object with `observe(element)` and `disconnect()`. The
 * `onResize` callback receives the observed `Element` and its new
 * `contentRect` dimensions.
 *
 * **Note:** `disconnect()` drops any pending (not-yet-flushed) sizes without
 * a trailing flush. If you need the final size, read it before disconnecting.
 */
export function coalesceResize(
  onResize: (element: Element, width: number, height: number) => void,
  options: CoalesceResizeOptions = {}
): CoalesceResizeHandle {
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;

  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending = new Map<Element, { width: number; height: number }>();

  const flush = () => {
    timer = null;
    const batch = pending;
    pending = new Map();
    for (const [element, size] of batch) {
      onResize(element, size.width, size.height);
    }
  };

  const ResizeObserverCtor = (
    globalThis as {
      ResizeObserver?: typeof ResizeObserver;
    }
  ).ResizeObserver;

  const observer = ResizeObserverCtor
    ? new ResizeObserverCtor((entries) => {
        for (const entry of entries) {
          const box = entry.contentRect;
          pending.set(entry.target, {
            width: box.width,
            height: box.height,
          });
        }

        if (timer !== null) {
          clearTimeout(timer);
        }
        timer = setTimeout(flush, debounceMs);
      })
    : null;

  return {
    observe(element: Element) {
      observer?.observe(element);
    },

    disconnect() {
      observer?.disconnect();
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pending.clear();
    },
  };
}
