# HANDOFF: RAL HR page 3D revamp (branch `v2-ralhr-3d`, from redesign-2027 a886e74), round 1

## State
Worktree `.claude/worktrees/agent-ae22e1fa033947d8b`. Storyboard: `RALHR-3D.md`. tsc 0, `npm run build` OK (prerender 30+30 pages), 0 console errors in shots.
The /ral-hr/ hero is now a scroll-driven 3D journey on the shared engine (8 chapters, real HR screenshots, Blender `a/monitor` + `a/phone` kits attach on T2+).
Below the journey the old sections are unchanged (Month, demo/ScreenTour, Pocket, Pricing + ModulePicker, FAQ, Closing with WhatsApp): all CTAs kept.

## Files (all new except the 2 edits)
- `src/three/busHr.ts` overlays, starts, rests, chapter keys, shot per chapter (no three import).
- `src/three/worldHr.ts` world: floating panels, 7-card payslip fan (S2), phones + leave panel (S6), 5-screen arc (S7), grid floor with pools, dust, portal flash. `hrMod(lang)` mirrors keys for AR.
- `src/components/ralhr/HrJourney.tsx/.css` loop (copy of Journey.tsx logic, HR config), stills mode (`.hj--stills`, real screenshot per chapter), reduced motion via home `.jr--static`.
- `RalHrPage.tsx`: hero `<section id="payday">` replaced by `<HrJourney hero={...}>` (same eyebrow, h1, sub, CTAs, proof; HeroStage dropped); GSAP entrance selectors `.hp-hero` to `.hj-hero`.

## engine.ts changes (additive, merge with the mobile-tiering agent)
1. Imports aliased: `buildWorld as homeWorld, KEYS as HOME_KEYS, type World, type WorldCtx`; `OVERLAYS as HOME_OVERLAYS, SCENE_STARTS as HOME_STARTS, type OverlayWin`.
2. `EngineOpts.mod?: JourneyMod` + exported `interface JourneyMod { buildWorld, keys, overlays, sceneStarts, mood?, kits? }`.
3. Top of `createEngine`: `const M = o.mod, buildWorld = M?.buildWorld ?? homeWorld, KEYS = ..., OVERLAYS = ..., SCENE_STARTS = ...` (shadowing, so no body line changed).
4. `const MOOD = M?.mood ?? [` and `const KITS = M?.kits ?? [`.
Note: mood() loops 8 scenes, and place() keeps the home windows (orbit 0.255-0.33, web pull-back, end settle > 0.94); HR keys are laid out to use them (payslip orbit, end breathe).

## Seen in round-1 shots (1440, 390 EN/AR, tier=1)
3D mode on T3/T2, stills on tier=1. Hero 1440: monitor overlapped the sub (keys moved back + right after the shot, re-check). Payslip fan was too close (camera pulled back, re-check). 390 staff app chapter reads well.

## Next, in order (round 2, ~25 calls)
1. Re-shoot all 9 chapters at 390 + 1440 (+ AR, tier=1, reduced motion) with `scratchpad hrshots.mjs` pattern (Edge headless, `?jdebug`, `__journey.goto(p)`); fix framing, hero proof row vs HUD, stills layout, static stack.
2. Blender HR kit `art/3d/scenes/c/` (glass panel frame without stand, payslip card, desk calendar), add to `build-all`, swap kits in `hrMod`.
3. Rebuild the sections below as sticky storytelling (scrollStage.ts): Month, demo tour, app; keep ids `#month #demo #pricing #questions #talk`.
4. feel.mjs on /ral-hr/ (desktop, oldlap, mid, low) with the `.perf-lock` protocol; targets PERF-FINAL (d60 < 4%, CLS < 0.05).
5. Bundle: engine statically imports the home world (world.ts) into the HR chunk; consider a lazy split later.
6. AR copy: new chapter lines need a native read (run, wps note, sio, eos, tags).
