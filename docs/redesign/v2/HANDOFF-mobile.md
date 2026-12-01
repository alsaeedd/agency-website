# HANDOFF-mobile: real 3D journey on phones (checkpoint 1, 2026-12-01)

Branch `worktree-agent-a6665d2721927a3eb` (from redesign-2027 a886e74). Owner: "no cool animations on mobile, initial images look bad".
Root cause: WebKit reports 4 cores (clamps to 4 or 8) and no deviceMemory on every iPhone, so `cores <= 4` put all iPhones
on T1 = stills, and the stills were 1280x720 landscape renders cover-cropped into a 9:19.5 portrait stage.
T2 Android phones did get 3D, but at DPR cap 1.0 (blurry on DPR 3).

## Tier per phone class (src/lib/deviceProfile.ts `phoneTier()`, phone = iOS UA, or coarse + Android/Mobi/<1024 px)
| phone | signals | before | now |
|---|---|---|---|
| iPhone 12-16, Safari/CriOS, iOS 17+ | hc 4, no dm, "Apple GPU", DPR 3 | T1 stills | T2 3D |
| iPhone XR/11/SE 2-3, iOS 17+ | same, DPR 2 | T1 | T2 3D |
| iPhone X / 8 Plus on iOS 16 (DPR 3) / iPhone 8 iOS 16 | | T1 | T2 / T1 |
| any iOS <= 15 | | T1 | T1 stills |
| Pixel 7, Galaxy S22 (Mali-G710 / Adreno 730 / Xclipse, dm 8, 8 cores) | | T2 at DPR 1 | T2 at DPR 1.5 |
| Galaxy A54 (Mali-G68, dm 4 for 6 GB, 8 for 8 GB) | | T1 | T2 (PHONE_GPU_OK) |
| Galaxy A1x class (Mali-G57 MC2, dm 4) = feel `low` | | T1 | T1 stills |
| <= 2 GB, <= 2 cores, save-data, no WebGL | | T0 | T0 |
Desktop (non-phone) rules unchanged except dropping the dead `iphone2x` term.

## Code (all committed)
- deviceProfile.ts: `phone` flag, `phoneTier()`, `PHONE_GPU_OK`, dprFor(T2 phone) 1.5.
- engine.ts (2 lines, for the /ral-hr/ merge): `DPR_CAP` T2 coarse 1 -> 1.5; `onTier` returns early on coarse T<=1 (no lite recompile).
- Journey.tsx: engine gets `coarse: coarse || phone`; live drop on a phone (`ral:tier` < 2) hands off to stills: stills fade
  in over the running canvas once the current scene decoded (5 s cap), then engine disposed. Before boot: straight to stills.
  `.jr--was3d` keeps the hero slot row (no layout move). JourneyStills: `settled()`, tall stills on portrait stages.
- public/journey/*-tall.webp: 1080x2560 T3 renders at 390x844, 12-62 KB each. scripts/perf/mobile-shots.mjs regenerates them.

## Verified (headless Edge GPU, mobile emulation, vite preview :4527)
- 390x844@3 and 360x780@2, EN + AR (Pixel 7 UA, Adreno 730, dm 8): T2, mode 3d, dpr 1.5, 12 calls, 0 console errors.
- low (Mali-G57, dm 4) 360x780: T1, stills (tall). WebKit iPhone UA iOS 18: boots T2; host WebKit is slow so the sampler drops
  to T1 before boot -> stills (expected path); forced `?tier=2` renders the canvas fine, 0 errors.
- `npm run build` OK. Sheets: scratchpad r1/*-sheet.jpg (not in repo); rerun `node scripts/perf/mobile-shots.mjs shots <base> <out>`.

## Next (in order)
1. Portrait framing (engine.ts `place()` portrait block): launch rest 0.88 is near-empty in portrait (skyline cut at top, 3D and
   tall still); web rest 0.43 monitors clip both edges (raise the `web` step-back); auto rest 0.665 nodes clip at edges;
   AR hr rest shows a stray diagonal beam bottom-right (check). Then `mobile-shots.mjs stills` to re-render the tall stills.
2. Perf (not run: machine busy, 5.3 GB free, 35 chrome procs; obey .perf-lock): `node scripts/perf/feel.mjs <base>/ <base>/ar/
   --profiles mid,low`, then `--profiles desktop` on home EN. Targets: mid d60 < 4 (PERF-FINAL < 8), low < 12, CLS < 0.05.
3. Optionally test the live hand-off: feel mid with 8x CPU should drop to stills without a blank frame (screenshot during).
