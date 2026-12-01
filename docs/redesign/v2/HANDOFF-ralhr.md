# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 8

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. Build 0. Progress about 80%.
Always `git checkout -- public/3d/basis/ktx2-worker.js` after a build (line endings only, never commit).
Scripts (scratchpad `C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad`):
`r6.mjs` (all shots + sheets + overflow + #demo motion, about 5 min), `r8.mjs` (hero only, 390/768/1440 EN+AR, h1 line count,
manifest fetch count, 1 min), `probe.mjs` (loader probe). Copy to the worktree root as `_x.mjs`, `node _x.mjs <outDir>`, delete after.
They use port 4834 (kill its listener first). `feel8.sh` = lock wait + feel.mjs on /ral-hr/ (port 4835). Output: `r8/`.

## Round 8
- Eye review of the r7 sheets (390, 768, 1440, EN + AR) found and FIXED (HrJourney.css, end of file):
  hero h1 orphaned "Bahrain," / "البحرين،" at every size (3 to 4 lines at 92 px in a 620 px column): now
  clamp(34px, 4.4vw, 64px) desktop, clamp(32px, 9.4vw, 56px) phones, text-wrap balance: 2 lines everywhere (measured);
  eyebrow lone "BAHRAIN" at 390: balanced; 768 hero proof row was 4 columns in a 353 px column ("8% . 1% . 3%" stacked
  3 lines): 2 x 2 up to 1180 px. Rechecked r8/sheet-hero.jpg: clean EN + AR, RTL mirror right, no overflow (sw = vw).
- Shots manifest fetched twice: `copy()` built a new scenes array each render, the engine effect depended on it, so the
  engine was built twice. `const C = useMemo(copy, [lang])`, deps `[lang, C]`. Now 1 fetch at all 6 sizes (measured).
- Found, NOT fixed (next): (a) 390/768 3D panel rests: the monitor sits small in the upper third over an empty floor band
  (engine portrait pull L140-148, x1.825 back + fov x1.375 at 390). Fix after merging redesign-2027 (mobile branch owns
  per-chapter portrait framing): give hrMod portrait keys. (b) desktop #demo tab strip: 10 tabs overflow 1440 by one, so in
  story mode the first tab shows clipped ("...run") at the 16 px fade; fit all tabs at >= 1280 or toggle edge fades by scroll
  position. (c) 768 pricing: plans stack one column at 701-1023 with an empty right half; 3 columns or 2-col feature lists.
  (d) 1440 month-m: step copy reads dim mid-crossfade.
- engine.ts: not touched this round.

## feel.mjs /ral-hr/ (round 8, wheel/touch, fresh profile)
feel-en desk@0 {} cls 0.0011 tier > 2 ev [{"t":21244,"tier":2,"reason":"stall"}] | feel-en oldlap {} cls 0.0025 tier > 2 ev [{"t":1282,"tier":2,"reason":"cpu"}] | feel-en
mid {} cls 0.0043 tier > 1 ev [{"t":15194,"tier":1,"reason":"stall"}] | feel-en low {} cls 0 tier > 1 ev [] | feel-ar mid {} cls 0 tier > 1 ev
[{"t":16091,"tier":1,"reason":"stall"}]

## engine.ts lines touched (for the merge with the mobile tiering branch)
- Round 7: L244 comment, L245 `let upT = 0;`, L246 `const upIdle = ...`, L247 `const upload = ...` (replaces the one line
  `const upload = (t) => new Promise((r) => upQ.push([t, r]));`). Uses existing `idle()`, `lastNow`, `dead`, `renderer`.
- Round 5: L8 `import type { World, WorldCtx } from "./world";`, L26 `keys: typeof import("./world").KEYS;`, L46 lazy world import.

## Next, in order
1. Fix any feel.mjs miss above (trace the worst frames with `--trace --trace-profiles <p>` and `--summarize`).
2. Found-not-fixed (a) to (d) above; recapture with r6.mjs and eye-check the sheets at reduced size.
3. Blender HR kit `art/3d/scenes/c/` (glass frame, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
4. AR copy native read; #oct-25 / #oct-31 anchors land on the stage top.
