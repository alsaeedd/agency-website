# raltech.dev 2027: design spec ("Prompt to Product")

Concept: an AI agent builds a business in front of you as you scroll. One idea per screen. Brand stays: dark violet, warm founder voice (`.impeccable.md`).

## 1. Home storyboard

| # | Screen | What happens | Copy (EN) | Status |
|---|---|---|---|---|
| 0 | Hero (sticky stage, scroll 0) | Prompt chip types `> build me a business_`, h1 + sub + 2 CTAs readable at first paint (real HTML). Device frame peeks from the bottom. | "You bring the idea. We ship the business." CTA "Start a project" + "Watch it build" | R1 built |
| 1 | Code | Hero lifts away, device rises to center, 7 code lines stream in (clip-path per line). | Custom software: "Real code, written for you. No templates." | R1 built |
| 2 | Wireframe | Code fades, dashed boxes pop in (nav, h1, sub, button, image, 3 cards). | Design: "Structure first. Pixels second." | R1 built |
| 3 | Website | Cream "Karak House" site fills the same boxes. | Websites: "Fast, bilingual, and built to sell." | R1 built |
| 4 | App | Frame clip-path folds into a phone; app UI (reorder card, loyalty dots, tabs). | Apps: "The same idea, in your customer's pocket." | R1 built |
| 5 | Automation | Phone dims; 4 nodes (WhatsApp lead, AI qualifies, CRM, invoice) light up, flow lines fill violet to mint. | AI + Automation: "The busywork runs itself while you sleep." | R1 built |
| 6 | RAL HR | Payroll card: progress bar fills, 4 rows tick, status flips to mint "Paid. WPS file ready." Caption links to /ral-hr/. | RAL HR: "Payroll done before your coffee is." | R1 built |
| 7 | Ship it | Big white "Ship it" button = opens the existing contact flow (WhatsApp). | "That's the whole trick. Your turn." | R1 built |
| 8 | Work | 3 case studies, one per screen, image-led, fire-once reveals. | | R2 |
| 9 | Services | 4 skills as a tight list (Websites, Apps, AI + Automation, Custom software). | | R2 |
| 10 | RAL HR block | Product teaser + "See RAL HR" (path unchanged: /ral-hr/, /ar/ral-hr/). | | R2 |
| 11 | Process | 3 to 4 steps, short, first person. | | R2 |
| 12 | Clients | Logo strip (static grid on T0/T1, marquee only T2+, paused offscreen). | | R2 |
| 13 | Contact | Final CTA + footer. | | R2 |

Sequence length: 700svh desktop, 620svh mobile. Timeline 10.9 units, ~1 unit per 55svh.

## 2. Type scale (tokens in `src/index.css`)

| Token | Value | Use | Line-height / tracking |
|---|---|---|---|
| `--fs-display` | clamp(2rem, 5.6vw + 0.6rem, 5.25rem) | h1 (max 2 lines desktop, 3 mobile) | 1.02 / -0.035em |
| `--fs-h2` | clamp(2rem, 4.2vw, 3.5rem) | section heads, Ship it heading | 1.08 / -0.03em |
| `--fs-h3` | clamp(1.25rem, 1.8vw, 1.5rem) | card titles | 1.25 / -0.01em |
| `--fs-lead` | clamp(1.0625rem, 1.35vw, 1.1875rem) | hero sub, intros (max 46ch) | 1.55 / 0 |
| `--fs-body` / `--fs-small` / `--fs-micro` | 1rem / 0.875rem / 0.75rem | body, UI, eyebrows (uppercase, 0.16em) | 1.5 |
| Fonts | Inter (UI), Newsreader italic (accent), `--font-mono` (code, node kinds), IBM Plex Sans Arabic (AR, no tracking, no italics) | | |

## 3. Spacing, radius, color

| Group | Tokens |
|---|---|
| Spacing (4px base) | `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-6` 24, `--sp-8` 32, `--sp-12` 48, `--sp-16` 64, `--sp-24` 96, `--sp-32` 128 |
| Radius | `--radius-s` 8, `--radius-m` 14, `--radius-l` 24, `--radius-pill` 999 |
| Nav | `--nav-h` 60px |
| Color | bg `#0c0715`, surface `#160e27`, surface-2 `#2b1b3d`, text `#f8f8f8`, text-2 `#d1c4e9`, `--violet-400` `#a78bfa` (focus, active, eyebrows), `--violet-glow` rgba(180,80,255,.55) (static radial gradients and shadows only), `--mint` `#4af5c0` (live/success only) |
| Demo client palette | cream `#f5eee3`, brown `#2a1a12`, saffron `#c47b35` (inside the device only) |

