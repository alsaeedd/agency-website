# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 5

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. Build 0 (tsc in build). Progress about 66%.
Always `git checkout -- public/3d/basis/ktx2-worker.js` after a build (line endings only, never commit).
Scratchpad scripts (copy into worktree root to run, delete after): `r5net.mjs` (transfer bytes per page, own preview 4833, Edge),
`r5shots.mjs` (#demo frames enter/p0/arr/set/xf/s5 at 1440 and 1280x720 EN+AR, 768, 390, plus sheet.html). r5shots is BROKEN:
a sed edit wrapped `run` badly (syntax error). Restore the plain `const run = async (tag, w, h, ar, frames) => {` and add a try/catch per run.

## Round 5 done
- Split: /ral-hr/ no longer fetches or parses world.ts. Preview, transfer bytes, 1440, full scroll:
  /ral-hr/ 1,597,057 B, 42 req -> 1,581,609 B, 46 req. JS 305,697 -> 290,141 (engine chunk 21,563 -> 5,428; world chunk 15,960 gz, 44 KB raw, now home only).
  /ar/ral-hr/ 1,775,925 -> 1,760,478. Home 6,902,834 B, 120 req -> 6,903,866 B, 123 req (same assets; three and world are now their own chunks).
  HR 3D kit bytes were 0 in BOTH runs (engine chunk loads, no /3d/ fetch): check hrMod kits and tier in headless before trusting.
- #demo true crossfade (story mode, >= 960px): layers for on-1, on, on+1 keyed by screen id in one grid cell; the next fades in over the
  current (opacity only, band 0.26 screen); zoom toward the loupe crop runs continuously through the band. Phones keep the tab fade.
- Bridge: 0.6 screen of arrival scroll before screen 01. The stage starts in a 3D pose like the journey glass screens (perspective 1600,
  rotateY -18 mirrored in AR, rotateX 7, scale .8, set back) and the scroll settles it flat; copy and loupe fade in over the last 40 percent.
  CSS holds the same start pose, so no snap before the first scroll frame. Tab clicks scroll to the new slot centres.
- Loupe 2048 avif warmed for both neighbours (r4 1280 shot showed a blank loupe mid-scroll).
- r4 768 sheet reviewed: stacked tour and phones fine. r4 1280x720: tour fits; its apstory and month frames sat at wrong scroll spots (script).

## engine.ts lines touched (additive, for the merge with the mobile-tiering agent)
- L8 `import type { World, WorldCtx } from "./world";` (was the value import of buildWorld and KEYS)
- L26 `keys: typeof import("./world").KEYS;`
- L46 `const M = o.mod, home = M ? null : await import("./world"), buildWorld = M?.buildWorld ?? home!.buildWorld, KEYS = M?.keys ?? home!.KEYS;`
- world.ts untouched. Home now waits one extra chunk (world, 16 KB gz) after engine runs. To remove that wait, Journey.tsx can start
  `import("../../three/world")` in parallel with the engine import (one line; the other agent owns that file).

## Not verified (honest)
- The new #demo frames were NOT checked by eye: r5shots died on the ar1440 run (12 EN frames in scratchpad `r5/`, names unchecked).
- AR cause unknown (script or page). Check page errors on /ar/ral-hr/ #demo first.

## Next, in order
1. Fix r5shots, shoot, eye-check: arrival tilt direction, crossfade ghosting at xf, AR mirror, 1280x720 fit, no page errors. Fix what is off.
2. Blender HR kit `art/3d/scenes/c/` (glass frame, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
3. Perf: feel.mjs on /ral-hr/ incl. the tour layers (three stacked 2048 shots in story mode), with `.perf-lock`, free RAM > 6 GB.
4. AR copy native read; #oct-25 / #oct-31 anchors land on the stage top; Journey.tsx parallel world import (other agent).
