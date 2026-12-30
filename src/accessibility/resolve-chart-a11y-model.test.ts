import { describe, expect, it } from 'vitest';

import { resolveChartA11yModel } from './resolve-chart-a11y-model.ts';

describe('resolveChartA11yModel', () => {
  it('is decorative when nothing names the chart', () => {
    const model = resolveChartA11yModel();

    expect(model).toEqual({
      mode: 'decorative',
      role: 'presentation',
      ariaHidden: true,
      label: undefined,
      description: undefined,
      descriptionGenerated: false,
    });
  });

  it('leaks no name when explicitly decorative', () => {
    const model = resolveChartA11yModel(
      {
        decorative: true,
        label: 'Revenue',
        description: 'Up and to the right',
      },
      'generated'
    );

    expect(model.ariaHidden).toBe(true);
    expect(model.label).toBeUndefined();
    expect(model.description).toBeUndefined();
  });

  it('summarizes a named static chart with the generated description', () => {
    const model = resolveChartA11yModel({ title: 'Revenue' }, 'Line chart.');

    expect(model.mode).toBe('summary');
    expect(model.role).toBe('img');
    expect(model.label).toBe('Revenue');
    expect(model.description).toBe('Line chart.');
    expect(model.descriptionGenerated).toBe(true);
  });

  it('prefers an explicit description over the generated one', () => {
    const model = resolveChartA11yModel(
      { label: 'Revenue', description: 'Hand written' },
      'Line chart.'
    );

    expect(model.description).toBe('Hand written');
    expect(model.descriptionGenerated).toBe(false);
  });

  it('prefers label over title and trims both', () => {
    expect(
      resolveChartA11yModel({ label: '  Sales ', title: 'Revenue' }).label
    ).toBe('Sales');
    expect(
      resolveChartA11yModel({ label: '   ', title: 'Revenue' }).label
    ).toBe('Revenue');
  });

  it('uses application role once marks are focusable', () => {
    const model = resolveChartA11yModel({
      label: 'Revenue',
      interactive: true,
    });

    expect(model.mode).toBe('interactive');
    expect(model.role).toBe('application');
  });

  it('honours an explicit mode over inference', () => {
    const model = resolveChartA11yModel({ mode: 'summary', interactive: true });

    expect(model.mode).toBe('summary');
    expect(model.label).toBeUndefined();
    expect(model.ariaHidden).toBe(false);
  });

  it('ignores a blank generated summary', () => {
    const model = resolveChartA11yModel({ label: 'Revenue' }, '   ');

    expect(model.description).toBeUndefined();
    expect(model.descriptionGenerated).toBe(false);
  });
});
