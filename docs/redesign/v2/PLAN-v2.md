# RAL v2 revamp: master plan

Started 2026-11-30 ~20:50. The owner rejected v1 (on UAT): laggy, not smooth, not igloo, no real 3D, fake demo data, worse clients section, bad copy ("usually the same day").

## Owner asks for v2
- A true igloo.inc-class experience: real 3D made in Blender, a continuous camera journey on scroll, graphical, flexing our skills.
- Buttery smooth on EVERY device. Test like a human in real Edge on the real GPU, not just synthetic metrics.
- Real content only: real project screenshots, the real RAL HR UI, no invented data. Brand voice from `repos/ral-workspace`.
- Keep and improve the home RAL HR section from prod (the image one). Fix the Clients section. Lots more scroll storytelling like "How we work".
- Use multiple agents, the frontend stack and full testing.
- Footer: proper full redesign (not a restyle). EVERY page gets a full UI/UX overhaul too (RAL HR, Insights hub, articles, guides, compliance pages, 404, any other route), not just home.
- Every device size must be flawless: 320, 360, 375, 390, 414, 768 (portrait + landscape), 1024, 1280, 1440, 1920, 2560, in EN and AR (RTL). QA screenshots at each width, with fixes.
- Owner answers (2026-11-30): of Do Feng Shui / Al Jawhara / MakeMine / Shfeek, ONLY Al Jawhara may be shown as public work (the client logo strip stays as prod has it). "For banks" is TRUE, keep it. Letterlock "40,000+ questions" and Palm & Plate "members use it every week" are TRUE, keep them. RAL HR visuals: log into the BFH or BFD DEMO tenant on hr.raltech.dev (demo logins are in `C:\Users\Suhaib\Desktop\RAL\ralhr logins.txt`; read only the BFH/BFD demo entry, never copy credentials into chat, commits or files) and screenshot the real UI with its demo data. Owner wants everything shown visually.
- AI-generated imagery is allowed where it looks great (owner 2026-11-30): textures, environment/sky maps, abstract backdrops, material detail, hero art. Tool: Cloudflare Workers AI image models (e.g. `@cf/black-forest-labs/flux-1-schnell`) via REST on the RAL account e403f22187e5205e7168efc70a31f4a3 with the wrangler OAuth token (or a scoped API token). Never fake client work or fake RAL HR UI with AI: those stay real screenshots.
- Still apply: no competitor names, RAL HR tab and URLs unchanged, no em dashes, UAT first, then open in Edge and send the "WEBSITE UAT IS LIVE PLS CHECK" email.

## Quality bar + pacing (owner, 2026-11-30)
- "If you think it's good, it's not. Do it 10x better." Every round ends with a harsh self-review against igloo.inc / Lusion screenshots side by side, and a second polish pass before it counts as done.
- If close to the 5-hour session limit: stop starting rounds, commit, update this file, and continue after the reset. Never get cut off mid-round.

## Phases
| # | Phase | Agents | Output | Status |
|---|---|---|---|---|
| 1a | igloo-class playbook + 3D storyboard | 1 | v2/PLAYBOOK.md | done |
| 1b | Real-device lag diagnosis + human-feel harness | 1 | v2/LAG-REAL.md, scripts/perf/feel.mjs | done |
| 1c | Brand voice, real assets, regressions, copy deck | 1 | v2/BRAND-CONTENT.md | done |
| 1d | Blender pipeline + 3 proof assets | 1 | v2/PIPELINE.md, art/3d, public/3d | done |
| 1e | Real screenshots (9 clients + 14 RAL HR demo) + art direction board | 2 | public/shots, v2/ART-DIRECTION.md | done |
| 2 | Build (5 tracks in worktrees: engine, assets A/B, home, pages) | 5 | HANDOFF-*.md | done |
| 2b | Integrate on v2-integrate, CSP hardening (same-origin KTX2 worker, no unsafe-eval), stills mode for weak devices | 1 | v2-integrate | done |
| 3 | Perf rounds r1-r9 (quiet machine, headed Edge, real wheel) + final QA + polish | 1 | PERF-FINAL.md, HANDOFF-qa.md, qa/ | done |
| 4 | UAT deploy (redesign-2027 = staging = v2-integrate = ab1aba5), Edge, email | 1 | live | done (2026-12-01) |

