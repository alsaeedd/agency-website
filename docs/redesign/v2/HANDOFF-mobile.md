# HANDOFF-mobile: real 3D journey on phones (checkpoint 5, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb` (ff to redesign-2027 cea39ad). R1 c069060 tiering; R2 38b527d framing; R3 95117a7 uploads; R4 a515357 sampler. R5 below.

## R4 recap
- deviceProfile.ts live sampler judges only drawn 3D frames (`noteGLFrame()`); `?tier=N&live` = start tier with the sampler on.
- engine.ts edits for the /ral-hr/ `mod` merge: still 2 lines only (`import { noteGLFrame }` + first line of `draw()`). R5 adds none.
- AR tall stills `public/journey/*-tall-ar.webp`; mobile-shots.mjs stills renders EN then AR.

## R5 findings and code
- First-visit "reload" on UAT: NOT a reload. Fresh-profile phone probe (scratchpad navprobe.cjs, Edge mid phone, 2 visits x 2 runs):
  one main-frame navigation per visit, nav type `navigate`, one document response, no console errors. Two things replace content
  after load and explain the lost Playwright page: (1) main.tsx uses `createRoot`, so React throws away the prerendered DOM (h1 node
  replaced ~0.1-0.3 s in), every visit; (2) AdSense (ads-loader.js, load + idle) adds ad iframes (zrt_lookup, ads, sodar, recaptcha)
  0.6-0.9 s after load on a cold cache, ~0.1 s when cached (the "clean" second visit). No fix needed; hydrateRoot is a separate,
  riskier change (tier and language dependent markup) if ever wanted.
- Stills hand-off fixed: Journey.tsx onTier takes one `engine.still()` snapshot of the live view (DPR min(dpr,1.5)) and
  `createStills(stage, snap)` uses it as the current scene's image; later scenes load the baked stills. No engine.ts change.
  fade-test + row-profile compare (live frame vs stills frame): vertical shift 0% at EN 0.43, AR 0.665, EN 0.78 (was ~15% AR).
  AR 0.665 frames still differ in brightness (lum 39 to 48): likely the stills back glow / front haze layers; check by eye.
- d60 (task 3): not changed. Worst mid EN frames are first raster of Work/Services/ralhr 2D sections, not the 3D. No cheap safe win found
  within budget; candidates: content-visibility on below-journey sections for tier 2 only, or idle pre-raster of the next section.

## Checks R5 (preview :4820, one browser at a time)
| run | tier | drop% | d60% | worst ms | CLS | tier drop |
|---|---|---|---|---|---|---|
| mid EN | 2>2 | 15.0 | 4.7 | 278 | 0.000 | no |
| mid AR | 2>2 | 14.1 | 2.5 | 111 | 0.000 | no |
| low EN | 1>1 | 19.9 | 2.9 | 160 | 0.042 | no (stills from boot) |
| desktop EN | 3>3 | 2.4 | 1.8 | 97 | 0.000 | no |
- fade-test: 0 scroll or layout jumps, all three end in mode stills.

## Next
1. mid EN d60 4.7 (runs vary 3.3 / 4.4 / 4.7): target the 2D sections below the journey on tier 2 phones only.
2. Eyeball AR auto hand-off brightness step; consider fading the haze layers in after the hand-off.
3. Merge with the /ral-hr/ `mod` branch (engine.ts conflicts limited to the 2 R4 lines).
