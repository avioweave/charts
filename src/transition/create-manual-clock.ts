/** A clock whose time only moves when the caller says so. */
export type ManualClock = {
  now: () => number;
  /** Move forward by `milliseconds` and return the new time. */
  advance: (milliseconds: number) => number;
  /** Jump to an absolute time. */
  set: (time: number) => number;
};

/**
 * The clock tests should use.
 *
 * Nothing in this module reads a wall clock, so a deterministic geometry test
 * can drive a whole transition without `vi.useFakeTimers` or a real delay.
 */
export function createManualClock(startTime = 0): ManualClock {
  let time = startTime;

  return {
    now: () => time,
    advance: (milliseconds) => {
      time += milliseconds;
      return time;
    },
    set: (next) => {
      time = next;
      return time;
    },
  };
}
