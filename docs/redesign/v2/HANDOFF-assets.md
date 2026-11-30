# HANDOFF: v2 assets, combined A + B polish (branch `v2-assets` = v2-assets-a + v2-assets-b)

## Run
- `npm run build:3d` now runs `art/3d/build-all.mjs`: shared (46 s) + kit A (82 s) + kit B (105 s), then merges both kit `assets.json` into `public/3d/manifest.json` as `a/<name>` / `b/<name>` (existing `logo`, `laptop`, `phone` kept). Flags: `--skip-blender`, `--kit=a|b|shared`, `--only=` (per kit), `--manifest-only`. Full run proven, exit 0.
- Worktrees need `node_modules` (junction to the main checkout) or the shared step fails copying `basis_transcoder.js`.
- File names, mesh names, screen meshes and `assets.json` keys unchanged. Shared root GLBs reverted to HEAD (rebake noise only).

## Changes
- A: slab floor glow pool narrower + less saturated; tunnel rings 0.006 to 0.016 thick, brighter, lavender-biased; desk purple back/rim spill cut ~40%; logo bevel band brighter (stop 0.64), mid-purple stops darker; blueprint mobile 256 to 512.
- B: scene 7 ground albedo /3, bake gain 0.85 to 0.62; scene 5 tube r 0.05 to 0.03 (core 0.009), darker glass, glyphs S 0.13 to 0.17, strokes 0.026 to 0.036; scene 6 bake gain 1.2 to 1.05.

## Scores (rubric, before -> after, headed Edge proof)
| asset | before | after | evidence / open |
|---|---|---|---|
| slab | 8/9 | 9/9 | void 69 / surface 29 (was 34) |
| tunnel | 8/9 | 9/9 | void 92 -> 81 desktop (1 pt over band), 68.5 mobile |
| blueprint | 9/9 d, mobile blur | 8/9 mobile | 512 shipped (39 KB); at phone size cells still read as soft fills: needs thicker strokes or geometry lines |
| laptop / phone | 9/9 | 9/9 | proof phone shot in devices view is a white UI: pick a dark shot |
| monitor + desk | 8/9 | 8/9 border | studio surface 34 -> 30.7 (target <= 30); nearest monitor proof shot is cream |
| logo | 8/9 | 9/9 | rim reads at small size |
| s4 phones | 9/10 | 9/10 | void 60 (proof violet backdrop counts as mids) |
| s5 graph | 8/10 | 9/10 | thin tubes, glyph legible on near node; near tubes still large in proof camera |
| s6 ralhr | 9/10 | 8/10 | accent 14 d / 25 m comes from the light-theme HR shots x HR_TINT, not the bake |
| s7 system | 8/10 | 8/10 | void 22-26 -> 32-40; still reads as night city. Ground albedo /3 moved it 2 pts only: remaining mids are proof backdrop + fog |

## Sizes and fps
- Desktop: A 2.07 MB + B 1.53 MB = **3.60 MB / 5**. Mobile: A 0.78 + B 0.80 = **1.57 MB / 2**.
- fps 142-146 (vsync cap) on every view x tier; studio 144 at 4x CPU throttle. Shots: `art/3d/out/a/shots/contact.jpg`, `art/3d/out/b-proof/montage-*.jpg` (gitignored).

## Left
1. s7: runtime vignette/darker fog in the engine (proof backdrop dominates the meter); frame copy over the dark rim.
2. s6: dark-mode RAL HR recapture or darker HR_TINT at runtime.
3. Blueprint mobile: stroke width x2 in `blueprint.py` for the mobile tier, or ship Line geometry.
4. Proof shots: swap cream monitor and white phone shots for dark ones (content choice, `public/shots`).
5. No feel.mjs run (engine wiring is on `v2-engine`); no 100% crop review.
