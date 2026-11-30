# HANDOFF: v2 pages (branch `v2-pages`), round 3 checkpoint 1

## Done before (rounds 1-2)
Footer redesign, RAL HR real-screen story, static templates (glass header, covers, thumbnails, TOC), designed 404 EN + AR, layout audit script `scripts/layout-audit.mjs` (run: `npm run build`, `npx vite preview --port <free> --strictPort`, `node scripts/layout-audit.mjs <out> --base http://localhost:<port> [--shots] [--only hub,guide]`), 17 tap-target fixes, Month.tsx invented data removed.

## Done this round
- **Invented data gone from RAL HR**: deleted `Demo.tsx`, `Demo.css`, `screens.tsx`, `Payday.tsx`, `Payday.css` (nothing imported them). `data.ts` now holds only `EMPLOYER_LADDER`, `PRICING`, `FAQ`. Dropped the unused "Fatima Janahi" AR key. Build green.
- **Contact sheets viewed** (hub, guide, compliance, 404): no overflow, overlap or tap issues (audit clean except accepted items below). Guide, compliance and 404 look right at all 12 viewports, EN + AR.
- **Hub fix**: the 6 non-HR cards (website, spreadsheets, vendor, AI guardrails, automation, hex game) showed an empty purple box (placeholder look, rubric #8). They now carry one editorial topic word in Newsreader italic (AR: Plex Arabic 600) over the grid, sized with container units (`.card-art--abs em` in `content/pages.css`, `TOPIC` map in `scripts/pages-v2.mjs`). Built, **not yet viewed**: check `/insights/` and `/ar/insights/` at 1280 and 390, and a related grid on a non-HR article.

## Accepted, not bugs
Giant aria-hidden "RAL" footer word and "404" overlapping neighbours (decorative, glyphs clear), odometer strips, range inputs, Google AdSense CSP report-only frame warning (external).

## Out of scope, flag to owner
`src/components/p2p/PromptToProduct.tsx:38` (home section, not ours) has invented people "Fatima A., Yusuf K., Maryam S., Ali H.".

## Not done yet (next agent, about 1.5 hr)
| # | Task | ETA |
|---|---|---|
| 1 | View the new hub topic covers (EN + AR, 1280 + 390), tune size if a word clips | ~10 min |
| 2 | `scripts/perf/feel.mjs` on /ral-hr/ and /insights/fair-game-board-hex-maths/ (desktop < 2% dropped, mobile-mid < 8%, no frame > 50ms), fix + re-run | ~25 min |
| 3 | Navbar polish (RAL HR tab same URLs, EN + AR, mobile menu at 320) | ~15 min |
| 4 | Rubric score per page type + second polish pass on fails | ~25 min |
| 5 | `web-design-guidelines` skill review + fixes | ~15 min |
| 6 | Full audit (must stay clean), `npm run build`, `grep -rI "—" dist` empty | ~10 min |

## Watch-outs
- `v2-pages` is checked out elsewhere: `git checkout -B <local> origin/v2-pages`, push with `git push origin HEAD:v2-pages`.
- Ports 4317 and 4391 are taken by other sessions (an audit against 4391 silently hits someone else's build). Use `--strictPort` and confirm your own server started; 4407 worked.
- The worktree guard refuses compound shell commands with `cd ... &&` plus heredocs; write helper scripts with the Write tool, run them with a plain `node <abs path>`.
- Playwright resolves via `createRequire` (see `layout-audit.mjs` top); `node -e "require('playwright')"` fails.
- AR strings (footer, tour, 404, Month, topic words) need a native-speaker read.
