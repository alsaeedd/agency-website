# HANDOFF: v2 3D journey engine (branch `v2-engine`)

## Done
- `src/three/bus.ts`: one config (damping k1 4.7 / k2 9.8, overlay windows, rests, scene starts). No three import.
- `src/three/world.ts`: 8 procedural islands (prompt slab + glyph burst, data tunnel, blueprint-to-laptop sweep + portal flash, 3-monitor studio, phone fan + mint dots, automation graph + mint pulses, RAL HR monitor/phone/cards, circuit city + rail trace + logo). Unlit shaders, exp2 fog, gradient sky, no lights or shadows.
- `src/three/engine.ts`: renderer, CatmullRom rail (KEYS in world.ts), portrait fov/distance fix, composite pass on T2+ (MSAA RT, vignette, dither, velocity chroma, flash), adaptive DPR (0.6 to 1, 2 s windows), half-rate when settled, `compileAsync` warm-up, `ral:tier` downgrade.
- Real shots from `public/shots/manifest.json` (webp, ImageBitmap, idle `initTexture`); full-page shots scroll inside the S3 monitors. GLBs (laptop, phone, logo) on T2+ via GLTF + KTX2 + meshopt replace the procedural bodies.
- `src/components/Journey/*`: sticky stage, HTML hero + 8 EN/AR lines, HUD, one gsap.ticker loop, settle-snap, static fallback markup.
- `App.tsx`: Journey replaces PromptToProduct (deleted). Lenis lerp 0.2 on all desktops, `autoRaf:false`, prioritized ticker, `lagSmoothing(0)`. `.p2p-btn` styles moved to Journey.css (Sections.tsx uses them).
- `scripts/perf/journey-shots.mjs <outDir> [url] [p,p,..]`: headless Edge smoke, key frames, GLSL error hook.

## Numbers (round 2, feel.mjs on vite preview, real wheel, 145 Hz)
- Desktop T3: wheel 3.1% drop, pad 0.4%, keys 0.4%; journey section itself 0.3%. Drops sit in non-journey sections (work 10.9%, services 14.8%) + 4 LoAF 73 to 83 ms with no script attribution (style/paint, not ours).
- Mid (4x, T2) 14.6% drop (journey 14.4%, work 35%); low (6x, T1) 35.3% (journey 45%, work 84%). LoAF top = gsap ticker (whole ticker: ScrollTrigger + Lenis + journey).
- Isolated engine sweep (scratch jr.cjs prof, goto 0.1 to 0.95 in 5 s, 390x844 dpr3): T2@4x 1.6% drop, T1@6x 1.3%, but one 110 to 118 ms hitch. getProgramInfoLog was 140 ms of it: fixed (checkShaderErrors only on ?jdebug). Remaining hitch is likely first-render geometry upload of islands hidden at boot (WIN visibility).
- 0 console errors, 0 404s. Build passes.

## Done this round
- engine.ts: renderer.debug.checkShaderErrors = ?jdebug only (kills sync shader-log stalls).
- Journey.tsx: overlay visibility/pointerEvents written only on flip.
- public/journey/{idea,scope,web,apps,auto,hr,launch,end}.webp rendered from the real engine at T3 1280x720 (23 to 150 KB). AVIF skipped (canvas cannot encode it).

## Remaining (in order)
1. Boot warm-up: render once with every island visible (showAll) before reveal so geometry uploads do not hitch mid-scroll; re-run feel. Then attribute mobile drops in the gsap ticker (ScrollTrigger of other sections vs journey) with a CDP trace on mid; targets desk <2%, mid <8%, no frame >50 ms, settle <350 ms (settle not measured yet).
2. Check the stills visually (scope/auto are 24 KB, may be too dark) and with ?tier=0 and WebGL off.
3. Rubric pass (ART-DIRECTION.md lives on origin/redesign-2027: git show it to a scratch file) for all 8 rests at 1440x900 + 390x844; scratch/jr.cjs review mode does goto + screenshot per rest. Not started.
4. Mobile portrait + AR/RTL at 390 and 768 (mirror the web-rest camera offset for RTL). Not started.
5. Optional T3 bloom.
- Note: another agent worktree (a7b23) holds local branch v2-engine and runs previews on 4317/4391; use other ports. This round pushed from local branch v2-engine-afb to origin/v2-engine.

## Gotchas
- three ShaderChunks have no trailing newline: anything after an `#include` on the same line breaks compile. MV/OUT strings now end in newlines; keep it that way.
- `compileAsync` hides three's shader error log: use the hook in journey-shots.mjs.
- App.tsx uses CRLF. The worktree shell policy rejects compound commands (`&`, subshells): run plain commands.
- Debug: `?jdebug` exposes `window.__journey {goto(p|null), still(w,h), ready(), stats()}`; `?tier=0..3` forces a tier.
