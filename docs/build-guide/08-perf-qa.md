# 8. Perf and QA tooling

## feel.mjs (`scripts/perf/feel.mjs`)
Why: headless 60 Hz, missing WebGL (served T0) and `scrollTo` hid the lag the owner felt in real Edge at 144 Hz. feel.mjs drives headed Edge on the real GPU and monitor with real input and scores pacing against the measured refresh.
`node scripts/perf/feel.mjs <url...> [--profiles desktop,oldlap,mid,low] [--trace] [--warm] [--modes fresh,returning] [--max-s 20]`

| Profile | Setup |
|---|---|
| desktop | headed Edge, real GPU + vsync, maximized; wheel notches, trackpad bursts, PageDown |
| oldlap | headed 1366x768, DPR 1, 4x CPU, real wheel |
| mid | emulated 390x844 DPR 3, touch flings, 4x CPU, Adreno 730, 8 cores, 8 GB (T2) |
| low | emulated 360x780 DPR 2, touch flings, 6x CPU, Mali-G57, 8 cores, 4 GB (T1) |

| Metric | Meaning |
|---|---|
| drop% | missed vsyncs at the measured refresh (desktop) |
| d60% | phones: expected dropped vsyncs on a real 60 Hz phone |
| p50/p95/p99, max | frame intervals |
| stall%, jump | steppy scroll (frames without movement, px per frame) |
| LoAF n/worst, LT | long animation frames and long tasks |
| CLS, LCP, settle | layout shift, paint, time to rest |
| SW line | shader warm-up slots and hero hitches (`vis50`, `visMax`) |
Targets (v2 final): desktop drop < 2 %, mid d60 < 8 %, low d60 < 12 %, max < 50 ms, settle < 350 ms, CLS < 0.05. `pat!` = throttled (occluded) window: rerun in front. Other flags: `--monitors`, `--patterns`, `--trace-load`, `--nofx`, `--no3d`, `--swcheck`, `--nosw`, `--channel`, `--summarize <trace>`.
Results and limits: `docs/redesign/v2/PERF-FINAL.md` (cold first visit desktop ~2.5 % drop from Edge GPU shader compiles; warm 0 % / 8 ms). Shader warm-up (`src/lib/shaderWarmup.ts`) stays off (`?sw` opt-in).

## Paint flash and invalidation tracing
| Tool | Use |
|---|---|
| `node scripts/qa/flash.mjs <url> <outDir> [desktop]` | per section: paints at idle and while scrolling (`LayerTree.layerPainted`) + paint-flash screenshots; `CSS='...'` env injects a test rule |
| `node scripts/qa/inval-home.mjs <url> <desktop|mid> <outDir>` | trace with `disabled-by-default-devtools.timeline.invalidationTracking` while wheel-scrolling the page |
| `node scripts/qa/ana3.mjs <trace.json>` | which invalidations precede big paints; runs of consecutive `#document` paints |
| `feel.mjs --trace` | per-thread busy %, top GPU/raster costs per long frame |

## Playwright QA
| Tool | Use |
|---|---|
| `scripts/qa/qa-phone.mjs` | 390x844 DPR 3 touch, slow + fast real touch scroll (use `Input.dispatchTouchEvent`; `synthesizeScrollGesture` does not scroll in emulation) |
| `scripts/qa/qq*.mjs` | console errors, `dir`, horizontal overflow on `/`, `/ar/`, `/ral-hr/`, `/ar/ral-hr/` (UAT, prod, local) |
| `scripts/qa/preload-check.mjs` | preload warnings + CLS, can inject `_headers` Link lines |
| `scripts/layout-audit.mjs` | static pages x 12 viewports x EN/AR: overflow, clipped/overlapping text, tap targets < 40 px, broken images, console; `--sheet` contact sheets |
| `scripts/perf/layout-audit.mjs` | home sections below the hero, same checks |
| `scripts/perf/journey-shots.mjs`, `mobile-shots.mjs`, `shots-probe.mjs` | journey key frames, phone sheets, dark-screen frame counts + rest crops |
| `scripts/perf/fade-test.mjs`, `frame-tune.mjs` | phone hand-off and framing tools |
Headless has no WebGL by default, so force a tier (`?tier=3` desktop, `?tier=2&live` phone) or you are testing T0.

## Perf lock convention
Several agents share one machine. Before any feel run, hold the lock file `.perf-lock` at the repo root (one feel run at a time) and release it after. Compare builds back to back on the same machine (base / after / base again); a busy machine moves numbers more than small changes. Detailed lock format: unknown (not in the repo).
