# HANDOFF: perf/phone (branch off redesign-2027, not pushed)

## What the trace showed (feel.mjs --trace, mid + low, touch)
- Long frames (76 to 188 ms, 4 to 7 per run) are GPU raster of DOM sections as they enter
  (CrGpuMain RendererRasterWorker) and Skia Graphite/Dawn shader compiles (CompileShaderFXC).
  Together they are about two thirds of d60. Not WebGL: CrGpuMain busy only 8 to 18 %.
- Main thread: the root layer (whole page) was repainted on ~every frame (1401 Paint events in
  24 s on RAL HR mid), plus Layerize + Commit each frame. Invalidation tracking: `.live-dot`
  animated box-shadow (infinite), and `.iqx-total-label i` animated a box-shadow ring.
- NOT implicated in the emulated runs: DPR 2 WebGL, KTX2 upload queue (texture/decode 10 ms
  once), canvas text mips, `.cl-drift` (gated by scrollStage range, transform only, no reads).

## What changed
- src/index.css: `.live-dot` pulse now crossfades two pseudo glows (12 px, 4 px) on opacity
  (compositor) instead of animating box-shadow. Dot opacity pulse unchanged.
- src/components/ralhr/Inquire.css: the iqx pulse ring is a mint disc behind the 7 px dot
  scaled to 23 px with the same alpha ramp (identical ring), not a box-shadow spread.
- No engine, DPR or 3D change. Sharpness untouched.

## Numbers (interleaved A/B, same session; desk = drop%, phones = d60%)
| cell | base 1 / 2 | after 1 / 2 |
|---|---|---|
| home desk | 2.5 / 2.6 | 2.5 / 2.4 |
| home mid | 3.4 / 3.1 | 3.0 / 5.5 (one 264 ms spike; page unchanged) |
| home low | 2.8 / 3.1 | 3.0 / 3.1 |
| HR desk | 2.9 / 2.7 | 3.0 / 2.9 |
| HR mid | 3.1 / 3.2 | 3.1 / 3.4 |
| HR low | 2.0 / 2.1 | 1.8 / 1.9 (drop% 12.4/13.2 to 7.0/8.1) |
CLS <= 0.004 everywhere except base1+after1 home low 0.042 (pre-existing, not this change).
Tiers held (desk 3, mid 2, low 1). Screens: ch03 390x844 DPR 3 mean diff 0.46/255, 0 px > 24
(grain only); live-dot crops 0 px > 24.

## Next
- Home root-layer repaints: home traces were overwritten by RAL HR (same host name in the
  trace file name). Re-trace home only and run scratchpad-style invalidation tracking
  (category disabled-by-default-devtools.timeline.invalidationTracking).
- Section-entry raster spikes (work, services, month, payday, demo): find the costly CSS
  (large blur/filter/mask/gradients at DPR 3) per section; pre-raster or simplify on phones only.
- A speed-gated `scale` (engine.ts draw()) is the right tool if real-device GPU traces show the
  3D is GPU bound; the emulator cannot show that.
