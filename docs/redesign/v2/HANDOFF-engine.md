# HANDOFF: v2 3D journey engine (branch `v2-engine`, round 3 checkpoint)

## State
- Engine: `src/three/{bus,world,engine}.ts` (8 procedural islands, rail camera, comp pass T2+, real shots, GLBs T2+). Journey UI: `src/components/Journey/*`. Stills: `public/journey/*.webp`.
- Debug: `?jdebug` gives `window.__journey {goto, still, ready, stats}`; `?tier=0..3` forces a tier. Scratch sweep used this round: journey-only touch sweep with rAF intervals + LoAF mapped to progress (rebuild from feel.mjs helpers; it does NOT apply feel's GPU/memory probe, so add that to get a real T1).

## Round 3 (this checkpoint)
- Freeze root cause: three keys programs on output colour space (render target = linear, canvas = sRGB). compileAll compiled for the canvas while T2+ renders into the comp RT, so every hidden island recompiled synchronously on first appearance. compileAll now targets the real RT; recompiles after a tier drop.
- Warm-up: before reveal, one island per rAF is drawn with every child forced visible + unculled (geometry/texture upload). After GLBs load or a tier drop, the same warm runs one island per still frame.
- Phones: DPR cap T2 coarse 1.0 (was 1.25), T1 coarse 0.85; no MSAA on coarse; settled frames render every 3rd frame on phones, every 4th on T1 (desktop stays every 2nd). Matrix updates only for visible top-level groups. S4 dot buffer upload only while S4 is visible.

## Numbers (vite preview, after round 3)
| Run | Result |
|---|---|
| feel mid (4x, T2) | 12.1% overall (was 14.6); journey under 8.6% (not in worst 4); worst = work 40.6%, clients 23.3% (home agent) |
| feel low (6x, T1) | 22.7% overall (was 35.3); journey 31.4%; work 59.3% |
| journey-only sweep, mid 4x, T2 | run 1: 3.5% drop, run 2: 0.5%, then 0.6%; all frames over 50 ms sit at p = 0.000 (boot uploads at the hero, none mid-journey) |
| journey-only sweep, 6x CPU, T2 | 0.5% / 0.2%, max 35 ms, 0 frames over 50 ms |
| feel desktop wheel | journey 3.2% (round 2: 0.3%); work 19%, services 17.1%. Recheck on a quiet machine (other agents were running) |
- Build passes, tsc clean, 0 console errors in sweeps.

## Remaining (in order)
1. Desktop journey 3.2%: rerun feel desktop alone; if real, suspect the post-GLB warm queue (one heavy unculled island per still frame) or syncMatrices; target < 1%.
2. Boot stalls at p = 0 (frames 63 to 146 ms while still at the hero): shot `initTexture` + GLB warm on SwiftShader. Split big textures or delay GLB warm until first scroll pause; recheck "no frame > 50 ms".
3. T1: run feel low (journey 31.4%). If still > 8%, add a stills mode inside the sticky stage (current scene's still, crossfade by progress, light translate parallax, same layout height) and switch T1 coarse to it.
4. Fallback stills: check scope/auto (24 KB, maybe too dark), `?tier=0`, WebGL off.
5. Phone portrait framing + AR (RTL) overlays at 390 and 768.
6. Rubric pass (ART-DIRECTION.md on origin/redesign-2027) for all 8 rests at 1440x900 + 390x844, second pass on failures. Not started: no scene scored yet.
7. Final: build, 0 console errors, no em dashes.

## Gotchas
- engine.ts and App.tsx use CRLF: scripted edits must normalise line endings.
- Worktree `node_modules`: junction to a worktree that has `@types/three` (main checkout lacks it; tsc fails there).
- three ShaderChunks have no trailing newline; keep MV/OUT strings ending in newlines. `compileAsync` hides GLSL errors: use the hook in journey-shots.mjs.
- Other worktrees hold local `v2-engine`; push with `git push origin HEAD:v2-engine`, use a free preview port (this round 4483).
