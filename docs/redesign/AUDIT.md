# raltech.dev audit: lag + SEO/GEO (2026-11-30)

Scope: live https://raltech.dev, branch `redesign-2027` (= origin/main). No code changed.
Method: local `npm run build`; Playwright (saved profile) on the live homepage at 390x844 (touch, DPR 3) and 1440x900, CPU throttle 4x and 6x via CDP; Lighthouse mobile (perf 0.75, SEO 1.00); curl with bot user agents.

## Part A: why the site lags

### A1. Measurements (live homepage)

| Config | Tier | LCP | Load long tasks | Idle frame p95 | Scroll frames p95 / >20ms | Scroll long tasks | Wheel (Lenis) p95 | INP proxy max |
|---|---|---|---|---|---|---|---|---|
| Mobile 4x | med | 1.3 s | 5 (622 ms) | 14 ms | 14 ms / 15 | 2 (120 ms) | n/a | 72 ms |
| Mobile 6x | med | 7.9 s | 7 (814 ms, max 312) | 21 ms | 28 ms / 551 of 1126 | 2 (154 ms) | n/a | 112 ms |
| Desktop 4x | high | 7.3 s | 11 (1.0 s) | 28 ms | 28 ms / 440 of 1152 | **74 (5.6 s)** | **153 ms** (26 frames >50 ms) | 232 ms |
| Desktop 6x | high | 16.1 s | 25 (5.3 s, max 1.6 s) | 83 ms | 250 ms / 296 of 372 | 46 (3.0 s) | 77 ms (max 285) | 272 ms |

Lighthouse mobile: FCP 3.2 s, LCP 3.2 s, TBT 330 ms, SI 5.2 s, TTI 5.1 s, CLS 0. Main thread 6.1 s: "other" 2.6 s, **style+layout 1.8 s**, script 0.9 s, paint/composite 0.6 s. Boot-up by URL: gsap chunk 3.9 s total (ticker callbacks driving animations), page 0.86 s, react chunk 0.66 s, **AdSense 0.29 s**.

Live DOM census after load (desktop high tier vs mobile med):

| Item | Desktop (high) | Mobile (med) |
|---|---|---|
| Elements with `will-change` | **127** | 9 |
| Elements with `backdrop-filter` | **8** (hero label, 4 service cards, interlude chips, navbar) | 0 |
| Elements with `filter: blur(...)` | **55** (auroras, glows, every hero letter) | 50 |
| Running infinite CSS/JS animations | **31-34** (blobFloat1-3, heroAurora, heroParticle, heroTicker, aboutStarsTwinkle, glow pulses, marquees...) | 18-19 |
| Lenis active | yes | no (touch) |
| Third-party requests | AdSense, doubleclick, adtrafficquality (sodar), reCAPTCHA iframe, mkcyber, CF beacon | same |
| DOM nodes / images / font faces | 996 / 43 / 6 | 1095 / 45 / 6 |

Takeaway: mobile is OK at 4x, borderline at 6x. **The desktop "high" tier is where it lags**: the tier is picked from cores/RAM only, so any 8-core/8 GB laptop (weak iGPU, battery saver, thermal throttle) gets every effect at once.

### A2. Lag causes ranked by impact

