import type { LegendOverflow, LegendTextMeasure } from './legend-types.ts';

export const ELLIPSIS = '…';

/** Fallback measure: a fixed advance per character. Deterministic and testable. */
export const DEFAULT_CHAR_WIDTH = 7;

export function estimateTextWidth(text: string): number {
  return [...text].length * DEFAULT_CHAR_WIDTH;
}

export type TruncateResult = {
  lines: string[];
  truncated: boolean;
};

/**
 * Fit `label` into `maxWidth`.
 *
 * `ellipsis-start` and `ellipsis-end` cut from the logical start and end of the
 * string. Logical order is reading order in both LTR and RTL, so the character
 * choice is direction-independent; only where the row sits and which edge the
 * text is anchored to changes. Layout owns that, not this function.
 */
export function truncateLegendLabel(
  label: string,
  maxWidth: number,
  overflow: LegendOverflow,
  measure: LegendTextMeasure = estimateTextWidth
): TruncateResult {
  if (label === '') return { lines: [''], truncated: false };
  if (maxWidth <= 0) return { lines: [''], truncated: true };
  if (measure(label) <= maxWidth) return { lines: [label], truncated: false };

  if (overflow === 'clip') {
    return { lines: [fitFromEnd(label, maxWidth, measure)], truncated: true };
  }

  if (overflow === 'wrap') {
    return { lines: wrapLabel(label, maxWidth, measure), truncated: false };
  }

  const fromStart = overflow === 'ellipsis-start';

  return {
    lines: [withEllipsis(label, maxWidth, measure, fromStart)],
    truncated: true,
  };
}

/** Longest leading run that fits. */
function fitFromEnd(
  label: string,
  maxWidth: number,
  measure: LegendTextMeasure
): string {
  const chars = [...label];
  let kept = '';

  for (const char of chars) {
    const next = kept + char;
    if (measure(next) > maxWidth) break;
    kept = next;
  }

  return kept;
}

function withEllipsis(
  label: string,
  maxWidth: number,
  measure: LegendTextMeasure,
  fromStart: boolean
): string {
  // No room for the marker itself: emit it alone rather than an empty label.
  if (measure(ELLIPSIS) > maxWidth) return ELLIPSIS;

  const chars = [...label];
  let kept: string[] = [];

  for (let count = 1; count <= chars.length; count += 1) {
    const slice = fromStart
      ? chars.slice(chars.length - count)
      : chars.slice(0, count);
    const candidate = fromStart
      ? ELLIPSIS + slice.join('')
      : slice.join('') + ELLIPSIS;

    if (measure(candidate) > maxWidth) break;
    kept = slice;
  }

  const body = kept.join('');

  return fromStart ? ELLIPSIS + body : body + ELLIPSIS;
}

/** Greedy word wrap. A word wider than the column is broken rather than dropped. */
function wrapLabel(
  label: string,
  maxWidth: number,
  measure: LegendTextMeasure
): string[] {
  const lines: string[] = [];
  let current = '';

  for (const word of label.split(/\s+/).filter((part) => part !== '')) {
    const candidate = current === '' ? word : `${current} ${word}`;

    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }

    // Every path below reassigns `current`, so the flushed value is not reset.
    if (current !== '') lines.push(current);

    if (measure(word) <= maxWidth) {
      current = word;
      continue;
    }

    let remainder = word;
    while (measure(remainder) > maxWidth) {
      const head = fitFromEnd(remainder, maxWidth, measure);
      // Guard against a single character wider than the column.
      if (head === '') {
        const chars = [...remainder];
        lines.push(chars[0] ?? '');
        remainder = chars.slice(1).join('');
        continue;
      }
      lines.push(head);
      remainder = remainder.slice(head.length);
    }
    current = remainder;
  }

  if (current !== '') lines.push(current);

  return lines.length > 0 ? lines : [''];
}
