import { describe, expect, it } from 'vitest';
import { resolveResponsiveSize } from './resolve-responsive-size.ts';

describe('resolveResponsiveSize', () => {
  it('passes a normal measurement through', () => {
    expect(resolveResponsiveSize({ width: 640, height: 320 })).toEqual({
      width: 640,
      height: 320,
    });
  });

  it('falls back to a default height when the container has none', () => {
    expect(resolveResponsiveSize({ width: 500, height: 0 })).toEqual({
      width: 500,
      height: 150,
    });
  });

  it('honors a custom fallback height', () => {
    expect(
      resolveResponsiveSize({ width: 500, height: 0 }, { fallbackHeight: 260 })
    ).toEqual({ width: 500, height: 260 });
  });

  it('applies minimums to a collapsed container', () => {
    expect(
      resolveResponsiveSize(
        { width: 0, height: 0 },
        { minWidth: 320, minHeight: 200 }
      )
    ).toEqual({ width: 320, height: 200 });
  });

  it('never returns a zero size by default', () => {
    const size = resolveResponsiveSize({ width: 0, height: 0 });

    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
  });

  it('clamps above the maximums', () => {
    expect(
      resolveResponsiveSize(
        { width: 4000, height: 3000 },
        { maxWidth: 1200, maxHeight: 600 }
      )
    ).toEqual({ width: 1200, height: 600 });
  });

  it('derives height from width when an aspect ratio is set', () => {
    expect(
      resolveResponsiveSize({ width: 800, height: 999 }, { aspectRatio: 2 })
    ).toEqual({ width: 800, height: 400 });
  });

  it('keeps the aspect ratio as the container narrows', () => {
    const wide = resolveResponsiveSize(
      { width: 900, height: 0 },
      { aspectRatio: 3 }
    );
    const narrow = resolveResponsiveSize(
      { width: 300, height: 0 },
      { aspectRatio: 3 }
    );

    expect(wide).toEqual({ width: 900, height: 300 });
    expect(narrow).toEqual({ width: 300, height: 100 });
  });

  it('ignores a non-positive aspect ratio', () => {
    expect(
      resolveResponsiveSize({ width: 400, height: 200 }, { aspectRatio: 0 })
    ).toEqual({ width: 400, height: 200 });
  });

  it('lets a minimum win over a conflicting maximum', () => {
    expect(
      resolveResponsiveSize(
        { width: 10, height: 10 },
        { minWidth: 400, maxWidth: 100, minHeight: 300, maxHeight: 50 }
      )
    ).toEqual({ width: 400, height: 300 });
  });

  it('floors fractional widths and rounds derived heights', () => {
    expect(
      resolveResponsiveSize({ width: 333.9, height: 0 }, { aspectRatio: 1.5 })
    ).toEqual({ width: 333, height: 222 });
  });
});
