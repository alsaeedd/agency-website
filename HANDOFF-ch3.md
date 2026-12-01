# HANDOFF: home journey chapter 03 (round 2 checkpoint)

Branch `fix/ch3-mobile`, worktree agent-a7830d2c3979f701c. Not pushed. Round 1 ea17e3b, round 2 = the commit adding this file.

## Round 3 DONE: ch03 devices no longer intersect
- Cause: side monitors at x +-2.575 (rotY +-0.5) while each monitor box is 2.7 wide x 0.855 deep: left/centre and centre/right boxes overlapped (stands, feet, bezels).
- Fix (world.ts MON3): side monitors at x +-2.806, z -66.914, still 0.5 rad. Each turns about its inner front corner, level with the centre front face and 0.12 out from its edge. Side camera rests (path keys at WEB_RESTS 0/2) moved by the same delta so they frame their monitor as before. Laptop and phone unchanged (already clear).
- Guard: s3Check() builds one OBB per device (fixes three's OBB.applyMatrix4 centre bug) and returns pair gaps; DEV warns on any intersecting pair after each kit attach; ?jdebug exposes window.__s3(). OBB is a lazy chunk, never loaded in prod without ?jdebug.
- Gaps now (world units): monL/monC 0.102, monC/monR 0.102, monL/laptop 0.397, monC/laptop 0.526, others > 1. Procedural stand-ins: 0.12. Before: monL/monC and monC/monR 0.
- Phone reframe (portrait.ts PF.web): back 0.08 -> 0.15, dx 0.4: the wider set sits centred at 0.432 with a margin each side (~85% width, EN = AR). Desktop unchanged.
- Perf (feel.mjs mid+desktop wheel, perf lock, base / after / base again): mid d60 4.5 / 3.3 / 4.3, mid drop 29.6 / 25.8 / 28.6, desktop drop 3.5 / 3.4 / 3.2. Busy machine, no regression; framing kept.
- Sheets: scratchpad ch03-after-sheet.jpg (phone EN, AR, desktop), s3/{before,after}-{390-en,390-ar,1440-en}.jpg; probe scripts scratchpad probe-s3.mjs, probe-gaps.mjs.
- Note: side-rest transit frames (0.382..0.412, 0.462..0.482) crop the far monitors on phones by design (camera close on one screen), same as base.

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
