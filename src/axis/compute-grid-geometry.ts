import type { ChartPlotArea } from '../chart-layout.ts';
import type { AxisGeometry, GridGeometry, GridLine } from './axis-types.ts';

export function computeGridGeometry(
  plotArea: ChartPlotArea,
  xAxis?: AxisGeometry,
  yAxis?: AxisGeometry
): GridGeometry {
  const horizontalLines: GridLine[] = [];
  const verticalLines: GridLine[] = [];

  if (yAxis) {
    for (const tick of yAxis.ticks) {
      const y = tick.position;
      horizontalLines.push({
        x1: plotArea.x,
        y1: y,
        x2: plotArea.x + plotArea.width,
        y2: y,
        isZero: tick.value === 0,
      });
    }
  }

  if (xAxis) {
    for (const tick of xAxis.ticks) {
      const x = tick.position;
      verticalLines.push({
        x1: x,
        y1: plotArea.y,
        x2: x,
        y2: plotArea.y + plotArea.height,
        isZero: tick.value === 0,
      });
    }
  }

  return { horizontalLines, verticalLines };
}
