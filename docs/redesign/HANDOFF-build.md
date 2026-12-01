# Handoff: build track (R6 checkpoint, part 1)

## Done in R6 (branch redesign-2027)
- Visual + UX review (9 shots, contact sheets in scratchpad `pw/rv/sheet*.jpg`, script `pw/review.mjs`): desktop hero, P2P sequence, work, RAL HR teaser, footer; mobile hero + sequence; AR hero; `?tier=0` mobile.
  - No real issues. Faint elements in some shots (work tags, RAL HR checklist, #start CTA buttons) were mid-entrance; a probe after full scroll + 4 s wait found 0 elements under opacity 0.6 in #work, #ralhr, #start, footer.
  - AR hero mirrors correctly (nav, prompt pill caret, CTA order). Tier 0: every caption visible and stacked, sequence complete, no blanks.
- LCP analysis (Lighthouse mobile, local preview): LCP element = `section#home .p2p-hero p.p2p-sub`, all render delay (TTFB 5 ms). Observed (unthrottled) FCP ~450-500 ms although every asset is loaded by 30 ms: the module JS (main + gsap/react vendor chunk) runs before Chrome's first paint, so lantern ties LCP to JS and simulates 3.0-3.6 s.
- Fix (src/main.tsx): when #root already holds prerendered markup, boot React via `requestAnimationFrame(() => setTimeout(boot, 0))` so the prerendered page paints first. Build OK.
- Lighthouse after fix: run A LCP 3.5 s, run B LCP 0.9 s (perf 0.79), CLS 0.001 both. Variance is high and this machine is loaded (TBT 760-940 ms vs 204 ms in R5), so the result is not yet proven.

## Next (part 2)
1. Kill stale 4173, `npm run build`, `npx vite preview --port 4173 --strictPort` (background).
2. Lighthouse mobile x3 on `/` (median). If LCP still often > 2.5 s: observed FCP ~450 ms is main-thread work before first paint. Options: load `/assets/main-*.js` after first paint (inject the module script from a tiny inline `requestAnimationFrame` loader in prerender.mjs), or split the gsap/react vendor chunk so less JS evaluates up front. Check `bootup-time` + `long-tasks` audits.
3. Perf matrix (`pw/perf.mjs`, background, summary only): confirm CLS still 0 (client render now swaps the DOM after a paint) and no regressions.
4. Push redesign-2027, then UAT: `git fetch`; `git merge-base --is-ancestor origin/staging redesign-2027` must pass; `git push origin redesign-2027:staging` (never force). Find the staging Pages project via `npx wrangler pages project list`; watch `npx wrangler pages deployment list --project-name <staging>`; compare asset hashes in dist/index.html vs served HTML.
5. Live UAT check (Playwright MCP, saved profile): home EN + AR, /ral-hr, one compliance page, insights hub; console errors incl. CSP; scroll the sequence.

## Older open items
- `Sections.tsx` `.wk-logo` + client-logo `<img>` lack width/height (CLS 0, low priority).
- Reduced motion check for new sections; RAL HR demo caption spacing on small phones; native AR review of new strings ("الاستوديو", "ابدأ مشروعك").
