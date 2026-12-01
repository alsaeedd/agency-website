# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 4

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. build 0 (tsc in build). Progress about 62%.
Always `git checkout -- public/3d/basis/ktx2-worker.js` after a build (line endings only, never commit).
Shots from the BUILT site: scratchpad `r4/` (sheet-1440, sheet-ph, sheet-768, sheet-1280, sheet-j). Scripts `r4shots.mjs`
(1440/1280/390/360/768, EN+AR, #month #demo #app frames, spawns and kills its own preview on 4832) and `r4j.mjs`
(journey rests via `__journey.goto`, which FORCES engine progress and copy; it does not scroll). Copy into the worktree root to run, delete after.
Round 4 done:
- AR WPS/EOS: `hrMod` stands the camera 1.2 further back on the 0.41 and 0.645 rests in AR only. 1440 AR: clear gap between monitor and copy on both. 390 AR fine. EN unchanged.
- #month at desktop: bigger day numbers (to 330px), h3 to 54px, body 18px, `.hp-ch-ui` zoom 1.16 at >= 1200px, rail 440px with day labels 01 / 25 / 31 (active one white, RTL mirrored).
- Shared hook `src/components/ralhr/story.ts` `useStickyStory(ref, cls, update(p, put), onOff, minPx)`: addScene progress, memoised style writes, all removed when off. Month keeps its own copy.
- #demo (ScreenTour) desktop >= 960px `.ts-on`: track 100vh + 10 x 30vh, sticky stage (tabs, copy, real shot, loupe, rail). Scroll walks the 10 screens; each shot zooms 1 to 1.09 toward its loupe crop centre, loupe drifts, neighbours pre-warmed (avif srcset). Tabs and arrow keys scroll to the screen's slot on the track. Phones keep the tab UI.
- #app desktop >= 900px `AppStory` (wraps cap + Pocket + notes in RalHrPage, `#app` id kept): 240vh track, copy and notes left, phones right in one cell; pay screen crosses in front of home (transform/opacity, z swap class `.ap-b`), notes light in turn. Phones stacked as before.
- Checked: 1440 EN/AR all frames, 390 EN/AR, 360 EN, 768 EN (stacked, < 900). No page errors.

## Honest gaps vs the home journey
- #demo and #app are DOM stories, not 3D; the tour swaps screens by remount fade (no true overlap crossfade).
- 1280x720 and 768 sheets were shot but not reviewed by eye. Tour fit at 720 tall is the tightest case.
- Tab click across many screens smooth-scrolls through every chapter in between.

## Still open
1. In story mode the #oct-25 / #oct-31 anchors land on the stage top (no links to them in src today).
2. Dev-only 403s on @fontsource fonts (junction outside fs.allow). Not prod.

## Next, in order
1. Eye-check sheet-1280 and sheet-768; consider a two-layer crossfade for the tour shot and a 3D touch (journey monitor) bridging into #demo.
2. Blender HR kit `art/3d/scenes/c/` (glass frame without stand, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
3. Perf: feel.mjs on /ral-hr/ (desktop, oldlap, mid, low) with `.perf-lock`, incl. the new tracks; needs free RAM > 6 GB. Targets PERF-FINAL: d60 < 4%, CLS < 0.05.
4. Bundle: engine statically imports the home world into the HR chunk; consider a lazy split.
5. AR copy: chapter lines need a native read (run, wps note, sio, eos, tags).

## engine.ts changes (additive only, unchanged; merge with the mobile-tiering agent)
`EngineOpts.mod?: JourneyMod` (buildWorld, keys, overlays, sceneStarts, mood?, kits?), aliased home imports, shadowing consts at the top of `createEngine`.