## End state (2026-12-01)
- Every target met on old laptop, mid and low phones, all pages (d60 0.4-3.9%), settle 319 ms, CLS <= 0.037; second visits 0% dropped everywhere.
- Known limit: a first-ever desktop visit drops ~2.1-2.6% at 145 Hz (target 2%) from Edge GPU pipeline compiles; full-size warm-up exists behind ?sw but stays off (hero hitches).
- UAT live check (2026-12-01): 3D canvas + assets load, AdSense and mkcyber present; manifest fetch now sends credentials (was blocked behind Cloudflare Access, UAT only).
- UAT email sent 2026-12-01 (Resend 01a22f30, delivered, Gmail Primary confirmed). Console: home 0 errors, article 0 errors / 0 warnings.
- Local gotcha: `npm run build` needs `npm install` after pulling (missing @types/three locally fails tsc); Cloudflare uses bun, keep bun.lock in sync.
- Open: unused main CSS preload warning, native Arabic review, stage 8 directory pack. Prod merge only after owner sign-off (main needs --no-ff).
- Phone preview of v2-integrate: https://v2-integrate.raltech-staging.pages.dev (noindex).
- Mobile 3D merged (2026-12-01): real 3D on phones (re-tier + 3D-only stall detector, phone DPR 1.5, touch tier, deferred loading, portrait framing; low phones get portrait stills). Round 4 d60: mid EN 3.3% and mid AR 2.8% with no drop to stills, low phones on stills 2.6/3.4%, desktop 1.9% no drop.
- 2026-12-01, RAL HR revamp merged (8-chapter 3D journey, real BFH/BFD screens, per-chapter phone and tablet framing, low tiers show the real screenshots); re-test: home desktop d60 1.9 / mid 2.8, /ral-hr/ desktop 2.2 / mid 3.1 (CLS 0.017, no tier drop), layout 0 issues, console 0.
- 2026-12-01, owner fix round shipped: chapter rail centred, 3D phone screens fit, client logos aligned, rest in full colour and auto-scroll, contact page revamp, giant footer wordmark removed, 3D screenshots now load at page load and upload during scroll (14196ac).
- 2026-12-01, LIVE ON PROD: owner said "take it live"; main merge 4bd233c (--no-ff), raltech-prod deploy d86fd1ef, raltech.dev serves v2; /, /ar/, /ral-hr/, /ar/ral-hr/ 0 console errors, no overflow; key routes 200, 404 page 404; IndexNow 66 URLs 200.
- 2026-12-01, FIX ROUND LIVE: main 26eee40. Ch03: side monitors respaced (no intersect, Box3 guard), violet glass until shots land (0 black frames), KTX2 shots + 3 KB thumbs, DPR 2 on capable phones, no chroma split on phones, hi-res mipmapped text, lighter fog. Logo rows follow scroll again (.cl-drift). Contact adds RAL HR. Local feel d60%: home desk 2.1 / mid 4.3 / low 3.1, ral-hr 2.5 / 4.0 / 4.7, CLS 0. Open: phone d60 slightly above the 4 target (suspects DPR 2, KTX2 transcode, logo rAF).
- 2026-12-01, PHONE ROUND: RAL HR live dots pulse on opacity/scale (no full page repaints); old v1 touch rule that cancelled will-change now whitelists the v2 scroll cards, meters and logo rows (paint flash: 0 repaints while scrolling, was ~85% of frames); main CSS early hint gets crossorigin (no double download, no warning). Phone QA 390x844 DPR 3 on /, /ar/, /ral-hr/, /ar/ral-hr/: all pass. Local feel d60%: home desk 1.7-1.9 / mid 2.6 / low 2.4-2.6, ral-hr 2.1-2.2 / 3.0-3.3 / 2.0-2.4.
- 2026-12-02, WORK SWIPE: owner said the Work gallery felt backwards (scroll down moved it sideways). Pin removed; native sideways strip with snap, peek, arrows, mouse drag, Lenis pass-through for trackpad swipes, RTL-correct shift+wheel. Feel d60%: desk 2.8-2.9, mid 2.9-3.0, low 1.8-2.2 (desktop up ~1 point from raster while passing Work, within target).
- 2026-12-02, WORK SCROLL + HR SMOOTH: owner wants Work scroll-down driven (the swipe strip was a misread); pin restored on every tier incl. static (the static tier had silently turned it off on Reduce Motion, Data Saver, slow or 2 GB phones), swipes/drag/arrows feed page scroll, travel from widths only. Home RAL HR tour measured with innerHeight, so phone toolbars made it jump ~40px; now svh, 0 jumps. Build guide in docs/build-guide/, QA scripts in scripts/qa/. Feel d60% (3 runs): desk 1.8-1.9, mid 2.4-3.8, low 1.6-1.9.
- 2026-12-02, WORK BACK TO SWIPE: owner clarified they meant sideways swipe; reverted the scroll-driven merge (42ebaa2), kept the HR svh fix and the build guide.
- Open: the scroll-time uploads cost smoothness on the live preview run: home desktop d60 2.0, /ral-hr/ desktop 3.6 (target 3), home mid 4.1 (target 4), /ral-hr/ mid 3.0, CLS <= 0.017. Next: cap upload size or spread big textures over frames.
