import { describe, expect, it } from 'vitest';

import { diffTransitionMarks } from './diff-transition-marks.ts';
import type { TransitionMark } from './transition-types.ts';

const mark = (id: string, y: number): TransitionMark => ({ id, values: { y } });

describe('diffTransitionMarks', () => {
  it('classifies enter, update, and exit', () => {
    const diff = diffTransitionMarks(
      [mark('a', 1), mark('b', 2)],
      [mark('b', 20), mark('c', 3)]
    );

    expect(diff.entered).toEqual(['c']);
    expect(diff.updated).toEqual(['b']);
    expect(diff.exited).toEqual(['a']);
  });

  it('carries both endpoints for an update', () => {
    const diff = diffTransitionMarks([mark('a', 1)], [mark('a', 9)]);
    const [entry] = diff.entries;

    expect(entry?.phase).toBe('update');
    expect(entry?.from?.values.y).toBe(1);
    expect(entry?.to?.values.y).toBe(9);
  });

  it('omits the missing endpoint for enter and exit', () => {
    const diff = diffTransitionMarks([mark('gone', 1)], [mark('new', 2)]);
    const entered = diff.entries.find((entry) => entry.id === 'new');
    const exited = diff.entries.find((entry) => entry.id === 'gone');

    expect(entered?.from).toBeUndefined();
    expect(entered?.to?.values.y).toBe(2);
    expect(exited?.to).toBeUndefined();
    expect(exited?.from?.values.y).toBe(1);
  });

  it('treats a reorder as updates, not as enter plus exit', () => {
    const diff = diffTransitionMarks(
      [mark('a', 1), mark('b', 2), mark('c', 3)],
      [mark('c', 3), mark('a', 1), mark('b', 2)]
    );

    expect(diff.entered).toEqual([]);
    expect(diff.exited).toEqual([]);
    expect(diff.updated).toEqual(['c', 'a', 'b']);
  });

  it('orders entries by the next set, then the exits', () => {
    const diff = diffTransitionMarks(
      [mark('old1', 1), mark('keep', 2), mark('old2', 3)],
      [mark('keep', 9), mark('fresh', 4)]
    );

    expect(diff.entries.map((entry) => entry.id)).toEqual([
      'keep',
      'fresh',
      'old1',
      'old2',
    ]);
  });

  it('keeps the first of duplicate ids on both sides', () => {
    const diff = diffTransitionMarks(
      [mark('a', 1), mark('a', 111)],
      [mark('a', 2), mark('a', 222)]
    );

    expect(diff.entries).toHaveLength(1);
    expect(diff.entries[0]?.from?.values.y).toBe(1);
    expect(diff.entries[0]?.to?.values.y).toBe(2);
  });

  it('handles empty sets on either side', () => {
    expect(diffTransitionMarks([], []).entries).toEqual([]);
    expect(diffTransitionMarks([], [mark('a', 1)]).entered).toEqual(['a']);
    expect(diffTransitionMarks([mark('a', 1)], []).exited).toEqual(['a']);
  });

  it('does not match ids that only exist on the object prototype', () => {
    const diff = diffTransitionMarks(
      [mark('toString', 1)],
      [mark('valueOf', 2)]
    );

    expect(diff.entered).toEqual(['valueOf']);
    expect(diff.exited).toEqual(['toString']);
    expect(diff.updated).toEqual([]);
  });
});
