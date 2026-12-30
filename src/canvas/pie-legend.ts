export type PieLegendEntry = {
  label: string;
  color: string;
};

export type PieLegendItem = PieLegendEntry & {
  x: number;
  y: number;
  swatchSize: number;
};

export type PieLegendLayout = {
  items: PieLegendItem[];
  width: number;
  height: number;
};

export type PieLegendOptions = {
  /** Left edge of the legend column. */
  x: number;
  /** Top edge of the tallest possible legend, before centering. */
  top: number;
  /** Vertical space the legend may center itself within. */
  availableHeight: number;
  rowHeight?: number;
  swatchSize?: number;
  width?: number;
};

export const DEFAULT_LEGEND_WIDTH = 108;
const DEFAULT_ROW_HEIGHT = 18;
const DEFAULT_SWATCH_SIZE = 10;

/** Single centered column; rows overflow downward rather than being dropped. */
export function layoutPieLegend(
  entries: readonly PieLegendEntry[],
  options: PieLegendOptions
): PieLegendLayout {
  const rowHeight = options.rowHeight ?? DEFAULT_ROW_HEIGHT;
  const swatchSize = options.swatchSize ?? DEFAULT_SWATCH_SIZE;
  const width = options.width ?? DEFAULT_LEGEND_WIDTH;
  const height = entries.length * rowHeight;
  const offset = Math.max(0, (options.availableHeight - height) / 2);

  return {
    width,
    height,
    items: entries.map((entry, index) => ({
      ...entry,
      x: options.x,
      y: options.top + offset + index * rowHeight,
      swatchSize,
    })),
  };
}
