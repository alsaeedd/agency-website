# HANDOFF: v2 home sections (branch `v2-home`)

Local branch `v2-home-r4` (from origin/v2-home). Push with `git push origin HEAD:v2-home`. Not merged.
Preview: `npm run build`, then `npx vite preview --port 4482 --strictPort --host 127.0.0.1`.
Worktree needs node_modules: junction to the main checkout (same package-lock).

## Done (round 4)
- Arabic Process close-up (390 + 1440): direction, rail side, node labels and top-down draw order were right.
  Real RTL bug found elsewhere: Work counter showed "09 / 05" and Services "04 / 02" (bidi flips the digit run).
  Both counters now `dir="ltr"`.
- Process line by construction: no more per-frame `stroke-dashoffset` (repainted the whole SVG layer each frame).
  The path only runs downward, so the drawn part is a horizontal cut: `.pr-reveal` (overflow clip) moves up and the
  draw SVG moves back down by the same px. Two compositor transforms, line rastered once. Track SVG is static.
  Dropped the border-color and text-stroke transitions on lit cards (repainted cards for .6s mid-scroll; the .4 to 1
  opacity fade hides the instant switch).
- Phones: every static shadow capped at 32px blur (wk-phone, sv-ph, hr-win, hr-slip, hr-phone).
- Services reviewed: reads only in measure, writes cached, shell scale + dim opacity on own layers. Left as is.
- Polish: Process desktop rows overlap (-6.5rem, gap 0) so two cards share each screen and the S reads;
  RAL HR light screen dimmed 10% via `.hr-tint`; `.hm-wrap` 1440px max from 1800px wide;
  copy trimmed to the 16-word body rule (Process intro EN+AR, Closing sub EN).

## Rubric (2D sections; checks 2, 3, 9 read as depth/material for flat UI)
| Section | 1 blank | 2 depth | 4 glow | 5 palette | 6 type | 7 real | 8 no placeholder | 10 igloo |
|---|---|---|---|---|---|---|---|---|
| Work | P | P | P | P | P | P | P | P |
| Services | P | P | P | P | P | P | P | P (AI card flow art is the weakest frame) |
| Process | P | P | P | P | P after trim (was 20 words) | P | P | P after overlap (was sparse) |
| RAL HR | P | P | P after tint (real light UI, cannot go dark) | P | P | P | P | P |
| Clients | P | P | P | P | P | P | P | P |
| Closing | P | P | P | P | P after trim (was 18 words) | P | P | P |
Captures (reduced): scratchpad `cap.mjs` contact sheets, 1440x900 EN+AR, 390x844 EN+AR.

## Left for the quiet-machine pass (no A/B was run this round, by instruction)
1. Feel run (headed Edge, wheel) before/after the Process reveal; expect the process desktop drop to fall.
2. Services 12 layers (sticky li + shell + dim per card) is by design; only revisit if feel says so.
3. A/B `warm: sec` image warm-up on vs off; desktop max layer count (74 in r3).
4. 2560 wide: wrap is wider now but type caps (clamp max) still read small; consider a section-only type step.

## Final gates
`layout-audit.mjs` 12 viewports EN+AR: 0 issues. `npm run build` passes. `grep -rI` em dash in dist: 0 files.
