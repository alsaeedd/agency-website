# 6. Images, screenshots, videos and logos

## Content rules (owner, 2026-11-30 and 2026-12-01)
| Rule |
|---|
| Real content only: real names, real sites, real numbers. No invented stats, quotes, companies or mock flows. |
| No AI imagery for client work or the RAL HR UI. AI imagery is allowed for textures, backdrops and mood art. |
| RAL HR visuals are real screenshots of the live demo tenant (BHF, Bahrain Horizon Facilities), never captioned "demo data". |
| Of the newer projects (Do Feng Shui, Al Jawhara / Al Johara, MakeMine, Shfeek) only Al Jawhara may be shown as public work, and it is never linked (1c9d6eb). The client logo strip stays as prod had it, plus Aljohara (2026-12-05, Suhaib): `public/assets/clients/aljohara.webp` from the jawhara reverse logo, no href, so it renders as a plain span. |
| Never name or compare other companies or HR products on the site. |
| No em dashes. Name is "RAL Technologies" or "RAL". |

## Screenshots (`docs/redesign/v2/SHOTS.md`)
| Step | Script | Output |
|---|---|---|
| 1 capture sites | `PLAYWRIGHT_MODULE=<path>/playwright/index.mjs node scripts/shots-capture.mjs [slug ...]` | `art/shots/raw/<slug>-<label>.png` + `meta.json` (gitignored): desktop 1440x900 @2x, mobile 390x844 @2x, full 1440 wide (cap 6000 css px) |
| 1b capture RAL HR | local uncommitted script; reads the demo login at runtime (never in the repo); masks IBAN-shaped and 9-digit CPR-shaped text in the DOM first | `hr-*` shots |
| 2 web sizes | `node scripts/shots.mjs` (sharp; `--sheet` = contact sheets only; `DROP` list excludes shots) | `public/shots/<id>-<w>.avif|webp` (desktop 2048w <= 250 KB + 1024w <= 110 KB; mobile 780w + 390w; full 1440w) + `manifest.json` |
| 3 GPU textures | `node scripts/shots-ktx2.mjs [--only id,id] [--force]` (needs `ktx` and `ffmpeg`; ffmpeg lanczos resize, sizes snap to 64/128 for block formats, 5 or 6 mips) | `*.ktx2` (UASTC + zstd) + `*-thumb.jpg` (~3 KB), manifest `ktx2` / `thumb` entries; re-encodes only missing or stale files |
The header of `shots-ktx2.mjs` says `npm run build:shots`, but `package.json` has no such script: run it with node. Not shot (owner said no): Do Feng Shui, MakeMine, Shfeek.

## Journey stills (T0/T1)
`public/journey/<scene>.webp`, `<scene>-tall.webp` (phones), `<scene>-tall-ar.webp`, rendered from the live engine: `node scripts/perf/journey-shots.mjs <outDir> [baseUrl] [p1,p2,...] [WxH] [lang]` (key frames + sheet) and `node scripts/perf/mobile-shots.mjs stills <base> <outDir>` (re-renders the tall stills into public and dist). Pass the base URL without a trailing slash or `ar` loads `//ar/`.

## Logos
`public/assets/clients/*.webp` and `public/assets/opt/*.webp` are optimised logos (R2 rebuild, 6ee50d6). The exact tool and settings: unknown. Originals sit in `public/assets/*.png`.

## Social and page art
- OG images: `node scripts/og-images.mjs` renders a 1200x630 HTML card in headless Chromium into `public/og/` (run by hand when copy changes).
- Static page covers and card art come from the real RAL HR screens in `public/shots` (`scripts/pages-v2.mjs`).

## Video
- `public/assets/ral-hr/ralhr-tour.mp4` + `ralhr-tour-poster.webp` / `-ar.jpg`: v1 RAL HR tour, "mp4 faststart + webp poster" (`docs/ral-hr/BUILD_PLAN.md`). Exact ffmpeg command: unknown. No reference to it in `src/` on `redesign-2027`.
- No screen-recording (`recordVideo`) or video encoding script exists in the repo. Motion on the site is live code (three.js, CSS, GSAP), not video.

## Key art (mood targets, never shipped as UI)
`docs/redesign/v2/art/00..07-*.jpg` (journey) and `p1..p4-*.jpg` (pages), board `BOARD.jpg`, refs `art/ref/`. Made with Cloudflare Workers AI `@cf/black-forest-labs/flux-2-dev` (`flux-2-klein-9b` for 03 and 05); prompts and seeds in `art/prompts.json`. Bar and rejection rubric: `ART-DIRECTION.md`.
