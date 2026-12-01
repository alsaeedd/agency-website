# HANDOFF: RAL HR page 3D revamp (branch v2-ralhr-3d), round 9

## State
Worktree .claude/worktrees/agent-ae22e1fa033947d8b. Storyboard RALHR-3D.md. Build 0, tsc 0. Progress about 85%.
Always git checkout -- public/3d/basis/ktx2-worker.js after a build (line endings only, never commit).
Scratchpad scripts (C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad):
feel9.sh = lock wait + feel.mjs /ral-hr/ desktop,mid EN + mid AR (port 4835) + _r9 visual checks; output r9/ (shots r9/v/).
r6.mjs = all shots + sheets (about 5 min). Copy a script to the worktree root as _x.mjs, run, delete after.

## Round 9 done
- Merged redesign-2027 (cea39ad): one conflict, engine.ts upload queue. Kept both: their null "settled frame" GLB attach
  token (upload(null)) and the round 7 idle safety net, now tightened: the idle path only drains while the canvas is not
  being driven (lastNow stale), backstop after ~10 s of nonstop motion, so an upload never lands inside a scroll.
  Their DPR cap, touch tier, deferred loading, noteGLFrame (drawn-frame flag) all in; the HR world draws through the same
  engine draw(), so the new 3D-only stall detector sees HR frames too.
- Home after merge: desktop + 390 phone mode=3d, 0 console errors.
- engine.ts: JourneyMod.portrait (optional); engine calls (M?.portrait ?? portraitFrame). Home unchanged.
- worldHr.ts hrPortrait: past the hero, phones/tablets fit the monitor to 88% of stage width (was x1.825 back, fov x1.375).
- RealScreens.css: at >= 1200 px all 10 #demo tabs fit one row (1440: scrollWidth = clientWidth = 1208, no clip EN + AR).
- RalHrPage.css: 700-1023 px plans in 3 columns (768: 3 cols EN + AR).
- Month.tsx: chapter fade band 0.15 -> 0.08 (on within 0.42, gone by 0.5): dim only 3 of 41 scroll steps at 1440.

## feel.mjs /ral-hr/ round 9 (wheel, fresh profile)
No tier drop: desktop 3 > 3, mid EN 2 > 2, mid AR 2 > 2. CLS desk 0.0001, mid EN 0.0172, mid AR 0.
feel-en S localhost:4835/ral-hr/ desk@0 3>3 cold 3.1/2.2/125 warm - settle 319 cls 0.000 ev 
feel-en S localhost:4835/ral-hr/ mid 2>2 cold 8.8/2.9/153 warm - settle - cls 0.017 ev 
feel-en 
feel-ar S localhost:4835/ar/ral- mid 2>2 cold 12.4/3.1/167 warm - settle - cls 0.000 ev 
feel-ar 
feel-ar JSON + traces: C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad/r9/feel-ar

## Next, in order
1. Eye-check r9/v/hr-{en,ar}-{390,768}-{0.15,0.29,0.41}.jpg (new phone framing, NOT yet looked at): monitor size,
   slips cards not cut at the edges, vertical place vs the copy (add a dy lift in hrPortrait if a floor band remains).
2. Touch T1 drop on /ral-hr/: engine skips the lite recompile on coarse T1 (Journey.tsx hands home to stills);
   HrJourney has no ral:tier listener yet. Add a stills hand-off like Journey.tsx onTier.
3. Engine home-only bits still run on HR: scope orbit sm(0.255..0.33) lands on the HR slips rest; end settle p>0.94. Decide.
4. Blender HR kit art/3d/scenes/c/ (glass frame, payslip card, desk calendar): optional polish, kits already load.
5. AR copy native read; #oct-25 / #oct-31 anchors land on the stage top.
