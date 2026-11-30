# SEO + GEO handoff (branch `seo-geo`, 2026-11-30)
Audit lives only in the main checkout: `agency-website/docs/redesign/AUDIT.md` (Part B). Worktree uses a `node_modules` junction to the main checkout (gitignored).

## Done (round 1, build green, `node scripts/check-seo.mjs` OK)
- Home: EN title + description say what/where; JSON-LD @graph Organization + LocalBusiness/ProfessionalService + WebSite; og/twitter image `/og/home.png`.
- RAL HR: SoftwareApplication gains featureList, image, areaServed; og `/og/ral-hr.png`. Vendor names removed from `src/components/ralhr/modules.ts:29` (EN+AR). Repo grep found no other vendor names.
- `scripts/prerender.mjs`: per-section OG (home/insights/compliance), summary_large_image, BreadcrumbList, FAQPage (from `faq` field or parsed from a body "Frequently asked questions" H2), Quick answer box (`answer`), `sources`, `reviewed`, footer "Guides" group (`GUIDE_LINKS`), sitemap xhtml hreflang pairs, `dist/llms.txt` + `dist/llms-full.txt`.
- `content/geo-extras.mjs`: per-path extras + `COMPLIANCE_BASE='/bahrain-hr-compliance/'` + `GUIDE_LINKS`. Answer box added to choosing-an-hr-system (EN+AR).
- AdSense deferred via `public/ads-loader.js` (idle or first interaction; meta verification tag kept). CSP has no inline scripts, so the loader must stay an external file. reCAPTCHA is not in this repo (nothing to defer).
- IndexNow: `public/7c3f9a2d4b6e48c1a05d93f2e8b1c764.txt` + `scripts/indexnow.mjs` (run after deploy lands).
- OG PNGs: `public/og/{home,ral-hr,insights,compliance}.png` via `scripts/og-images.mjs` (headless Chromium; 4th card can hang, run with a timeout).

## Remaining
1. `content/compliance.mjs` (EN+AR): hub `/bahrain-hr-compliance/` + `wps/`, `sio/`, `end-of-service/` (worked example), `lmra-bahrainisation/`. Each: `answer`, H2 questions, `faq`, `sources`, `reviewed: 'Last reviewed: Nov 2026'`, RAL HR section + CTA (`/ral-hr/inquire/`, `https://wa.me/97338218181`). Register in `content/pages.mjs` + `content/pages-ar.mjs` (toAr) and add paths to `AR_PATHS` in `src/i18n/index.ts` (build throws on drift). Then point `GUIDE_LINKS` at the compliance pages.
2. Overlap decision: "choose an HR system", "calculate end of service", "WPS for SMEs" already exist (`choosing-an-hr-system-bahrain`, `end-of-service-gratuity-bahrain`, `wps-payroll-bahrain-guide`). Extend via `geo-extras.mjs` (answer + faq + sources + 2026 checklist) and link to the compliance pages; do not duplicate. Check their facts against the list below (esp. SIO section in the EOS guide).
3. Internal links: /insights/ hub card for the compliance hub; RAL HR page link to guides (SSR in `src/components/ralhr`, content only, no styling); related links between guides.
4. Verify AR FAQ heading text in AR guides so FAQPage parses (regex `FAQ_HEAD` in prerender). Build prints an SSR stack trace (`at main ... entry-server.js`) before prerender; check if pre-existing on origin/main.
5. Build + check-seo, commit, push `seo-geo`. Do not merge.

## Verified facts (cite these URLs)
- SIO Bahraini pension (Law 14/2022, lloc.gov.bh/FullEn/K1422.docx): employee 7%; employer rises 1%/yr from 11% (2022) to 17% (2028), 15% in 2026. Work injury 3% employer. Unemployment 1% employee (employer share: unclear, say "small"). 2026 totals employer 18%, employee 8% (SIO public statement + PwC: partly). Cap BHD 4,000 (partly: omit number or hedge).
- Non-Bahraini: work injury 3% employer, unemployment 1% employee (partly). EOS via SIO: Decision 109/2023, from 1 Mar 2024, employer pays SIO 4.2% of wage monthly for first 3 years, 8.4% after (8.4% at once if 3+ years before Mar 2024); SIO pays the worker at exit on last wage, capped at contributions paid; service before Mar 2024 still paid by employer under Labour Law. sio.gov.bh/en/end-of-service-benefits (verified).
- Labour Law 36/2012 Art. 116 (lloc.gov.bh/FullEn/K3612.docx): only workers not under the Social Insurance Law; half month per year for first 3 years, one month per year after; pro rata part years; no minimum service. Art. 47: wage = last basic wage + social allowance.
- WPS: run by LMRA; pay through CBB-licensed banks/payment providers registered with LMRA (lmra.gov.bh/en/page/show/633). Appoint Wage Responsible Person, register account, upload payroll file in LMRA EMS, approve at bank (/page/show/638). Upgraded WPS covers all private employers; first mandatory filing end of Q1 2026 (partly, EY). No fine amounts: say non-compliance can block LMRA services.
- LMRA fees (lmra.gov.bh/en/page/show/120, /106): renewal BHD 105/yr + BHD 90 health care; new permit BHD 195/yr or 390 for 2 yrs + BHD 5 admin. Parallel Bahrainisation: extra BHD 250 (1 yr) / 500 (2 yr) to exceed quota (/faq/question/57). Monthly fee from 1 Jan 2026 BHD 7.5 (1-5 workers) / 12.5 (6+) (partly, EY: hedge). Sector quota %: unverified, point to LMRA calculator.
