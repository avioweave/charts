import type { MarkPhase, TransitionMark } from './transition-types.ts';

/** One id's fate across an update. */
export type MarkDiffEntry<TMeta = unknown> = {
  id: string;
  phase: Exclude<MarkPhase, 'stable'>;
  /** Absent for `enter`. */
  from?: TransitionMark<TMeta>;
  /** Absent for `exit`. */
  to?: TransitionMark<TMeta>;
};

export type MarkDiff<TMeta = unknown> = {
  entries: MarkDiffEntry<TMeta>[];
  /** Ids that appeared. */
  entered: string[];
  /** Ids present on both sides. */
  updated: string[];
  /** Ids that disappeared. */
  exited: string[];
};

/**
 * Index marks by id, keeping the first of any duplicate.
 *
 * Duplicates are a data bug, not a shape to animate. Keeping the first matches
 * `normalizeChartSeries` so a duplicate id does not silently swap which mark
 * an update interpolates toward.
 */
function indexById<TMeta>(
  marks: readonly TransitionMark<TMeta>[]
): Map<string, TransitionMark<TMeta>> {
  const byId = new Map<string, TransitionMark<TMeta>>();

  for (const mark of marks) {
    if (!byId.has(mark.id)) byId.set(mark.id, mark);
  }

  return byId;
}

/**
 * Match two mark sets by stable id.
 *
 * Ordering is ignored on purpose: a reordered series is the same marks moving,
 * not every mark exiting and re-entering. Entry order of the result follows
 * `next` first (so renderers paint new data in its own order) and then the
 * exiting marks in their previous order.
 */
export function diffTransitionMarks<TMeta = unknown>(
  previous: readonly TransitionMark<TMeta>[],
  next: readonly TransitionMark<TMeta>[]
): MarkDiff<TMeta> {
  const previousById = indexById(previous);
  const nextById = indexById(next);

  const entries: MarkDiffEntry<TMeta>[] = [];
  const entered: string[] = [];
  const updated: string[] = [];
  const exited: string[] = [];

  for (const [id, mark] of nextById) {
    const from = previousById.get(id);

    if (from === undefined) {
      entered.push(id);
      entries.push({ id, phase: 'enter', to: mark });
      continue;
    }

    updated.push(id);
    entries.push({ id, phase: 'update', from, to: mark });
  }

  for (const [id, mark] of previousById) {
    if (nextById.has(id)) continue;

    exited.push(id);
    entries.push({ id, phase: 'exit', from: mark });
  }

  return { entries, entered, updated, exited };
}
