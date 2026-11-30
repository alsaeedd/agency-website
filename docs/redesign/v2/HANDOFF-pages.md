# HANDOFF: v2 pages (branch `v2-pages`, from `origin/redesign-2027`)

## Done (build green: `npm run build`, 30 EN + 30 AR pages + 404)
- **Footer (full redesign)**: `src/components/Footer.tsx` + `Footer.css`. Call to action (WhatsApp button-in-button, email), giant RAL wordmark, horizon grid, 4 columns (brand, Studio, Guides, Get in touch + socials), legal bar. EN + AR in `FOOT_T`. The same CSS is appended to `dist/pages.css`, and `scripts/pages-v2.mjs` `footerV2()` renders identical markup for the static pages.
- **RAL HR page**: fake mocks are gone. `src/components/ralhr/RealScreens.tsx/.css` adds:
  - `HeroStage`: browser frame + zoom-in on a real detail + phone, replacing `Payday`.
  - `ScreenTour`: 10 real screens (payroll, WPS, payslip, SIO, EOSB, Bahrainisation, people, leave, org, Arabic), each with a zoom-in on the true detail, replacing the invented-data `Demo`.
  - `Pocket`: two phone screens.
  - `#demo` copy is now "This is the real app.", with the CTAs Book a demo and See pricing. All ids and URLs are kept, and the AR strings are in `i18n-ar.ts`.
- **Static templates** (`scripts/prerender.mjs`, `content/pages.css`):
  - floating glass-pill header, scrolling nav chips on mobile
  - article covers with a real RAL HR screen for HR topics (`shotFor()` maps topic to screen) or abstract art for other topics
  - hub cards and related reads get thumbnails
  - TOC and anchor offsets fixed for the sticky header
- **404**: `public/404.html` is a designed standalone page. The AR twin comes from the `NF_AR` swaps (links go to `/ar/`).

## Not done yet (next agent, about 2.5 hr total)
| # | Task | ETA |
|---|---|---|
| 1 | Layout audit script: page types (home footer, ral-hr, hub, article, guide, compliance, 404) x 320/360/375/390/414/768p/768l/1024/1280/1440/1920/2560 x EN/AR. Check overflow, overlapping text, tap targets under 40px, broken images, console errors. Fix every hit | ~60 min |
| 2 | One contact-sheet montage per page type, then view it | ~20 min |
| 3 | `scripts/perf/feel.mjs` on /ral-hr/ and one article (desktop under 2% dropped, mobile-mid under 8%) | ~20 min |
| 4 | Score against the ART-DIRECTION rejection rubric, then a second polish pass | ~30 min |
| 5 | `web-design-guidelines` review pass | ~15 min |
| 6 | React Navbar polish (RAL HR tab and URLs unchanged) | ~15 min |

## Watch-outs
- Check `hp-hero` CSS for grid assumptions about `.pd` (old Payday). `.rs-stage` spans `1 / -1`.
- `Payday.tsx`, `Demo.tsx` and `screens.tsx` are now unused by the RAL HR page. Delete them only if `RalHrHome` (home agent) does not import them.
- `Month.tsx` still needs a check for invented data.
- The screens are light-themed, so they are dimmed with `brightness(.9)`. Captions never say "demo data". Never copy demo login credentials anywhere.
- The AR strings (footer, tour chapters, 404) need a native-speaker read.
- Worktree tip: `node_modules` is a junction to the main checkout. For complex shell work, write a script to the scratchpad and run `node <file>`.
