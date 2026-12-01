# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 7

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. Build 0. Progress about 75%.
Always `git checkout -- public/3d/basis/ktx2-worker.js` after a build (line endings only, never commit).
Scripts (scratchpad `C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad`):
`r6.mjs` (shots, sheets, overflow, #demo motion; copy to worktree root as `_r6.mjs`, `node _r6.mjs <outDir>`, about 5 min) and
`probe.mjs` (loader probe: per second draws/texture uploads/ResizeObserver calls, scrollY, createImageBitmap log; copy to root,
`node _probe.mjs "d3:/ral-hr/?tier=3&jdebug" "h3:/?tier=3&jdebug"`). Both use port 4834: kill its listener first and after
(a stale preview serves an old dist file list). Round 7 output: scratchpad `r7/` (sheet-s390/s768/s1440/3d/demo .jpg + .html).

## Round 7: desktop T3 loader stall, ROOT CAUSE FOUND AND FIXED
- Cause: on desktop (>= 960 px) the #demo tour goes into story mode, and its effect centred the active tab with
  `scrollIntoView({ block: 'nearest', inline: 'center' })`. That also scrolls the WINDOW: the page slid by itself to
  scrollY 11229 (#demo) on load. HrJourney then saw its root out of view (`if (!inView) return`), stopped calling
  `engine.frame`, so the upload queue (drained only on still frames inside frame()) never emptied: loadShots hung on its
  first `await upload()` and loadGLBs never started. Phones (< 960) have no story mode, so they never scrolled.
- Fix 1 (RealScreens.tsx): `strip(b)` centres the tab inside `.rs-tabs` with `scrollBy` (RTL safe, rect delta), only when
  the strip overflows. The window is never scrolled. Both old scrollIntoView calls replaced.
- Fix 2 (engine.ts, safety net): uploads never stall. If frame() is not being driven (lastNow older than 300 ms: canvas off
  screen) an idle slot uploads at once; otherwise after 1 s with no still frame, idle slots (requestIdleCallback) take the queue.
- Proof (headless Edge, GPU): /ral-hr/?tier=3 1440 now scrollY 0, 14 shots decoded, draws keep running (430/s), stats after
  load calls 18 tris 7864 (kits in; same as phone ?tier=2). Home /?tier=3 and /?tier=2: 17 shots, 3D on, sy 0, unchanged.
- Hero scrim (HrJourney.css, <= 760 px): the radial scrim thinned to 0.4 under the last hero lines, so a grey 3D panel showed.
  Now a vertical gradient holds 0.9 from 14% to 78% of the hero box and fades out with the hero copy.
- Checks: console 0 errors; overflow 0 at 390/768/1440 EN + AR (dir=rtl); #demo crossfade clean (opacity 1 on every sample,
  0 px stage jump, tilt only falls) EN + AR.

## engine.ts lines touched (for the merge with the mobile tiering branch)
- Round 7: L244 comment, L245 `let upT = 0;`, L246 `const upIdle = ...`, L247 `const upload = ...` (replaces the one line
  `const upload = (t) => new Promise((r) => upQ.push([t, r]));`). Uses existing `idle()`, `lastNow`, `dead`, `renderer`.
- Round 5: L8 `import type { World, WorldCtx } from "./world";`, L26 `keys: typeof import("./world").KEYS;`, L46 lazy world import.

## Next, in order
1. Eye-check round 7 sheets (r7/sheet-s390/s768/s1440/3d .jpg, reduced size): not viewed this round. Confirm the 390 hero
   scrim EN + AR and the d3 sheet shows real screenshots and kits.
2. shots/manifest.json is fetched twice on /ral-hr/ (minor).
3. Blender HR kit `art/3d/scenes/c/` (glass frame, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
4. Perf: feel.mjs on /ral-hr/ incl. the tour layers, with `.perf-lock`, free RAM > 6 GB.
5. AR copy native read; #oct-25 / #oct-31 anchors land on the stage top.
