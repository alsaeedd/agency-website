# 7. i18n, Arabic RTL, prerender and SEO

## i18n (`src/i18n/index.ts`, `docs/i18n/PLAN.md`)
| Item | Detail |
|---|---|
| Library | none, in-house. Language comes from the URL: `/ar/...` is Arabic, everything else English. |
| Mirrors | `AR_PATHS` lists English paths with an Arabic twin; `localePath()` and `altPath()` build links. Must match `content/pages-ar.mjs`: `prerender.mjs` fails the build on drift. |
| Copy | home `src/components/home/copy.ts` (EN + AR); RAL HR `src/components/ralhr/i18n-ar.ts` (`AR[en] ?? en`) |
| Font | IBM Plex Sans Arabic, self-hosted in `public/fonts`, Arabic unicode-range only, referenced only under `html[lang="ar"]` |
| Digits | Western 0-9 everywhere; phone numbers wrapped in `dir="ltr"` |
| RTL | `src/i18n/rtl.css`, logical properties; marquee keyframes and drift mirrored; RAL HR cameras mirrored in x; AR tall stills |

## Build pipeline (`npm run build`)
`node scripts/build-ktx2-worker.mjs && tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs`

## Prerender (`scripts/prerender.mjs`)
1. Home: `<App />` rendered with react-dom/server and injected into `dist/index.html`; the client renders over it with `createRoot` (no hydration mismatch).
2. AR home: same shell with `<html lang="ar" dir="rtl">`, Arabic title, description, OG/Twitter, `og:locale ar_AR`, canonical `/ar/`.
3. Content pages: each entry in `content/pages.mjs` (and `pages-ar.mjs`) wrapped in the shared template, written to `dist/<path>index.html` (plain HTML, no JS). Shared footer and art from `scripts/pages-v2.mjs`.
4. `hreflang` en / ar / x-default (x-default = English) on every page with a twin.
5. `sitemap.xml` with every page and its lastmod.

## Vite extras (`vite.config.ts`)
Font preloads for the hero fonts; Cloudflare Early Hints `Link` headers: CSS `rel=preload; as=style; crossorigin` (crossorigin required, d2a79f6), JS `modulepreload`, fonts `crossorigin`; precompression plugin. The SSR pass does not copy public files.

## SEO and GEO
| Tool | Use |
|---|---|
| `node scripts/check-seo.mjs [dist/...html]` | post-build smoke: JSON-LD parses, AdSense deferred, OG image, sitemap hreflang, llms files exist, no em dashes in generated GEO files |
| `node scripts/indexnow.mjs [urls...]` | ping IndexNow (Bing, Yandex; Bing feeds ChatGPT search) with every sitemap URL or the given ones; run after a deploy lands. The key file lives in `public/` (do not copy the key elsewhere). |
| `node scripts/og-images.mjs` | 1200x630 OG cards |
| `node scripts/layout-audit.mjs` | static pages x 12 viewports x EN/AR (see 08) |
SEO round 1 (d06b6d7, 2026-11-30): Bahrain home title, Organization + LocalBusiness LD, breadcrumbs + FAQPage, answer box, OG images, `llms.txt`, deferred AdSense.
