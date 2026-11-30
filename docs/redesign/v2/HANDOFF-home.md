# HANDOFF: v2 home sections (branch `v2-home`)

Local branch `v2-home-r3b` (from origin/v2-home). Push with `git push origin HEAD:v2-home`. Not merged.
Preview: `npm run build`, then `npx vite preview --port 4481 --strictPort --host 127.0.0.1`.
Worktree needs node_modules: junction to the main checkout (same package-lock).

## Done (round 3, part 1)
- RAL HR "too tall" (747 of 720, 714 of 657): not the columns (grid 501px). Cause = phone and payslip entrance
  offsets (90px / 60px down at opacity 0) counted as overflow. Now slip 40px, phone 28px + scale .94 to 1, and
  `.hr-pin { overflow-y: clip }`. Measured: 720 of 720, 657 of 657, EN+AR.
- Work 320x640 EN: was 646 of 640; short-phone eyebrow margin .7rem + meta gap .25rem. Now 640 EN, 640 AR.
- Perf: `warmImages()` in scrollStage.ts (Scene `warm: sec`) fetches and decodes Work, Services, RAL HR images
  2.5 screens early, one per idle slot, skipping display:none images. Cause it targets: lazy images in the clipped
  Work rail only loaded when a card slid in, so fetch + decode + first raster landed mid-swipe.
- Perf: weak tiers (ptier < 3) skip the Work phone parallax and its will-change, so each dimmed card is one layer
  (card opacity over a composited child forced a render surface per card per frame).

## Feel (headed Edge, wheel; busy machine, other agents running)
| run | desktop drop | mid drop | low drop | worst LoAF |
|---|---|---|---|---|
| before | 4.3% (home 9.6, process 6.1, work 1.1) | 26.4% (home 56, work 38, services 16) | 31.6% (work 63) | 189 ms, no script |
| after 1 (burst warm-up) | n/a in tail | 30.6% (home 51, work 48, services 38) | 43.3% (home 82, work 81) | 220 ms |
Noise is huge (hero, not ours, doubled on low between runs). After 1 showed a 29 ms IntersectionObserver
callback from the burst warm-up; now chunked per idle slot, NOT yet re-measured.
LoAFs carry no script and under 1 ms style/layout, so phone drops are render/raster bound.

## Left (in order)
1. Re-run feel (same command, out to scratchpad) and A/B `warm: sec` on vs off in one sitting. Keep only if it helps.
2. Still suspected: Services 12 layers (sticky li + shell + dim per card) and `.sv-ph` 50px shadows on phones;
   Process `stroke-dashoffset` repaints the whole SVG bbox per frame on desktop (process 5 to 6% desk drop);
   desktop layers(max) 74. Try `--trace` on desktop for paint area per frame.
3. Arabic Process line close-up (reduced size) not viewed yet.
4. Rubric (ART-DIRECTION section 5) per section at 1440 and 390 + second polish pass: not started.
   Known: Process sparse at 1440+, 2560 small inside 1240 container, RAL HR light UI brightest area on mobile.
5. Full `scripts/perf/layout-audit.mjs` 12 viewports, `npm run build`, `grep -rI` for the em dash in dist (text only).
