import { describe, expect, it } from 'vitest';

import { createManualClock } from './create-manual-clock.ts';
import { createTransitionController } from './create-transition-controller.ts';
import type { TransitionMark } from './transition-types.ts';

const mark = (id: string, y: number): TransitionMark => ({ id, values: { y } });

const byId = (
  frame: ReturnType<ReturnType<typeof createTransitionController>['sample']>
): Map<string, (typeof frame.marks)[number]> =>
  new Map(frame.marks.map((entry) => [entry.id, entry]));

const linear = { duration: 100, easing: 'linear' as const };

describe('createTransitionController', () => {
  it('animates the initial marks in from appearance zero', () => {
    const clock = createManualClock(1_000);
    const controller = createTransitionController({ transition: linear });

    controller.update([mark('a', 10)], clock.now());

    const start = byId(controller.sample(clock.now())).get('a');
    expect(start?.phase).toBe('enter');
    expect(start?.appearance).toBe(0);
    // Position is final from the first frame; only presence animates, so a
    // reveal never lies about where the data sits.
    expect(start?.values.y).toBe(10);

    const middle = byId(controller.sample(clock.advance(50))).get('a');
    expect(middle?.appearance).toBeCloseTo(0.5, 10);

    const end = byId(controller.sample(clock.advance(50))).get('a');
    expect(end?.appearance).toBe(1);
    expect(end?.phase).toBe('stable');
    expect(controller.isSettled(clock.now())).toBe(true);
  });

  it('skips the initial reveal when animateInitial is false', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 10)], 0);
    const frame = controller.sample(0);

    expect(frame.settled).toBe(true);
    expect(frame.marks[0]?.appearance).toBe(1);
    expect(frame.marks[0]?.phase).toBe('stable');
  });

  it('interpolates an update between the old and new values', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 100)], 0);

    expect(byId(controller.sample(25)).get('a')?.values.y).toBeCloseTo(25, 10);
    expect(byId(controller.sample(100)).get('a')?.values.y).toBe(100);
  });

  it('continues from the current visual state when interrupted', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 100)], 0);

    // Interrupt halfway to a new target. The next frame must start from 50,
    // not snap back to 0 and not jump forward.
    controller.update([mark('a', 0)], 50);

    expect(byId(controller.sample(50)).get('a')?.values.y).toBeCloseTo(50, 10);
    // 100ms from 50 back to 0: a quarter of the way is 37.5, not 25. The
    // interrupted transition restarts its own clock from where it was.
    expect(byId(controller.sample(75)).get('a')?.values.y).toBeCloseTo(
      37.5,
      10
    );
    expect(byId(controller.sample(150)).get('a')?.values.y).toBe(0);
  });

  it('gives an added mark an enter state and a removed mark an exit state', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 10)], 0);
    controller.update([mark('b', 20)], 0);

    const frame = byId(controller.sample(50));

    expect(frame.get('b')?.phase).toBe('enter');
    expect(frame.get('b')?.appearance).toBeCloseTo(0.5, 10);
    expect(frame.get('a')?.phase).toBe('exit');
    expect(frame.get('a')?.appearance).toBeCloseTo(0.5, 10);
    // An exiting mark holds its last position instead of drifting.
    expect(frame.get('a')?.values.y).toBe(10);
  });

  it('drops an exited mark once its transition finishes', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 10)], 0);
    controller.update([], 0);

    expect(controller.sample(99).marks).toHaveLength(1);

    const settled = controller.sample(100);
    expect(settled.marks).toHaveLength(0);
    expect(settled.settled).toBe(true);
  });

  it('removes a mark immediately when animateExit is false', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
      animateExit: false,
    });

    controller.update([mark('a', 10)], 0);
    controller.update([], 0);

    expect(controller.sample(0).marks).toHaveLength(0);
  });

  it('revives a mark that returns mid-exit from its current appearance', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 10)], 0);
    controller.update([], 0);
    controller.update([mark('a', 10)], 50);

    const revived = byId(controller.sample(50)).get('a');
    expect(revived?.phase).toBe('enter');
    // Halfway out means halfway in, not a restart from invisible.
    expect(revived?.appearance).toBeCloseTo(0.5, 10);
    expect(byId(controller.sample(150)).get('a')?.appearance).toBe(1);
  });

  it('treats a reorder as no change at all', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 1), mark('b', 2)], 0);
    controller.update([mark('b', 2), mark('a', 1)], 0);

    const frame = controller.sample(0);

    expect(frame.marks.map((entry) => entry.id)).toEqual(['b', 'a']);
    expect(frame.marks.every((entry) => entry.appearance === 1)).toBe(true);
    expect(frame.marks.map((entry) => entry.values.y)).toEqual([2, 1]);
  });

  it('animates every value key, so a resize reflows without a reset', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([{ id: 'a', values: { x: 0, y: 0, width: 10 } }], 0);
    controller.update([{ id: 'a', values: { x: 100, y: 50, width: 20 } }], 0);

    const halfway = byId(controller.sample(50)).get('a');

    expect(halfway?.values).toEqual({ x: 50, y: 25, width: 15 });
  });

  it('settles instantly when transitions are disabled', () => {
    const controller = createTransitionController({
      transition: { enabled: false, duration: 500 },
    });

    controller.update([mark('a', 10)], 0);

    const frame = controller.sample(0);
    expect(frame.settled).toBe(true);
    expect(frame.marks[0]?.appearance).toBe(1);

    controller.update([mark('a', 99)], 0);
    expect(controller.sample(0).marks[0]?.values.y).toBe(99);
  });

  it('settles instantly at zero duration', () => {
    const controller = createTransitionController({
      transition: { duration: 0 },
    });

    controller.update([mark('a', 10)], 0);

    expect(controller.sample(0).settled).toBe(true);
    expect(controller.sample(0).marks[0]?.appearance).toBe(1);
  });

  it('honours a per-mark transition override', () => {
    const controller = createTransitionController({
      transition: linear,
      transitionFor: (candidate) =>
        candidate.id === 'still' ? { enabled: false } : undefined,
      animateInitial: false,
    });

    controller.update([mark('still', 0), mark('moving', 0)], 0);
    controller.update([mark('still', 100), mark('moving', 100)], 0);

    const frame = byId(controller.sample(50));

    expect(frame.get('still')?.values.y).toBe(100);
    expect(frame.get('moving')?.values.y).toBeCloseTo(50, 10);
  });

  it('exits a series that becomes hidden and re-enters it when shown', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    // A hidden series contributes no marks; visibility is the caller's filter.
    controller.update([mark('visible', 1), mark('hidden', 2)], 0);
    controller.update([mark('visible', 1)], 0);

    expect(byId(controller.sample(50)).get('hidden')?.phase).toBe('exit');
    expect(controller.sample(100).marks.map((entry) => entry.id)).toEqual([
      'visible',
    ]);

    controller.update([mark('visible', 1), mark('hidden', 2)], 100);
    expect(byId(controller.sample(100)).get('hidden')?.appearance).toBe(0);
    expect(byId(controller.sample(200)).get('hidden')?.appearance).toBe(1);
  });

  it('collapses to instant under reduced motion', () => {
    const controller = createTransitionController({
      transition: { duration: 500 },
      reducedMotion: true,
    });

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 100)], 0);

    const frame = controller.sample(0);
    expect(frame.settled).toBe(true);
    expect(frame.marks[0]?.values.y).toBe(100);
    expect(frame.marks[0]?.appearance).toBe(1);
  });

  it('reports when the last timeline ends', () => {
    const controller = createTransitionController({
      transition: { duration: 100, delay: 25 },
      animateInitial: false,
    });

    expect(controller.settlesAt()).toBeUndefined();

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 1)], 1_000);

    expect(controller.settlesAt()).toBe(1_125);
  });

  it('finishes in place and drops pending exits', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 0), mark('b', 0)], 0);
    controller.update([mark('a', 100)], 0);
    controller.finish(50);

    const frame = controller.sample(50);

    expect(frame.settled).toBe(true);
    expect(frame.marks.map((entry) => entry.id)).toEqual(['a']);
    expect(frame.marks[0]?.values.y).toBe(100);
    expect(frame.marks[0]?.appearance).toBe(1);
  });

  it('forgets everything on dispose and animates in again afterwards', () => {
    const controller = createTransitionController({ transition: linear });

    controller.update([mark('a', 0)], 0);
    controller.dispose();

    expect(controller.sample(0).marks).toEqual([]);
    expect(controller.sample(0).settled).toBe(true);
    expect(() => {
      controller.dispose();
    }).not.toThrow();

    controller.update([mark('a', 0)], 0);
    expect(controller.sample(0).marks[0]?.appearance).toBe(0);
  });

  it('carries metadata through to the sampled mark', () => {
    const controller = createTransitionController<{ seriesId: string }>({
      transition: linear,
      animateInitial: false,
    });

    controller.update(
      [{ id: 'a', values: { y: 1 }, metadata: { seriesId: 'temps' } }],
      0
    );

    expect(controller.sample(0).marks[0]?.metadata).toEqual({
      seriesId: 'temps',
    });
  });

  it('is deterministic for a repeated timestamp', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 100)], 0);

    expect(controller.sample(37)).toEqual(controller.sample(37));
  });

  it('lands on the settled state when sampled long after the end', () => {
    const controller = createTransitionController({
      transition: linear,
      animateInitial: false,
    });

    controller.update([mark('a', 0)], 0);
    controller.update([mark('a', 100)], 0);

    expect(controller.sample(1_000_000).marks[0]?.values.y).toBe(100);
    expect(controller.isSettled(1_000_000)).toBe(true);
  });
});
