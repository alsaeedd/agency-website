# PERF-FINAL: quiet-machine feel pass (checkpoint 8, final round, 2026-12-01)

Prod build, static server with real `_headers` + `/x` to `/x/` 308, headed Edge, RTX 5060, 145 Hz. Cells: drop% / worst frame ms.
Cold jank = Edge Skia Graphite on Dawn D3D11 compiling GPU pipelines (FXC) inside the first scroll (r6, r7). Returning browser that saw our page: 0%.

## r6 table (unchanged, still the shipped state)
| Page x profile | fresh cold | returning cold | warm |
|---|---|---|---|
| home desk | 2.2 / 90 | 2.5 / 139 | 0 / 8 |
| home oldlap | 4.2 / 132 | 6.1 / 174 | 0.5 / 14 |
| /ral-hr/ oldlap | 4.4 / 132 | 5.0 / 132 | 0.1 / 14 |

## r8 shader warm-up A/B (fresh cold, desktop, wheel, `--trace --trace-load`, 2 runs each)
`src/lib/shaderWarmup.ts` r8: starts 2 frames + 800 ms + an idle slot after load, below-the-fold sections only, one per idle slot,
cloned images pinned to already-decoded URLs (no fetch), `decode()` before raster, marks `sw:start` / `sw:end`.
| /ral-hr/ desktop | in-scroll compile ms | pre-scroll compile ms | drop % | worst ms |
|---|---|---|---|---|
| warm-up off (`--nosw`) | 528 / 508 | 949 / 954 | 2.6 / 2.5 | 139 / 125 |
| warm-up on | 312 / 306 (-40%) | 1228 / 1214 (+270) | 1.7 / 1.6 | 69 / 69 |
Warm-up window (new `SW` line in feel.mjs): home 692-708 ms, /ral-hr/ 479-499 ms, both finish before the first scroll,
but 2 frames > 50 ms (118-146 ms) while the hero is on screen, on both pages. CLS 0.001.
Home row: ERR, a load-to-scroll trace of home is over V8's 512 MB string limit (use `--trace` without `--trace-load` there).

## Verdict: warm-up NOT enabled by default
It clearly cuts in-scroll compiles on /ral-hr/, but it fails the hero check (2 hitches of ~130 ms on the static hero)
and the overlay invisibility / no-network check script did not complete this round. Wired in both entries, opt-in only:
`?sw` runs it (feel.mjs A/B: add `?sw` to the URL vs `--nosw`). Shipped behaviour is unchanged from r7.

## Image formats (step 3, inventory only)
dist: AVIF 4:4:4 x88 (photos, Edge picks these), WebP lossy x93, WebP lossy+alpha x21, PNG x14, JPEG x3.
Not converted: re-encoding 88 UI screenshots to 4:2:0 risks visible chroma blur on small text; not measured.

## Gates (r8)
tsc 0, build OK, check-seo OK, em dash in dist: 0 files.

## Known limits
Final cross-device table (home EN/AR, /ral-hr/, article x desktop/oldlap/mid/low) not re-run in r8 (tool budget);
r6 numbers stand: oldlap fresh cold 4.2-6.1% and worst 132-174 ms miss the < 50 ms worst-frame bar on first visit only.
Next: split the warm-up per child block so no idle frame passes 50 ms, verify invisibility (pixel diff) and zero requests,
then flip the default.
