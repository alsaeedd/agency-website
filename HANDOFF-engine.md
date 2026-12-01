# HANDOFF: engine smoothness, black screens, sharpness (branch perf/engine-ktx2-shots)

## Commits
- 5e3b78f: KTX2 shots + thumbs, uploads on any frame, DPR 2 on capable phones.
- c8303c7: sharp DPR target + viewport dynamic resolution, chroma split off on phones (1/4 on desktop), 2x MSAA on T2,
  lighter KTX2 sets (hi 10.1 MB, lo 5.3 MB over all 44; was 20 / 10.3), thumbs fetched during shader compile,
  sharp shots after the hero kit (4 s cap), nearest the camera first, 3 in flight. Probe: `scripts/perf/shots-probe.mjs`.

## Measured (vite preview, feel --patterns wheel, cold d60 % / worst ms). Before = scratchpad dist-base (15f1bfe + probe hook)
| page | desktop | mid | low |
|---|---|---|---|
| home before | 2.1 / 104 | 3.7 / 146 | 2.8 / 174 |
| home after | 2.0 / 104 | 3.0 / 111 | 2.5 / 132 (cls 0.042, same as base) |
| /ral-hr/ before | 2.5 / 153 | 3.3 / 174 | 2.8 / 160 |
| /ral-hr/ after | 2.3 / 132 | 6.3 / 97 (demo 18.9 % drop, 2 long tasks 85 ms) | 3.2 / 208 |
No tier drops. Probe (phone 390 DPR 3 4x CPU ?tier=2&live / desktop headed), black frames home/hr:
before phone 0/10, desktop 0/9; after phone 0/10, desktop 0/4. All on hr-dashboard at boot, before the first thumb.
Shots done from nav (phone home/hr, desktop home/hr): before 3.2/2.3/2.2/1.3 s, after 3.7/2.5/1.8/1.05 s.
Shot MB downloaded per page (same order): before 1.11/0.45/2.25/2.05 (webp), after 2.42/0.72/4.84/2.44.
Crops (1:1, rest): scratchpad `crops/{base,after}-{390,1920}-{hero,journey}.png`, side by side in `crops/cmp-*.png`.

## Not done / next
1. The boot-order fix (loadShots starts before compileAll, engine.ts ~L530) went in AFTER the measured build:
   rebuild and rerun the probe; target 0 black frames on /ral-hr/ hr-dashboard.
2. /ral-hr/ mid d60 6.3 (demo section): rerun feel twice to split noise from a real regression. Suspects, in order:
   2x MSAA on T2 (rt samples, engine.ts L81), nearest() scene traverse per shot pick, kit attach long tasks.
3. 390 journey crop: the small laptop screen at a glancing angle shows diagonal moire before AND after
   (screen shader or shot, world.ts is owned by another agent).
4. MSAA and DPR 2 cost on a real phone GPU is unmeasured (feel mid/low only throttle CPU).
5. Check world.ts `attachGLB` keeps the screen maps (other agent).

## How to run
- `bash <scratchpad>/run2.sh`: probe dist-base, build, restore ktx2 worker, probe + feel after, perf lock per run, port 4391.
- `node scripts/shots-ktx2.mjs` re-encodes only missing/stale files; prune files the manifest no longer lists.
