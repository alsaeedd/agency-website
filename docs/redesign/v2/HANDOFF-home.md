# HANDOFF: v2 home sections (branch `v2-home`, from `origin/redesign-2027`)

## Done (built, `npm run build` passes, NOT yet visually verified)
- `src/components/home/copy.ts`: full rewrite from BRAND-CONTENT deck, EN + AR. R1-R12 and all 12 fake-data items removed
  (no "Paid. WPS file ready.", no "Now booking", no "usually the same day", no "Ship it", no em dashes).
  Work = the 9 real sites from `public/shots/manifest.json` (Al Jawhara in; Do Feng Shui, MakeMine, Shfeek out).
- `src/components/home/scrollStage.ts`: one engine for every scrubbed section. gsap.ticker clock, one exp-damped
  progress per section, reads only `scrollY` per frame, measures on mount + debounced ResizeObserver, `writer()` skips unchanged writes.
- `src/components/home/Sections.tsx` + `home.css`: full rewrite. Order in App.tsx: Work, Services, Process, RalHrBlock, Clients, Closing (hero slot untouched).
  - Work: sticky horizontal gallery (desktop shot + phone overlay per site, counter 01/09 + meter, "See all work" end card).
  - Services: sticky card stack (4 cards, covered cards scale + dim), each card shows real screenshots or the automation flow.
  - Process: S-path draws through 4 nodes (SVG dashoffset), head dot follows, steps light as it passes.
  - RAL HR: prod layout restored (giant "RAL HR", 4 facts, 2 CTAs, price) + sticky tour: 5 real screens crossfade in a window,
    dashboard behind, payslip front-left, mobile My pay rising; active fact + meter follow the screen.
  - Clients: prod two rows, "Teams that ship.", hi-res trimmed logos in `public/assets/clients/*.webp`; scroll-linked
    transform drift (no infinite marquee); edge fades are static gradients.
  - Closing: "So, what are we building?", contact button + WhatsApp, email + phone.
- Static mode (`html[data-motion="static"]`): nothing sticky, all layers visible, Work becomes a native snap row.
- `src/index.css`: added `--ease-spring`.

## Next (in order)
1. Preview (`npm run preview`), screenshot `/` and `/ar/` at 320, 375, 390, 768, 1024, 1440, 1920 via a playwright-core
   script (channel msedge): overflow, overlapping text, clipped text, scrolled to each section mid-progress. One PIL montage per language; view both.
2. Watch-outs to check first:
   - Work pin height fit at 1366x768 and 375x667 (`--wk-w` formula in home.css; intro hidden under 820px tall).
   - Services cards must fit the viewport on phones (sticky top + card height).
   - Process S-path on desktop (nodes at 50% +/- 2.75rem) and mobile (1.25rem / 2.25rem); RTL path direction.
   - RAL HR caption crossfade and fact switching on mobile (facts stacked in one grid cell).
   - Logo legibility on dark: add `filter: brightness(0) invert(1)` per `.cl-logo--<key> img` where a logo is dark (check knightsgate, jerar, babydetails).
3. `node scripts/perf/feel.mjs <preview url> --profiles desktop,mid --patterns wheel` (targets: desktop dropped < 2%, mid < 8%, no frame > 50 ms).
   If it misses, trim `will-change` layers first (wk-phone, hr-screen), then the per-card scale in Work.
4. Score each section against the ART-DIRECTION rubric, polish pass, commit + push `v2-home` (no AI trailers). Do not merge.