| # | Cause | Evidence | Where |
|---|---|---|---|
| 1 | **Desktop "high" tier turns on every effect based on CPU/RAM only** (no GPU, no frame-rate probe). 127 will-change layers, 8 backdrop blurs, 31+ infinite animations stack up on mid laptops. | Desktop 4x: 74 long tasks during scroll, wheel p95 153 ms | `src/lib/deviceProfile.ts:58-63`; tier-gated CSS in `Hero.css` (18 rules), `Navbar.css` (4), `Services.css` (3) |
| 2 | **Many always-running infinite animations on large blurred layers** (repaint/composite every frame, even off-screen). | LH style+layout 1.8 s, paint 0.6 s; idle frame p95 28 ms desktop 4x | `Hero.css:44-49` (aurora blur 40px + infinite), `Hero.css:74`, `Hero.css:206-207` (particles), `Hero.css:625` (ticker), `Portfolio.css:27-30, 49-52`, `Services.css:28, 49, 166-169` (icon float/spin/wobble/pulse), `index.css:191` |
| 3 | **backdrop-filter on cards and nav** re-samples everything behind them each frame while scrolling. | 8 live elements on desktop | `Navbar.css:28, 37, 257, 376`; `Services.css:110-111` (each service card); `Hero.css:290-291`; `index.css:180-181`; `Interlude.css` chip |
| 4 | **Hero letters keep `filter` and `will-change: transform, opacity, filter` forever** after the intro (blur ends at `blur(0px)`, never cleared), so every glyph stays its own filtered layer. | 40+ `hero-letter-in` nodes still report a blur filter after load on both tiers | `Hero.css:367`; `Hero.tsx:159, 177, 213-217, 227-231` (should `clearProps: "filter,willChange"` on complete) |
| 5 | **Mouse parallax writes CSS vars on blurred aurora layers** each frame (blur 40-45px re-rasterised as it moves), plus a separate CursorFollower rAF loop. | desktop only; INP proxy 232-272 ms | `Hero.tsx:262-289` (`--mpx/--mpy` on `.hero-aurora`), `CursorFollower.tsx:48-82` |
| 6 | **AdSense on every page** (homepage + all prerendered pages): ~290 ms main thread on mobile, plus doubleclick, sodar and a reCAPTCHA iframe. Also no ads are visible, so pure cost. | LH boot-up, resource list | `index.html` head, `scripts/prerender.mjs:188` |
| 7 | **Preloader holds the hero for at least 1.2 s**, then the letter reveal; LCP lands late on desktop (7.3 s at 4x) because the h1 paints only after the animation. | LCP desktop 4x 7.3 s vs mobile 1.3 s | `Preloader.tsx:75-77`, `Hero.tsx:205-231` |
| 8 | **GSAP ticker always on** (`lagSmoothing(0)`, Lenis `.raf` each tick) plus 2 extra passive scroll listeners doing React `setState`. Small, but adds per-frame cost. | gsap chunk boot-up 3.9 s total in LH | `App.tsx:118-120`; `Navbar.tsx:100-108`; `NavLoader.tsx:59` |

Not a problem: CLS (0 to 0.013), fonts (6 woff2 faces, 3 preloaded), images (lazy, small), server (20 ms TTFB, Brotli). ScrollTrigger count is low (7 in source: `About.tsx` 1, `Interlude.tsx` 1, `ralhr/RalHrPage.tsx` 5); no pin/scrub left.

### A3. Bundle (gzip)

| Chunk | Raw | Gz | Notes |
|---|---|---|---|
| `deviceProfile-*.js` | 219 kB | 71.9 kB | shared vendor chunk (React DOM + shared code), misleading name |
| `gsap-*.js` | 112 kB | 43.5 kB | gsap + ScrollTrigger, modulepreloaded on home |
| `Demo-*.js` (RAL HR demo) | 72 kB | 25.9 kB | lazy |
| `main-CABrCY6b.js` (RAL HR page) | 67 kB | 22.7 kB | |
| `main-BVV6xjbW.js` (homepage) | 60 kB | 20.6 kB | |
| `Payday-*.js` | 25 kB | 10.7 kB | |
| CSS: `main-*` 70.9/56.8 kB, `deviceProfile-*` 36 kB, `Demo-*` 43 kB | | 13.9 / 11.7 / 7.9 / 8.4 kB | |

Homepage critical JS is about 136 kB gz. Fine for 4G; parse is not the main problem, runtime paint/composite is.

## Part B: SEO + GEO

### B1. What is already good

| Area | Status |
|---|---|
| Server-rendered text | Yes. Homepage SSR'd via `src/entry-server.tsx` (about 1,600 words in raw HTML); `/ral-hr/` 1,800 words; every static page and article is full HTML. AI crawlers that skip JS see real content. |
| Bots | `robots.txt` = `Allow: /` for all. GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, CCBot UAs all get 200 + full HTML (no Cloudflare AI-bot block seen from curl). |
| Canonical + hreflang | Present on every route checked (en, ar, x-default), EN and AR mirrors at `/ar/...`. |
| Sitemap | 56 URLs (EN + AR) with lastmod, generated at build. Lighthouse SEO 1.00. |
| Per-page titles/descriptions | Unique on all static pages and articles. |

### B2. Gaps ranked by impact

