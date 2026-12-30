import type { ChartA11yModel, ChartA11yOptions } from './a11y-types.ts';

/**
 * Chart-level accessibility attributes.
 *
 * Mode resolution, in order: `decorative: true` wins outright, then an explicit
 * `mode`, then `interactive: true` implies `'interactive'`, then a chart with a
 * name or description is `'summary'`. A chart with neither is `'decorative'` —
 * an unnamed image announced as "graphic" is noise, not access.
 *
 * `summary` is the generated description, used when no explicit one is given.
 */
export function resolveChartA11yModel(
  options: ChartA11yOptions = {},
  summary?: string
): ChartA11yModel {
  const label = firstText(options.label, options.title);
  const explicit = firstText(options.description);
  const generated = explicit === undefined ? firstText(summary) : undefined;
  const description = explicit ?? generated;
  const mode = resolveMode(options, label, description);

  if (mode === 'decorative') {
    return {
      mode,
      role: 'presentation',
      ariaHidden: true,
      label: undefined,
      description: undefined,
      descriptionGenerated: false,
    };
  }

  return {
    mode,
    role: mode === 'interactive' ? 'application' : 'img',
    ariaHidden: false,
    label,
    description,
    descriptionGenerated: generated !== undefined,
  };
}

function resolveMode(
  options: ChartA11yOptions,
  label: string | undefined,
  description: string | undefined
): ChartA11yModel['mode'] {
  if (options.decorative === true) return 'decorative';
  if (options.mode !== undefined) return options.mode;
  if (options.interactive === true) return 'interactive';

  return label === undefined && description === undefined
    ? 'decorative'
    : 'summary';
}

function firstText(...candidates: (string | undefined)[]): string | undefined {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed !== undefined && trimmed !== '') return trimmed;
  }

  return undefined;
}
