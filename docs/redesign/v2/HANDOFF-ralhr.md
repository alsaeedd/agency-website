# HANDOFF: RAL HR page 3D revamp (branch v2-ralhr-3d), round 10

## State
Worktree .claude/worktrees/agent-ae22e1fa033947d8b. Storyboard RALHR-3D.md. Build 0, tsc 0. Progress about 95%.
Always git checkout -- public/3d/basis/ktx2-worker.js after a build (line endings only, never commit).
Scratchpad r10c/ = round 10 shots + feel output; patch script p10.py; check script was _r10.mjs (framing, orbit, drop, tiers, #oct, console).

## Round 10 done
- Merged worktree-agent-a6665d2721927a3eb (98243b4: home 3D-to-stills snapshot in Journey.tsx, mobile handoff): no conflicts.
- Eye check r9 at 390/768 EN+AR: 768 fine (monitor fills the width, even gaps). 390: monitor sat high over a floor band.
  worldHr.ts hrPortrait: past the hero, phones shift camera + target up 0.4 (pure shift, same angle): monitor about 40 px lower,
  centred between top bar and copy; the tallest copy (EN WPS) keeps about 75 px clear. Tablets unchanged (shift gone by portrait 0.7).
- Low tiers: ?tier=1 and ?tier=0 at 390 EN+AR = stills mode (real screenshots in a glass frame), no three.js, 0 errors.
  Live drop (ral:tier below 2 on touch): HrJourney.tsx onTier, same pattern as home: the visible shot decodes (5 s cap), stills
  fade in while the canvas fades out (HrJourney.css hj--handoff), then the engine is disposed. EN+AR: mode stills, canvas gone.
- Orbit: engine.ts JourneyMod.orbit (default on, home unchanged); hrMod sets orbit false. 3 frames at 390 + 1440: it only swayed
  the slips fan sideways (no story value) and kept the canvas redrawing on a rest. End settle (p over 0.94) kept.
- #oct anchors: Month.tsx scrolls to the chapter point of the sticky track on load and on hashchange; RalHrPage.tsx align skips
  stacked month chapters (its scrollIntoView retries at 0.4/1/2 s pulled the page back to the stage top).
- Console + overflow at 390 EN+AR on /ral-hr/ and home: see check lines.

## Check lines (r10c.log)
en drop {"mode":"stills","cls":"jr hj jr--stills hj--stills","canvas":false,"ready":false}
ar drop {"mode":"stills","cls":"jr hj jr--stills hj--stills","canvas":false,"ready":false}
oct en #oct-25 load {"y":9543,"act":"oct-25","ids":"oct-01,oct-25,oct-31"} hashchange oct-25
oct en #oct-31 load {"y":10233,"act":"oct-31","ids":"oct-01,oct-25,oct-31"} hashchange oct-31
oct ar #oct-25 load {"y":9522,"act":"oct-25","ids":"oct-01,oct-25,oct-31"} hashchange oct-25
oct ar #oct-31 load {"y":10212,"act":"oct-31","ids":"oct-01,oct-25,oct-31"} hashchange oct-31
tier 1 en {"mode":"stills","three":false} errs 0
tier 1 ar {"mode":"stills","three":false} errs 0
tier 0 en {"mode":"stills","three":false} errs 0
tier 0 ar {"mode":"stills","three":false} errs 0
cons en /ral-hr/ errs 0 overflowX 0 
cons en / errs 0 overflowX 0 
cons ar /ral-hr/ errs 0 overflowX 0 
cons ar / errs 0 overflowX 0 

## feel.mjs /ral-hr/ round 10 (wheel; cold drop/d60/worst ms)
  localhost:4836/ral-hr/ mid route /ral-hr/ "RAL HR: HR and payroll built for" cpu null
  S localhost:4836/ral-hr/ mid 2>2 cold 10.2/2.7/139 warm - settle - cls 0.000 ev 

## Next
1. Merge v2-ralhr-3d into redesign-2027, re-test there (build, home desktop + 390 mode 3d, /ral-hr/ shots), then UAT.
2. Optional: Blender HR kit polish (art/3d/scenes/c/), AR copy native read, 1440 payslips fan clips the right edge (as in round 9).
