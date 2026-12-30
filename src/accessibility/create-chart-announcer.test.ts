import { describe, expect, it } from 'vitest';

import { createChartAnnouncer } from './create-chart-announcer.ts';

describe('createChartAnnouncer', () => {
  it('announces the first update immediately', () => {
    const announcer = createChartAnnouncer();

    expect(announcer.update({ text: '10 rps', now: 0 })).toEqual({
      text: '10 rps',
      politeness: 'polite',
      time: 0,
    });
  });

  it('stays silent while the text is unchanged', () => {
    const announcer = createChartAnnouncer();
    announcer.update({ text: '10 rps', now: 0 });

    expect(announcer.update({ text: '10 rps', now: 5000 })).toBeNull();
  });

  it('throttles a rapid stream to one announcement', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 1000 });
    announcer.update({ text: '0', values: [0], now: 0 });

    const frames = [16, 33, 50, 66].map((now, index) =>
      announcer.update({ text: String(index + 1), values: [index + 1], now })
    );

    expect(frames).toEqual([null, null, null, null]);
  });

  it('flushes the latest suppressed change once the interval elapses', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 1000 });
    announcer.update({ text: '0', values: [0], now: 0 });
    announcer.update({ text: '5', values: [5], now: 16 });
    announcer.update({ text: '9', values: [9], now: 33 });

    expect(announcer.flush(500)).toBeNull();
    expect(announcer.flush(1000)?.text).toBe('9');
    expect(announcer.flush(2000)).toBeNull();
  });

  it('ignores a change smaller than the significance ratio', () => {
    const announcer = createChartAnnouncer({
      minIntervalMs: 0,
      minChangeRatio: 0.1,
    });
    announcer.update({ text: '100', values: [100], now: 0 });

    expect(
      announcer.update({ text: '104', values: [104], now: 10 })
    ).toBeNull();
    expect(
      announcer.update({ text: '111', values: [111], now: 20 })?.text
    ).toBe('111');
  });

  it('announces every change when the ratio is zero', () => {
    const announcer = createChartAnnouncer({
      minIntervalMs: 0,
      minChangeRatio: 0,
    });
    announcer.update({ text: '100', values: [100], now: 0 });

    expect(announcer.update({ text: '101', values: [101], now: 1 })?.text).toBe(
      '101'
    );
  });

  it('treats any move off zero as significant', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 0 });
    announcer.update({ text: '0', values: [0], now: 0 });

    expect(announcer.update({ text: '1', values: [1], now: 1 })?.text).toBe(
      '1'
    );
  });

  it('treats a changed series count as significant', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 0 });
    announcer.update({ text: 'a', values: [100], now: 0 });

    expect(
      announcer.update({ text: 'b', values: [100, 100], now: 1 })?.text
    ).toBe('b');
  });

  it('treats any text change as significant without values', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 0 });
    announcer.update({ text: 'a', now: 0 });

    expect(announcer.update({ text: 'b', now: 1 })?.text).toBe('b');
  });

  it('does not announce a value that did not move', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 0 });
    announcer.update({ text: '100 rps', values: [100], now: 0 });

    expect(
      announcer.update({ text: '100 requests', values: [100], now: 1 })
    ).toBeNull();
  });

  it('carries the requested politeness', () => {
    const announcer = createChartAnnouncer({ politeness: 'assertive' });

    expect(announcer.update({ text: 'a', now: 0 })?.politeness).toBe(
      'assertive'
    );
  });

  it('announces unconditionally after a reset', () => {
    const announcer = createChartAnnouncer({ minIntervalMs: 1000 });
    announcer.update({ text: 'a', now: 0 });
    announcer.reset();

    expect(announcer.update({ text: 'a', now: 10 })?.text).toBe('a');
  });
});
