# QA scripts

Copied from the v2 session scratchpad on 2026-12-02. They are small one-off Playwright tools, not part of the build.

| Script | What it does | Run |
|---|---|---|
| `qa-phone.mjs` | phone QA at 390x844 DPR 3 with real touch scroll (slow + fast): ch03 device gaps, screens filled, Work end, logo drift, contact, console, overflow. Default base `http://localhost:4317` | `node scripts/qa/qa-phone.mjs <outDir> [paths...]` |
| `flash.mjs` | per section: paints at idle and while scrolling (`LayerTree.layerPainted`) + paint-flash screenshots. `CSS='...'` env injects a test rule | `node scripts/qa/flash.mjs <url> <outDir> [desktop]` |
| `inval-home.mjs` | trace with invalidation tracking while wheel-scrolling the whole page | `node scripts/qa/inval-home.mjs <url> <desktop|mid> <outDir>` |
| `ana3.mjs` | reads a trace: which invalidations precede big paints, runs of consecutive `#document` paints | `node scripts/qa/ana3.mjs <trace.json>` |
| `preload-check.mjs` | preload console warnings + CLS on phone and desktop; with a headers file, injects its `/` Link lines (vite preview ignores `_headers`) | `node scripts/qa/preload-check.mjs <url> [headersFile]` |
| `qq.mjs` | UAT (`v2-integrate.raltech-staging.pages.dev`): console errors, `dir`, horizontal overflow on `/`, `/ar/`, `/ral-hr/` (1440) and `/ar/ral-hr/` (390) | `node scripts/qa/qq.mjs` |
| `qqp.mjs` | same checks on prod `https://raltech.dev` | `node scripts/qa/qqp.mjs` |
| `qql.mjs` | same checks on local preview `http://localhost:4317` | `node scripts/qa/qql.mjs` |

## Playwright must be resolvable
They `import { chromium } from "playwright"`, and `playwright` is not a repo dependency (only `playwright-core` is). Pick one:
1. One-off install without saving: `npm install --no-save playwright` then `npx playwright install chromium`.
2. Or install it anywhere and point Node at it: `NODE_PATH=<dir>/node_modules node scripts/qa/<script>.mjs` does not work for ES module imports, so instead copy the script next to that `node_modules` or symlink `node_modules/playwright` into the repo.
Local preview for the localhost scripts: `npm run build` then `npx vite preview --port 4317 --strictPort`.
