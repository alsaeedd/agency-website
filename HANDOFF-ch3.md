# HANDOFF: home journey chapter 03 (round 2 checkpoint)

Branch `fix/ch3-mobile`, worktree agent-a7830d2c3979f701c. Not pushed. Round 1 ea17e3b, round 2 = the commit adding this file.

## TOP PRIORITY (coordinator, NOT started): the devices intersect in ch03
Owner: "THE PCS ARE INSIDE EACH OTHER". The 3 monitors, laptop and phone visibly intersect on his phone; round 1 after-sheet frames 13-15 show the left monitor cutting into the middle one as the camera orbits.
- Fix the desk layout in src/three/world.ts (`S3 WEBSITES`): space and angle every device so no two meshes overlap from any camera angle on the ch03 path (p 0.372..0.492), phone portrait and desktop, EN and AR. Reframe with the camera (portrait.ts PF.web), never by pushing meshes together.
- Add a frame-by-frame check through all of ch03 at 390x844 and 1440 and look at it. `.probe-world.mjs` (untracked, worktree root) has goto, lit-extent and crop helpers to extend. Hard proof: a jdebug hook exposing the S3 device meshes, then a Box3 overlap test per pair.
- In the round 2 after crop at p 0.432 the left/middle and middle/right monitor bezels already touch edge to edge.

## Done in round 2
| Item | Change |
|---|---|
| canvasTex | k param draws at k x size; generateMipmaps, LinearMipmapLinear, anisotropy 8 (tier 1: max(2, ctx.aniso)); three clamps to the GPU max |
| letters | crispText(): alphabetic baseline on a whole device pixel; prompt text shader LOD bias -0.5; RAL word x3 desktop / x2 phone, send arrow and icon atlas x2 (prompt texture stays 2048x256, already covers DPR 3) |
| fog, home | FogExp2 now starts 4 units out (fog_fragment EXP2 branch patched in buildWorld); density / (1 + 0.25 x portrait) on phones |
| fog, RAL HR | Fog 7..30 -> 10..30 |
| phone framing | PF web back 0.4 -> 0.08, scope and apps back -0.2. Lit width at 390x844 (EN = AR): web 0.432 66 -> 85%, 0.472 88 -> 95%, scope 64 -> 76%, apps 66 -> 81%; copy stays clear |
| glow sprites | not changed |

## Numbers (feel.mjs, mid + desktop, wheel; before = 29e71fa, same machine, perf lock held)
| page | mid d60% | mid drop% | desktop drop% |
|---|---|---|---|
| home | 2.4 -> 3.9 | 14.4 -> 22.6 | 3.3 -> 3.0 |
| ral-hr | 2.6 -> 3.4 | 8.8 -> 16.1 | 3.2 -> 3.1 |
RAL HR only changed a fog constant (zero cost) yet regressed as much as home, so the machine was likely busier. Rerun both
builds back to back before blaming the change; if home mid stays over 3%, suspects: larger screens on phones (more fill), x2 icon atlas.

Files: crops C:\Users\Suhaib\AppData\Local\Temp\claude\c8d034b527f266b3\611b3ed3-b4e6-466d-b419-67c552b4efbd\scratchpad\crops-world\{before,after}-{390,1440}-{0.03,0.16,0.432,0.88}.png;
frames C:\Users\Suhaib\AppData\Local\Temp\claude\c8d034b527f266b3\611b3ed3-b4e6-466d-b419-67c552b4efbd\scratchpad\frames-w\; feel logs C:\Users\Suhaib\AppData\Local\Temp\claude\c8d034b527f266b3\611b3ed3-b4e6-466d-b419-67c552b4efbd\scratchpad\w-feel-{before,after}.log.
Screen-shot text at 390 stays soft: render DPR 1.5 on DPR 3 and the shot textures are the engine agent's (engine.ts).
Gotchas: after build `git checkout -- public/3d/basis/ktx2-worker.js`; perf lock at repo root .perf-lock; world files are CRLF.
