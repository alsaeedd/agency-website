# RAL 2027 Overhaul: master plan

Started 2026-11-30. Branch: `redesign-2027` (from origin/main). Owner asks: full redesign (igloo.inc-style scroll story, graphical, zero lag on weak devices, simpler to read), SEO + GEO overhaul live, blog/insights beautifully designed, deploy redesign to UAT (staging) and open in Edge.

## Owner rules for this job
- No competitor or other company names anywhere (no comparisons). Guides talk about RAL HR and Bahrain compliance only.
- Blog lives quietly (footer + insights hub), but each post is designed, not plain.
- Redesign goes to **staging (UAT)** first. SEO/GEO content goes **live** at the end.
- RAL HR stays a nav tab at the exact same URL/paths (EN + AR). Never rename or move its routes.
- Keep brand: dark violet, Inter, warm founder-led voice. No em dashes in any copy.
- This job explicitly overrides the old "no WebGL / no scrub" rules, but only with device tiering so weak devices never lag.

## Stages
| # | Stage | Output | Status |
|---|---|---|---|
| 0 | Research: igloo.inc teardown + 2026/27 techniques | `RESEARCH.md` | running |
| 0 | Audit: lag root causes + SEO/GEO gaps | `AUDIT.md` | running |
| 1 | Design spec: storyboard, tiers, perf budget, type scale | `SPEC.md` | todo |
| 2 | Perf foundation: kill lag sources, tiering util, budgets in CI | code | todo |
| 3 | Build: scroll-driven scene + new home sections | code | todo |
| 4 | Build: nav, footer, RAL HR page, Insights/blog templates in new system (EN + AR) | code | todo |
| 5 | SEO/GEO: prerendered HTML, schema, hreflang, sitemap, robots/AI bots, llms.txt, compliance pages EN+AR, guide, 2 posts | code + content | todo |
| 6 | Verify: 390/1440, 4x and 6x CPU throttle, Lighthouse, AR/RTL, e2e | report | todo |
| 7 | Ship: redesign to staging (UAT) + open in Edge; SEO/GEO to prod | live | todo |
| 7b | Email owner when UAT is live: to suhaibrajabo@gmail.com via personal Resend key (`Desktop\Work\suhaib-workspace\.env`, from onboarding@resend.dev), body "WEBSITE UAT IS LIVE PLS CHECK"; confirm delivered + Primary tab | email | todo |
| 8 | Directory listings pack (Capterra, SoftwareSuggest, TechImply, Tech Behemoths) | copy pack, submissions need owner OK | todo |

## Log
- 2026-11-30: branch created; staging is 117 behind main, 0 ahead (fast-forwardable).
- 2026-11-30: owner rejected "particle crystal" and the Bahrain-heritage concepts. CHOSEN: **Prompt to Product** (AI agent builds the business as you scroll: prompt -> code -> wireframe -> website -> app -> automations -> payroll -> "Ship it" CTA). Style skill: futuristic. RAL HR page: simplify to 6 sections, keep every CTA (see CONCEPTS.md).
- 2026-11-30 END STATE: stages 0-7 DONE. SEO/GEO LIVE on prod (ea23fb9, IndexNow 66 URLs 202). Redesign on UAT https://staging.raltech.dev (4d72fdd, perf matrix 13/13 pass, Lighthouse mobile 89). UAT email sent + delivered (Resend 01a22d8c...). NEXT: owner sign-off -> merge redesign-2027 to main (--no-ff) + update CLAUDE.md rules (WebGL/scrub rules changed, sticky stage now used); stage 8 directory pack; native Arabic review; Lighthouse LCP 3.0s on slow 4G (target 2.5s); duplicate main CSS load warning; Gmail Primary check (Playwright profile signed out of Gmail).
- Tracks: SEO/GEO on branch `seo-geo` (worktree). Build R1 on `redesign-2027`: spec + perf foundation + nav/hero/sequence. Next: R2 rest of home, R3 RAL HR + insights templates + AR, R4 verify + staging.
