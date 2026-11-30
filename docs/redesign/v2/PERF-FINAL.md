# PERF-FINAL: quiet-machine feel pass (checkpoint 6, 2026-12-01)

Prod build, static server with real `_headers` and `/x` to `/x/` 308 (:4507), headed Edge, RTX 5060, 145 Hz. oldlap = 1366x768, DPR 1, 4x CPU. Cells: drop% / d60% / worst frame after 1 s (ms). Fresh = new profile. Returning = persistent profile primed by one en.wikipedia.org visit, browser closed, HTTP cache deleted, relaunched. Cmd: `node scripts/perf/feel.mjs <urls> --profiles desktop,oldlap --patterns wheel --warm --modes fresh,returning`.

| Page x profile | fresh cold | returning cold | warm | tier |
|---|---|---|---|---|
| home desk | 2.2 / 1.5 / 90 | 2.5 / 1.9 / 139 | 0 / 0 / 8 | 3>3 |
| home oldlap | 4.2 / 2.5 / 132 | 6.1 / 2.8 / 174 | 0.5 / 0 / 14 (R: 4.8 / 0.4 / 77) | 2>2 cpu |
| /ral-hr/ oldlap | 4.4 / 1.8 / 132 | 5.0 / 1.7 / 132 | 0.1 / 0 / 14 | 2>2 cpu |
| /ral-hr/ oldlap forced T2 vs T1 | 5.6/2.1/132 vs 2.0/1.2/146 | - | 0/0/7 vs 0/0/7 | forced |
CLS 0-0.008, settle 318-319 ms. Not run this round: home AR, article, /ral-hr/ desktop, mid, low, wheel feel by eye.

## Hypothesis: confirmed (GPU pipeline compile, not one CSS property)
- Edge here rasters with Skia Graphite on Dawn D3D11. Desktop home cold pass trace: about 620-685 ms of FXC compile (`CreatePipelineAsyncEvent::InitializeImpl` x34-36, `CompileShaderFXC` x35-37), all inside the scroll. Every long frame (63-104 ms at journey y56/y980/y8142, work y13371, services y17335) overlaps 190-310 ms of compile.
- Self-primed returning (profile primed by scrolling our own home, then HTTP cache deleted): cold 0 / 0 / 14. With the GPU disk cache warm the first scroll is smooth; HTTP, decode and first raster are not the problem.
- Wikipedia-primed returning is no better than fresh: normal browsing does not warm our pipelines (blur, gradients, masks, big type).

## Shader warm-up: tried twice, reverted (no effect)
1. Style strip: deduped computed paint styles (gradients, filters, shadows, masks, blend, rounded clips) as 3 px boxes in a 4x4 fixed strip at opacity 0.01. In-scroll compile 624 ms, long frames unchanged.
2. Section clones: each top-level section cloned into a will-change layer in the same 4x4 box for 12 frames (8 clones over 584 ms, corner pixel delta 3/255, 0 console errors). In-scroll compile 618 ms, long frames unchanged. Raster is culled to the 4x4 clip, so the clone pipelines never compile.
Not shipped. `feel.mjs --nosw` (pre-sets the `ral:sw1:<path>` key) stays for the next attempt.

## Changes this round
- `deviceProfile.ts`: one tier step per page load. The startup CPU check now counts as the step and stops the sampler. /ral-hr/ oldlap was 2>1 (cpu, then stall); now 2>2, warm 0.1% (r5: 22.7% at T1).
- /ral-hr/ lower tier: forced T1 warm equals T2 (0/0/7), so T1 is not slower. The r5 regression came from the second step restyling mid-session.
- `feel.mjs`: `--modes fresh,returning`, `--prime <url>`, `--trace-load`, `--cap-min`, `--nosw`; traces count shader/pipeline compiles (n, ms, pre-scroll vs in-scroll, top events) with `disabled-by-default-skia.shaders`, `gpu.dawn`, `gpu.angle`; one `S` summary line per run. Returning runs cannot trace (Playwright 1.49 persistent context has no Browser). `--trace-load` with skia.gpu overflowed the 512 MB string cap, so skia.gpu is out.

## Gates
tsc 0 and build 0 (with the warm-up in; tsc rerun after revert: exit 0). check-seo OK. Em dash in dist: 0 files. Console/CSP on /, /ar/, /ral-hr/, /insights/ai-assistant-for-hr/ (headed Edge, real `_headers`): 0 errors, 0 violations. Layout audits: `layout-audit.mjs` exit 0 but counts crash 12 / request 12 (6 pages, 144 jobs); `perf/layout-audit.mjs` threw an Error (exit 1). Not triaged yet: first item next round.

## Targets (returning cold)
desk drop < 2%: no (2.5). Worst < 50 ms after 1 s: no (desk 139, oldlap 132-174, all pipeline compiles). oldlap d60 < 5%: yes (2.8, 1.7). One tier step per load: yes. Lower tier never slower: yes. Settle < 350, CLS < 0.1: yes. mid/low: not run.

## Next (fresh agent, ~1.5 hr)
1. Warm-up v3 that really rasters: no clip culling. Try the clone full size behind the opaque page (z-index -1; check cc still rasters occluded tiles) or one off-screen-to-on-screen frame inside a `contain:strict` box. Keep only if `--trace --nosw` A/B drops in-scroll compile from about 620 ms and long frames go away.
2. Full table: mid, low, home AR, article, /ral-hr/ desktop with `--modes fresh,returning --warm --cap-min 45`; wheel feel by eye.