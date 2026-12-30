# Chart Rendering Budgets

Practical dataset-size limits per renderer, derived from geometry-computation
benchmarks. Timings measure mock-context geometry cost only (no GPU/
compositing). Real rendering will be slower; treat these as upper bounds for
smooth 60 fps frame budgets (~16 ms).

Budget values below are derived from benchmark measurements at the tested
sizes (see `chart-benchmarks.test.ts`). They are guidelines, not exact
thresholds from a single benchmark run.

| Renderer              | Recommended max                                             | Bottleneck                                                                                      |
| --------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Bar chart             | 5 000 bars (pre-compression input; ~800 rendered at 800 px) | Per-bar geometry (fillRect loop) scales linearly; 10 000 bars reach ~4 ms median                |
| Scatter plot          | 5 000 points                                                | Per-point arc loop; 10 000 points reach ~1.5 ms geometry alone                                  |
| Line chart            | 3 000 points per series                                     | Scale/extent computation + lineTo loop; 5 000 points reach ~1.1 ms                              |
| Heatmap               | 200 x 200 cells                                             | ImageData allocation + pixel fill; 500 x 500 reaches ~2.6 ms                                    |
| Pie chart             | 100 slices                                                  | Arc + closePath per slice; 200 slices reach ~0.6 ms, but label layout adds cost with real text  |
| Hit testing           | 1 000 targets (largest benched size)                        | Linear scan; 1 000 targets at ~0.23 ms leaves headroom. 5 000 is an extrapolation, not measured |
| Transition scheduling | No practical limit                                          | Frame dispatch overhead is < 0.01 ms                                                            |

## Notes

- Benchmarks run with `performance.now()` in a vitest/jsdom environment.
  Run `npm run benchmark` to reproduce. Absolute timings vary by hardware
  and jsdom overhead; the values above are order-of-magnitude guides, not
  exact thresholds from a single reference machine.
- When a dataset exceeds the recommended max, consider downsampling (e.g.
  `compressBarSeries`, `sampleScatterPoints`, `sampleHeatmapGrid`).
- The visibility scheduler (`createVisibilityScheduler`) eliminates wasted
  frames for offscreen charts, which matters more than raw geometry speed
  for dashboards with many charts.
- **Flat bar inputs auto-compress:** The standard `drawBarChart` entry point
  computes `barWidth = chartWidth / bars.length`. When `barWidth` falls below
  1 px, adjacent bars overlap. In practice, the renderer auto-compresses to
  `Math.floor(width)` visible bars, so the 5 000 and 10 000 bar benchmarks
  describe a path unreachable through the standard entry point at typical
  canvas widths. They remain useful as pure-geometry stress tests.
