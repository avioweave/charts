`charts.js` here is the `npm run build` output (`dist/index.js`, tsup ESM
bundle) copied in by hand, with the trailing `//# sourceMappingURL=` comment
stripped (no `.map` is published alongside it, so the browser would otherwise
try and fail to fetch one).

GitHub Pages only serves `docs/`, so `docs/demo.js` cannot `import` from
`../src/...` (TypeScript anyway, which browsers can't run) or `../dist/...` —
either resolves above the published `/charts/` path and 404s. This mirror
keeps the import inside the published tree.

Regenerate after any `src/` change:

```sh
npm run build
cp dist/index.js docs/src/charts.js
sed -i '/sourceMappingURL/d' docs/src/charts.js
```
