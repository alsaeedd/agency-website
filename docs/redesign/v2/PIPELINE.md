# 3D asset pipeline (v2)

Procedural models in Blender, lighting baked into one texture atlas per asset, shipped as
meshopt + KTX2 GLBs in two tiers. Runtime uses MeshBasicMaterial only (no lights, no PBR), so cost is
the same on a weak phone as on a gaming PC.

## Run

| Command | What it does | Time (RTX 5060) |
|---|---|---|
| `npm run build:3d` | bake all 3 assets in Blender, compress, write `public/3d/` | ~55 s |
| `npm run build:3d -- --skip-blender` | recompress only (reuses `art/3d/out/raw/`) | ~5 s |
| `npm run build:3d -- --only=logo --samples=256` | one asset, higher bake quality | ~20 s |
| `python art/3d/trace_logo.py` | re-trace the RAL wordmark PNG to `art/3d/src/logo_contours.json` | 1 s |
| `node art/3d/measure.mjs <outDir>` | headed Edge, fps at 1x and 4x CPU throttle, screenshots | ~40 s |
| `npx vite` then `/art/3d/proof.html` (`?tier=mobile`, `?dpr=1`) | proof scene with HUD | |

Tools (all user-level, no admin): Blender 5.3.0 portable at `%LOCALAPPDATA%/Programs/Blender/`,
KTX-Software 4.4.2 at `%LOCALAPPDATA%/Programs/KTX-Software/app/bin` (build.mjs finds both; override
with `BLENDER_BIN`). npm dev deps: three 0.170, @gltf-transform 4.5.1, meshoptimizer, playwright-core.

## Layout

- `art/3d/blender/common.py` shared bpy helpers: rounded boxes, logo curve, studio rig, unwrap, bake, tonemap, export.
- `art/3d/blender/{laptop,phone,logo}.py` one script per asset (`blender -b -P x.py -- size=2048 sizes=2048,1024`).
- `art/3d/build.mjs` Blender then gltf-transform: unlit materials, dedup, prune (keepAttributes), weld, KTX2, meshopt.
- `public/3d/<name>.glb` desktop, `<name>-mobile.glb` mobile, `manifest.json` (bytes, tris, node names), `basis/` transcoder.
- `art/3d/out/` (gitignored): raw GLBs, baked PNGs, Blender logs.

## Assets

| Asset | Tris | Desktop | Mobile | Nodes for runtime |
|---|---|---|---|---|
| laptop | 9.5k | 429 KB (2048 ETC1S) | 226 KB (1024 ETC1S) | `Laptop_Base`, `Laptop_Lid` (hinge pivot), `Laptop_Screen` |
| phone | 2.3k | 89 KB (1024 ETC1S) | 50 KB (512 ETC1S) | `Phone`, `Phone_Screen` |
| logo | 17.6k | 837 KB (1024 UASTC) | 242 KB (512 ETC1S) | `RAL_Logo` |
| total | 29.4k | 1.36 MB | 0.52 MB | + 0.58 MB basis transcoder (cached once) |

Baked PNGs before compression are 2.5 to 4.7 MB at 2048 (over the 1-2 MB target at that size; the 1024
tier inputs are 0.7 to 1.7 MB). The logo is the UASTC hero because its glow gradients band in ETC1S.

## Performance (proof scene, Edge, 1280x720, RTX 5060, 144 Hz display)

| Tier | fps 1x | fps 4x CPU throttle | CPU ms/frame (4x) | GPU mem est. | Draw calls |
|---|---|---|---|---|---|
| desktop | 144 (vsync cap) | 134 to 144 | 1.7 to 2.3 | 11 MB (24 MB with a 2048 screenshot) | 27 |
| mobile | 144 (vsync cap) | 138 to 144 | 1.9 to 2.1 | 5 MB | 27 |

Scene totals include reflection copies and rim overlays (82k tris drawn). Not yet measured on a real
low-end phone; next step is a mid Android plus an iGPU laptop.

## Look notes (honest)

- Lighting is a Cycles bake: lavender key + top softbox, vivid purple rim right, lavender rim left,
  violet gradient world. Bakes are float, auto-exposed (99.5th percentile) and tonemapped to sRGB.
- Proof scene adds cheap runtime dressing: fresnel rim + moving light sweep (additive overlay mesh),
  mirrored-copy floor reflection, violet glow pool, backlight sprites, fog, 900 dust particles (350 mobile).
- Screens show real screenshots (`public/shots/aljawhara-*`, fallback `public/assets/work/*-800.webp`,
  final fallback a branded canvas), so they are never blank.
- Versus igloo.inc: clean "product on a stage" shot, not igloo-class yet. The logo reads as frosted
  lavender acrylic rather than deep glass; the laptop body is a slightly flat lavender-grey; no bloom,
  no refraction, no DOF. Next pass: darker glass with a matcap/env reflection map, bloom on desktop
  tier only, a darker space-black laptop, Workers AI (flux-1-schnell) backdrop texture, KTX2 screenshots.

## Gotchas

- Runtime screenshot textures need `texture.flipY = false` (glTF UV convention). Screen UVs run 0..1,
  left to right and top to bottom; crop with `repeat/offset` for other aspect ratios.
- `prune()` deletes texcoords not used by a texture. Screens ship untextured, so build.mjs uses
  `prune({ keepAttributes: true })`. Without it screens sample one texel and look blank.
- sharp 0.34/0.35 on this machine fails in `resize` (libvips colourspace error), which also breaks the
  `toktx({resize})` path. Tier downscaling therefore happens in Blender (`export_tiers`), not in Node.
- Cycles bakes ignore the denoiser. We use 128 GPU samples plus margin; raise `--samples` if noisy.
- Mirroring a mesh with a negative scale flips its winding. The laptop screen is built `normal_up=True`
  for that reason (it faces -Z after the X mirror).
- Lid open angle is baked at 112 degrees; animate `Laptop_Lid.rotation.x` (0 = closed). Lighting stays
  baked for the open pose, which is fine for small swings.
- winget Blender/KTX installs need a UAC prompt and fail silently in agents; portable/user installs avoid that.
- Vite dev may full-reload once after new deps are optimised; measure.mjs can hit that on the first run.
