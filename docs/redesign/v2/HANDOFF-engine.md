# HANDOFF: v2 3D journey engine (branch `v2-engine`)

## Done
- `src/three/bus.ts`: one config (damping k1 4.7 / k2 9.8, overlay windows, rests, scene starts). No three import.
- `src/three/world.ts`: 8 procedural islands (prompt slab + glyph burst, data tunnel, blueprint-to-laptop sweep + portal flash, 3-monitor studio, phone fan + mint dots, automation graph + mint pulses, RAL HR monitor/phone/cards, circuit city + rail trace + logo). Unlit shaders, exp2 fog, gradient sky, no lights or shadows.
- `src/three/engine.ts`: renderer, CatmullRom rail (KEYS in world.ts), portrait fov/distance fix, composite pass on T2+ (MSAA RT, vignette, dither, velocity chroma, flash), adaptive DPR (0.6 to 1, 2 s windows), half-rate when settled, `compileAsync` warm-up, `ral:tier` downgrade.
- Real shots from `public/shots/manifest.json` (webp, ImageBitmap, idle `initTexture`); full-page shots scroll inside the S3 monitors. GLBs (laptop, phone, logo) on T2+ via GLTF + KTX2 + meshopt replace the procedural bodies.
- `src/components/Journey/*`: sticky stage, HTML hero + 8 EN/AR lines, HUD, one gsap.ticker loop, settle-snap, static fallback markup.
- `App.tsx`: Journey replaces PromptToProduct (deleted). Lenis lerp 0.2 on all desktops, `autoRaf:false`, prioritized ticker, `lagSmoothing(0)`. `.p2p-btn` styles moved to Journey.css (Sections.tsx uses them).
- `scripts/perf/journey-shots.mjs <outDir> [url] [p,p,..]`: headless Edge smoke, key frames, GLSL error hook.

## Numbers (headless Edge, 960x540, T3)
- 0 console errors. Heaviest frame (city): 64 draw calls, 122k tris. Engine chunk 145 KB gz (loaders split out).
- `npm run build` passes (tsc + SSR prerender).

## Remaining
1. feel.mjs: desktop on the 144 Hz primary (<2% drops, no frame >50 ms) and mid emulation (<8%). NOT run yet.
2. Stills: `public/journey/{idea,scope,web,apps,auto,hr,launch,end}.webp` via `__journey.goto(rest)` + `__journey.still(1280,720)`. The static fallback 404s its images until then.
3. Merge `origin/redesign-2027` for ART-DIRECTION.md, then polish against its rubric. Only 0, 0.29, 0.432, 0.975 were reviewed; check 0.16, 0.555, 0.665, 0.78 too.
4. Mobile portrait and AR/RTL pass. Web rests shift the camera so monitors sit right of the copy; AR copy is on the right, so mirror that offset for RTL.
5. Optional T3 bloom (skipped for now).

## Gotchas
- three ShaderChunks have no trailing newline: anything after an `#include` on the same line breaks compile. MV/OUT strings now end in newlines; keep it that way.
- `compileAsync` hides three's shader error log: use the hook in journey-shots.mjs.
- App.tsx uses CRLF. The worktree shell policy rejects compound commands (`&`, subshells): run plain commands.
- Debug: `?jdebug` exposes `window.__journey {goto(p|null), still(w,h), ready(), stats()}`; `?tier=0..3` forces a tier.
