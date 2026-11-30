# Handoff: v2 assets B (scenes 4-7), branch `v2-assets-b`

## What exists
- bpy scripts in `art/3d/scenes/b/`: `b_common.py` (ART-DIRECTION rig, bake-safe edge light from the Bevel node, noise grain), `phones.py`, `graph.py`, `ralhr.py`, `system.py`.
- Runner `node art/3d/scenes/b/build.mjs [--only=x] [--skip-blender]` writes `public/3d/b/<name>.glb` + `<name>-mobile.glb` (ETC1S + meshopt, unlit) and `public/3d/b/assets.json` (files, bytes, tris, screen meshes + shots + tints, suggested transforms, cameras, scene 7 island positions).
- Proof `art/3d/scenes/b/proof.html?scene=4..7&tier=desktop|mobile&t=0..1` with real shots on the screens; `measure.mjs` runs headed Edge (port 5207) and writes JPEGs, montages and pixel stats to `art/3d/out/b-proof/`.

## Budget (second pass)
| Scene | Desktop | Mobile | Tris |
|---|---|---|---|
| 4 phones | 127 KB | 69 KB | 3.6k (one phone, instanced x5) |
| 5 graph | 191 KB | 97 KB | 1.7k (node, 4 glyphs, tube, core) |
| 6 ralhr | 421 KB | 152 KB | 3.5k (desk+monitor, card) |
| 7 system | 761 KB | 466 KB | 20.9k |
| Total | 1.54 MB / 2.5 | 0.80 MB / 1.0 | fps 140-145 in Edge (vsync cap), mobile at 4x CPU throttle |

## Rubric (second pass, desktop montage reviewed; mobile judged on pixel stats only)
| # | 4 phones | 5 graph | 6 ralhr | 7 system |
|---|---|---|---|---|
| 1 blank screens | PASS | PASS | PASS | PASS |
| 2 depth layers | PASS | PASS | PASS | PASS |
| 3 lighting (hi/mid) | PASS 11x | PASS 8x | PASS 10x | PASS 5-7x |
| 4 glow/white | PASS 0.9/0.4% | PASS | PASS | PASS |
| 5 palette | BORDER void 60 | BORDER void 45 | BORDER accent 14 | FAIL void 22-26 |
| 6 type | PASS | PASS | PASS (cards clear copy) | FAIL in proof framing (copy over terrain) |
| 7 real content | PASS | PASS (custom glyphs) | PASS | PASS |
| 8 no placeholder | PASS | WEAK glyphs small | PASS | PASS |
| 9 materials | PASS | PASS | PASS | PASS |
| 10 vs igloo | likely PASS | WEAK, busy tubes | PASS | OK, reads as a night-city diorama, not a chip |
Note: "void" counts luma < 0.07, and the proof's CSS violet backdrop counts as mids, so 4-6 sit lower than the asset alone would.

## Next (third pass)
1. Scene 7: darken the terrain (ground colour or bake gain 0.85 to ~0.6) or add a runtime vignette; frame the camera so the copy sits over the dark rim.
2. Scene 5: thinner tubes (r 0.05 to 0.03), darker glass, DOF/blur on the nearest node, bigger glyph strokes.
3. Scene 6: optional second card arc (2x12); consider a darker payslip tint.
4. RAL HR UI is a light theme: the runtime multiplies hr-* shots by HR_TINT (0.5, 0.46, 0.6). Recapture in dark mode if the app has one (there is a theme toggle).
5. Not done: no review at a 100% crop, no feel.mjs run (proof only), and these assets are not yet wired into the shared engine.
