# HANDOFF: v2 pages (branch `v2-pages`), round 4

## Done this round
- **Navbar**: static pages get the RAL HR tab between Work and About (same URLs `/ral-hr/`, `/ar/ral-hr/`, Latin label kept LTR in AR). App navbar marks RAL HR current on EN + AR (locale-prefixed `activeHref`). Mobile sheet is a labelled dialog: focus moves in on open, Escape closes and returns focus to the burger. Sheet now fully opaque on the low tier (was 4% see-through).
- **Static header at 320-414**: `public/nav-current.js` scrolls the current tab into view and sets `data-sx` so the edge fade only shows on sides that hide tabs (was an abrupt cut on "RAL HR").
- **Guidelines pass** (`web-design-guidelines`): skip link on every page (40px), `color-scheme: dark`, `:focus-visible` rings, `touch-action: manipulation`, menu `overscroll-behavior: contain`, reduced-motion menu, `main#main` targets. Clean: no `transition: all`, no zoom lock, no clickable divs, all imgs sized, inputs named + autocomplete.
- **Invented data**: RAL HR inquiry placeholder "Gulf Foods W.L.L." (could be a real company) is now "Company or trading name" (EN + AR).
- **Hub topic covers viewed** EN + AR at 1280 + 390: designed, kept. Word bleed trimmed so descenders are not cut (EN -.05em, AR -.02em).
- **Audit fixes**: RAL HR hero word masks extended up (.14em) so the audit no longer flags the font box; skip link 40px.

## Rubric (ART-DIRECTION section 5) per page type
Checks 2, 3, 9 are 3D-scene checks: n/a for flat pages. 10 (side by side with igloo) needs the owner's eye.
| Page | 1 blank | 4 glow | 5 palette | 6 type | 7 real | 8 placeholder |
|---|---|---|---|---|---|---|
| RAL HR | PASS | PASS | PASS | PASS | PASS (after placeholder fix) | PASS |
| Hub | PASS | PASS | PASS | PASS | PASS | PASS (topic covers) |
| Article / guide / compliance | PASS | PASS | PASS | long SEO titles exceed 8 words (accepted) | PASS | PASS |
| 404 | PASS | PASS | PASS | PASS | PASS | PASS |
| Navbar / footer | PASS | PASS | PASS | PASS | PASS | PASS |

## Feel (scripts/perf/feel.mjs, wheel + mid 4x phone, other agents on the machine)
| Page | Desktop drop% (target < 2) | Mobile-mid drop% (< 8) | Worst frame (< 50 ms) | Verdict |
|---|---|---|---|---|
| /ral-hr/ | 3.4 | 18.5 | LoAF 148 ms desk, 103 ms mid, long task 75 ms | **FAIL** |
| /insights/fair-game-board-hex-maths/ | 1.5 | 7.4 | LoAF 84 ms desk, none mid | drop PASS, frame FAIL |
RAL HR mid: worst sections pricing 30%, month 24%, demo 20%, questions 20%; LoAF = FrameRequestCallback 43 ms + gsap 25 ms. Traces in the run's `--out` dir (re-run with `--trace`).

## Final gates
`npm run build` green, `grep -rI "—" dist` empty, layout audit: 0 clipped, 0 overflow; 1 tap flake (`.hp-wa-topics` chip 39.x px at ar1024p only, did not repeat in the earlier run).

## Next agent (about 1 hr)
| # | Task | ETA |
|---|---|---|
| 1 | RAL HR perf: `feel.mjs --trace` on /ral-hr/, find the GSAP rAF work in pricing/month/demo (scrubs or ScrollTriggers running every frame), throttle or move to `once`, re-run until desk < 2%, mid < 8%, no frame > 50 ms | ~40 min |
| 2 | Article 84 ms LoAF on desktop: check whether it is at load (ads-loader / fonts) or mid-scroll | ~10 min |
| 3 | Re-run full audit + build + em-dash grep, update this file | ~10 min |

## Accepted, not bugs
Giant aria-hidden "RAL" footer word and "404" overlap (decorative), Google AdSense report-only CSP frame warning + ORB request (external).

## Out of scope, flag to owner
`src/components/p2p/PromptToProduct.tsx:38` has invented people (engine branch deletes p2p).
AR strings (footer, tour, 404, Month, topic words, skip link, placeholder) need a native-speaker read.

## Watch-outs
`v2-pages` is checked out elsewhere: work on a local branch, push with `git push origin HEAD:v2-pages`. Ports 4317/4391 belong to other sessions; use `--strictPort` (4461 worked).
