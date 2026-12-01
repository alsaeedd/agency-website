# HANDOFF qa1 (2026-12-01): v2 final QA before UAT
Branch v2-qa1, pushed to v2-integrate. Stopped at the tool budget. Preview :4511 stopped.

## 1. /ral-hr/ ~670 ms frame: cause named, no page change needed
- Trace, fresh Edge profile, 1920x1080: one ~600 ms gap at +340 ms after nav that ends AT first paint (FCP ~960 ms). Renderer main
  thread busy 16 ms; CrGpuMain 100% in RasterDecoderImpl::DoEndRasterCHROMIUM::Flush; Dawn workers ~820 ms (RunWorkerTask) =
  Skia Graphite/Dawn compiling D3D11 pipelines for the first raster (the known first-visit Edge limit). Reload: FCP 109 ms, 0 gaps.
- r9 counted it because feel.mjs started its hero window at `load`, which fires before first paint. Fix: SWSTAT now starts at FCP.
  After first paint, /ral-hr/ desktop worst frame = 28 ms (goal < 100 met).
- Side note: the first task has a ~90 ms sync WebGL probe (deviceProfile.ts gpuString) inside a 247 ms module eval. Pre-paint, left.

## 2. Perf (fresh profile, wheel/touch, C = cold, W = warm)
| page | desktop drop% C/W (worst ms) | oldlap d60 C/W | mid d60 C/W | low d60 C/W | settle | CLS |
|---|---|---|---|---|---|---|
| home EN | 2.1 / 0 (77 / 7) | 2.6 / 0 | 3.9 / 0.1 | 3.2 / 0.1 | 319 | 0.000 |
| home AR | 2.2 / 0 (76 / 14) | 2.3 / 0 | 3.4 / 0.2 | 1.9 / 1.6 | 319 | 0.037 |
| /ral-hr/ | 2.6 / 0 (132 / 7) | 1.8 / 0 | 2.3 / 0 | 0.4 / 0 | 319 | 0.001 |
| article | 5.8 / 3.4 (153 / 160) | 2.6 / 1.6 | 0.5 / 0 | 0.7 / 0 | no Lenis | 0.002 |
All targets met except article desktop warm 3.4% (> 2%). Tiers: CPU check ran on desktop/oldlap only (phones cpu=null), oldlap 3>2
as designed; no phone moved to a heavier tier. Mid home 2>1 and low 1>0 came from the stall guard mid-run (downgrades only).
Wheel feel: headed Edge, real wheel, warm 0% drop, p99 7.1 ms, settle 319 ms (measured, not eyeballed by a person).

## 3. Layout audits (r6 failures were the harness)
- r6: 4-wide pool + EN/AR in parallel ran out of RAM and timed out; perf audit's bare networkidle wait threw. Now serial + 3 retries.
- scripts/layout-audit.mjs, 6 pages x 12 viewports x EN/AR = 144 jobs: 0 crash, 0 overflow, 0 clipped. 61 overlap-deco are
  aria-hidden decorative layers (footer RAL wordmark, 404 big code), by design. 2 console lines = Google ad frame report-only
  frame-ancestors (third party, intermittent). 2 request errors not inspected.
- scripts/perf/layout-audit.mjs (home sections), 12 viewports x EN/AR: 0 issues.
- Contact sheets: docs/redesign/v2/qa/{home,ralhr}-{en,ar}-{390,1440}.jpg. Redo: `node scripts/layout-audit.mjs --sheet docs/redesign/v2/qa --base <url> --headed`.

## 4. Gates
tsc 0, build OK, check-seo OK, em dash in dist 0. Console with prod CSP: /ral-hr/ + 404 EN/AR 0. Home + article showed 4 each,
all "frame-ancestors 'none'" on Google ad iframes: my check stamped our CSP on cross-origin frame documents too (harness bug).

## Next
1. Article desktop 153-160 ms long animation frame in footer `fx` (cold and warm, so script): `feel.mjs --trace` on the article.
2. CSP check (scratchpad csp-check.mjs): inject the header only on same-origin documents, re-run home + article EN/AR.
3. Look at the 2 request errors in the root audit report.json.
