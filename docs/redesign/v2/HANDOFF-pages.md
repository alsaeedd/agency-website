# HANDOFF: v2 pages (branch `v2-pages`), round 3 checkpoint

## Done before (rounds 1-2)
Footer redesign (React + static twin), RAL HR real-screen story (HeroStage, ScreenTour, Pocket), static templates (glass header, covers, thumbnails, TOC), designed 404 EN + AR. `Payday.tsx`, `Demo.tsx`, `screens.tsx` unused by RAL HR (delete only if the home does not import them).

## Done this round
- **Layout audit script** `scripts/layout-audit.mjs` (6 page types x 12 viewports x EN/AR = 144 runs). Run: `npm run build`, `npx vite preview --port 4391 --strictPort`, `node scripts/layout-audit.mjs <out> --base http://localhost:4391 [--shots] [--only ralhr]`. Checks overflow, clipped text, text overlap, tap targets < 40px, broken images, failed requests, console errors. `--shots` also writes `montage-<type>.jpg` contact sheets.
- **Audit round 1**: 0 overflow, 0 broken images. Fixed: 17 tap-target groups (footer links, legal links, React navbar logo/links/contact/lang toggle, RAL HR segment/preset/topic/plan buttons, "Change" link, quote link, side index, breadcrumbs, TOC, link-only list items, 404 brand) and the hero word masks clipping descenders (`.hp-w` padding .2em).
- **Accepted, not bugs**: odometer digit strips (masked by design), range inputs (24-30px thumb is the target, WCAG 2.5.8), aria-hidden giant wordmarks ("RAL" footer, "404") whose font box overlaps neighbours (checked on the montage, glyphs do not), Google AdSense CSP report-only framing warning (external).
- **Invented data removed from `Month.tsx`**: "demo company, 98 people across Seef, Sitra and Juffair", "98 rows", persona names Fatima/Mahmoud, the fake CPR default (now empty with a "9 digits" placeholder). The IBAN default is the SWIFT registry example for Bahrain. AR strings updated in `i18n-ar.ts`.
- Montages viewed: ralhr, article.

## Audit round 2 (after fixes)
Clean: 0 overflow, 0 overlap, 0 tap < 40px, 0 broken images, 0 own console errors; build green; `grep -rI "—" dist` empty. Left: AdSense CSP report-only warning (external) and the RAL HR hero "cut 6px", which is the empty ascent space above the caps (line-height .98 vs Inter's 1.21em font box), not glyphs. Rubric not scored yet.

## Not done yet (next agent, about 2 hr)
| # | Task | ETA |
|---|---|---|
| 1 | View montages for hub, guide, compliance, 404 (`--shots`), fix anything ugly | ~20 min |
| 2 | `scripts/perf/feel.mjs` on /ral-hr/ and /insights/fair-game-board-hex-maths/ (desktop < 2% dropped, mobile-mid < 8%, no frame > 50ms) | ~20 min |
| 3 | `data.ts`, `Demo.tsx`, `screens.tsx`, `Payday.tsx` still hold the invented demo company (unused by RAL HR, check the home before deleting) | ~10 min |
| 4 | Navbar polish beyond tap targets (RAL HR tab same URLs, EN + AR, mobile menu at 320) | ~15 min |
| 5 | Rubric scoring per page type + second polish pass on fails | ~30 min |
| 6 | `web-design-guidelines` skill review + fixes | ~15 min |
| 7 | Final build + `grep -rI "—" dist` (use `-I`: `dist/3d/laptop.glb` is binary and matches by chance; it is 3D-track owned) | ~5 min |

## Watch-outs
- Branch `v2-pages` is checked out in another worktree; use a local branch tracking `origin/v2-pages` and `git push origin HEAD:v2-pages`.
- Port 4317 may be taken by another session; pick a free one.
- AR strings (footer, tour, 404, Month) need a native-speaker read.
