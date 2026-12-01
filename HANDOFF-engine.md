# HANDOFF: engine smoothness, black screens, sharpness (branch perf/engine-ktx2-shots, off 15f1bfe)

## Done (committed, typechecks, NOT yet built or measured after the change)
- `scripts/shots-ktx2.mjs`: every screenshot to UASTC KTX2 (zstd, mips baked, every level a multiple of 4) as `hi` (T3 desktop) and `lo` (phones, T1/T2) plus a ~3 KB `-thumb.jpg`; writes `ktx2` + `thumb` into `public/shots/manifest.json`. Sizes: desktop 1536/1024, mobile 768/384, full 1024/768. Totals in the encode log tail. Rerun after `scripts/shots.mjs` (it rewrites the manifest). TODO: add npm script `build:shots`.
- `src/three/engine.ts`:
  - one shared `getKtx2()` transcoder for shots and kits (disposed once both loaders settle);
  - two-stage shots per slot: thumb first (never the dark skeleton), then the sharp KTX2 (webp RGBA fallback, marked heavy);
  - `shotQ` drains in `frame()` on ANY frame (3 ms cap, heavy only alone on a calm frame), plus an idle drain while the canvas is not driven;
  - marks `ral:shots-first` and `ral:shots-done`; screen anisotropy up to 16;
  - `window.__ralProbe` (set by a perf script before load) counts drawn frames where an on-screen device shows the skeleton.
- DPR 2 for coarse T2/T3 (engine `DPR_CAP` + `deviceProfile.dprFor`). UNMEASURED: keep only if phone d60 < 3.

## Black-screen root cause
The skeleton in the world.ts screen shader (`uHas` 0) is near black (0.012 to 0.05). Shots uploaded only on on-time frames, each 2.6 to 10 MB RGBA plus a mip build, so during a phone fling the devices stayed skeleton. Thumbs + cheap KTX2 uploads fix that in engine.ts alone.

## Baseline (local vite preview of 15f1bfe + marks, feel --patterns wheel, cold: d60 % / worst frame ms)
| page | desktop | mid | low |
|---|---|---|---|
| home | 2.1 / 104 | 3.7 / 146 | 2.8 / 174 (cls 0.042) |
| /ral-hr/ | 2.5 / 153 | 3.3 / 174 (cls 0.016) | 2.8 / 160 |
Long frames sit in journey, work, payday, month and demo. The baseline build is kept in the scratchpad `dist-base`.

## Scripts (in the session scratchpad: run.sh, probe.mjs)
- `bash run.sh <label> [profiles]`: npm install if needed, build, restore the ktx2 worker, copy dist, take the perf lock, serve on port 4391, then probe + feel.
- probe.mjs FAILED: it cannot resolve `playwright` from the worktree. Resolve it the way feel.mjs does (feel.mjs L41: repo node_modules, then the PW_MODULE env). Then rerun the probe on `dist-base` too, for the before count of black frames and the time until all shots are uploaded.

## Next
1. Fix probe.mjs, then `run.sh after`. Compare d60, long frames, black frames and the shots-done time with the table above.
2. Coordinator's sharpness asks (core goal):
   - composite velocity chroma split (`off = d * uVel * 0.012`): gone on phones, far subtler on desktop;
   - render target at the sharp DPR, with dynamic resolution done through a smaller viewport of the same target and a uv scale in the composite (no reallocation);
   - MSAA on capable phones.
   Load the frontend-stack skill and check the three.js docs via context7 first. Prove it with 1:1 crops at 390x844 DPR 3 and 1920x1080 DPR 1, before and after.
3. Check that world.ts `attachGLB` keeps the screen maps (another agent owns world.ts).
4. If downloads feel slow, try `--uastc-rdo-l 4` or smaller `hi` sizes.
