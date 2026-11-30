# HANDOFF: v2 3D journey engine (branch `v2-engine`, round 6 checkpoint: last composition fixes)

## Done in r6 (only `src/three/**`)
- S7 end stage rebuilt: `b/system` diorama dropped from `KITS` (its ground disc was the puck), path/mark code removed. New calm skyline past the city (z -197 to -238) made of the journey's objects (laptop, phones, RAL HR monitor, side monitor, graph nodes + tubes) as one merged dark-glass mesh: fresnel lavender rims, dim violet screens, depth haze, fades in with `skyU`. Additive mirror copy on a separate end floor plane (no depth write) = subtle reflective floor; grid and city pulse fade out past z -160.
- S7 logo kit: one mesh scaled to 6.4 wide, centred, plain cloned materials (the old flat-base test made the whole mark 22% additive). Centre-right on desktop, centred on phones, mirrored for AR about x 0.55. New frontal end camera keys (0.93/0.975/1.0) + slow settle (engine `ew`).
- S3: monitor arc `MON3` (side screens turned 0.5 rad), laptop front-left, phone propped front-right, desk narrowed: one set inside the right 60%. New rest keys; portrait gets extra pull-back at the middle rest (engine `web`).
- S5: nodes re-laid so the left 40% stays clear (AR mirrors around the rest axis). Main tube E[0] (node 2 into central node 4) carries one mint pulse (shader head + trail, core/halo sprites, flash at node 4); other pulses are now lavender.
- S0: mirrored slab removed, soft vivid glow under the bar. S6: portrait fans the payslips above the monitor (`pt6` blend).
- Skyline geos go non-indexed before `mergeGeometries` (RoundedBox is non-indexed).

## Rubric (eyeball, final sheets, 0 console errors, tsc + build pass)
| scene | 1440 | 390 | note |
|---|---|---|---|
| 0 prompt | pass | pass | glow, no empty box |
| 1 idea | pass | pass | |
| 2 scope | pass | pass | |
| 3 web | pass | pass | full set in frame; sites small but legible at 1440 |
| 4 apps | pass | pass | |
| 5 auto | pass | pass | mint pulse clear at 768; 390 edge nodes touch the frame |
| 6 hr | pass | pass | |
| 7 end | pass | pass | skyline reads as objects; could still be calmer |
768x1024 and AR 390 checked: pass. AR 390 S6 shows a thin diagonal light streak bottom-right (not from r6 edits, check).

## Next (r7), in order
1. T1 stills mode lands (parallel agent), then re-render `public/journey/*.webp` from the new frames.
2. S7 polish: logo halo stronger, maybe fewer far skyline pieces; S3 a touch closer on desktop.
3. feel.mjs headed run, boot stalls.

## Gotchas
CRLF in world/engine/Journey (scripted edits normalise to LF). Worktree has its own `npm ci`. meshopt workers stay off. Bash heredoc + `cd` is refused in worktrees: write scripts with the Write tool. Shots: pass the base URL WITHOUT a trailing slash or `ar` loads `//ar/` (English). Push: `git push origin HEAD:v2-engine`.
