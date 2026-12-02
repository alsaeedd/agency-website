# 1. Overview and architecture

## Stack
| Layer | Choice |
|---|---|
| App | React + TypeScript + Vite, no router (anchor nav), `useState` only |
| Motion | GSAP + ScrollTrigger (entrances only), Lenis (desktop smooth wheel), one `gsap.ticker` clock |
| 3D | three.js r170, unlit baked GLBs (meshopt + KTX2), one canvas per page, lazy chunk |
| CSS | vanilla CSS, tokens in `src/index.css`, one `.css` per component |
| Build | `vite build` + SSR pass + `scripts/prerender.mjs` (static HTML for every page) |
| Hosting | Cloudflare Pages (`raltech-prod`, `raltech-staging`), see 09 |
| Contact | WhatsApp deep link, no backend |

## Folders
| Path | What |
|---|---|
| `src/App.tsx` | home: Navbar, `Journey`, Work, Services, Process, RalHrBlock, Clients, Closing, Footer, Contact |
| `src/components/Journey/` | home 3D journey host (`Journey.tsx`) and stills mode (`JourneyStills.tsx`) |
| `src/components/home/` | 2D sections (`Sections.tsx`), EN/AR copy (`copy.ts`), section scroll engine (`scrollStage.ts`) |
| `src/components/ralhr/` | RAL HR page (`RalHrPage.tsx`, `HrJourney.tsx`, `RealScreens.tsx`, Inquire, ModulePicker, `i18n-ar.ts`) |
| `ral-hr/index.html`, `src/ralhr/main.tsx` | RAL HR page entry |
| `src/three/` | `engine.ts` (renderer, uploads, frame), `world.ts` (home world), `worldHr.ts` (RAL HR world), `bus.ts` / `busHr.ts` (chapter tables, damping), `portrait.ts` (phone framing) |
| `src/lib/` | `deviceProfile.ts` (tiers), `lenis.ts`, `frameHold.ts` + `shaderWarmup.ts` (off by default), `predecode.ts` |
| `src/i18n/` | language from URL, `AR_PATHS`, `rtl.css` |
| `art/3d/` | Blender scripts and 3D build (`build-all.mjs`, `scenes/a`, `scenes/b`, `blender/`) |
| `public/3d/` | built GLBs (`a/`, `b/`), `manifest.json`, `basis/` transcoder + worker |
| `public/shots/` | real screenshots (AVIF, WebP, KTX2, JPEG thumbs) + `manifest.json` |
| `public/journey/` | engine-rendered stills for T0/T1 (wide, `-tall`, `-tall-ar`) |
| `content/` | static pages (`pages.mjs`, `pages-ar.mjs`, articles, guides, legal bodies) |
| `scripts/` | build, prerender, shots, SEO, perf (`scripts/perf/`), QA (`scripts/qa/`) |

## Data flow (home)
1. Prerendered HTML paints the hero copy before any JS (LCP). React renders over it with `createRoot` (no hydration step).
2. `main.tsx` calls `applyDeviceTierToDocument()` before first paint: stamps tier attributes, starts the FPS sampler.
3. `App.tsx` starts Lenis on desktop pointers (`src/lib/lenis.ts`: `lerp 0.28, smoothWheel true, syncTouch false, autoRaf false`), ticked first on `gsap.ticker`, `lagSmoothing(0)`. ScrollTrigger: `limitCallbacks`, `ignoreMobileResize`, defaults `fastScrollEnd`, `preventOverlaps`.
4. `Journey.tsx` adds ONE ticker callback: reads the scroll number, damps it twice, writes overlay transform/opacity, calls `engine.frame()` or `stills.frame()`.
5. The engine chunk is imported on `requestIdleCallback` after first paint, only when tier >= 2 and WebGL2 exists.
6. Sections below the journey register with `scrollStage.addScene()` (one damped value each, same ticker). See 05.

## Device tiers (`src/lib/deviceProfile.ts`)
| Tier | Boot rule (under 5 ms, no network) | Gets |
|---|---|---|
| T0 static | reduced motion, save-data, 2g/3g, `update: slow`, no WebGL, software GL, <= 2 GB, <= 2 cores | `data-motion="static"`, journey stills, no scroll scenes |
| T1 lite | <= 4 cores, <= 4 GB, weak GPU string; phones failing `phoneTier()` | journey stills (three.js never loads) |
| T2 standard | everything else, good phones | 3D, composite, 2x MSAA (none on touch) |
| T3 high | width >= 1024, >= 8 cores, RAM unknown or >= 8 GB, strong GPU, fine pointer | 3D, 4x MSAA, velocity chroma, CursorFollower |

- Phones use `phoneTier()`: iOS 17+ (or iOS 16 at DPR 3) is T2; Android needs 6+ cores, no weak GPU, and 8 GB, or 4 GB with a mid-range GPU (`PHONE_GPU_OK`). Reason: WebKit reports 4 cores and no RAM on every iPhone, Chrome rounds 6 GB down to 4.
- The live sampler only downgrades: 60 boot frames with median > 22 ms, or 3 consecutive 2 s windows with p90 > 20 ms. One live drop per load. It judges only frames the journey drew (`noteGLFrame`). A drop fires the `ral:tier` window event; on touch the journey hands off to its stills.
- `<html>` attributes: `data-ptier` (0..3), legacy `data-tier` (low/med/high), `data-reduced-motion`, `data-motion="static"` (boot T0 only, a later drop never flips it), class `lenis` while Lenis runs.

## URL flags
| Flag | Effect |
|---|---|
| `?tier=0..3` | force a tier, sampler off |
| `?tier=2&live` | start tier for tests, sampler still judges |
| `?jdebug` | shader error checks on, `window.__journey` (stats, mode), `__s3()` ch03 gap check (lazy OBB chunk), `__pf` / `__hpf` portrait tables, `__scr` screens |
| `?sw` / `?nosw` | shader warm-up on / off (default off, see 08) |
| `art/3d/proof.html?tier=mobile&dpr=1` | 3D proof scene under `npx vite` (dev only) |
| `modules` (RAL HR) | read and removed by `Inquire.tsx` |
