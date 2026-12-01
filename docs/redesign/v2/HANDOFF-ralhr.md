# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 6

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. Build 0. Progress about 70%. No code changed in round 6.
Always `git checkout -- public/3d/basis/ktx2-worker.js` after a build (line endings only, never commit).
Check script: `C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad/r6.mjs`
(copy to worktree root as `_r6.mjs`, `node _r6.mjs <outDir>`, preview 4834, delete after; about 5 min). It does the 3D probe
(?tier=3 desk, ?tier=2 phone), section shots EN+AR at 390/768/1440, #demo motion sampling, console and overflow checks, sheets.
Round 5's note about 12 new #demo frames was wrong: those were old files. The old r5shots crash was the script (bad regex `/\/g`).

## Round 6 results (preview build, headless Edge, GPU on)
- Console: 0 page errors, 0 console errors on /ral-hr/ and /ar/ral-hr/ at 390, 768, 1440 and 1280x720.
- Overflow: scrollWidth = viewport at every size EN+AR, 0 elements outside the viewport. Only text-clip hit is `.od-d`
  (the odometer digit strip, clipped on purpose). AR has dir=rtl.
- #demo motion (1440 EN+AR, 45 scroll steps, sampled at 90 ms and 540 ms): a loaded layer is at opacity 1 on every sample
  (no blank, no flash), tilt only ever falls (0.77 at enter, 0.60 at p0, 0 from 0.07 on: settles flat), stage never moves
  after 0.08 (0 px jump). Frames: enter/p0/arr/set/xf/s5 EN+AR at 1440 and 1280x720 look right; AR tilt and copy mirrored.
- 3D: canvas draws on both tiers (mode 3d, WebGL2, draw calls 18 to 23). Phone ?tier=2: real screenshots on the panels and the
  a/monitor + a/phone mobile kits load (manifest, 2 GLBs, basis wasm, worker).

## BUG (open, top priority): desktop T3 panels show grey placeholder bars, no screenshots, no kits
- /ral-hr/?tier=3&jdebug at 1440: /shots/manifest.json + 6 webp fetched, then nothing for 25 s. /3d/manifest.json never fetched,
  because `loadShots().then(loadGLBs)` (engine.ts L402) never resolves. Stats frozen at calls 7, tris 596.
- Uploads wait for a still frame (`!moved && upQ.length` in frame()). Suspects, check in this order:
  1. `moved` never false on desktop: something sets `dirty` every frame (ResizeObserver in HrJourney L95 -> engine.resize ->
     applySize sets dirty; a scrollbar width loop fits, mobile emulation has overlay scrollbars). Count resize calls per second.
  2. createImageBitmap resize to 1600/1152 (big = T3 and not coarse) hangs in this Edge build.
  3. Same check on home `/?tier=3`: if home kits load, the cause is HR-only (HrJourney or worldHr slots).
- Also: shots/manifest.json is fetched twice; phone hero (390, c0) has a grey 3D panel behind the last hero lines.

## engine.ts lines touched (additive, round 5, for the merge with the mobile-tiering agent)
- L8 `import type { World, WorldCtx } from "./world";`, L26 `keys: typeof import("./world").KEYS;`,
  L46 lazy `await import("./world")` only when no mod. world.ts untouched. Journey.tsx could start the world import in parallel.

## Next, in order
1. Fix the desktop T3 shot/kit stall above, re-run r6.mjs (d3 sheet must show real screenshots and 2 kit GLBs).
2. Eye-check sheets s390/s768/s1440 (built, not viewed by eye this round; numbers were clean).
3. Blender HR kit `art/3d/scenes/c/` (glass frame, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
4. Perf: feel.mjs on /ral-hr/ incl. the tour layers, with `.perf-lock`, free RAM > 6 GB.
5. AR copy native read; #oct-25 / #oct-31 anchors land on the stage top.
