# PERF-FINAL: quiet-machine feel pass (checkpoint 2, 2026-12-01)

Prod build + `vite preview` :4503, only agent on the machine, headed Edge, RTX 5060, host rAF 145 Hz.
`node scripts/perf/feel.mjs <urls> --profiles desktop,oldlap,mid,low --patterns wheel [--trace --trace-profiles desktop,mid]`
Targets: desk drop < 2%, oldlap drop < 5% (real refresh; a real old laptop is 60 Hz so read d60), mid d60 < 8%, low d60 < 12%, max < 50 ms after 1 s, settle < 350 ms, CLS < 0.1.

| Page | desk drop% before/after | desk max b/a | settle b/a | mid d60% b/a | mid max b/a | oldlap drop% (d60%) / max | CLS mid b/a |
|---|---|---|---|---|---|---|---|
| home EN | 2.7 / **2.9** | 104 / **104** | 444 / 319 | 5.4 / 3.3-4 | 208 / **118-132** | **12.7** (4.5) / **160**, tier stays 3 | 0 / 0 |
| RAL HR EN | 3.1 / **3.1** | 139 / **146** | 1041 / 319 | 1.5 / 1.8-2.2 | 104 / **83-118** | **18.5** (3.3) / **174**, tier stays 3 | 0.329 / 0.017 |
| home AR, article, low | not re-run yet | | | | | | |

## Done this round
- **Lenis**: one shared config `src/lib/lenis.ts` (lerp 0.28, damp = exp decay in seconds, so frame-rate independent) used by `App.tsx` and `ralhr/SiteChrome.tsx`. Settle 444/1041 to 319/319 ms. Article pages are static HTML without Lenis (native, settle 0), left as is. Headed wheel feel not yet judged by eye.
- **RAL HR CLS**: the WhatsApp reply typed in on phones and grew `.hp-wa-body` past its 190 px min-height, pushing topics, book button and footer 20 px (0.19 + 0.02). Fix: invisible ghost bubble with the full message in the same grid cell (`.hp-wa-slot`), real bubble still grows as before. Mid CLS 0.215/0.329 to 0.017.
- **feel.mjs**: `oldlap` profile (headed 1366x768, `--force-device-scale-factor=1`, 4x CPU); `long>50` list with the section of every > 50 ms frame; with `--trace`, each long frame gets the top trace events inside its gap (`gap Nms @section`); `--trace-profiles`; CLS > 0.05 prints the shifting nodes.

## Long-frame attribution (trace, desk + mid)
- Every > 50 ms gap is one GPU-process raster flush: `CrGpuMain | GpuChannel::ExecuteDeferredRequest / CommandBuffer::Flush / RendererRasterWorker` covering the whole gap. Main thread idle. Some also have `DawnPlatformImpl::RunWorkerTask` (Skia Graphite pipeline compile) 43 to 280 ms.
- Where: home journey y51 + y978 (first scroll), journey y8161 (+Dawn), work y13374, services y17341, ral-hr teaser; RAL HR month y2570, questions y7514. Phones: journey y770/y6081-6123 (+Dawn 149/280), work y6793-9080.
- Open question: each run is a fresh Playwright profile with a cold Graphite pipeline cache. Real browsers keep it warm. Test first: one warm-up pass (same page, scroll top to bottom) then measure; whatever long frames survive are real raster cost.
- Suspects for real raster cost (LAG-REAL #3): `PromptToProduct.css` stacked radial gradients + `mask-image` grid, `0 40px 120px` shadows, `home.css` big gradients and `will-change` cards (81 layers max on home), `.hp-wa` 80 px shadow, Work AVIF first decode. Fix pattern: warm tiles/decode ahead (`img.decode()` one section early), `content-visibility:auto` + `contain-intrinsic-size` on far sections, shrink blurred shadows into pre-rendered images.

## Old laptop and tiers
- Tier sampler (`src/lib/deviceProfile.ts:121-160`) only steps down (boot median > 22 ms, p90 window). At 4x CPU on the 145 Hz host it stays T3: median frame is 7 ms, misses are GPU hitches, not CPU. Real 60 Hz old laptops would read d60 3.3 to 4.5% (pass) but max 160 to 174 ms (fail). Next: add a "long-frame" downgrade rule (e.g. 3 frames > 50 ms within 10 s after boot steps T3 to T2) so weak GPUs drop to a cheaper tier; capable machines never trip it.

## Next (fresh agent, ~1.5 hr)
1. Warm-cache test, then fix surviving raster hitches by section (~45 min).
2. Long-frame tier rule + oldlap re-run (~20 min). Judge wheel feel by eye in headed Edge (~5 min).
3. Full table: home EN/AR, RAL HR, article x desktop, oldlap, mid, low (~20 min).
4. Gates: `npx tsc --noEmit`, `npm run build`, `node scripts/check-seo.mjs`, both layout audits, em-dash grep of dist, 0 console errors (~15 min).
