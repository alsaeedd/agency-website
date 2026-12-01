# R3 handoff: RAL HR page + reading templates (branch `redesign-ralhr`, from `redesign-2027`)

## Done
- **RAL HR, 8 sections to 6** (URLs unchanged: `/ral-hr/`, `/ar/ral-hr/`): Payday hero, One month three moments, Try the whole app, Pricing, Questions, See your own payday. Section index 8 to 6 dots.
  - `Month.tsx`: 5 chapters + calendar to 3 (starts, payday + WPS file, leaves + end of service). `Rules` section folded into 4 rule chips (SIO 8%, 1% + 3%, employer share from `EMPLOYER_LADDER`, 10/10 WPS). Leave, Ask RAL chat, Cal removed.
  - App section merged into the demo section: VideoTour removed, the 3 app notes + an "In every pocket / iOS & Android" caption sit under the demo (`#app` anchor kept on the caption).
  - Static "surface light" radial under the Payday card. 4 new AR strings in `i18n-ar.ts`. 78 dead CSS lines removed.
- **Reading template** (`scripts/prerender.mjs` `readMain()`, styles appended to `content/pages.css`), applies to every `type: 'article'` page (insights articles, guides, compliance pages), EN + AR:
  - Cover (breadcrumb, eyebrow, balanced h1, lead, byline, CSS fire-once rise, h1 transform-only for LCP), quick-answer card, 68ch column, sticky TOC rail at >= 1120px (h2 ids `s-N`), folded TOC card on mobile, reading progress bar via CSS `animation-timeline: scroll()` (zero JS, hidden if unsupported), styled tables/FAQ cards/numbered sources with host/blockquote+`.callout`/reviewed pill, CTA block (HR topics: RAL HR demo + WhatsApp; others: contact + WhatsApp), 3 related reads.
  - RTL: logical properties throughout, mirrored gradients and arrows.
- **Insights hub**: wider grid of stretched-link cards + featured guide (compliance hub). Duplicate compliance card removed from hub bodies in `pages.mjs` / `pages.ar.mjs`.

## Verified (scratchpad `verify.mjs`, fresh chromium, previews of baseline vs new build)
- Key CTAs identical before/after, EN and AR (9 each): #talk, #pricing (x2), wa.me (x2), inquire (x2), mailto, compliance guides link. Totals in `main`: links 14 to 9 (5 calendar day links gone), buttons 45 to 38 (Leave/Ask/video controls gone).
- 12 runs (390x844 touch + 1440x900; RAL HR, hub, WPS compliance; EN + AR): 0 console errors, 0 horizontal overflow, scroll p95 16.8ms at 4x CPU.
- Clickability: all links/buttons on hub + compliance pass. RAL HR reports ~35 "blocked" rows that are employee rows inside the Demo device's own scroll box (elementFromPoint null, offscreen in nested scroller), not CTAs.
- Build green; the 2 SSR useLayoutEffect warnings are pre-existing (same count on the baseline build).

## Remaining
1. Visual pass on the Demo section with the new caption on small phones; maybe tighten `hp-app-notes` spacing.
2. Optional: TOC active-section highlight (would need a tiny IntersectionObserver script; kept zero-JS for now).
3. Native-speaker review of the 4 new AR strings and the AR CTA block copy.
4. Merge into `redesign-2027` only with owner sign-off, then re-run build + `verify.mjs` on the merged branch.
