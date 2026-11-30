# PERF-FINAL: quiet-machine feel pass (checkpoint 4, 2026-12-01)

Prod build + `vite preview` :4505, headed Edge, RTX 5060, 145 Hz. oldlap = 1366x768, DPR 1, 4x CPU. Cmd: `node scripts/perf/feel.mjs <urls> --profiles desktop,oldlap,mid,low --patterns wheel --warm [--trace --trace-profiles desktop]`.
Cells: drop% / d60% / worst frame after 1 s (ms), tier start>end. r2 = r3's after. r4a = after the grace + no-recompile change.

| Page x profile | r2 cold | r2 warm | r4a cold | r4a warm |
|---|---|---|---|---|
| home desk | 3.3 / - / 132 | 0 / - / 8 | 5.7 / - / 160 (3>3) | 1.5 / - / 14 |
| home oldlap | 28.3 / 10.8 / 153 (3>1) | 9.1 / 0.9 / 83 | 35.3 / 14.8 / 243 (3>1: stall, then p90 after grace) | 3.5 / 0.4 / 70 |
| home mid | 26.7 / 4.1 / 146 | 16.5 / 2.3 / 278 | 21.2 / 4.2 / 153 (2>1) | 12.6 / 1.7 / 271 (@ralhr) |
| /ral-hr desk | 3.8 / - / 174 | 0 / - / 8 | 2.6 / - / 97 | 0 / - / 8 |
| /ral-hr oldlap | 43.7 / 16 / 250 (3>0) | 2.4 / 0 / 21 | **6.8 / 3.3 / 132 (3>2, one step)** | 7.1 / 0.2 / 28 |
| /ral-hr mid | 37.4 / 8.6 / 104 | 31.2 / 7.8 / 63 | 23.1 / 5.8 / 202 (2>1) | 21.3 / 1.5 / 42 |
CLS 0.000, settle 318-319 ms. Caution: `/ral-hr` (no slash) reported home section ids in feel.mjs; use `/ral-hr/` next round.

## Changes this round
- `deviceProfile.ts`: grace after ANY tier change (samples ignored until 2 s AND 30 clean frames, cap 6 s). Tier attrs on `<html>` re-stamped only after 400 ms of scroll stillness, in idle (the CSS they key restyles + re-rasters). Then (after r4a): stall + p90 rules share ONE live drop per page, sampler stops after it (home oldlap still went 3>2>1 in r4a).
- `three/engine.ts`: a tier change no longer recompiles. DPR applied only if it really changes; glyph range in place. Only T1 (drops the composite pass, re-keys programs for the canvas) compiles the canvas variant with `compileAsync` in idle, warms islands on still frames, then switches.
- `predecode.ts`: `?nopd` debug flag for the A/B.
- `feel.mjs`: trace categories + gpu, v8.compile, v8, blink, cc, viz; each long frame gets a `[cause]` (shader, texture/decode, worker js, font, style/layout, raster/composite, gc, js).

## Cold stall attribution (desktop traces, r4a)
Every > 50 ms frame (home 146/292 @journey y0-61, 160 @journey y969, 83 @journey y8166, 111 @work; RAL HR 70-97 @journey/work/services) is **raster/composite in the GPU process**: CrGpuMain `CommandBuffer::Flush` > `RendererRasterWorker`, plus `DawnPlatformImpl::RunWorkerTask` 84-543 ms = Skia Graphite/Dawn pipeline creation on first DOM raster. WebGL shader, texture upload, KTX2, font, style: ~0 (GC 29 ms once). So WebGL scene warming is already done; the cold cost is first-use Graphite pipelines (Chrome caches them on disk, so repeat visits are milder).

## Status
- r4b (gates, predecode A/B, full table EN/AR/RAL HR/article x 4 profiles) was **stopped by Claude Code for low system memory** during `npm run build`; not restarted. Last two edits (one live drop, `?nopd`) pass tsc only; build + measure pending.
- Targets (cold): desk drop < 2%: no. Worst < 50 ms: no. oldlap d60 < 5%: RAL HR yes, home no (pre one-drop fix). mid d60 < 8%: yes. low: not run. Settle, CLS: yes.

## Next (fresh agent, ~1.5 hr; check free memory first, close other apps)
1. Build + rerun r4b: `python <scratchpad>/r4b.py` equivalent (~25 min): gates (tsc, build, check-seo, both layout audits, em-dash grep, console errors EN+AR), predecode A/B (mid home `?nopd`), full table with `/ral-hr/`. Want oldlap one step 3>2 on home.
2. Graphite primer (~40 min): find the effect at y0-61 (likely navbar scrolled `backdrop-filter`) and in work/services; prime those pipelines once in idle after load with a tiny fixed opacity 0.01 element using the exact same effects + radii, removed after 2 frames. Keep only if desk cold worst frame drops. No design change.
3. Wheel feel by eye in headed Edge (~5 min), then update this file.
