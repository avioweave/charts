import { describe, expect, it } from 'vitest';
import {
  createBandAnnotation,
  createEventMarkerAnnotation,
  createGoalAnnotation,
  createThresholdAnnotation,
} from './annotation-helpers.ts';

describe('annotation helpers', () => {
  it('builds a warning threshold on the y axis by default', () => {
    expect(createThresholdAnnotation('cap', 90, { label: 'capacity' })).toEqual(
      {
        kind: 'line',
        id: 'cap',
        axis: 'y',
        value: 90,
        tone: 'warning',
        lineStyle: 'dashed',
        label: { text: 'capacity' },
        metadata: undefined,
      }
    );
  });

  it('builds a success goal', () => {
    const goal = createGoalAnnotation('goal', 100);
    expect(goal.tone).toBe('success');
    expect(goal.axis).toBe('y');
    expect(goal.label).toBeUndefined();
  });

  it('builds a solid info event marker on the x axis', () => {
    const event = createEventMarkerAnnotation(
      'launch',
      new Date(Date.UTC(2026, 0, 6))
    );

    expect(event.axis).toBe('x');
    expect(event.tone).toBe('info');
    expect(event.lineStyle).toBe('solid');
  });

  it('builds a band', () => {
    const band = createBandAnnotation('safe', 20, 60, { tone: 'success' });
    expect(band).toMatchObject({
      kind: 'range',
      from: 20,
      to: 60,
      tone: 'success',
    });
  });

  it('accepts a full label object as well as a string', () => {
    const placed = createThresholdAnnotation('cap', 90, {
      label: { text: 'capacity', placement: 'start', side: 'after' },
    });

    expect(placed.label).toEqual({
      text: 'capacity',
      placement: 'start',
      side: 'after',
    });
  });

  it('lets the axis and tone be overridden', () => {
    const onX = createThresholdAnnotation('deadline', 5, {
      axis: 'x',
      tone: 'danger',
    });

    expect(onX.axis).toBe('x');
    expect(onX.tone).toBe('danger');
  });

  it('accepts zero and negative thresholds', () => {
    expect(createThresholdAnnotation('zero', 0).value).toBe(0);
    expect(createGoalAnnotation('under', -25).value).toBe(-25);
  });

  it('carries metadata through', () => {
    const metadata = { rule: 'quota' };
    expect(createBandAnnotation('b', 1, 2, { metadata }).metadata).toBe(
      metadata
    );
  });
});
