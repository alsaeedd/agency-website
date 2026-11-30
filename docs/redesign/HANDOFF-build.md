# Handoff: build track (R4 checkpoint, part 1 of 2)

## Done in R4 (branch redesign-2027)
- Merged `origin/redesign-ralhr` (no conflicts). `src/App.css` was only the RAL HR bg blobs: moved to `src/ralhr/bg-blobs.css` (imported by `src/ralhr/main.tsx`), App.css gone. Build green.
- Work cards: real live-site screenshots (all 3 sites up, captured 1440x900 by scratchpad `pw/shots.mjs`), in `public/assets/work/{palmnplate,knightsgate,letterlock}{,-800}.{avif,webp}` (11 to 51 KB each). `WorkItem.shot` in `copy.ts`; `<picture>` with AVIF + WebP srcset, width/height 1440x900, lazy; logo frame stays as fallback when `shot` is missing. GSAP entrance: img scales 1.08 to 1.
- Footer rebuilt (`Footer.tsx` / `Footer.css`, `ft-*` classes, new tokens): brand (40px logo `public/assets/opt/logo-main-160.webp`, 5 KB, was a 78 KB 1000px PNG), Studio links (+ RAL HR, Start a project button), Guides group (same 6 links as `GUIDE_LINKS` in `content/geo-extras.mjs`), Get in touch (email, WhatsApp, 4 socials), bar with copyright + Privacy/Terms, legal name line. EN + AR. Dead `.footer-*` rules removed from `src/i18n/rtl.css`.

## Numbers (not measured yet)
| Run | p95 ms | long tasks | LCP ms | CLS | errors | overflow |
|---|---|---|---|---|---|---|
| all 13 matrix runs | - | - | - | - | - | - |
Targets: desktop p95 < 20, mobile 6x p95 < 34, 0 long tasks in scroll, CLS < 0.05, 0 errors, 0 overflow.

## Next (part 2)
1. `npx vite preview --port 4173 --strictPort` in background (kill stale 4173 first).
2. Perf script is FIXED: scratchpad `pw/perf.mjs` (hard cap 1500 frames, 40 s timeout per run, 13-run matrix incl. home EN/AR desk 4x + mob 4x/6x, `?tier=0`, `?tier=1`, RAL HR, `/bahrain-hr-compliance/wps/`; records p50/p95, long tasks, LCP, CLS, errors, overflow). Run `node perf.mjs > perf.out 2>&1` in background, read only lines after `SUMMARY`. Optional arg = name filter.
3. Fix misses, re-measure, fill the table above (before / after).
4. Lighthouse mobile once on home: `npx lighthouse http://localhost:4173/ --quiet --output=json --output-path=<scratch>/lh.json --chrome-flags=--headless`, extract category scores only.
5. Max 6 small screenshots: hero, mid-sequence, work (check screenshot cards crop well at 390 and 1440), footer (EN + AR, 3 breakpoints: 4/2/1 columns), mobile hero, AR hero. Fix anything ugly.
6. Commit + push `redesign-2027`.

## Older open items
- Reduced motion check for the new sections; RAL HR demo caption spacing on small phones; native AR review of new strings (footer: "الاستوديو", "ابدأ مشروعك").
