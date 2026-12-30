import { describe, expect, it } from 'vitest';
import { resolveAnnotationValue } from './resolve-annotation-value.ts';

describe('resolveAnnotationValue', () => {
  it('passes finite numbers through, including zero and negatives', () => {
    expect(resolveAnnotationValue(0)).toBe(0);
    expect(resolveAnnotationValue(-12.5)).toBe(-12.5);
  });

  it('rejects non-finite numbers', () => {
    expect(resolveAnnotationValue(Number.NaN)).toBeUndefined();
    expect(resolveAnnotationValue(Number.POSITIVE_INFINITY)).toBeUndefined();
  });

  it('converts a Date to epoch ms', () => {
    expect(resolveAnnotationValue(new Date('2026-01-15T00:00:00Z'))).toBe(
      Date.UTC(2026, 0, 15)
    );
  });

  it('rejects an invalid Date', () => {
    expect(resolveAnnotationValue(new Date('nonsense'))).toBeUndefined();
  });

  it('resolves a string against the category order', () => {
    expect(resolveAnnotationValue('mar', ['jan', 'feb', 'mar'])).toBe(2);
  });

  it('returns undefined for an unknown category rather than -1', () => {
    expect(resolveAnnotationValue('dec', ['jan', 'feb'])).toBeUndefined();
    expect(resolveAnnotationValue('jan')).toBeUndefined();
  });
});
