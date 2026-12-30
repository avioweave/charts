import { describe, expect, it } from 'vitest';
import {
  clearChartHover,
  createChartInteractionState,
  isChartPointSelected,
  isChartSeriesSelected,
  pruneChartInteractionState,
  setChartHover,
  setChartPointSelection,
  setChartSeriesSelection,
  toChartPointRef,
  toggleChartPointSelection,
  toggleChartSeriesSelection,
} from './chart-interaction-state.ts';
import type { ChartHitTarget } from './interaction-types.ts';

const ref = (seriesId: string, pointId: string) => ({ seriesId, pointId });

const target = (seriesId: string, pointId: string): ChartHitTarget => ({
  seriesId,
  seriesIndex: 0,
  pointId,
  pointIndex: 0,
  shape: 'point',
  x: 0,
  y: 0,
  radius: 5,
  value: 1,
});

describe('chart interaction state', () => {
  it('starts empty', () => {
    const state = createChartInteractionState();

    expect(state).toEqual({
      hovered: null,
      selectedPoints: [],
      selectedSeries: [],
    });
  });

  it('keeps hover and selection independent', () => {
    let state = createChartInteractionState();
    state = setChartHover(state, ref('a', 'a-0'));
    state = toggleChartPointSelection(state, ref('b', 'b-1'));

    expect(state.hovered).toEqual(ref('a', 'a-0'));
    expect(state.selectedPoints).toEqual([ref('b', 'b-1')]);

    state = clearChartHover(state);

    expect(state.hovered).toBeNull();
    expect(state.selectedPoints).toEqual([ref('b', 'b-1')]);
  });

  it('returns the same state when hover does not change', () => {
    const state = setChartHover(createChartInteractionState(), ref('a', 'a-0'));

    expect(setChartHover(state, ref('a', 'a-0'))).toBe(state);

    const cleared = clearChartHover(state);

    expect(cleared).not.toBe(state);
    expect(clearChartHover(cleared)).toBe(cleared);
  });

  it('toggles a point on and back off', () => {
    let state = toggleChartPointSelection(
      createChartInteractionState(),
      ref('a', 'a-0')
    );

    expect(isChartPointSelected(state, ref('a', 'a-0'))).toBe(true);

    state = toggleChartPointSelection(state, ref('a', 'a-0'));

    expect(isChartPointSelected(state, ref('a', 'a-0'))).toBe(false);
  });

  it('does not confuse the same point id across series', () => {
    const state = toggleChartPointSelection(
      createChartInteractionState(),
      ref('a', 'p0')
    );

    expect(isChartPointSelected(state, ref('b', 'p0'))).toBe(false);
  });

  it('deduplicates a replaced point selection and keeps first position', () => {
    const state = setChartPointSelection(createChartInteractionState(), [
      ref('a', 'p1'),
      ref('a', 'p0'),
      ref('a', 'p1'),
    ]);

    expect(state.selectedPoints).toEqual([ref('a', 'p1'), ref('a', 'p0')]);
  });

  it('returns the same state when a replaced selection is unchanged', () => {
    const state = setChartPointSelection(createChartInteractionState(), [
      ref('a', 'p0'),
    ]);

    expect(setChartPointSelection(state, [ref('a', 'p0')])).toBe(state);
  });

  it('toggles and replaces series selection', () => {
    let state = toggleChartSeriesSelection(createChartInteractionState(), 'a');

    expect(isChartSeriesSelected(state, 'a')).toBe(true);

    state = toggleChartSeriesSelection(state, 'a');

    expect(isChartSeriesSelected(state, 'a')).toBe(false);

    state = setChartSeriesSelection(state, ['b', 'c', 'b']);

    expect(state.selectedSeries).toEqual(['b', 'c']);
    expect(setChartSeriesSelection(state, ['b', 'c'])).toBe(state);
  });

  it('keeps a selection when the point moves within the data', () => {
    const state = toggleChartPointSelection(
      createChartInteractionState(),
      ref('a', 'a-1')
    );
    const reordered = [target('a', 'a-1'), target('a', 'a-0')];

    expect(pruneChartInteractionState(state, reordered)).toBe(state);
    expect(isChartPointSelected(state, ref('a', 'a-1'))).toBe(true);
  });

  it('drops references the data no longer contains', () => {
    let state = createChartInteractionState();
    state = setChartHover(state, ref('a', 'gone'));
    state = setChartPointSelection(state, [ref('a', 'a-0'), ref('a', 'gone')]);
    state = setChartSeriesSelection(state, ['a', 'b']);

    const pruned = pruneChartInteractionState(state, [target('a', 'a-0')]);

    expect(pruned.hovered).toBeNull();
    expect(pruned.selectedPoints).toEqual([ref('a', 'a-0')]);
    expect(pruned.selectedSeries).toEqual(['a']);
  });

  it('prunes everything against an empty target list', () => {
    const state = setChartPointSelection(createChartInteractionState(), [
      ref('a', 'a-0'),
    ]);

    expect(pruneChartInteractionState(state, []).selectedPoints).toEqual([]);
  });

  it('reduces a hit target to a bare point reference', () => {
    expect(toChartPointRef(target('a', 'a-0'))).toEqual(ref('a', 'a-0'));
  });
});
