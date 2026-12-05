# 2. The 3D pipeline

Procedural models in Blender, lighting baked into one texture per asset, shipped as meshopt + KTX2 GLBs in two tiers (desktop and `-mobile`). Runtime is unlit `MeshBasicMaterial`: no lights, no PBR, same cost on a phone as on a gaming PC. Sources: `docs/redesign/v2/PIPELINE.md`, `art/3d/`.

## Tools (user installs, no admin)
| Tool | Where |
|---|---|
| Blender 5.3.0 portable | `%LOCALAPPDATA%/Programs/Blender/` (override with `BLENDER_BIN`) |
| KTX-Software 4.4.2 (`ktx`) | `%LOCALAPPDATA%/Programs/KTX-Software/app/bin` (auto-found) |
| npm dev deps | `three`, `@gltf-transform/*`, `meshoptimizer`, `playwright-core` |
winget installs need a UAC prompt and fail silently in agents: use portable or user installs.

## Scenes (kits)
| Kit | Scripts | Assets |
|---|---|---|
| A (journey scenes 0 to 3 + logo) | `art/3d/scenes/a/*.py` + `build.mjs` | `slab`, `tunnel`, `blueprint`, `laptop`, `monitor`, `desk`, `phone`, `logo` (plus `ralkit.py`) |
| B (scenes 4 to 7) | `art/3d/scenes/b/*.py` + `build.mjs` | `phones`, `graph`, `ralhr` (`system` diorama exists but was dropped from the runtime `KITS`) |

`phones` is four different handsets, shape only, no brand marks (2026-12-05): `S4_P0` iPhone look (Dynamic Island), `S4_P1` Galaxy S Ultra look (punch-hole, square corners), `S4_P2` Pixel look (camera bar), `S4_P3` Galaxy Z Flip look (open, 22:9). Each bakes into one quadrant of a 2048 atlas. Body and screen sizes live in `phones.py` MODELS and must match `PHONE_MODELS` in `src/three/world.ts`. The RAL HR phone (home S6 and `/ral-hr/`) reuses `S4_P1`. Front-camera parts sit 0.005 above the screen or the screen's polygonOffset hides them.
| shared (first proof) | `art/3d/blender/{laptop,phone,logo}.py` + `art/3d/build.mjs` | no longer used by the site (`--kit=shared`) |
- `art/3d/blender/common.py`: bpy helpers (rounded boxes, logo curve, studio rig, unwrap, bake, tonemap, export).
- `python art/3d/trace_logo.py` re-traces the RAL wordmark PNG to `art/3d/src/logo_contours.json`.
- Each kit has `proof.html` / `proof.mjs` (proof scene with HUD) and `measure.mjs`.

## Bake and export
- Cycles GPU bake, 128 samples by default (`--samples=256` for more). Bakes ignore the denoiser, so raise samples if noisy.
- Light rig: lavender key + top softbox, vivid purple rim right, lavender rim left, violet gradient world. Bakes are float, auto-exposed (99.5th percentile) and tonemapped to sRGB in Blender, so the renderer uses no tone mapping.
- Tier downscaling happens in Blender (`export_tiers`), because sharp's `resize` fails on this machine (libvips colourspace error).
- Laptop lid is baked open at 112 degrees; animate `Laptop_Lid.rotation.x` (0 = closed). Negative-scale mirrors flip winding (the laptop screen is built `normal_up=True`).

## Compression (gltf-transform in each `build.mjs`)
Unlit materials, dedup, `prune({ keepAttributes: true })`, weld, KTX2, meshopt. ETC1S for colour; UASTC where gradients band (the logo). `keepAttributes` matters: screens ship untextured, and a plain `prune()` deletes their UVs, so screenshots then sample one texel and look blank.

## Commands
| Command | Does |
|---|---|
| `npm run build:3d` | kit A + kit B: bake, compress, merge manifest (`art/3d/build-all.mjs`) |
| `npm run build:3d -- --skip-blender` | recompress only, from `art/3d/out/raw/` |
| `npm run build:3d -- --kit=a --only=logo` | one asset of one kit (`--only` is per kit) |
| `npm run build:3d -- --manifest-only` | re-merge `public/3d/{a,b}/assets.json` only |
| `node art/3d/measure.mjs <outDir>` | headed Edge fps at 1x and 4x CPU + screenshots |
`art/3d/out/` (raw GLBs, baked PNGs, Blender logs) is gitignored.

## Manifest
`public/3d/manifest.json` merges each kit's `assets.json` as `a/<name>` and `b/<name>`, shape `{ desktop|mobile: { file, bytes, tris, texture, nodes } }`. Node names (for example `Laptop_Screen`, `Phone_Screen`, `Laptop_Lid`) are how the runtime finds screens and pivots.

## Basis worker gotcha
three's Basis transcoder calls `new Function`. Stock `KTX2Loader` runs it in a `blob:` worker that inherits the page CSP, so the whole site would need `'unsafe-eval'`. Fix (be4e2e2, 2026-11-30): `scripts/build-ktx2-worker.mjs` (first step of `npm run build`) assembles `public/3d/basis/ktx2-worker.js` from the installed three and copies `basis_transcoder.wasm`; `engine.ts` `StaticKTX2Loader` loads it as a same-origin worker; `public/_headers` gives `/3d/basis/*` its own worker-only CSP, so the site CSP keeps only `'wasm-unsafe-eval'`. One transcoder pool is shared by kits and screenshots and disposed after loading. After a local build run `git checkout -- public/3d/basis/ktx2-worker.js` so the regenerated file does not show as a change.
