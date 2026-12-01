# HANDOFF-mobile: real 3D journey on phones (checkpoint 4, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb`. R1 c069060 tiering; R2 38b527d framing; R3 95117a7 settled-frame uploads. R4 below.

## Code R4
- deviceProfile.ts live sampler judges 3D only: `noteGLFrame()` (exported) stamps each drawn journey frame; once the journey
  has drawn, frames it did not draw are skipped by every check (boot, p90, stall), so Work/Services raster compiles and anything
  past the journey never drop the 3D. Stall rule: 3D frames > 50 ms while scrolling, per 2.5 s of 3D scroll time; two windows in a
  row with 3+ each drop a tier (was: any 3 in 5 s). Pages where the journey never draws (low phone stills) keep the old rules.
- `?tier=N&live`: start tier for tests that the live sampler still judges (plain `?tier=N` stays forced, sampler off).
- engine.ts (for the /ral-hr/ `mod` merge): 2 lines, `import { noteGLFrame } from "../lib/deviceProfile"` and the first line of `draw()`.
- Stills hand-off: `.jr--was3d .jrs-img` is stage-sized (was a 116% box, the ~1.2x), and JourneyStills.tsx anchors each still 1:1 at the
  frame it first shows after the drop, then a gentle push-in (scale always covers the drift). Desktop and boot-stills unchanged.
- AR gets its own tall stills: `public/journey/*-tall-ar.webp` (8 files, 229 KB), `stillUrl(k, tall, ar)`; mobile-shots.mjs stills
  renders EN then AR. mobile-shots.mjs webkit takes `WKL=ar/` for AR.

## Checks R4 (preview :4820, free RAM 5.2 GB: run anyway, one browser at a time)
| run | tier | drop% | d60% | worst ms | CLS | tier drop |
|---|---|---|---|---|---|---|
| mid EN | 2>2 | 13.4 | 3.3 | 146 | 0.000 | no |
| mid AR | 2>2 | 15.9 | 2.8 | 118 | 0.000 | no |
| low EN | 1>1 | 20.2 | 2.6 | 167 | 0.000 | no (stills from boot) |
| low AR | 1>1 | 25.0 | 3.4 | 222 | 0.037 | no (stills from boot) |
| desktop EN | 3>3 | 2.5 | 1.9 | 90 | 0.000 | no (R3 dropped at 64.7 s) |
| mid EN ?tier=2&live | 2>2 | 13.7 | 4.4 | 243 | 0.000 | no; 243 ms is the 2D ralhr section (11.2%) |
| low EN ?tier=2&live | 2>2 | 20.9 | 2.2 | 104 | 0.000 | no: 3D ran fine on this GPU (journey 3.1%) |
- Heavy case (mid phone emu, `?tier=2&live`, 20x CPU, scripted scroll in the journey): start 3d, events [{"t":11269,"tier":1,"reason":"stall"}], end mode stills (scrollY 2789, jr jr--was3d jr--stills)
- fade-test EN web / AR auto / EN hr: 0 scroll or layout jumps. Size now close (EN web ~1.09x), but AR auto still sits ~15% of the
  height lower: the still is frozen at the scene key, live is at p (0.665). Residual is camera position, not language or box size.
- WebKit iPhone 13 (393x852, `WKQ=&tier=2`): EN + AR mode 3d, T2 dpr 1.5, 12 calls, 0 console errors; AR sheet framed right.

## Next
1. Hand-off shift: anchor each still's hand-off transform to its key p (engine could expose the projected focus per p), or
   snapshot the live canvas once at the drop and use it for the current scene.
2. mid EN d60 3.3 / 4.4 across two runs: the worst frames are the 2D ralhr and services sections, not the 3D (journey 3.8-3.9%).
3. Merge with the /ral-hr/ `mod` branch: engine.ts conflicts limited to the 2 lines above.
