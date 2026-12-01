# HANDOFF: engine smoothness, black screens, sharpness (branch perf/engine-ktx2-shots)

## Commits
- 5e3b78f: KTX2 shots + thumbs, uploads on any frame, DPR 2 on capable phones.
- c8303c7: sharp DPR target + viewport dynamic resolution, chroma off on phones, lighter KTX2 sets, thumbs during compile.
- 5609746: boot waits for the thumbs (1.2 s cap) and uploads them before the first draw; MSAA off on coarse pointers
  (DPR 2 kept); screen materials get polygonOffset (-1, -4), set in engine.ts `liftScreens()` at boot and after each kit.

## Findings
- Black frames: h1 (boot-order fix only) left 1 frame on hr-dashboard (phone + desktop). 5609746: 0 everywhere.
- The "moire" on the small laptop + left monitor (390 crop) was depth fighting between the screen and the kit's own
  display mesh, not texture filtering. polygonOffset removed it (scratchpad zoom-cmp.png = base/after, zoom-h2.png = fixed).
  Cleaner long-term fix for the world.ts owner: hide or skip the kit display mesh under a screen.
- Phone render target at rest: canvas 780x1688 for 390x844 DPR 3 (DPR 2). Scale at rest is 1 by construction
  (draw uses `moving ? scale : 1`). `__journey.stats()` only exists with ?jdebug, so the probe logs the canvas size.
- /ral-hr/ mid d60 is noisy: A/B back to back base 3.3, 3.6 vs h1 4.4, 3.7. The 6.3 was mostly noise.

## Measured on 5609746 (feel wheel, cold d60 % / worst ms; desktop is drop %)
| page | desktop | mid | low |
|---|---|---|---|
| home | 1.8 / 111 | 3.3 / 132 | 2.7 / 181 |
| /ral-hr/ | 2.7 / 132 | 4.6 / 167 | 7.2 / 132 (demo 16.6 %) |
No tier drops. 41 node processes from other agents were running; /ral-hr/ low runs T1 with no kits and no composite,
so none of 5609746 touches its demo section: rerun before trusting it.

## Next
1. Rerun feel /ral-hr/ mid,low base vs 5609746 back to back x2 on a quiet machine (`bash <scratchpad>/run3.sh <tag>`
   builds, probes, then A/B /ral-hr/ mid). Targets: phones d60 < 3, desktop < 2.
2. Suspects if real: nearest() scene traverse per shot pick, kit attach long tasks (payday/month 100-170 ms).
3. MSAA/DPR cost on a real phone GPU is still unmeasured (feel only throttles CPU).

## How to run
- `bash <scratchpad>/run4.sh <tag>`: build, restore ktx2 worker, probe, full feel; perf lock per run, port 4391.
- `node scripts/shots-ktx2.mjs` re-encodes only missing/stale files.
