# HANDOFF-mobile: real 3D journey on phones (checkpoint 2, 2026-12-01)
Branch `worktree-agent-a6665d2721927a3eb`. Round 1 (c069060): phone tiering, iPhones + mid Androids on T2 3D, low phones on tall stills.
Round 2: portrait framing, stills re-render, live hand-off test, perf.

## Code this round
- NEW src/three/portrait.ts: `portraitFrame()` = the old engine.ts portrait block (same math) + per-chapter phone extras `PF`,
  only for aspect <= 0.62 (full at <= 0.52), so desktop and tablets are untouched. `?jdebug` exposes `window.__pf` for live tuning.
- engine.ts (for the /ral-hr/ `mod` merge): +1 import, the 9-line portrait block in `place()` became `fov = portraitFrame(p, P, L, fov, camera.aspect);`.
- PF: web back 0.4, auto back 0.35, hr back -0.25 fov 0.2, launch back -0.35 fov -0.15 tilt 4.5.
- Tall stills re-rendered at 1080x2340 (exact 390x844 / 360x780 aspect, was 2560). mobile-shots.mjs updated.
- Tools: scripts/perf/frame-tune.mjs (variants JSON -> sheet, BYLANG=1 for lang rows), scripts/perf/fade-test.mjs.

## Framing (390x844 + 360x780, EN + AR, T2 3D dpr 1.5, 0 console errors)
| chapter | before | now |
|---|---|---|
| web | outer monitors clipped both edges | fixed: all 3 monitors in frame |
| auto | nodes clipped at edges | fixed: every node in frame, EN + AR |
| hr | AR diagonal beam bottom-right | fixed: it was the moving mail ribbon; the portrait step-back put the camera on its path. Nearer camera, 0 of 6 AR shots show it |
| launch | skyline cut at top, near empty | partly: whole skyline band mid-frame, but the sky above is sparse. Scene is dim boxes; needs content, not framing |
| hero, idea, scope, apps, end | ok | unchanged |

## Live 3D -> stills hand-off (fade-test.mjs, mid 390x844@3, real scroll, dispatch ral:tier 1)
- EN web, AR auto, EN hr: scrollY, page height and stage top identical in every frame (no jump), no blank frame, ends in stills.
- Issue: the still sits ~10% lower and ~1.2x larger than the live frame, so the cross-fade visibly shifts the subject. Suspect
  `still()` in engine.ts (~line 427) calls updateProjectionMatrix and drops the copy lens shift, or the scroll p is off-rest. Fix next.

## Perf (feel.mjs, preview :4820; RAM 4.4-5.7 GB free for 20+ min with other agents, so run anyway, one browser)
| run | drop% | d60% | worst ms | CLS | tier |
|---|---|---|---|---|---|
| mid EN | 12.6 | 3.0 | 118 | 0.000 | 2 -> 1 stall at 19 s (hands off to stills) |
| mid AR | 16.5 | 2.5 | 111 | 0.000 | 2 -> 1 stall at 17 s |
| low EN / AR | 19.3 / 26 | 2.4 / 2.6 | 167 / 201 | 0.042 / 0.037 | 1 stills |
| desktop EN | 2.6 | 1.9 | 104 | 0.000 | 3 -> 2 stall at 64 s |
d60 and CLS meet targets; long frames (90-118 ms in journey) do not. Desktop camera path is identical (portrait = 0): its stall is
likely machine load, recheck on an idle machine against PERF-FINAL.md. Traces: %TEMP%\feel-1796101616894 (mobile), feel-1796101734849.

## Next (in order)
1. Mid phone stalls to stills: find the 90-118 ms journey frames in the traces; try coarse T2 DPR 1.5 -> 1.25 and lighter post on coarse; rerun on an idle machine.
2. Fix the still vs live composition mismatch, `node scripts/perf/mobile-shots.mjs stills <base> <out>`, rerun fade-test.mjs.
3. Launch chapter content for portrait (design change: owner sign-off). 4. iPhone WebKit pass (`mobile-shots.mjs webkit`).
