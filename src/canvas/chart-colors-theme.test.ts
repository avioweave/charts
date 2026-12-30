// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { resolveChartColors } from './chart-colors.ts';

describe('resolveChartColors themed branch', () => {
  it('reads custom properties from the themed ancestor', () => {
    const theme = document.createElement('div');

    theme.className = 'kglab-theme';
    theme.style.setProperty('--kglab-color-chart-bg', '#123456');
    document.body.append(theme);

    const canvas = document.createElement('canvas');

    theme.append(canvas);

    const colors = resolveChartColors(canvas);

    expect(colors.background).toBe('#123456');

    theme.remove();
  });

  it('falls back per property when the theme does not define one', () => {
    const theme = document.createElement('div');

    theme.className = 'kglab-theme';
    document.body.append(theme);

    const canvas = document.createElement('canvas');

    theme.append(canvas);

    const colors = resolveChartColors(canvas);

    expect(colors.grid).toBe('rgba(232, 238, 252, 0.12)');
    expect(colors.marker).toBe('#f7c66a');

    theme.remove();
  });

  it('falls back when the element has no closest method', () => {
    const colors = resolveChartColors({} as unknown as Element);

    expect(colors.background).toBe('#09101f');
  });

  it('falls back when closest finds no theme', () => {
    const element = {
      closest: vi.fn(() => null),
    } as unknown as Element;

    expect(resolveChartColors(element).background).toBe('#09101f');
  });
});
