# PERF-FINAL: quiet-machine feel pass (checkpoint 1, 2026-12-01)

Prod build + `vite preview` :4502, only agent on the machine. `node scripts/perf/feel.mjs <4 urls> --profiles desktop,mid,low --patterns wheel`. Headed Edge, RTX 5060, rAF 145 Hz.
Harness change: phones now also report **d60%** (expected dropped vsyncs on a real 60 Hz phone, sum of max(0, dt/16.7 - 1)), **max** (worst rAF gap in the scroll window) and desktop **settle** (median ms from one wheel notch to < 0.5 px/frame, 3 probes). Desktop keeps drop% at the real 145 Hz.
Targets: desk drop < 2%, mid d60 < 8%, low d60 < 12%, max < 50 ms, settle < 350 ms.

| Page | desk drop% | desk max | settle | mid d60% (raw) | mid max | low d60% (raw) | low max | after |
|---|---|---|---|---|---|---|---|---|
| home EN | **2.7** | **104** | **444** | 5.4 (15.9) | **208** | 2.8 (21.6) | **174** | pending |
| home AR | **2.3** | **104** | **444** | 3.3 (15.8) | **139** | 6.1 (30.8) | **264** | pending |
| RAL HR EN | **3.1** | **139** | **1041** | 1.5 (16.2) | **104** | 0.5 (22.6) | 49 | pending |
| article (hex maths) | **2.8** | **76** | 0 (no Lenis) | 0.2 (7.2) | 28 | 0 (7.2) | 14 | pending |

Bold = over target. CLS all < 0.04 except **RAL HR mid 0.329** (new, investigate). AR low tier-downgraded to 0 at 24 s (by design).

## What the baseline says
- Phones pass on the 60 Hz budget everywhere; the old 16 to 31% was the 145 Hz host vsync. Phone work left = the long frames only.
- Every > 50 ms frame is a LoAF with **no script and ~0 style/layout** (e.g. 107 ms b0 sl0): GPU raster / texture upload hitches, not JS. Home desk has 5 of them (107/90/81), mid 9 (206/194/147). Next: `--trace` on home + RAL HR desk to map each gap to a section (journey kit upload vs Work AVIF raster vs Services shell).
- Desktop worst sections: home services 4.2%, journey 3.1%, work 2.3%; RAL HR payday 4.8%, month 4.3%; article "related" 25.9%.
- Settle is Lenis lerp: home `App.tsx:60` lerp 0.2 = 444 ms, RAL HR `SiteChrome.tsx:27` lerp 0.085 = 1041 ms (settle scales ~1/lerp). Needs lerp ~0.28 on both to land < 350 ms.
- Article desktop runs without Lenis (stall 92%, 100 px notch steps): native, settle 0, but steppy next to the smoothed pages.

## Done this round
- `scripts/perf/feel.mjs`: d60%, max, settle columns; phone section drop uses the 60 Hz budget.
- Deleted `public/3d/b/system.glb` + `system-mobile.glb` (1.24 MB, not loaded since S7 rebuild), `b/system` from `public/3d/manifest.json`, `scenes.system` from `public/3d/b/assets.json` (kit totals now 759160 / 326932 bytes). Blender source `art/3d/scenes/b/system.py` kept.

## Next (fresh agent, ~1.5 hr)
1. Lenis lerp 0.085/0.2 to ~0.28 (settle), re-measure desk feel (~10 min).
2. `--trace` home + RAL HR desk; fix the raster hitches (decode/warm images earlier, `content-visibility:auto` on far sections, journey kit uploads off the scroll path) (~45 min).
3. RAL HR mid CLS 0.329 (~10 min). Article "related" 25.9% desk (~10 min).
4. Full re-run (fill "after"), then gates: tsc, build, check-seo, both layout audits, em-dash grep of dist, 0 console errors (~25 min).