| # | Gap | Evidence / where |
|---|---|---|
| 1 | **No `llms.txt` / `llms-full.txt`** (404). Easy GEO win: list RAL HR, services, and the 19 guides with one-line summaries. | Add to `public/` or generate in `scripts/prerender.mjs` |
| 2 | **Thin structured data.** Home = Organization + WebSite only; no `LocalBusiness`/`ProfessionalService` (Bahrain address, phone, geo, areaServed GCC). Articles = `Article` only, no `BreadcrumbList`, no `FAQPage`; no `HowTo` on calculators/checklists. RAL HR has `SoftwareApplication` + Offer but no `aggregateRating`/`featureList`. Static pages = generic `WebPage`. | `scripts/prerender.mjs:174-177` builds every non-home LD; home LD in `index.html` |
| 3 | **Competitor names in RAL HR module list**: "Xero, QuickBooks, Zoho and Odoo files" (EN + AR) ships in the RAL HR client bundle. Owner wants no other companies named. No competitor names found in articles, guides or prerendered HTML. | `src/components/ralhr/modules.ts:29` |
| 4 | **Homepage EN title is just "RAL Technologies"** (AR has a descriptive one). Weak for "software company Bahrain" / "HR system Bahrain" queries. | `index.html` `<title>` |
| 5 | **Social/AI preview image is the 180px apple-touch-icon** on every page; static pages use `twitter:card summary`. No per-article OG image. | `scripts/prerender.mjs:201` (`og:image`), `:203` |
| 6 | **No answer-first blocks** for AI engines: guides lack a short "Quick answer" / key-facts box and FAQ section that LLMs quote. Guides exist for WPS, SIO, EOS, LMRA, leave, overtime, but no dedicated "best HR system in Bahrain" style page and no Bahrainisation page. | `content/guides/part1-4.mjs`, `content/articles-hr.mjs` |
| 7 | **Weak internal linking** from homepage to guides and from guides to `/ral-hr/` (only footer/nav level). Insights hub is a flat card list, no topic clusters. | `content/guides/index.mjs:20-21` (cards), `content/pages.mjs:300` (hub) |
| 8 | Sitemap has no `xhtml:link` hreflang pairs and AdSense script is injected into every static page head (perf + trust signal). | `scripts/prerender.mjs:188, 251-255` |

### B3. Existing Insights articles (19, each EN + AR)

| Slug (`/insights/<slug>/`, AR at `/ar/insights/<slug>/`) | Source file |
|---|---|
| replace-spreadsheets-with-a-custom-system, where-ai-automation-pays-off, fair-game-board-hex-maths | `content/pages.mjs` (inline) |
| wps-payroll-bahrain-guide, sio-contributions-explained, hr-document-expiry-tracking, ai-assistant-for-hr, choosing-an-hr-system-bahrain, website-for-local-business-bahrain | `content/articles-hr.mjs` (+ `.ar.mjs`) |
| bahrain-annual-leave-public-holidays, overtime-rules-bahrain | `content/guides/part1.mjs` |
| end-of-service-gratuity-bahrain, lmra-work-permit-lifecycle | `content/guides/part2.mjs` |
| payroll-month-end-checklist, new-hire-onboarding-checklist-bahrain | `content/guides/part3.mjs` |
| choosing-a-custom-software-vendor, automating-workflows-with-ai-safely | `content/guides/part4.mjs` |

### B4. How routes are generated (for adding new EN + AR pages)

Build: `tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs`.

| Route kind | How it is built | To add a page |
|---|---|---|
| `/` and `/ar/` | Vite input `index.html`; SSR HTML injected by `scripts/prerender.mjs:40-68` | n/a |
| `/ral-hr/`, `/ral-hr/inquire/` (+ AR) | Vite multi-page inputs (`vite.config.ts:146-150`), SSR render + AR meta from `META_AR` (`prerender.mjs:84-105`) | New SPA page = new Vite input + renderer in `entry-server.tsx` |
| Static pages + articles | Plain objects (`path, type:'article', published, updated, readMinutes, tag, title, description, eyebrow, h1, lead, body...`) rendered by `template()` in `prerender.mjs:164-232`, written at `:234-242` | EN: add object to `content/guides/partN.mjs` `en` array (or a new part registered in `content/guides/index.mjs`). AR: same file's `ar` array (or `articles-hr.ar.mjs` / `pages.ar.mjs`). |
| AR list guard | `AR_PATHS` in `src/i18n/index.ts:18` must list every EN path that has an AR mirror; build throws on drift (`prerender.mjs:28-29`) | Add the EN path to `AR_PATHS` |
| Sitemap | Auto from `pages` + `arPages` (`prerender.mjs:251-255`) | automatic |
| JSON-LD | `prerender.mjs:174-177` (Article or WebPage) | extend here for FAQPage/BreadcrumbList/HowTo, e.g. from an optional `faq: [{q,a}]` field |
| Hub cards | `guideCardsEn/Ar` (`content/guides/index.mjs:20-21`) feed `/insights/` | automatic for guides |

Suggested next pages (no competitor names): "Choosing the best HR and payroll system in Bahrain" (pillar), "WPS salary file format", "SIO contribution rates and calculator", "End-of-service calculator", "LMRA work permits and Bahrainisation tracking". Each with Quick answer box, FAQ (FAQPage LD), BreadcrumbList, link to `/ral-hr/`.
