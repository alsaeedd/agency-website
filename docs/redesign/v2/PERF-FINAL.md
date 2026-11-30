# PERF-FINAL: quiet-machine feel pass (checkpoint 7, 2026-12-01)

Prod build, static server with real `_headers` + `/x` to `/x/` 308, headed Edge, RTX 5060, 145 Hz. Cells: drop% / d60% / worst frame after 1 s (ms).
Cold jank = Edge Skia Graphite on Dawn D3D11 compiling about 35 GPU pipelines (FXC, 650-700 ms) inside the first scroll (r6). Returning browser that saw our page: 0%.

## r6 table (unchanged code paths this round)
| Page x profile | fresh cold | returning cold | warm |
|---|---|---|---|
| home desk | 2.2 / 1.5 / 90 | 2.5 / 1.9 / 139 | 0 / 0 / 8 |
| home oldlap | 4.2 / 2.5 / 132 | 6.1 / 2.8 / 174 | 0.5 / 0 / 14 |
| /ral-hr/ oldlap | 4.4 / 1.8 / 132 | 5.0 / 1.7 / 132 | 0.1 / 0 / 14 |
Not run since r3: mid, low, home AR, article.

## r7 compile bisect (fresh cold, home desktop, in-scroll pipeline compile ms / pipelines)
Cmd: `feel.mjs http://localhost:4508/ --profiles desktop --patterns wheel --trace [--nofx X | --no3d]`. Noise floor: base 685 / 35, 698 / 36.
| variant | ms | pipelines | drop / worst |
|---|---|---|---|
| shadow | 659 | 31 | 2.3 / 90 |
| mask (none on site) | 666 | 36 | 2.4 / 90 |
| willchange | 684 | 42 | 2.6 / 104 |
| filter | 686 | 36 | 2.4 / 90 |
| no3d (Journey stills) | 687 | 35 | 2.6 / 104 |
| all (every type at once) | 696 | 29 | 2.8 / 132 |
| gradient | 700 | 36 | 2.6 / 97 |
| backdrop (none on site) | 704 | 37 | 2.5 / 104 |
| blend (none on site) | 711 | 36 | 2.6 / 97 |
Verdict: no CSS effect type is a real contributor (best: shadow, -4 pipelines, -27 ms, inside noise; `all` 0 ms). Baking glows/gradients into images would not help.
Pipeline labels (trace `DeviceBase::APICreateShaderModule` args.label) show what compiles: images (HWYUVImageNoSwizzle = lossy WebP/JPEG as YUV, HardwareImage, ImageShaderClamp, alpha-only images tinted) under 3 render steps (CoverBounds NonAAFill, PerEdgeAAQuad, AnalyticRRect) x clip (AnalyticClip = rounded overflow clip) x blend (Src, SrcOver); LCD and mask bitmap text; solid rects; 2 box-shadow blurs; RadialGradient4 / LinearGradient4; tessellated strokes (SVG).

## Changes this round
- `feel.mjs`: `--nofx all`, `--no3d` (webgl2 getContext returns null, tier unchanged), both documented in the header.
- `src/lib/shaderWarmup.ts` (NOT wired, NOT measured): real-size warm-up v3. After load, in idle slots, each top-level section is cloned at real size into a fixed, inert, aria-hidden, `contain:strict` box at opacity .01 (forced opacity 1 inside), slid one screen per 3 frames (max 8 per section), stops at first input, T2+, once per browser+path (`ral:sw1:<path>`, `?nosw` or `feel.mjs --nosw` skips).

## Gates
tsc 0. No shipped src change, so build/seo/em dash unchanged from r6.

## Next (fresh agent, ~1 hr, start here)
1. Wire it: `import { shaderWarmup } from './lib/shaderWarmup'` + `shaderWarmup()` at the end of `src/main.tsx` and `src/ralhr/main.tsx`; build; serve dist on :4508 (scratch server: real `_headers`, 308 slash).
2. A/B 3 runs each: `feel.mjs <home> --profiles desktop --patterns wheel --trace` vs same with `--nosw`. Keep only if in-scroll compile drops well below 650 ms and worst frame < 50 ms. Check the 1% overlay is invisible (screenshot diff at 1440 and 390 during warm-up) and CLS stays 0.
3. Full table: `--profiles desktop,oldlap --warm --modes fresh,returning` and `--profiles mid,low --warm` on /, /ar/, /ral-hr/, /insights/ai-assistant-for-hr/; wheel feel by eye.
4. Gates: tsc, build, check-seo, no em dash in dist.
