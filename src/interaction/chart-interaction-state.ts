import type {
  ChartHitTarget,
  ChartInteractionState,
  ChartPointRef,
} from './interaction-types.ts';

const EMPTY: ChartInteractionState = {
  hovered: null,
  selectedPoints: [],
  selectedSeries: [],
};

/** Empty state. Hover and selection start independent and stay independent. */
export function createChartInteractionState(): ChartInteractionState {
  return EMPTY;
}

/**
 * Every helper returns the original state object when nothing changed, so a
 * consumer can bail out of a re-render with a reference check -- the same
 * contract `updateChartSeries` keeps for data.
 */
export function setChartHover(
  state: ChartInteractionState,
  point: ChartPointRef | null
): ChartInteractionState {
  if (samePoint(state.hovered, point)) return state;
  return { ...state, hovered: point ? normalize(point) : null };
}

export function clearChartHover(
  state: ChartInteractionState
): ChartInteractionState {
  return setChartHover(state, null);
}

/** Adds an unselected point, removes a selected one. Order is insertion order. */
export function toggleChartPointSelection(
  state: ChartInteractionState,
  point: ChartPointRef
): ChartInteractionState {
  const index = state.selectedPoints.findIndex((entry) =>
    samePoint(entry, point)
  );

  const selectedPoints =
    index === -1
      ? [...state.selectedPoints, normalize(point)]
      : state.selectedPoints.filter((_, at) => at !== index);

  return { ...state, selectedPoints };
}

/** Replaces the point selection wholesale. Deduplicates, keeps first position. */
export function setChartPointSelection(
  state: ChartInteractionState,
  points: readonly ChartPointRef[]
): ChartInteractionState {
  const selectedPoints: ChartPointRef[] = [];
  for (const point of points) {
    if (selectedPoints.some((entry) => samePoint(entry, point))) continue;
    selectedPoints.push(normalize(point));
  }

  if (sameRefs(state.selectedPoints, selectedPoints)) return state;
  return { ...state, selectedPoints };
}

export function toggleChartSeriesSelection(
  state: ChartInteractionState,
  seriesId: string
): ChartInteractionState {
  const selectedSeries = state.selectedSeries.includes(seriesId)
    ? state.selectedSeries.filter((id) => id !== seriesId)
    : [...state.selectedSeries, seriesId];

  return { ...state, selectedSeries };
}

export function setChartSeriesSelection(
  state: ChartInteractionState,
  seriesIds: readonly string[]
): ChartInteractionState {
  const selectedSeries = [...new Set(seriesIds)];
  const unchanged =
    selectedSeries.length === state.selectedSeries.length &&
    selectedSeries.every((id, at) => state.selectedSeries[at] === id);

  if (unchanged) return state;
  return { ...state, selectedSeries };
}

export function isChartPointSelected(
  state: ChartInteractionState,
  point: ChartPointRef
): boolean {
  return state.selectedPoints.some((entry) => samePoint(entry, point));
}

export function isChartSeriesSelected(
  state: ChartInteractionState,
  seriesId: string
): boolean {
  return state.selectedSeries.includes(seriesId);
}

/**
 * Drop references the data no longer contains.
 *
 * Selection survives a data update by identity, not by position, so re-sorting
 * or inserting points keeps the same marks selected. Call this only when
 * points are genuinely gone: a temporarily hidden series is still in the target
 * list when `includeHidden` is on, and hiding should not clear a selection the
 * consumer never revoked.
 */
export function pruneChartInteractionState(
  state: ChartInteractionState,
  targets: readonly ChartHitTarget<unknown>[]
): ChartInteractionState {
  const live = new Set(targets.map((target) => key(target)));
  const liveSeries = new Set(targets.map((target) => target.seriesId));

  const selectedPoints = state.selectedPoints.filter((point) =>
    live.has(key(point))
  );
  const selectedSeries = state.selectedSeries.filter((id) =>
    liveSeries.has(id)
  );
  const hovered =
    state.hovered && live.has(key(state.hovered)) ? state.hovered : null;

  const unchanged =
    hovered === state.hovered &&
    selectedPoints.length === state.selectedPoints.length &&
    selectedSeries.length === state.selectedSeries.length;

  if (unchanged) return state;
  return { hovered, selectedPoints, selectedSeries };
}

/** `ChartHitTarget` carries extra fields; selection stores identity only. */
export function toChartPointRef(
  target: Pick<ChartHitTarget<unknown>, 'seriesId' | 'pointId'>
): ChartPointRef {
  return { seriesId: target.seriesId, pointId: target.pointId };
}

function normalize(point: ChartPointRef): ChartPointRef {
  return { seriesId: point.seriesId, pointId: point.pointId };
}

function samePoint(a: ChartPointRef | null, b: ChartPointRef | null): boolean {
  if (a === null || b === null) return a === b;
  return a.seriesId === b.seriesId && a.pointId === b.pointId;
}

function sameRefs(
  a: readonly ChartPointRef[],
  b: readonly ChartPointRef[]
): boolean {
  return (
    a.length === b.length && a.every((entry, at) => samePoint(entry, b[at]!))
  );
}

/** Ids may contain any character, so the pair is encoded rather than joined. */
function key(point: ChartPointRef): string {
  return JSON.stringify([point.seriesId, point.pointId]);
}
