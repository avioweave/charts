import type { ChartPlotArea, ChartScale } from '../chart-layout.ts';

/** Axis orientation. */
export type AxisPosition = 'bottom' | 'top' | 'left' | 'right';

/** Domain kind drives which scale and tick logic to use. */
export type AxisDomainKind = 'linear' | 'category' | 'time';

/** A single tick mark with its display value and pixel position. */
export type AxisTick = {
  value: number | string | Date;
  label: string;
  position: number;
};

/** Formatter that converts a raw tick value to a display string. */
export type AxisTickFormatter = (value: number | string | Date) => string;

/** Specification for one axis. */
export type AxisConfig = {
  position?: AxisPosition;
  domainKind: AxisDomainKind;
  visible?: boolean;
  min?: number;
  max?: number;
  includeZero?: boolean;
  tickCount?: number;
  tickFormatter?: AxisTickFormatter;
  title?: string;
  categories?: readonly string[];
};

/** Computed geometry for one axis, ready for rendering. */
export type AxisGeometry = {
  position: AxisPosition;
  visible: boolean;
  ticks: readonly AxisTick[];
  scale: ChartScale;
  title: string | undefined;
  titleBounds:
    { x: number; y: number; width: number; height: number } | undefined;
  labelBounds: { x: number; y: number; width: number; height: number };
};

/** Grid line ready for rendering. */
export type GridLine = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isZero: boolean;
};

/** Complete grid geometry for both axes. */
export type GridGeometry = {
  horizontalLines: readonly GridLine[];
  verticalLines: readonly GridLine[];
};

/** Input for computing axis geometry from series data. */
export type AxisLayoutInput = {
  plotArea: ChartPlotArea;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
};
