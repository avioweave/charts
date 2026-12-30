import { describe, expect, it } from 'vitest';

import { createManualClock } from './create-manual-clock.ts';

describe('createManualClock', () => {
  it('starts at zero by default', () => {
    expect(createManualClock().now()).toBe(0);
  });

  it('starts at an explicit time', () => {
    expect(createManualClock(1_000).now()).toBe(1_000);
  });

  it('advances and reports the new time', () => {
    const clock = createManualClock(10);

    expect(clock.advance(5)).toBe(15);
    expect(clock.now()).toBe(15);
  });

  it('accepts a negative advance', () => {
    const clock = createManualClock(10);

    expect(clock.advance(-4)).toBe(6);
  });

  it('jumps to an absolute time', () => {
    const clock = createManualClock(10);

    expect(clock.set(99)).toBe(99);
    expect(clock.now()).toBe(99);
  });
});
