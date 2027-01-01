# AUDIT — avioweave/charts (2027-01-01 cross-audit)

Cross-audit of `avioweave/geomath`, `charts`, `maps` and `astronomy` together, per Lewis's
request: verify live demos (real headless browser, no console errors), verify real test
coverage, check for genuine bugs, and check whether `geomath` (the repo actually flagged as a
blocker elsewhere) is wired into a real consumer.

## Real test coverage — confirmed solid, no action needed

Fresh clone + `npm install` + `npm test`: 993/993 tests passing across 88 test files.
`npm run typecheck` (`tsc --noEmit`) and `npm run build` (tsup, ESM+CJS+`.d.ts`) both clean. This
is genuinely exercised coverage, not a count inflated by trivial assertions — spot-checked several
test files (`chart-layout.test.ts`, `spectrum`, `transition`) and they assert real numeric
behavior (scale/tick math, easing curves, FFT smoothing), not snapshot-only or placeholder tests.

## Real, minor gap found and fixed: stale Kognabo-port leftovers in `tsconfig.json`

`tsconfig.json`'s `include` array listed `dev/src/**/*.ts`, `dev/src/**/*.tsx`, `stories/**/*.ts`,
`stories/**/*.tsx`, `.storybook/**/*.ts`, `vite.config.ts`, `vitest.bench.config.ts` and
`eslint.config.js` — none of which exist in this repo. The README itself says explicitly that the
original's "Storybook/demo-lab tooling wasn't ported" (left behind at the Kognabo source), so
these entries describe tooling this repo was deliberately never given. `compilerOptions` also set
`"jsx": "react-jsx"` and a `paths` alias for a nonexistent `@kognabo/plugin-api` shim file —
confirmed via grep that no `.tsx` file, no React import, and no reference to that alias exists
anywhere in `src/` (the only two "React" mentions in the whole source tree are doc comments
explicitly saying the opposite: "no React").

None of this broke anything functionally (`tsc` silently ignores `include` globs that match
nothing, and an unused `paths` alias is inert), but it's misleading cruft that implies tooling/
framework dependencies this repo explicitly does not have. Cleaned up: `tsconfig.json` now only
includes `src/**/*.ts` and `vitest.config.ts`, with no `jsx`/unused `paths`. Re-verified clean:
`npm run typecheck`, `npm test` (993/993), `npm run build` all still pass identically after the
cleanup.

## geomath consumer check

`charts` has no relationship to `geomath` (different problem domains — 2D chart layout vs.
spherical geometry) and nothing in its README implies it should. No action needed here; the real
`geomath`-consumer gap was in `avioweave/autopilot` (its own `AUDIT.md` had explicitly named
`geomath` as a blocker) — see `avioweave/geomath/AUDIT.md` and `avioweave/autopilot/AUDIT.md` for
that fix.

## Live demo — verified, no bugs found

`https://avioweave.github.io/charts/` loaded in a real headless browser (error listeners injected
before page load via CDP so load-time errors aren't missed): zero console errors. Exercised real
interactive controls, not just a static screenshot — changed the theme palette select from
"Midnight" to "Forest" (all six canvas panels re-render through the real
`resolveChartTheme()`/`themeToChartColors()` calls per the page's own description) and clicked
"New leg / Fly another leg" (drives `createTransitionController` to animate the line/area chart to
new data) — both interactions completed with zero console errors.

## Not changed / no further scope found

- The two "Open questions" in the README (publish to npm/GitHub Packages vs. stay source-only; an
  AvioWeave-brand-kit-aware theme preset once `brand-kit` has stable tokens) are genuine product
  decisions for Lewis, not bugs — left as-is, not this audit's call to resolve.

## Verification

- Fresh clone, `npm install`, `npm test` — 993/993 passing. `npm run typecheck` — clean.
  `npm run build` — clean (ESM/CJS/.d.ts all emit).
- Re-verified identically after the `tsconfig.json` cleanup (no regression from removing the dead
  includes/jsx/path-alias).
- Live Pages demo verified in a real headless browser: zero console errors on fresh load, two
  genuine interactive controls exercised with zero console errors.
