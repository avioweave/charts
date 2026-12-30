/** One live-region update a host writes into an `aria-live` element. */
export type ChartAnnouncement = {
  text: string;
  politeness: 'polite' | 'assertive';
  /** The `now` that produced it, so hosts can order or debounce further. */
  time: number;
};

export type ChartAnnouncerOptions = {
  /** Minimum gap between announcements. Defaults to 1000 ms. */
  minIntervalMs?: number;
  /**
   * Smallest change worth announcing, as a fraction of the previous magnitude.
   * Defaults to 0.05 (5%). Set to 0 to announce every changed value.
   */
  minChangeRatio?: number;
  politeness?: ChartAnnouncement['politeness'];
};

export type ChartAnnouncerInput = {
  text: string;
  /** Values behind `text`. Omit to treat any text change as significant. */
  values?: readonly number[];
  /** Monotonic milliseconds. Injected so the library owns no clock. */
  now: number;
};

export type ChartAnnouncer = {
  /** Returns an announcement, or `null` when the change was not worth one. */
  update: (input: ChartAnnouncerInput) => ChartAnnouncement | null;
  /** Emits a change that throttling held back, if it is now due. */
  flush: (now: number) => ChartAnnouncement | null;
  /** Forgets history. The next `update` announces unconditionally. */
  reset: () => void;
};

const DEFAULT_MIN_INTERVAL_MS = 1000;
const DEFAULT_MIN_CHANGE_RATIO = 0.05;

/**
 * Throttled, significance-filtered live-region source.
 *
 * A transition emits sixty frames a second; a live region read sixty times a
 * second reads as nothing at all. This announces the **first** change, then at
 * most one announcement per `minIntervalMs`, and only when the values actually
 * moved by `minChangeRatio`.
 *
 * A suppressed change is **kept, not dropped** — `flush` emits the latest one
 * once the interval elapses, so the reader hears where the value settled rather
 * than where it happened to be when the throttle window opened.
 */
export function createChartAnnouncer(
  options: ChartAnnouncerOptions = {}
): ChartAnnouncer {
  const minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
  const minChangeRatio = options.minChangeRatio ?? DEFAULT_MIN_CHANGE_RATIO;
  const politeness = options.politeness ?? 'polite';

  let lastText: string | null = null;
  let lastValues: readonly number[] | undefined;
  let lastTime: number | null = null;
  let pending: ChartAnnouncerInput | null = null;

  const emit = (input: ChartAnnouncerInput, now: number): ChartAnnouncement => {
    lastText = input.text;
    lastValues = input.values;
    lastTime = now;
    pending = null;

    return { text: input.text, politeness, time: now };
  };

  return {
    update(input) {
      if (!isSignificant(input, lastText, lastValues, minChangeRatio)) {
        return null;
      }
      if (lastTime !== null && input.now - lastTime < minIntervalMs) {
        pending = input;

        return null;
      }

      return emit(input, input.now);
    },

    flush(now) {
      if (pending === null) return null;
      if (lastTime !== null && now - lastTime < minIntervalMs) return null;

      return emit(pending, now);
    },

    reset() {
      lastText = null;
      lastValues = undefined;
      lastTime = null;
      pending = null;
    },
  };
}

function isSignificant(
  input: ChartAnnouncerInput,
  lastText: string | null,
  lastValues: readonly number[] | undefined,
  minChangeRatio: number
): boolean {
  if (lastText === null) return true;
  if (input.text === lastText) return false;
  if (input.values === undefined || lastValues === undefined) return true;
  if (input.values.length !== lastValues.length) return true;

  return input.values.some((value, index) =>
    movedEnough(lastValues[index], value, minChangeRatio)
  );
}

/** Relative move, falling back to absolute when the baseline is zero. */
function movedEnough(
  previous: number | undefined,
  next: number,
  minChangeRatio: number
): boolean {
  if (previous === undefined) return true;
  if (previous === next) return false;
  if (minChangeRatio <= 0) return true;

  const scale = Math.abs(previous);

  return scale === 0
    ? Math.abs(next) > 0
    : Math.abs(next - previous) / scale >= minChangeRatio;
}
