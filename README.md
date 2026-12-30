# AvioWeave Charts

> **Working codename — not yet confirmed by Lewis.** Ported as-is from `@kognabo/charts`
> (git.lewismoten.com, kognabo org); the AvioWeave name/scope hasn't been reviewed by Lewis yet.

Chart scale, tick, series-layout, theming, transition/animation and audio-spectrum helpers, for
building small canvas/SVG charts without a charting framework. Framework-agnostic: no React,
three.js or DOM dependency in the core library (only `jsdom` in a couple of tests).

Part of the [AvioWeave](https://github.com/avioweave) family.

## Origin

Ported from the Kognabo project's `@kognabo/charts` package (MIT), which built this for its own
dev/testing dashboards. The core `src/` has zero dependency on Kognabo's tile-world engine — it's
pure layout/scale/theme/transition/spectrum math — so it came across directly. Left behind:
the Storybook stories, the `dev/` demo lab, and the `@kognabo/lab-controls`-based showcase app,
none of which are needed to use the library and which depended on Kognabo's private npm registry.

## What's here

- `axis`, `chart-layout` — scale/tick/axis layout helpers
- `series` — series color/variant resolution
- `legend`, `annotation`, `interaction` — chart furniture
- `theme` — theme resolution (works from a DOM element's computed styles, or standalone)
- `transition` — easing, animation scheduling, mark interpolation/diffing (for animated chart updates)
- `spectrum` — audio spectrum analysis/smoothing (frequency-domain helpers)
- `canvas` — canvas-drawing helpers
- `accessibility`, `composition`, `effects`, `benchmark` — supporting utilities and perf checks

993 tests, all passing after the port; `npm run build` and `npm run typecheck` both clean.

## Vision

AvioWeave has several places that could use small, dependency-light charts without pulling in a
full charting framework:
- **Ground School** — quiz/progress charts, instrument-reading practice feedback
- **Sound Forge** — waveform/spectrum visualization while designing a sound effect (the `spectrum`
  module's FFT smoothing is built for exactly this)
- **Astronomy** — orbit/period diagrams, eclipse timelines
- **Cockpit Designer** — gauge-style widgets that aren't quite instrument-panel SVGs

Open questions:
- Whether to publish to npm/GitHub Packages, or stay source-only for now (no consumer yet).
- Whether `theme` should grow an AvioWeave-brand-kit-aware theme preset, once `avioweave/brand-kit`
  has stable design tokens to resolve against.
- The original's Storybook/demo-lab tooling wasn't ported; if a visual showcase is wanted later,
  it should be rebuilt against AvioWeave's own component conventions rather than resurrecting the
  Kognabo-specific lab setup.

## Install (from source, for now)

No published package yet.

```sh
git clone https://github.com/avioweave/charts.git
cd charts
npm install
npm test
npm run build
```

## License

MIT