## 4. Motion rules

| Rule | Detail |
|---|---|
| Properties | Animate only transform, opacity, clip-path. Never width/height/top/filter. |
| Stage | CSS `position: sticky` (never GSAP pin). One ScrollTrigger + one timeline per sequence. scrub 0.5 on T2/T3, `true` on T1. |
| Entrances elsewhere | Fire-once ScrollTrigger, `once: true`, start `top 80%`, stagger 0.1 to 0.15s, `expo.out` / `power3.out`. |
| will-change | Only while active: `.p2p.is-live` toggled by the ScrollTrigger `onToggle`. Never left on. |
| Infinite animations | Only on tiny unblurred elements (prompt caret, live dot), paused offscreen with IntersectionObserver. |
| Banned | backdrop-filter (anywhere), `filter: blur()` on animated layers, mouse parallax on large layers, scroll-jacking. |
| Reduced motion | `html[data-motion="static"]`: stacked static page (hero, finished website, 6 captions as a grid, Ship it). |
| Progress | Navbar line uses CSS `animation-timeline: scroll()` (compositor, zero JS). |

## 5. Device tiers (`src/lib/deviceProfile.ts`)

| Tier | Boot rule (any) | Renders | Lenis |
|---|---|---|---|
| T0 Static | reduced motion, save-data, 2g/3g, `update: slow`, no WebGL, SwiftShader/llvmpipe, RAM <= 2, cores <= 2 | Static stacked page (`data-motion="static"`) | off |
| T1 Lite | cores <= 4, RAM <= 4, weak GPU string, DPR-2 iPhone | Full sequence, scrub `true` | off |
| T2 Standard | default (modern phones, average laptops) | Full sequence, scrub 0.5 | desktop only |
| T3 High | width >= 1024, cores >= 8, RAM unknown or >= 8, discrete or Apple M GPU | T2 + custom cursor | desktop only |

| Runtime (FPS sampler, one rAF) | Action |
|---|---|
| First 60 frames median > 22ms | drop one tier |
| 3 consecutive 2s windows with p90 > 20ms | drop one tier |
| Drop to T1 or below | Lenis destroyed |
| Never | upgrade, or flip to static mid-session |
| Debug | `?tier=0..3` forces a tier and disables the sampler |

Attributes: `html[data-ptier=0..3]` (new), `html[data-tier=low|med|high]` (legacy, T0/T1 low, T2 med, T3 high; old sections still key on it).

## 6. Perf budgets

| Metric | Budget |
|---|---|
| Critical JS | 90 KB gz (home total 170 KB gz) |
| LCP | 1.8s mobile (h1 is LCP, real HTML) |
| INP / CLS / TBT | 100ms / 0.02 / 150ms mobile |
| Frame time | p95 < 20ms T2/T3 at 4x CPU; steady 33ms T1 |
| Long tasks while scrolling at 4x | zero > 50ms |

## 7. Lag fix list (AUDIT Part A2)

| # | Cause | Fix | Status |
|---|---|---|---|
| 1 | "high" tier from cores/RAM only | New T0 to T3 with GPU string + FPS sampler; T3 needs a real GPU | Done R1 |
| 2 | Infinite animations on big blurred layers (blobs, auroras, particles, ticker) | Old Hero + Interludes + bg blobs removed from home; new stage uses static gradients | Done for hero; Services/Portfolio/About icons R2 |
| 3 | backdrop-filter on nav, cards, chips | Removed from every stylesheet in use (nav, Services, index `.chip`, Contact, RAL HR Inquire/Payday) | Done R1 |
| 4 | Hero letters keep filter + will-change | Old Hero removed; new hero has no per-letter filters | Done R1 |
| 5 | Mouse parallax on blurred aurora + CursorFollower loop | Parallax gone with old Hero; cursor only on T3 | Done R1 |
| 6 | AdSense on every page | Owned by the SEO agent (`index.html`, `prerender.mjs`) | Other branch |
| 7 | Preloader holds hero >= 1.2s | `Preloader.tsx` min hold 1200ms to 200ms. The `index.html` preloader markup itself still covers first paint (seen at 1.8s): remove it on the SEO branch | Partial |
| 8 | GSAP ticker always on + scroll setState | Ticker callback only when Lenis exists, default lagSmoothing; navbar setState only on threshold change; progress line is CSS | Done R1 |
