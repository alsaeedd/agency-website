# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 2

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. tsc 0. Progress about 40%.
/ral-hr/ hero = 3D journey on the shared engine (8 chapters, real HR screenshots, `a/monitor` + `a/phone` kits on T2+). Sections below the journey unchanged (all CTAs, ids, SEO kept).
Round 2 (shots in scratchpad `r2a` before, `r2b` after; scripts `hrshots.mjs`, `sheet2.mjs`, `hrrm.mjs`):
- Panel rests (run, wps, sio, eos, app) stand 25% further back in `worldHr.ts` KEYS_EN: at 1440 the monitor now clears the copy column (it ran under the copy), at 390 it no longer touches the edges.
- Hero monitor vs sub: clear at 1440. Payslip fan: framed well at 1440 and 390.
- Phone stills (tier 1): shot centred between nav and copy, aspect 1.25 (was pinned under the nav with a dead band).
- Engine stats at rest: 18 draw calls, 7.9k tris, 0 drops (1440 T3, 390 T2).

## Still open (seen in r2b)
1. End chapter at 1440: centred closing copy still sits over the lower part of the 5-screen arc. Fix in HR keys (raise look target less, pull back more) or give the end copy a floor scrim; check 390 stays good.
2. Portal flash (p 0.104): chapter-1 copy fades in over the white flash; delay the `run` copy `in` to about 0.115 or darken the flash tail.
3. Reduced motion stack: lower chapter shots looked empty in a full-page capture (lazy images, no scroll). Verify by scrolling; if real, set `loading="eager"` on the first 3 and `fetchpriority="low"` on the rest.
4. AR shots need the BUILT site: `/ar/ral-hr/` only exists after prerender (dev serves the home page there). Use `npm run build` + `npx vite preview --port 4830`.
5. Dev-only 403s on @fontsource fonts (node_modules junction outside the worktree fs.allow). Not a prod issue.

## Next, in order
1. Fix items 1-3, re-shoot 1440, 390, 390 AR (built), tier=1, reduced motion.
2. Sticky story for `#month` (not started): wrap `.hp-chs` in `.mo-story` (330vh) with a sticky 100vh `.mo-stage`; the 3 `Ch` articles stack in one grid cell and crossfade by one `addScene` progress (x = p*3 - (i+0.5), clamp ends, o = clamp01(1 - (|x| - 0.38)/0.24), translateY by x); big day number 01 / 25 / 31 rolls; rail scale. Only active chapter gets pointer-events. Wps: run on becoming active (prop) instead of `useOnView`. Desktop (>= 900px) only; phones and `isStatic()` keep the stacked flow. Then the same for `#demo` (ScreenTour) and `#app` (Pocket).
3. Blender HR kit `art/3d/scenes/c/` (glass frame without stand, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
4. Perf: feel.mjs on /ral-hr/ (desktop, oldlap, mid, low) with `.perf-lock`; needs free RAM > 6 GB (was 5.1 GB this round, so not run). Targets PERF-FINAL: d60 < 4%, CLS < 0.05.
5. Bundle: engine statically imports the home world into the HR chunk; consider a lazy split.
6. AR copy: chapter lines need a native read (run, wps note, sio, eos, tags).

## engine.ts changes (additive only, unchanged this round; merge with the mobile-tiering agent)
1. Imports aliased: `buildWorld as homeWorld, KEYS as HOME_KEYS, type World, type WorldCtx`; `OVERLAYS as HOME_OVERLAYS, SCENE_STARTS as HOME_STARTS, type OverlayWin`.
2. `EngineOpts.mod?: JourneyMod` + exported `interface JourneyMod { buildWorld, keys, overlays, sceneStarts, mood?, kits? }`.
3. Top of `createEngine`: `const M = o.mod, buildWorld = M?.buildWorld ?? homeWorld, KEYS = ..., OVERLAYS = ..., SCENE_STARTS = ...` (shadowing, no body line changed).
4. `const MOOD = M?.mood ?? [` and `const KITS = M?.kits ?? [`.
Note: place() keeps the home windows (lens shift sx 0.3 on landscape, portrait step-back, orbit 0.255-0.33, end settle > 0.94); HR keys are laid out to use them.
