# 5. Scroll animations and micro-interactions

Rules (CLAUDE.md, PLAYBOOK 4): CSS `position: sticky`, never GSAP pin; one damped progress value per section; animate transform, opacity or SVG only; GSAP for entrances; verify with `scripts/perf/feel.mjs`.

## Section engine (`src/components/home/scrollStage.ts`)
| Rule | Detail |
|---|---|
| Clock | `gsap.ticker` (Lenis ticks first). No ScrollTrigger scrub. |
| Progress | `p += (raw - p) * (1 - exp(-k dt))`, `k = 16` when Lenis runs (wheel already smoothed), `10` otherwise (touch momentum steps) |
| Reads | `window.scrollY` only. Ranges from `measure()` on mount and in a debounced ResizeObserver. |
| Writes | `writer()` writes a style only when the value changed, and only while the section is near the viewport |
| Images | `warmImages(sec)` fetches + decodes a section's lazy images ~2.5 screens ahead, one per idle slot |
| Helpers | `isStatic()` = `data-motion="static"`; `isWeak()` = `data-ptier < 3` (skip decorative extra layers) |

## Section by section (home)
| Section | Mechanic |
|---|---|
| Journey (hero) | see 04 |
| Work gallery | Scroll-driven on every tier (2026-12-02, e2ef4dc). The section is one screen plus the sideways travel tall and `.wk-pin` is CSS sticky, so scrolling down slides the strip sideways, then the page carries on. Arrows, sideways trackpad swipes and mouse drag are converted into page scroll (page scroll is the single source of truth). Travel is computed from widths only, so the phone address bar never changes the section height (no jumps below). RTL travels mirrored, counter in reading order. Static tier keeps the travel and drops the extras. History: the pin was replaced by a native swipe strip (5a94aaa) after a misread request, then restored here because the owner wants scroll-down driven. |
| Services | stacked cards: `.sv-card` sticky at `nav-h + 1.25rem + i x 0.9rem`; as later cards cover one, its `.sv-shell` scales `1 - depth x 0.05` and `.sv-dim` opacity rises to 0.62 |
| Process ("How we work") | an SVG path through the step nodes is sampled into N points (`getPointAtLength`); the line tip sits at 62 % of the viewport; `.pr-reveal` translates up while `.pr-svg--draw` translates down by the same cut (a compositor reveal, no stroke-dash repaint); `.pr-head` follows the tip |
| RAL HR block (home) | Sticky tour (fix 2026-12-02, 668a9b5). Progress runs from the tour top over (tour height minus the 100svh pin height). It used to subtract window.innerHeight, which phone toolbars change on most direction changes, so the screens, meters and phone jumped about 40px mid-scroll. svh never changes with the toolbar, so progress only moves with the finger. The touch will-change whitelist (17aad24) keeps it at 0 repaints per frame. A tighter touch damping in scrollStage.ts was tried and reverted (it added jitter). |
| Clients | two logo rows; each `.cl-track` runs a CSS marquee (`cl-marquee` 32 s linear infinite, one copy of four = -25 %, RTL +25 %); a `.cl-drift` wrapper adds scroll drift `dir x p x range` (range 24 vw, 55 vw under 768), wrapped to one copy width; row 0 drifts to inline start, row 1 to inline end, mirrored in RTL; hover/focus state with the label below the logo |
| Closing | GSAP entrance only |

## GSAP entrances
`useReveal()` in `Sections.tsx`: `gsap.from(items)` with stagger 0.12, `scrollTrigger: { start: "top 82%", once: true }`, ease `expo.out`. Skipped when static.

## Micro-interactions
| Item | How |
|---|---|
| `.live-dot` (mint) | dot opacity pulse + two pseudo glows (4 px, 12 px) crossfading on opacity (compositor), not an animated box-shadow |
| RAL HR inquire total (`.iqx-total-label i`) | a mint disc behind the 7 px dot scaled to 23 px with the same alpha ramp, not a box-shadow spread |
| CursorFollower | only T3 with a fine pointer |
| Overlay writes | transform/opacity, skipped when unchanged |

## Static tier and reduced motion
- `html[data-motion="static"]` (boot T0): no `addScene` registrations, no reveals, `.pr-reveal` and logo drift drop `will-change`; journey uses stills.
- Reduced motion: journey stacked stills, marquee stops.
- `html:not([data-ptier="3"]) .wk-phone { will-change: auto }`.

## Touch will-change whitelist (`src/index.css`, `@media (pointer: coarse)`)
A v1 rule resets `will-change: auto !important` on every element on touch (mobile GPUs evict layers past ~40 to 60). It silently killed every v2 layer, so scroll-written elements repainted the whole page each frame on phones. The whitelist (merged 0f464ce, 2026-12-01) re-enables layers for: `.nav-loader-bar`, `.navbar-hamburger .burger-line`, `.cl-track`, and under `html:not([data-motion="static"])`: `.cl-drift, .wk-card, .wk-meter i, .sv-shell, .sv-dim, .hr-win, .hr-screen, .hr-cap-i, .hr-meter i`. Any new scroll-written element on touch must be added here, then checked with `scripts/qa/flash.mjs`.
