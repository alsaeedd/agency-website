# HANDOFF: v2 3D journey engine (branch `v2-engine`, round 4 checkpoint)

## Wired (round 4): all 12 Blender kits replace the procedural stand-ins (T2+)
- `engine.ts` loads `KITS` in path order from `/3d/manifest.json` (desktop variant at T3 fine pointer, else mobile). Fetch + decode run ahead; attach, upload, compile go one kit at a time. Every texture upload (kit maps AND screenshots) waits in `upQ` for a still frame, one per frame, so none lands inside a scroll. Only the touched scene groups get re-warmed.
- `world.ts` `attachKit(kind, root)` bakes each meshopt mesh to float geometry in kit space (`bake`), normalises + flips screen UVs (`screenUV`), returns the groups it touched.
  - S0 slab (glass bar + mirror + glow floor; live text/caret/send kept). S1 tunnel ring instanced on the 40 old ring matrices with setColorAt pulse, 320/180 instanced nodes. S2 six Blueprint_Panel cells fly into the laptop; kit wire LINES clip opposite to the solid. S3 kit desk + 3 monitors + laptop + flat phone on the kit layout (scale 0.45). S4 kit B phones instanced (body/island/dot) + per-phone screens; S6 RAL HR phone too. S5 kit nodes + 4 glyph types instanced on the old node matrices. S6 kit desk + monitor (scale 2.78). S7 kit B system diorama at (0,-0.8,-150) scale 1.35, Path = reveal shader, Mark fades in, procedural city cleared from the disc, new end camera keys.
- Shader: `uTint` on every screen (0.88 grey; hr-* shots 0.46/0.42/0.56 violet, per assets handoff). S7 kit city colour x0.68.
- Merged `origin/v2-assets` (8721bad). meshopt `useWorkers` breaks after Vite minify (`workerProcess is not defined`): do not enable.

## Per-tier numbers (journey-shots, headless Edge 960x540, T3)
| | before (procedural) | after (kits) |
|---|---|---|
| end scene calls / tris | 9 / 33.5k | 21 / 73.6k |
| console errors | 0 | 0 |
| bytes T3 / T2 | n/a | 3.6 MB / 1.4 MB (budget 4 / 2.5) |
T2 phone and T1 not measured this round. No feel.mjs run yet.

## Rubric (eyeball, 960x540 only; full 1440/390 pass NOT done)
| scene | verdict | note |
|---|---|---|
| 0 prompt | pass | hero CTA buttons overlap the slab (layout, not engine) |
| 1 idea | pass | nodes now 1.3x, tunnel reads |
| 2 scope | pass | wire laptop + blueprint cells |
| 3 web | weak | monitors straight + framing tight; laptop/phone off frame at p .43 |
| 4 apps | pass | real app screens |
| 5 auto | pass | tubes are still procedural cyan, kit tube unused |
| 6 hr | pass | tint fixed; cards hug left edge |
| 7 end | pass | diorama above copy, copy on dark; logo a little big |

## Left, in order
1. T1 stills-with-parallax mode (Journey.tsx), re-render 8 `public/journey/*.webp` with kits, check `?tier=0` + WebGL off.
2. Measure boot stalls at hero after the upload queue (feel.mjs, before/after same run).
3. Rubric pass at 1440x900 + 390x844 next to igloo; S3 framing (angle monitors or widen cam), S5 use kit tubes.
4. Phone portrait + AR overlay copy at 390.
5. `npm run build` (full, incl. SSR + prerender), no em dashes.

## Gotchas
CRLF in world/engine/Journey (scripted edits must normalise). node_modules is a junction (ignored). Push: `git push origin HEAD:v2-engine`.
