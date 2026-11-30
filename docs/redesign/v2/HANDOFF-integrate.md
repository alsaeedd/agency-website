# HANDOFF: v2-integrate (2026-11-30)

Branch `v2-integrate` = `origin/redesign-2027` + `--no-ff` merges, in order:
`origin/v2-assets` -> `origin/v2-pages` -> `origin/v2-home` -> `origin/v2-engine` (engine at its current state; re-merge after its composition round).

## Conflicts
None. Git auto-merged `src/App.tsx` (engine hero slot + home section list are separate hunks). Result: `Journey` hero, then Work, Services, Process, RalHrBlock, Clients, Closing.

## Dead code
- `src/components/p2p/*` already deleted by engine; ralhr `Demo`, `Payday`, `screens` (old mocks) already deleted by pages.
- Import scan over `src/` + `scripts/`: no unreferenced files left (only entry points: `main.tsx`, `ralhr/main.tsx`, `entry-server.tsx`, `vite-env.d.ts`). Nothing deleted this round.
- Not touched (assets boundary): `public/3d/{laptop,logo,phone}*.glb` at the root are still listed in `public/3d/manifest.json`; the engine loads only `a/*` and `b/*` kits. Assets agent to confirm and prune.

## CSP (`public/_headers`, line 33)
- `script-src`: added `'unsafe-eval' 'wasm-unsafe-eval'`
- `worker-src 'self' blob:` (new directive)
- `connect-src`: added `blob:` (GLTFLoader fetches embedded KTX2 images via blob: URLs)
- `img-src`: added `blob:`
- WHY `'unsafe-eval'`: three's `basis_transcoder.js` (Emscripten embind) calls `new Function` inside the KTX2 blob worker. With only `'wasm-unsafe-eval'`, every KTX2 kit failed (EvalError x4). All 24 kit GLBs use `KHR_texture_basisu`.
- DECISION FOR OWNER before prod: `'unsafe-eval'` weakens the CSP (mkcyber may flag it). Clean alternative (engine round): after `await ktx2.init()`, set `ktx2.workerSourceURL` to a static same-origin worker file under `/3d/basis/`, and give that path its own CSP in `_headers` (`! Content-Security-Policy` then a worker-only policy with `'unsafe-eval'`), then drop `'unsafe-eval'` from the site policy.

## Gates (merged branch)
| Gate | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npm run build` (SSR + prerender) | pass, 66 sitemap URLs |
| `node scripts/check-seo.mjs` | OK (sitemap 66, xhtml:link 198, llms.txt no em dash) |
| `scripts/layout-audit.mjs` (pages) | 0 layout issues; 61 overlap-deco (known decorative), 2 console + 2 request = Google AdSense report-only frame-ancestors / ORB (external, known) |
| `scripts/perf/layout-audit.mjs` (home) | 12 viewports x EN/AR: 0 issues |
| `grep -rI "—" dist` | empty |
| Headed Edge smoke, real CSP injected | home EN+AR, RAL HR EN+AR, article, 404: 0 console errors, 0 CSP violations; home: 12 GLBs 200, basis wasm 200, 26 shots loaded, real screenshots on monitors |

## Setup notes
- Worktree `node_modules` is a junction to another worktree with the same lockfile (main checkout lacks `@types/three`, so `tsc` fails there). Main checkout needs `npm i` before building v2.
- Perf/feel not run (by instruction). Next: quiet-machine perf pass, then UAT check of the CSP in a real browser (Cloudflare edge-injected scripts).
