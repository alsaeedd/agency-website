# Handoff: build track (R5 checkpoint, part 1 of 2)

## Done in R5 (branch redesign-2027)
- Full 13-run perf matrix (scratchpad `pw/perf.mjs`) run twice. First run missed: RAL HR mobile CLS 0.164 + 1 long task (84 ms), WPS guide desktop CLS 0.148.
- Fix 1, RAL HR CLS: the Payday demo button swaps "Run payday again" / "Take the controls"; the width change re-wrapped `.pd-tools` (112 px vs 52 px tall on 390 px), so the client render shifted the whole demo vs the prerender and shifted it again on every swap. Both labels now sit stacked in one grid cell (`.pd-ctl-l`, inactive one `visibility:hidden`, `aria-hidden`), so the button keeps one width. `Payday.tsx` / `Payday.css`.
- Fix 2, content pages CLS: Inter swap reflowed the article H1 (3 lines to 2, `68ch` column width also changed). `scripts/prerender.mjs` now preloads Inter 400/600 on EN pages and adds a metric-matched `"Inter Fallback"` (local Arial, size-adjust 107.06%) used in `content/pages.css` body font stack.
- `color-scheme: dark` on `html` (web-design-guidelines).
- dist grep: em dash only in a `public/404.html` comment, fixed. No HR/accounting vendor names in dist.

## Numbers (final full matrix, preview build)
| Run | p95 ms | long tasks | LCP ms | CLS | errors | overflow |
|---|---|---|---|---|---|---|
| home EN/AR desk 4x | 7.1 | 0 | 1468 / 1372 | 0 | 0 | 0 |
| home EN mob 4x / 6x | 7.0 / 7.1 | 0 | 848 / 840 | 0 | 0 | 0 |
| home AR mob 4x / 6x | 7.1 / 7.1 | 0 | 1272 / 2260 | 0 | 0 | 0 |
| home tier 0 / tier 1 mob 6x | 7.0 / 7.1 | 0 | 1260 / 1552 | 0 | 0 | 0 |
| home tier 1 desk 4x | 7.0 | 0 | 852 | 0 | 0 | 0 |
| RAL HR desk 4x / mob 6x | 13.9 / 14.0 | 0 | 1352 / 1132 | 0.005 / 0.001 (was 0.164) | 0 | 0 |
| WPS guide desk 4x / mob 6x | 7.1 / 7.0 | 0 | 240 / 352 | 0.003 (was 0.148) / 0 | 0 | 0 |
Targets: desktop p95 < 20, mobile 6x p95 < 34, 0 long tasks, CLS < 0.05, LCP < 2.5 s, 0 errors, 0 overflow. ALL PASS.
Lighthouse mobile (home, simulated slow 4G): Perf 91, A11y 100, Best Practices 77, SEO 100; LCP 3.0 s, TBT 204 ms, CLS 0.001. BP 77 = AdSense third-party cookies (doubleclick test_cookie) + cookie inspector issue (ads, mkcyber monitor): business choice, not a code bug. Lighthouse LCP 3.0 s misses 2.5 s: profile the LCP element + font/JS chain next.

## Next (part 2)
1. `npx vite preview --port 4173 --strictPort` in background (kill stale 4173 first).
2. Visual + UX review, max 8 small screenshots: desktop hero, mid Prompt to Product sequence, work, RAL HR teaser, footer; mobile hero, mobile sequence, AR hero. Check readability, hierarchy, text over visuals, RTL mirroring, broken images; tier 0/1 must look complete (`?tier=0`, `?tier=1`).
3. web-design-guidelines already skimmed via greps (no `transition: all`, outlines OK, imgs mostly sized). Left: `Sections.tsx` `.wk-logo` and client-logo `<img>` lack width/height (CLS is 0, low priority).
4. Commit + push `redesign-2027`.

## Older open items
- Reduced motion check for the new sections; RAL HR demo caption spacing on small phones; native AR review of new strings (footer: "الاستوديو", "ابدأ مشروعك").
