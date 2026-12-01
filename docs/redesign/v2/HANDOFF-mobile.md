# HANDOFF-mobile: real 3D journey on phones (checkpoint 7, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb`. R1 c069060 tiering; R2 38b527d framing; R3 95117a7 uploads; R4 a515357 sampler; R5 11902ce hand-off snapshot. R6 + R7 = measurements only, no code change kept.

## Carried over
- engine.ts edits for the /ral-hr/ `mod` merge: still 2 lines only (`import { noteGLFrame }` + first line of `draw()`). R7 adds none.
- `?tier=N&live` = start tier with the sampler on. Journey loop stops engine.frame/stills.frame off screen; GLB uploads drain only inside frame().
- 3D does not slow the 2D sections (R6: --no3d at the same tier gives the same Work/Services/ralhr frames).

## R7 ralhr first raster (mid, T2)
- Headless probe (wheel into #ralhr, ?tier=2, no3d) never reproduced the long GPU frame (rAF max 14-35 ms, CrGpuMain max 3-5 ms) in any variant:
  base, will-change off, images hidden, shadows off, gradient title + ::before off, first screen only.
- Only signal: the 4 stacked hidden .hr-screen layers (opacity 0 + will-change) carry ~220 ms of image decode (first-screen-only: 600 to 380 ms). src/lib/predecode already decodes Shot images ahead.
- Tried: hidden screens `visibility: hidden` on weak coarse phones, warmed one per idle slot once the stage is on screen (scrub un-hides early).
  feel mid EN x3 + AR: ralhr long frame still in 2 of 4 runs (278, 222 ms) vs R6 2 of 4 (243-257). No gain, reverted.
- Next: one traced bad run (`feel.mjs --trace --trace-profiles mid`), read the ralhr long frame's GPU children. If it is Graphite/Dawn pipeline
  compiles (FXC) it is an Edge-on-Windows harness artefact (Android Chrome has a GL program cache): weigh that before touching CSS.
- Services 104-125 ms in every run: same class of first raster, not looked at in R7.

## R7 feel (build with the tried warm-up, :4821, --patterns wheel; tier = start>end)
| run | drop% | d60% | worst ms | CLS | tier |
|---|---|---|---|---|---|
| mid EN 1 | 13.7 | 5.2 | 278 (ralhr) | 0.000 | 2>2 |
| mid EN 2 | 12.8 | 3.1 | 125 (services) | 0.000 | 2>2 |
| mid EN 3 | 17.3 | 3.9 | 125 | 0.000 | 2>2 |
| mid AR | 12.9 | 4.2 | 222 (ralhr) | 0.000 | 2>2 |
| low EN | 22.0 | 2.5 | 167 | 0.000 | 1>1 |
| desktop EN | 2.4 | 1.8 | 90 | 0.000 | 3>3 |

## AR hand-off brightness (R7)
- engine.still() does NOT skip the composite: it calls draw(), which runs the rt + vignette/grade/sRGB pass when useComp.
- Probe at ar@0.665, no tier drop: FIRST still() lum 46.5, later still() calls 38.0-38.1, live screen 39 right after the first call and after.
  In an earlier run the live screen read 46.5 before any still() call.
- So the hand-off snapshot holds the pre-call look (46.5) while the live view sits at 39 just after it; the fade then rises 39 to 46-48
  (the 39.4 to 48.1 jump). Either still()'s restore (applySize, shX, rt size, scale) changes the live state, or the scene darkens by itself
  ~3 s after the scroll and the snapshot catches the earlier moment.
- Next: log renderer size, pixel ratio, scale, rt size, shX/shY, camera.projectionMatrix, world.flash before/after still(); take two stills
  back to back. If the restore is the cause, fix it inside still() (minimal engine.ts edit, list it here).

## Next
1. AR still() restore diff above. 2. One traced bad ralhr run. 3. Merge with the /ral-hr/ `mod` branch (engine.ts conflicts: the 2 R4 lines).
