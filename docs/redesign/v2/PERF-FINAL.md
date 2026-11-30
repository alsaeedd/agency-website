# PERF-FINAL: quiet-machine feel pass (checkpoint 3, 2026-12-01)

Prod build + `vite preview` :4504, only agent, headed Edge, RTX 5060, host rAF 145 Hz. Same GPU for desk and oldlap (oldlap = 1366x768, DPR 1, 4x CPU).
`node scripts/perf/feel.mjs <urls> --profiles desktop,oldlap,mid,low --patterns wheel --warm [--trace --trace-profiles desktop]`
`--warm` runs each pattern twice in one page: C = cold (first raster/decode/pipeline), W = warm. `max` column is now `max/>1s` (worst frame after the first second).
Targets: desk drop < 2%, oldlap d60 < 5% and max < 50 ms, mid d60 < 8%, low d60 < 12%, max < 50 ms after 1 s, settle < 350 ms.

## Cold vs warm (r1 = before this round, r2 = after; drop% / d60% / max>1s, tier start>end)
| Page x profile | r1 cold | r1 warm | r2 cold | r2 warm |
|---|---|---|---|---|
| home desk | 3 / - / 111 (3>3) | **0 / - / 14** | 3.3 / - / 132 (3>3, rule silent) | **0 / - / 8** |
| home oldlap | 13.7 / 3.8 / 139 (3>3) | 3.6 / **0** / **14** | 28.3 / 10.8 / 153 (3>1: p90 then stall) | 9.1 / 0.9 / 83 at T1 |
| home mid | 23 / 4.1 / 139 | 18.6 / **0.1** / **21** | 26.7 / 4.1 / 146 | 16.5 / 2.3 / 278 (1 frame @ralhr) |
| RAL HR desk | 3.3 / - / 146 (3>3) | **0 / - / 7** | 3.8 / - / 174 (3>3, rule silent) | **0 / - / 8** |
| RAL HR oldlap | 22.3 / 3.8 / 187 (3>2) | 1.9 / **0** / **15** | 43.7 / 16 / 250 (3>0: stall then p90 x2) | 2.4 / 0 / 21 |
| RAL HR mid | 41.9 / 8 / 70 (2>1) | 18.8 / 0.9 / 35 | 37.4 / 8.6 / 104 (2>0) | 31.2 / 7.8 / 63 |
Settle 317 to 319 ms everywhere (kept). CLS <= 0.017.

## Findings
- **Warm = smooth everywhere** (r1): every > 50 ms frame vanishes on the second pass. They are first-raster stalls (GPU-process raster flush + Skia Graphite/Dawn pipeline compile, plus WebGL shader/texture first use in journey), not steady cost. Real browsers keep the GPU pipeline cache across sessions, so the cold column overstates repeat visits.
- **Idle pre-decode** (`src/lib/predecode.ts`, on every `Shot` img): IntersectionObserver 2 screens ahead, `img.decode()` one at a time in idle time. Desk cold long frames did not drop (5 in both runs: journey x3, work, services), so the cold stalls are not image decode. Kept as it is harmless, but A/B it against the one mid warm 278 ms frame @ralhr before final sign-off.
- **Stall rule** (`deviceProfile.ts`): 3 frames > 50 ms within 5 s while scrolling, after the first second of scrolling, steps down once. Fires on oldlap (home t=11.4 s, RAL HR t=11.2 s), silent on desktop (home + RAL HR). Works as briefed.
- **New problem: tier-change cascade.** A downgrade itself costs frames (`three/engine.ts` onTier: `applySize()` + `compileAll()` recompiles every shader), and those frames then trip the p90-window rule again, so oldlap falls to T1/T0 and the cold pass gets worse (r2 vs r1). On home, warm at T1 (9.1 / 83) is worse than warm at T3 (3.6 / 14).
- feel.mjs flag bug fixed after r2: `--warm` swallowed the next argument (r1 lost `--trace`, r2 lost `--out`). `--trace` now traces the cold pass.

## Next (fresh agent, ~1.5 hr)
1. Stop the cascade (~20 min): after any downgrade, ignore stalls and p90 windows for ~4 s; move engine `compileAll` on tier change to idle and spread it (`warmQ`), or skip the recompile when only DPR changes. Re-run oldlap: want one step 3>2, warm d60 < 5, max < 50.
2. Cold stalls (~40 min): `--warm --trace --trace-profiles desktop` on home and RAL HR; attribute journey (WebGL first draw: precompile with `renderer.compileAsync` before the section is reached), work, services, RAL HR month/questions (Graphite first use of gradients/masks/shadows). Pre-raster one section early (e.g. a 1-frame `opacity:0.001` warm render in idle) if traces confirm.
3. A/B predecode vs mid warm 278 ms @ralhr (~10 min).
4. Full table: home EN/AR, RAL HR, article x desk, oldlap, mid, low (~20 min). Headed Edge eye check of the wheel feel (~5 min).
5. Gates: tsc, build, check-seo, em-dash grep all pass this round; still to run: `scripts/layout-audit.mjs` and `scripts/perf/layout-audit.mjs`, 0 console errors (~15 min).
