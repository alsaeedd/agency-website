# PERF-FINAL: quiet-machine feel pass (checkpoint 5, 2026-12-01)

Prod build served by a static server with the real `_headers` and Cloudflare-style `/x` to `/x/` 308 (:4506), headed Edge, RTX 5060, 145 Hz. oldlap = 1366x768, DPR 1, 4x CPU. Cmd: `node scripts/perf/feel.mjs <urls> --profiles desktop,oldlap --patterns wheel --warm`. Cells: drop% / d60% / worst frame after 1 s (ms), tier start>end.

| Page x profile | r4a cold | r4a warm | r5 cold | r5 warm |
|---|---|---|---|---|
| home desk | 5.7 / - / 160 (3>3) | 1.5 / - / 14 | 2.6 / - / 111 (3>3) | 0 / - / 7 |
| home oldlap | 35.3 / 14.8 / 243 (3>1) | 3.5 / 0.4 / 70 | **8.6 / 3.2 / 160 (2>2, cpu start, no live drop)** | 2.3 / 0.1 / 28 |
| /ral-hr/ desk | 2.6 / - / 97 | 0 / - / 8 | 3.0 / - / 125 | 0 / - / 8 |
| /ral-hr/ oldlap | 6.8 / 3.3 / 132 (3>2) | 7.1 / 0.2 / 28 | 18.7 / 3.9 / 139 (2>1, stall at 30 s) | 22.7 / 9.2 / 63 (at T1) |
CLS 0.000-0.008, settle 318-319 ms. Routes verified (feel.mjs now prints `route <path> "<title>" cpu <ms>`).

## Changes this round
- `deviceProfile.ts`: startup CPU check. Best of 5 runs of a 400k-step integer loop, in idle, queued before the journey boot, under 20 ms. Calibrated: 0.3-0.4 ms on this desktop, 0.8 at 2x, 1.2-1.4 at 3x, 1.8-2.0 at 4x. Over `CPU_SLOW_MS = 1.0`, a T3 device starts at T2 (event reason `cpu`, about 1.5 s after load, before any scroll). Desktop stays T3. Boot-median now also uses up the one live drop.
- `Journey.tsx`: engine boots with `getDeviceProfile().ptier` read at boot time, so it picks up the CPU-check tier.
- `feel.mjs`: `/ral-hr` gets normalized to `/ral-hr/`; prints route, title and cpu; per-section worst frame; `--nofx filter,backdrop,shadow,mask,blend,willchange,gradient` adds a stylesheet from the test harness only, so the app ships no debug flag.

## Cold raster bisect (desktop cold, worst frame home / ral-hr)
none 111/139, filter 97/132, backdrop 97/125, shadow 90/132, mask 97/132, blend 97/132, willchange 97/125, gradient(bg-image) 132/139, none again 97/132. **No single CSS property moves the cold worst frame beyond noise** (about +-15 ms). Stalls stay at journey (63-97), work (69), services (97-111), ral-hr questions (125-139). So there was no CSS to swap and no visual change. Screenshot noise baseline (same build twice): 0-17% px on the 3D screens, 0% from screen 10 down.

## Predecode A/B (mid home, warm)
Worst frame 285 ms @ralhr with predecode vs 271 @clients with `?nopd`. No clear result, so predecode stays as it is.

## Checks
tsc 0, build 0. Console/CSP check on the built site with real `_headers`: 0 errors, 0 CSP violations on /insights/ai-assistant-for-hr/, /ar/, /ral-hr/, /ar/ral-hr/, AR article. 3D loads on /ar/ (16 KTX2/basis/glb requests) with no CSP errors, so the r4 `ktx2-worker.js` works. EN `/` check failed only because Git Bash rewrote the `/` argument (set `MSYS_NO_PATHCONV=1`).
Not run yet: check-seo, both layout audits, em-dash grep, full 4x4 table (mid/low, AR home, article), wheel feel by eye.

## Targets (cold)
desk drop < 2%: no (2.6). Worst < 50: no. oldlap d60 < 5%: yes (home 3.2, ral-hr 3.9). One tier step per load: home yes; ral-hr no (cpu start, then a live stall drop). Settle, CLS: yes.

## Next (fresh agent, ~1.5 hr)
1. RAL HR at T1 gets WORSE (warm 22.7% drop, month/payday p95 28 ms). Find what `data-tier="low"`/ptier 1 changes there (index.css `.navbar` low rule, bg-blobs `:not(high)`), or count the CPU-start step as the page's one drop on ral-hr. Re-measure.
2. Cold first raster is GPU-process Graphite pipeline/tile cost, not one property. Try an idle pre-raster: after load, at rest, briefly paint each below-fold section once (content-visibility or an offscreen 1-frame transform) and keep it only if the desk cold worst frame drops.
3. Run `bash <scratchpad>/batch.sh final` equivalent: gates, full table (desk, oldlap, mid, low x home EN/AR, /ral-hr/, article), feel by eye.
