# HANDOFF: v2-integrate (2026-11-30, round f)

Branch `v2-integrate` = `origin/redesign-2027` + `--no-ff` merges of `v2-assets`, `v2-pages`, `v2-home`, `v2-engine` (re-merged this round: scene fixes + stills mode, no conflicts) + this round's finish. Perf/feel not run (next round, quiet machine).

## CSP: `'unsafe-eval'` removed from the site policy
- Cause: three's `basis_transcoder.js` (Emscripten embind) calls `new Function`; stock `KTX2Loader.init()` runs it in a blob: worker, which inherits the page CSP.
- Fix: `scripts/build-ktx2-worker.mjs` (runs first in `npm run build`) writes `public/3d/basis/ktx2-worker.js` (three r170's own assembly: constants + transcoder + `BasisWorker`) and copies the wasm. `engine.ts` `StaticKTX2Loader.init()` fetches the wasm and starts that same-origin worker. Root `basis_transcoder.js` deleted (inlined).
- `public/_headers`: site `script-src 'self' 'wasm-unsafe-eval' ...` (no `'unsafe-eval'`), `worker-src 'self'` (no blob:). New rule below `/*`: `/3d/basis/*` with `! Content-Security-Policy` then `default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'`.
- Verified with `wrangler pages dev dist` (real Pages `_headers` engine): `/` has the site policy only, the worker has only its own policy. Headed Edge: home EN + AR 11/11 kit GLBs 200 (KITS has 11 since `b/system` was dropped), 0 CSP violations, 0 EvalError, 0 glb warnings.
- Still to do on UAT: confirm on the real edge in a browser (Cloudflare-injected scripts, see memory).

## Stills
- 8 `public/journey/*.webp` re-rendered from the final scenes (`__journey.still(1280,720)` at each overlay rest, 16-43 KB each). Sheet checked.
- Overlay `.jr-still` imgs now use `data-src`; only reduced motion (`.jr--static`) sets `src`. Measured: 3D tier 0 webp requests; `?tier=0` stills mode 5 (current + ahead); reduced motion 8; no-JS/prerender markup has none.

## Cleanup + S7
- Deleted root `public/3d/{laptop,logo,phone}{,-mobile}.glb` + their manifest keys (no code refs). `build:3d` default kits now `a,b` (`--kit=shared` still rebuilds them). `b/system` is still in the manifest/public but unused (assets agent to prune).
- S7: logo halo 17x8.5 at 0.5 to 20x10 at 0.72; far skyline drops two phones (4 to 2 far objects).

## Gates (merged branch, final dist)
| Gate | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npm run build` | pass, 66 sitemap URLs |
| `check-seo.mjs` | OK |
| `layout-audit.mjs` (pages, 144 jobs) | 0 issues (61 overlap-deco, known) |
| `perf/layout-audit.mjs` (home) | 12 viewports x EN/AR: 0 issues |
| em dash grep over `dist` | empty |
| Headed Edge smoke (real `_headers`) | home EN/AR, `?tier=0`, RAL HR EN/AR, article, 404, reduced motion: 0 console errors, 0 CSP |

## Next
1. Perf/feel pass on a quiet machine. 2. UAT browser check of the CSP on the real edge (mkcyber should no longer see `'unsafe-eval'`).
