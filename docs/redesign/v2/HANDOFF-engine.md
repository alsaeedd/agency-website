# HANDOFF: v2 3D journey engine (branch `v2-engine`, round 5 checkpoint: composition)

## Done in r5
- `engine.ts` composition: off-axis lens shift (projection e[8]/e[9], no perspective change). Desktop (aspect >= 1.3) puts the subject at ~65% x (35% in AR); portrait puts it ~35% from top; `end` lifts it over the centred CTA. Blends by `OVERLAYS` windows. Portrait pull-back now reaches dist 9 to 14.
- Hero: new `.jr-slot` row under the buttons (Journey.tsx + CSS); engine measures it (offsetTop, on resize + fonts.ready) and lens-shifts the 3D slab onto it. No more slab/button overlap at 1440 or 390.
- Mood per scene in the composite: screen-space key wash (direction + strength) + warm/cool tint, blended at `SCENE_STARTS` (`MOOD` table in engine.ts).
- S2: camera closer, slow orbit at the rest (`orb`), kit wires stay on at 0.42 as an edge glow after the sweep.
- S3: rests pulled back (rest 1 = 0.432 shows the wall). S3 group hidden after 0.535 (it leaked into S4 at 390).
- S4: camera pulled back, fan fits the right side. S5: node mat x1.9 lighter, glyphs flat bright lavender, deeper copy scrim (`.jr-line--auto::before`).
- S6: payslip fan recomposed upper-left inside frame, monitor + phone fully in frame. S7: logo 0.85 scale, floats at y 12, big flat/large logo parts become faint additive glass; city keeps 1 block in 3; floor city glow x0.55; kit city x0.5.
- `journey-shots.mjs`: args `<out> <base> <points> <WxH> [ar]`, writes `sheet.jpg` (4-col, 1/3 size, 1/2 for phones).

## Rubric (eyeball, final sheets 1440x900 + 390x844, 0 console errors)
| scene | 1440 | 390 | note |
|---|---|---|---|
| 0 prompt | pass | pass | 390: mirror box under slab reads as an empty second box |
| 1 idea | pass | pass | |
| 2 scope | pass | pass | wire glow subtle |
| 3 web | FAIL | weak | 3rd monitor cut at right, laptop + phone not in the set |
| 4 apps | pass | pass | |
| 5 auto | weak | pass | glyphs legible now; mint pulse along one tube NOT done |
| 6 hr | pass | weak | 390: payslips cut at the left edge |
| 7 end | FAIL | weak | the dark disc is the KIT DIORAMA GROUND (not the logo): still a puck; landmarks too dark after x0.5 |
768x1024 and AR 390 sheets captured, not scored.

## Next (r6), in order
1. S3: compose wall + laptop + phone as one set (receding 3/4 view from left-front or move kit laptop/phone in front of the wall), legible sites.
2. S7: hide or glass the diorama ground disc, re-light landmark islands (exclude Laptop/Phone/HR parts from the x0.5), consider lower crane angle.
3. S5 one clear mint pulse on a tube; S6 card fan inside frame at 390; S0 mirror box at 390.
4. Then T1 stills mode + re-render `public/journey/*.webp`, feel.mjs boot stalls.

## Gotchas
CRLF in world/engine/Journey (scripted edits normalise). Worktree now has its own `npm ci` node_modules (junction lacked @types/three and Vite blocked fonts outside root). meshopt workers stay off. Push: `git push origin HEAD:v2-engine`.

## Stills mode (T0/T1, no WebGL2)
- `src/components/Journey/JourneyStills.tsx` + `.css`. T0/T1, no WebGL2, or a failed engine import adds `.jr--stills`: same sticky stage, overlay copy, HUD and one damped `p` (Journey.tsx); `createStills().frame(p)` replaces `engine.frame`. No three.js/GLB request (checked ?tier=0, ?tier=1, `--disable-webgl`: 0 requests, 0 console errors).
- Layers: back glow (slow), the still (translateY + push-in scale per scene), front haze (fast, opposite). The next still fades in on top at the midpoint between copy windows (from `OVERLAYS`); the covered one is hidden. Loads the current scene + 2 ahead, one at a time, shown only after `img.decode()`; `fetchpriority=high` on the first (idea, dimmed 0.32 behind the hero).
- Reduced motion: same static stack, now keyed on `html[data-reduced-motion="true"]` or `.jr--static` (was `data-motion="static"`, which also caught T0).
- feel.mjs, one run, this machine's rAF is 145 Hz: low 6x journey section drop 11.9% stills vs 17.6% 3D; mid 4x row 7.3% vs 10.3%, journey section under 2.4% vs 9.6%. Low misses < 8% at 145 Hz (p95 13.9 ms, so no drops at 60 Hz). Next: every-other-frame writes at 120 Hz+, or re-measure at 60 Hz.
- Layout 320/390/768 EN + AR: no horizontal scroll. S3 portrait: busy still text under the copy (scrim holds).
- TODO: re-render `public/journey/*.webp` with `scripts/perf/journey-shots.mjs` once scene composition is final (current stills predate r5; there is no `prompt` still). AVIF not added.
- Seen: tier 3 also fetched all 8 webps (the lazy `display:none` `.jr-still` imgs in the overlays, pre-existing). Worth checking.
