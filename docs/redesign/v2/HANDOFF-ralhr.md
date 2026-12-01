# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 3

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. tsc 0, build 0. Progress about 50%.
Shots from the BUILT site (`npm run build`, `npx vite preview --port 4831 --strictPort`): scratchpad `r3/` (sheet-j1440.jpg, sheet-j390.jpg, sheet-m.jpg). Scripts `r3shots.mjs` (journey EN+AR 1440/390, reduced motion, #month) and `r3op.mjs` (copy opacity probe): copy into the worktree root to run (they need playwright-core), delete after.
Round 3 done:
- Portal flash: flash tail ends 0.112 (worldHr); run copy `in` 0.135 (busHr). Copy fades over [in - 0.022, in], so `in` is FULL, not start. Measured run copy opacity: 0 at 0.095-0.112, 0.24 at 0.12, 1 at 0.135 (1440 EN, 390 AR).
- End chapter: keys 0.89-1.0 look lower, rest pulled back 1.4, plus a floor scrim (`.hj .jr-line--end::before`). 1440 EN/AR: arc rides above the copy. 390: fine.
- Reduced motion: first 3 stills eager, rest fetchpriority low; 7/7 load when scrolled (1440, 390). The r2 "empty" was lazy images in a no-scroll capture.
- #month sticky story (`Month.tsx` useMonthStory, `RalHrPage.css` `.mo-on`): desktop >= 900px and not static/reduced. 330vh track, sticky 100vh stage, 3 chapters in one grid cell crossfade on one addScene progress (full within 0.34, gone by 0.49: never two at once), day number rolls 16vh vs copy 9vh, rail fill (RTL origin right), only the active chapter takes pointer events, Wps runs each time it becomes active (`active` prop; stacked mode keeps useOnView). Checked 1440 EN/AR, 1280x720 (fits), 390 stays stacked.
- Engine stats unchanged: 18 calls, 7.9k tris, 0 drops (1440 T3, 390 T2).

## Still open
1. AR 1440 at 0.41 (WPS): monitor's lower corner touches the copy start; 0.645 close too. Check place() lens shift sx for dir=rtl, or nudge AR keys in hrMod (it gets lang).
2. Month story looks roomy at 1440 (content about 55% of stage height): try `.mo-on .hp-ch-ui` scale 1.1 and day labels on the rail (01 / 25 / 31).
3. In story mode the #oct-25 / #oct-31 anchors land on the stage top (no links to them in src today).
4. Dev-only 403s on @fontsource fonts (node_modules junction outside fs.allow). Not prod.

## Next, in order
1. Fix open 1-2, re-shoot with r3shots.mjs.
2. Same sticky story for `#demo` (ScreenTour) and `#app` (Pocket) in RealScreens.tsx, reusing the useMonthStory pattern (consider lifting it into a shared hook in ralhr/).
3. Blender HR kit `art/3d/scenes/c/` (glass frame without stand, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
4. Perf: feel.mjs on /ral-hr/ (desktop, oldlap, mid, low) with `.perf-lock`; needs free RAM > 6 GB. Targets PERF-FINAL: d60 < 4%, CLS < 0.05.
5. Bundle: engine statically imports the home world into the HR chunk; consider a lazy split.
6. AR copy: chapter lines need a native read (run, wps note, sio, eos, tags).

## engine.ts changes (additive only, unchanged; merge with the mobile-tiering agent)
1. Imports aliased: `buildWorld as homeWorld, KEYS as HOME_KEYS, type World, type WorldCtx`; `OVERLAYS as HOME_OVERLAYS, SCENE_STARTS as HOME_STARTS, type OverlayWin`.
2. `EngineOpts.mod?: JourneyMod` + exported `interface JourneyMod { buildWorld, keys, overlays, sceneStarts, mood?, kits? }`.
3. Top of `createEngine`: `const M = o.mod, buildWorld = M?.buildWorld ?? homeWorld, KEYS = ..., OVERLAYS = ..., SCENE_STARTS = ...` (shadowing, no body line changed).
4. `const MOOD = M?.mood ?? [` and `const KITS = M?.kits ?? [`.
