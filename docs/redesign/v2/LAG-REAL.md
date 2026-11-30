# LAG-REAL: why UAT feels laggy in real Edge (2026-11-30)

Harness: `scripts/perf/feel.mjs` (headed Edge 158, real GPU and vsync, real wheel / trackpad / PageDown / touch input).
Raw JSON + traces: scratchpad `m1` to `m4` runs (not committed). UAT = https://a22997c9.raltech-staging.pages.dev/

## 1. Machine facts

| Item | Value |
|---|---|
| CPU | AMD Ryzen 5 7500F, 6 cores / 12 threads |
| GPU | NVIDIA RTX 5060 (driver 32.0.16.1088), Edge uses ANGLE D3D11 + Skia Graphite/Dawn |
| DISPLAY1 (primary, centre) | 1920x1080 @ **144 Hz**, 100% scale |
| DISPLAY2 (right) | 1920x1080 @ **60 Hz** |
| DISPLAY3 (left) | 1920x1080 @ **100 Hz** |
| Owner's Edge window right now | maximized on **DISPLAY3 (100 Hz)** (window rect L=-1928), RAL site open |
| Edge rAF cadence measured | **145 Hz on all three monitors** (desk@0, desk@1920, desk@-1920 all report 145) |
| Edge settings | hardware acceleration on (no override in Local State), no smooth-scroll flags |

Frame budget at 145 Hz = **6.9 ms**. The old tests' p95 7 to 14 ms at 60 Hz headless = constant dropped frames here. Confirmed.

## 2. Measured numbers (headed Edge, real input)

| Run | hz | tier | drop% | p50 | p95 | p99 | LoAF n / worst | LT | CLS | LCP |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT desktop wheel | 145 | 3, Lenis on | **6.6** | 6.9 | 7.1 | 7.5 | 7 / **251 ms** | 0 | 0.000 | 1048 |
| UAT desktop trackpad | 145 | 3 L | 0 | 6.9 | 7.0 | 7.1 | 0 | 0 | | |
| UAT desktop PageDown | 145 | 3 L | 0 | 6.9 | 7.1 | 7.2 | 0 | 0 | | |
| PROD desktop wheel | 145 | n/a, Lenis on | **19.1** | 6.9 | 13.8 | 55.5 | 16 / 270 ms | 0 | 0.001 | 6736 |
| PROD desktop trackpad | 145 | L | 0.3 | 6.9 | 7.1 | 7.2 | 0 | 0 | | |
| UAT mid phone (4x) touch | 145* | 2 | **17.0** | 7.0 | 13.9 | 21.0 | 10 / 252 ms | 0 | 0.000 | 1080 |
| UAT low phone (6x) touch | 145* | 1 | **18.9** | 7.0 | 13.9 | 20.8 | 10 / 186 ms | 0 | 0.000 | 1956 |
| PROD mid phone touch | 143* | n/a | 44.7 | 13.8 | 20.9 | 55.5 | 12 / 239 ms | 4 / 118 | 0.000 | 1872 |
| PROD low phone touch | 72* | n/a | 34.5 | 20.8 | 41.6 | 76.5 | 10 / 184 ms | 4 / 124 | 0.000 | 8492 |

\* headless phones tick at the host vsync, not a phone's 60/120 Hz; compare drop% between rows, not hz.

Trace of the desktop wheel pass (15 s):

| | UAT | PROD |
|---|---|---|
| Compositor DroppedFrame / BeginFrame | 144 / 2107 (6.8%) | 358 / 1875 (19%) |
| GPU main thread busy | 25% | 54% |
| Renderer main busy | 18% | 49% |
| Paints per second | 162 (about 1.1 per frame) | 317 |
| Layers (max) | 57 | 245 |

Verdict: by every frame metric UAT is about 3x smoother than prod. What the owner feels is not "UAT regressed", it is the items below, several of which no p95 can show.

## 3. Ranked causes of perceived lag

