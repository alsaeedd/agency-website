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

## Stills mode (T0/T1, no WebGL2)
- `src/components/Journey/JourneyStills.tsx` + `.css`. T0/T1, no WebGL2, or a failed engine import adds `.jr--stills`: same sticky stage, overlay copy, HUD and one damped `p` (Journey.tsx); `createStills().frame(p)` replaces `engine.frame`. No three.js/GLB request (checked ?tier=0, ?tier=1, `--disable-webgl`: 0 requests, 0 console errors).
- Layers: back glow (slow), the still (translateY + push-in scale per scene), front haze (fast, opposite). The next still fades in on top at the midpoint between copy windows (from `OVERLAYS`); the covered one is hidden. Loads the current scene + 2 ahead, one at a time, shown only after `img.decode()`; `fetchpriority=high` on the first (idea, dimmed 0.32 behind the hero).
- Reduced motion: same static stack, now keyed on `html[data-reduced-motion="true"]` or `.jr--static` (was `data-motion="static"`, which also caught T0).
- feel.mjs, one run, this machine's rAF is 145 Hz: low 6x journey section drop 11.9% stills vs 17.6% 3D; mid 4x row 7.3% vs 10.3%, journey section under 2.4% vs 9.6%. Low misses < 8% at 145 Hz (p95 13.9 ms, so no drops at 60 Hz). Next: every-other-frame writes at 120 Hz+, or re-measure at 60 Hz.
- Layout 320/390/768 EN + AR: no horizontal scroll. S3 portrait: busy still text under the copy (scrim holds).
- TODO: re-render `public/journey/*.webp` with `scripts/perf/journey-shots.mjs` once scene composition is final (current stills predate r5; there is no `prompt` still). AVIF not added.
- Seen: tier 3 also fetched all 8 webps (the lazy `display:none` `.jr-still` imgs in the overlays, pre-existing). Worth checking.
