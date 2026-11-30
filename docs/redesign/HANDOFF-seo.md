# SEO + GEO handoff (branch `seo-geo`, round 2, 2026-11-30)
Round 1 = d06b6d7 (home LD, OG images, llms.txt, deferred AdSense, IndexNow, prerender GEO helpers). Audit: main checkout `docs/redesign/AUDIT.md` Part B. Worktrees need a `node_modules` junction to the main checkout (gitignored).

## Done in round 2 (build green, no SSR warnings, `node scripts/check-seo.mjs` OK, 66 sitemap URLs)
- `content/compliance.mjs` (EN + MSA Arabic): hub `/bahrain-hr-compliance/` + `wps/`, `sio/`, `end-of-service/` (worked example BHD 600 x 5.5 yrs = BHD 2,400, split at 1 Mar 2024), `lmra-bahrainisation/`. Each: answer box, question H2s, `faq` (FAQPage), RAL HR section + CTA (`/ral-hr/inquire/`, WhatsApp), related links, `sources` (official only), "Last reviewed: Nov 2026". Registered in `pages.mjs`, `pages-ar.mjs`, `AR_PATHS`.
- Overlaps extended, not duplicated (`content/geo-extras.mjs`, new `more` field appended after body in prerender):
  - "How to choose an HR system in Bahrain (2026)": retitled (EN+AR), 2026 checklist, RAL HR section, FAQ.
  - "WPS explained for SMEs": `wps-payroll-bahrain-guide` retitled (EN), answer + FAQ + sources.
  - "How to calculate end of service": compliance `end-of-service/` page; `end-of-service-gratuity-bahrain` gets answer + sources and its "we do not quote rates" paragraph now states the sourced 4.2%/8.4% rule and links the example.
  - SIO article links to the dated 2026 rate page; related links on SIO, LMRA lifecycle, month-end checklist.
- Internal links: /insights/ hub card for the compliance hub (EN+AR); footer "Guides" (`GUIDE_LINKS`) now points at the compliance pages; RAL HR page FAQ has one content link to the guides (reuses `hp-close-alt`, AR strings in `i18n-ar.ts`).
- SSR trace: was React "useLayoutEffect does nothing on the server" warnings from `App.tsx`, `About.tsx`, `Interlude.tsx`, `Services.tsx`, pre-existing on origin/main (branch never touched them). Fixed with `src/isoLayoutEffect.ts` (layout effect in browser, effect in SSR; identical client behaviour).

## Remaining
1. After merge + deploy: run `node scripts/indexnow.mjs`, submit sitemap in Search Console, check live pages in a real browser (CSP, Cloudflare injects scripts).
2. Facts still hedged on the pages (keep hedged until an official page confirms): SIO employer unemployment share, contribution wage cap, LMRA monthly fee 7.5/12.5 from Jan 2026, WPS first mandatory filing date, sector Bahrainisation %.
3. Arabic title for `wps-payroll-bahrain-guide` left unchanged (EN retitled only).
4. Optional: native-speaker review of the new Arabic copy.
5. Do not merge to main without owner sign-off; re-test on the merged branch.

## Verified facts (cite these URLs)
- SIO Bahraini pension (Law 14/2022, lloc.gov.bh/FullEn/K1422.docx): employee 7%; employer 11% (2022) +1/yr to 17% (2028), 15% in 2026. Work injury 3% employer. Unemployment 1% employee.
- Non-Bahraini: work injury 3% employer, unemployment 1% employee. EOS via SIO (Decision 109/2023, sio.gov.bh/en/end-of-service-benefits): from 1 Mar 2024, 4.2% monthly first 3 yrs, 8.4% after (8.4% at once if 3+ yrs before Mar 2024); SIO pays at exit on last wage, capped at contributions; pre-Mar-2024 service paid by employer under Labour Law.
- Labour Law 36/2012 Art. 116 (lloc.gov.bh/FullEn/K3612.docx): workers not under SIO pension; half month/yr first 3 yrs, 1 month/yr after, pro rata, no minimum. Art. 47: last basic wage + social allowance.
- WPS (lmra.gov.bh/en/page/show/633, /638): CBB-licensed banks/providers registered with LMRA; Wage Responsible Person, register account, upload in EMS, approve at bank. No fine amounts.
- LMRA fees (/page/show/120, /106, /faq/question/57): new BHD 195/1yr or 390/2yr + BHD 5; renewal BHD 105/yr + BHD 90 health; parallel Bahrainisation +BHD 250/1yr, 500/2yr.