| # | Cause | Type | Evidence | Where |
|---|---|---|---|---|
| 1 | **Refresh-rate mismatch judder.** Edge paces every page to the primary 144 Hz vsync even on the 100 Hz monitor his window is on. 145 frames into 100 refreshes = alternating 1 and 2 frames per refresh, so every continuous motion (Lenis scroll, scrub, marquee) advances unevenly. Invisible to rAF/drop metrics. | Machine (judder) | EnumDisplaySettings 144/60/100; owner window L=-1928 (100 Hz); harness desk@-1920 and desk@1920 both measure 145 Hz | not in src; test: drag Edge to the centre 144 Hz screen |
| 2 | **Input latency by design (floaty).** Lenis lerp 0.1 needs about 450 ms to settle after a wheel notch, and the hero timeline adds scrub 0.5 s of catch-up on top. Content trails the wheel by up to about 1 s. People call this "laggy" even at zero dropped frames. | Easing feel | lerp + scrub values | `src/App.tsx:58` (`lerp: 0.1`), `src/components/p2p/PromptToProduct.tsx:100` (`scrub = 0.5`) |
| 3 | **GPU raster hitches 100 to 250 ms, about 7 per full scroll.** Main thread idle (no script, style/layout under 1 ms in every LoAF). Trace gaps: 252, 154, 116, 97 ms, each one a single `RasterDecoderImpl::DoEndRasterCHROMIUM` on CrGpuMain plus `DawnPlatformImpl::RunWorkerTask` (Graphite pipeline/shader compile). Felt as freeze-then-jump; p99 hides it (7 of ~2000 frames). | Frame drop (GPU) | LoAF worst 251/153/115 ms with no scripts; trace gap attribution | heavy raster content: `PromptToProduct.css:25-49` (stacked radial gradients + `mask-image` grid), `:181` (`0 40px 120px` shadow), `home.css:71,194,384` gradients, Work 1440w AVIF shots `Sections.tsx:93` |
| 4 | **Hero scrub repaints every frame.** "home" is the worst desktop section (11.5% dropped vs 0 to 5% elsewhere). The scrub animates `clip-path` (not compositable) on code lines and on the device frame with `round 34px`, so each scrolled frame repaints and re-rasters the stage; scrub 0.5 keeps it animating 0.5 s after input. | Frame drop (paint) | per-section drop%, 162 paints/s | `PromptToProduct.tsx:126` (`.p2p-ln` clipPath), `:141` (frame clipPath inset round), `PromptToProduct.css:215` |
| 5 | **Phones: 17 to 19% dropped frames**, worst in home 34%, clients 36%, work 27% (mid). Script per frame is small (gsap FrameRequestCallback 14 ms max), so again raster/composite bound, plus the infinite logo marquee while in view. | Frame drop | mid/low rows; section table | `home.css:364` (`cl-move 48s infinite`), hero as #4 |
| 6 | Keyboard and touch are not smoothed while wheel is (PageDown stall 65%, jump 68 px/frame): wheel feels floaty, keys feel native. Inconsistent, minor. | Steppy | keys row stall% | `App.tsx:58` (Lenis wheel only) |
| 7 | CursorFollower lerp is per frame, not per time (0.14 per frame), so at 145 Hz it moves 2.4x faster than designed; small rAF loop on every mousemove (T3 only). | Easing feel | code | `src/components/CursorFollower.tsx` tick (`* 0.14`) |

Ruled out: load jank (LCP about 1.0 s, CLS 0.000), main-thread long tasks (0 on desktop and phones for UAT), steppy wheel scroll (stall 4.3%: Lenis moves every frame), tier tiering bug (desktop stays T3 with Lenis, no `ral:tier` downgrade events), image decode on the main thread (no decode in LoAF scripts).

## 4. Why the old tests said "green"

| Blind spot | Effect |
|---|---|
| Headless 60 Hz | budget read as 16.7 ms, so p95 14 ms looked fine; real budget here is 6.9 ms |
| `scrollTo` instead of wheel | skips Lenis, scrub catch-up and smooth-scroll paths |
| p95 only | 7 freezes of 100 to 250 ms per scroll are 0.35% of frames, invisible to p95/p99 |
| no window/monitor check | cannot see the 145-on-100 Hz judder |
| headless WebGL | if WebGL is missing, `deviceProfile.ts` serves T0 static (the harness now prints tier so this is caught) |

## 5. Harness (`scripts/perf/feel.mjs`)

`node scripts/perf/feel.mjs <url...> [--profiles desktop,mid,low] [--monitors 0,1920,-1920] [--trace] [--max-s 20]`
Prints: hz, tier (L = Lenis), drop%, p50/p95/p99, stall% (steppy), jump, LoAF n/worst, long tasks, CLS, LCP, worst sections, LoAF script owners, trace busy% per thread. `pat!` flags a throttled (occluded) window; rerun with it in front.
Pass bar: drop% < 5, p95 <= 1.5x budget, stall% < 15 on wheel, LoAF worst < 100 ms, CLS < 0.05. UAT today fails drop% on wheel (6.6) and phones (17 to 19) and LoAF worst (251).

## 6. Suggested next round (for the lead to decide)

| Fix | Targets cause |
|---|---|
| Ask the owner to view on the centre 144 Hz screen (or set all screens to one rate) and re-judge | 1 |
| Lenis lerp 0.1 to about 0.14 to 0.18, hero `scrub` 0.5 to `true` or 0.15 | 2 |
| Replace animated `clip-path` with transform/opacity masks (scaleX reveal on a wrapper, pre-rounded frame) | 4 |
| Bake hero/section gradients + mask grid into one static image or one layer, drop the 120px shadow on the moving frame | 3, 5 |
| Pause marquee during active scroll on T1/T2 | 5 |
| Make CursorFollower lerp time-based | 7 |
