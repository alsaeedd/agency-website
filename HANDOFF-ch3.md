# HANDOFF: home journey chapter 03 (mobile "buggy screens", "blurry background")

Branch `fix/ch3-mobile` (off redesign-2027 15f1bfe), worktree agent-a7830d2c3979f701c. Not pushed.

## What "section 3" is
Chapter 03 WEBSITES (overlay key `web`, p 0.372..0.492, rests 0.392/0.432/0.472): the studio desk with
3 monitors (full-page site shots that scroll), laptop and phone (`S3 WEBSITES` in src/three/world.ts).

## Done (commit ea17e3b)
| Bug | Root cause | Fix |
|---|---|---|
| Screens look black while scrolling, then pop in | before a shot is set the screen drew a near-black skeleton (linear 0.012), then a hard uHas 0 to 1 swap | SCREEN_FS: lit violet-glass skeleton, shot mixed in by uHas; setShot starts a 0.4 s fade ramped in update() |
| Screens flicker against bezels/bodies on phone GPUs | screen planes sit 2 mm off the bezel/body | polygonOffset (factor -1, units -4) on every screen material (kit GLB screens share it) |
| Client chips garble mid-scroll ("Pal... kgadvisors") | chip n faded in while chip n-1 was still fully on, same spot | Journey.tsx: outgoing chip fades out before the next fades in |
| Background soft on phones | canvas renders at dpr 1.5 on a DPR 3 phone (tier 2), upscaled 2x | engine agent's (DPR); not touched |

Checked: nothing in world.ts disposes or recreates screen meshes mid-scroll; kit swaps (hideKids) reuse the same screen
material and the engine attaches kits only on settled frames. Black frames come from the engine holding uploads while
frames are slow (engine.ts L441 `iv < base * 1.5`), engine agent's area.

## Measurements (scratchpad ch3.mjs, headed Edge, 390x844 DPR 3, ?jdebug&tier=2&live)
- unfilled-screen frames in ch03 sweep: before 0/40 (warm), 0/40 (cold: 4G + 4x CPU); after 0/40 both.
  Desktop GPU never starves uploads, so the owner's black state does not reproduce locally; after the fix an unfilled
  screen is violet glass, never black.
- feel mid d60: before 3.9%, after 3.1% (tier 2>2, no drop; the baseline was already over 3%). EN, AR and desktop 1440 sweeps: 0 errors.
- Debug hook added: `window.__scr` (screens, jdebug only) for counting.

## Next (coordinator round 2, not started)
1. world.ts canvasTex (L104) + 2048x256 message texture (~L443) + label textures: size for DPR 2-3, generateMipmaps,
   LinearMipmapLinear, anisotropy = renderer max (world has no renderer: pass maxAniso into createWorld or set in engine).
2. Fog FogExp2 0.034 (#120a21, L229) and glow sprites (sprite(), ~L242): keep mood, make distant edges crisp.
3. Screen shot textures: anisotropy + mipmaps. Textures are built in engine.ts upload path (other agent); setting
   anisotropy after upload needs needsUpdate (re-upload), so set it before initTexture in engine.ts.
4. 1:1 crops of letters/outlines at 390x844 DPR 3 and 1440 DPR 1, before/after. Keep phone d60 under 3%.
Gotchas: node_modules is a junction to the main repo; after build `git checkout -- public/3d/basis/ktx2-worker.js`;
preview runs on :4791 (this agent's); perf lock at repo root .perf-lock.
