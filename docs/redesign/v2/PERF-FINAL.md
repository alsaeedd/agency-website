# PERF-FINAL: quiet-machine feel pass (checkpoint 9, 2026-12-01)

Prod build, `vite preview` :4510, headed Edge, RTX 5060, 145 Hz, fresh cold profile. Cells: drop% / worst frame ms.
Cold jank = Edge Skia Graphite on Dawn D3D11 compiling GPU pipelines (FXC) inside the first scroll (r6, r7). Warm: 0% / 8 ms.

## r9 still-screen gated warm-up (`src/lib/shaderWarmup.ts`, `src/lib/frameHold.ts`)
A slot only runs when nothing can move: no wheel/touch/key/pointer input for 800 ms, no active GSAP tween, no finite CSS
animation. During a slot the three.js loop skips draws (`frameHold`, tier sampler protected) and infinite CSS animations pause;
any input releases the hold in the same event. Marks `sw:hold` / `sw:go` per slot.
feel.mjs: SW line now splits load-to-scroll frames > 50 ms into hidden (inside a hold, no input) and visible (`vis50`, `visMax`);
huge traces are stream-parsed (home `--trace-load` now works); `--swcheck` = screenshots + post-load requests + console errors.

## r9 A/B (desktop, wheel, `--trace --trace-load`, 2 runs each)
| page | mode | in-scroll compile ms | pre-scroll ms | drop % | worst ms | hero vis >50 ms | slots run |
|---|---|---|---|---|---|---|---|
| home | on (`?sw`) | 699 / 704 | 805 / 781 | 2.5 / 2.5 | 104 / 111 | 2 / 3 (max 76) | 0 / 0 |
| home | off | 711 / 699 | 800 / 802 | 2.6 / 2.5 | 97 / 104 | 4 / 3 (max 90) | - |
| /ral-hr/ | on | 526 / 522 | 912 / 943 | 2.8 / 2.6 | 132 / 139 | 0 / 1 | 0 / 0 |
| /ral-hr/ | off | 515 / 530 | 934 / 933 | 2.5 / 2.6 | 125 / 139 | 1 / 1 (max 667) | - |
swcheck: CLS <= 0.003, 0 console errors both pages, /ral-hr/ 0 extra requests, no flash (in-window pixel change 1-7% vs 13-17%
outside, which is ambient motion). But `slots 0`: the still gate never opened in 5-7 s on either page, so nothing was warmed.

## Verdict: warm-up stays OFF (`DEFAULT_ON = false`, `?sw` opt-in)
Gated: invisible but never runs (busy() stays true: some GSAP tween or finite CSS animation is always active after load).
Ungated (r8): -40% in-scroll compile on /ral-hr/ but 2 visible 118-146 ms hero hitches. Neither meets the bar.

## Final table (fresh cold, desktop, r9; other rows from r6, not re-run in r9: tool budget)
| page x profile | cold drop / worst | warm | settle | CLS |
|---|---|---|---|---|
| home EN desktop | 2.5 / 97-111 | 0 / 8 | 319 | 0.000 |
| /ral-hr/ desktop | 2.6 / 125-139 | 0 / 8 | 319 | 0.003 |
| home oldlap (r6) | 4.2 / 132 | 0.5 / 14 | - | - |
| /ral-hr/ oldlap (r6) | 4.4 / 132 | 0.1 / 14 | - | - |
Home AR, article, mid, low: not re-run (r6 mid/low met d60 < 8 / < 12).

## Gates (r9)
tsc 0, build OK, check-seo and em dash in dist: see commit message.

## Known limits
Desktop first-visit drop 2.5% (> 2%) and worst 97-139 ms (> 50) miss on fresh cold only; warm and returning-to-our-page are 0%.
/ral-hr/ has one ~670 ms frame right after load in most runs, warm-up on or off (not investigated: budget).
Next: log which tween/animation keeps busy() true, gate on "hero tweens only", re-run the cross-device table.
