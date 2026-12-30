import { describe, expect, it, vi } from 'vitest';
import { getDevicePixelRatio } from './device-pixel-ratio.ts';

describe('getDevicePixelRatio', () => {
  it('defaults to 1 when no global is present', () => {
    expect(getDevicePixelRatio()).toBe(1);
  });

  it('reads the global when present', () => {
    vi.stubGlobal('devicePixelRatio', 3);

    expect(getDevicePixelRatio()).toBe(3);

    vi.unstubAllGlobals();
  });

  it('falls back to 1 for a non-positive ratio', () => {
    vi.stubGlobal('devicePixelRatio', 0);

    expect(getDevicePixelRatio()).toBe(1);

    vi.unstubAllGlobals();
  });

  it('falls back to 1 for a non-numeric ratio', () => {
    vi.stubGlobal('devicePixelRatio', 'nope');

    expect(getDevicePixelRatio()).toBe(1);

    vi.unstubAllGlobals();
  });
});
