# raltech.dev v2: build guide

How the v2 site (live on prod since 2026-12-01) was built, so a developer or a future AI session can rebuild or extend it.
Written 2026-12-02 from the code on `redesign-2027`, `git log` and `docs/redesign/v2/*.md`. Where a fact was not in those sources it says "unknown".

| # | File | Covers |
|---|---|---|
| 1 | [01-overview.md](01-overview.md) | stack, folders, data flow, device tiers, URL flags |
| 2 | [02-3d-pipeline.md](02-3d-pipeline.md) | Blender scenes, bake, export, meshopt + KTX2, `npm run build:3d`, manifest, basis worker |
| 3 | [03-engine.md](03-engine.md) | render loop, DPR caps, dynamic resolution, MSAA, composite, upload queue, KTX2 shots + thumbs, first frame, fog |
| 4 | [04-journeys.md](04-journeys.md) | home and RAL HR chapters, cameras, phone framing, how device screens are filled |
| 5 | [05-scroll-animations.md](05-scroll-animations.md) | every scroll effect and micro-interaction, static fallbacks, touch will-change whitelist |
| 6 | [06-media-content.md](06-media-content.md) | screenshots, stills, logos, video, key art, content rules |
| 7 | [07-i18n-seo.md](07-i18n-seo.md) | Arabic RTL, prerender, static pages, SEO, sitemap, IndexNow |
| 8 | [08-perf-qa.md](08-perf-qa.md) | feel.mjs, paint flash, invalidation tracing, Playwright QA, perf lock |
| 9 | [09-deploy.md](09-deploy.md) | Cloudflare Pages projects, UAT and prod, bun lockfile, live checks |
| 10 | [10-lessons.md](10-lessons.md) | dated gotchas and lessons |

Related: QA scripts in `scripts/qa/` (see its README). Round handoffs: `docs/redesign/v2/HANDOFF-*.md` and `docs/redesign/v2/handoffs/` (moved from the repo root).
Design sources: `CLAUDE.md`, `.impeccable.md`, `docs/redesign/v2/{PLAYBOOK,PIPELINE,ART-DIRECTION,BRAND-CONTENT,RALHR-3D,LAG-REAL,PERF-FINAL,PLAN-v2,SHOTS}.md`.
