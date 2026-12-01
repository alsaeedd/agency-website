# HANDOFF-mobile: real 3D journey on phones (checkpoint 6, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb`. R1 c069060 tiering; R2 38b527d framing; R3 95117a7 uploads; R4 a515357 sampler; R5 11902ce hand-off snapshot. R6 = measurements only, no code change.

## Carried over
- engine.ts edits for the /ral-hr/ `mod` merge: still 2 lines only (`import { noteGLFrame }` + first line of `draw()`). R6 adds none.
- `?tier=N&live` = start tier with the sampler on. Journey loop: gsap.ticker; `if (!inView) return` (IO rootMargin 50px) already stops
  engine.frame and stills.frame once the journey is off screen; GLB uploads only drain inside frame(), so nothing GPU-side runs out of view.
  Canvas stays a (culled, off-screen) layer and keeps its textures; parking it was NOT done: no evidence it costs the 2D sections.

## R6 findings (mid EN, :4820, one browser at a time)
| run | drop% | d60% | worst ms | CLS | work / services / ralhr max ms |
|---|---|---|---|---|---|
| ?tier=1 (T1 stills + T1 2D) | 21.4 | 2.4 | 181 | 0.034 | 76 / 28 / - |
| 3D, traced | 21.3 | 3.5 | 118 | 0.000 | 97 / 118 / - |
| 3D | 13.9 | 4.0 | 257 | 0.000 | 83 / 118 / 257 |
| 3D + ?sw | 12.4 | 2.9 | 132 | 0.000 | 90 / 118 / - (warm-up started, 0 slots before first touch) |
| --no3d (T2 stills, same tier) | 13.2 | 3.6 | 243 | 0.034 | 83 / 111 / 243 |
- The 3D does NOT slow the 2D sections: --no3d (same tier 2) has the same Work/Services/ralhr frames. The ?tier=1 gap comes from the
  lighter T1 2D styles, not from the 3D. Premise of the R6 brief is false.
- Trace: every long frame below the journey is one CrGpuMain RendererRasterWorker task (70-115 ms) = first GPU raster of the section
  plus Skia Graphite/Dawn pipeline compiles (CreatePipelineAsync, FXC, 200-320 ms summed per gap). Top 3: services 118, work 97, work 97.
  Intermittent worst: ralhr first raster 243-257 ms (in 2 of 4 T2 runs), the real cause of the d60 swing (3.3 to 4.7).
- These compiles are Edge-on-Windows Graphite (D3D11 FXC); real Android Chrome (Ganesh/GL, program cache) differs. Harness caveat.

## AR hand-off brightness
- fade-test still: ar@0.665 lum 39.4 to 48.1 (EN 0.43 and 0.78 flat). Tried "keep a part-faded still opaque when nothing is loaded under
  it" (JourneyStills frame): no change, reverted. Not the crossfade window. Next suspects: engine.still() snapshot skips the composite
  pass (grading/vignette), or the 0.665 scene's AR tall still differs. Frames: scratchpad fade/f-0.665-*.jpg, cmp.jpg (regenerate).

## Next
1. ralhr + services first raster on T2 phones (bg-blobs, cards): find the costly draw (DPR 3 tiles, blur/shadow) and cheapen it for
   coarse T2 only with no visible change, or pre-raster just that section once the journey reaches its last scene.
2. AR 0.665 brightness: diff engine.still() vs the live draw path (composite pass) before touching stills CSS.
3. Merge with the /ral-hr/ `mod` branch (engine.ts conflicts limited to the 2 R4 lines).
