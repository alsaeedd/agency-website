# HANDOFF-mobile: real 3D journey on phones (checkpoint 3, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb`. R1 c069060 phone tiering; R2 38b527d portrait framing, tall stills, tools. R3 below.

## Code R3 (engine.ts edits for the /ral-hr/ `mod` merge: 5 lines)
- upQ/upload take `null` = a pure "settled frame" gate; the loop serves upQ only on `!moved && idleFrames > 2` (was `!moved`), `if (t) renderer.initTexture(t)`.
- loadGLBs: `await idle()` before attachGLB + whole-scene compileAll is now `await upload(null)`. requestIdleCallback fires between
  scroll frames, so kits (arriving in path order while you scroll, ~17-19 s on mid) attached + compiled inside a fling: the suspected 90-118 ms frames.
- still(): `shX = NaN` after updateProjectionMatrix, so stills keep the portrait lens shift (they were rendered without it).
- portrait.ts PF launch: back -0.6, fov -0.45, tilt 3 (was -0.35/-0.15/4.5): zoom so the lit band + towers behind fill the sky. Phones only.
- public/journey/*-tall.webp re-rendered (`mobile-shots.mjs stills`) with both fixes.

## Checks
- frame-tune launch 390x844 EN/AR: T2 3D dpr 1.5, 0 errors. Still dim boxes: content, not framing, is the ceiling here.
- fade-test (EN web, AR auto, EN hr): no scroll/layout jump. Web vertical shift fixed; the still is still ~1.2x larger than live and
  AR auto sits lower. Suspect: stills render at `?tier=3` on a mouse page (desktop GLBs, non-coarse); live is T2 coarse. Next: render
  stills in mobile-shots.mjs with hasTouch/isMobile/tier 2 and compare at the identical scroll p.

## Perf R3 (feel.mjs, preview :4820, RAM 5.3-5.6 GB free 20+ min: run anyway, one browser). m = mid+low EN/AR, t = traced mid EN, d = desktop EN
```
[m]
url                    prof      hz   tier    pat    drop%  d60%   p50   p95   p99   max/>1s  stall% jump  loaf n/max  lt n/max  cls    lcp   settle
worst sections (p95 ms / drop%) and LoAF script time:
  localhost:4820/ mid TIER DOWNGRADE: [{"t":18388,"tier":1,"reason":"stall"}]
  localhost:4820/ar/ low TIER DOWNGRADE: [{"t":22461,"tier":0,"reason":"p90-window"}]
summary: cold / warm as drop% / d60% / worst frame after 1 s (ms)
  S localhost:4820/ mid 2>1 cold 12.3/2.9/125 warm - settle - cls 0.000 ev stall
[t]
url                    prof      hz   tier    pat    drop%  d60%   p50   p95   p99   max/>1s  stall% jump  loaf n/max  lt n/max  cls    lcp   settle
worst sections (p95 ms / drop%) and LoAF script time:
    trace: busy% {"CrRendererMain":"57.6","CrGpuMain":"18.4","ThreadPoolForegroundWorker":"8.6","Compositor":"7.6","VizCompositorThread":"3.9","CrBrowserMain":"3.8","Chro
  localhost:4820/ mid TIER DOWNGRADE: [{"t":20445,"tier":1,"reason":"stall"}]
summary: cold / warm as drop% / d60% / worst frame after 1 s (ms)
  S localhost:4820/ mid 2>1 cold 21.8/2.9/125 warm - settle - cls 0.000 ev stall
[d]
url                    prof      hz   tier    pat    drop%  d60%   p50   p95   p99   max/>1s  stall% jump  loaf n/max  lt n/max  cls    lcp   settle
worst sections (p95 ms / drop%) and LoAF script time:
  localhost:4820/ desk@0 TIER DOWNGRADE: [{"t":64679,"tier":2,"reason":"stall"}]
summary: cold / warm as drop% / d60% / worst frame after 1 s (ms)
  S localhost:4820/ desk@0 3>2 cold 3.4/2.5/132 warm - settle 319 cls 0.000 ev stall
```

## Next
1. If mid still drops tier: the traced long frames in the t log (feel.mjs --summarize <trace>), then lower coarse T2 DPR 1.5 -> 1.25.
2. Still size mismatch above. 3. iPhone WebKit pass (`mobile-shots.mjs webkit`).
