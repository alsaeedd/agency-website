# HANDOFF: kit A assets (scenes 0-3 + glass logo), branch v2-assets-a

## Run
- Build: `node art/3d/scenes/a/build.mjs [--only=laptop,logo] [--skip-blender] [--samples=160]` -> `public/3d/a/*.glb` + `public/3d/a/assets.json` (scene, files per tier, bytes, tris, lines, screen meshes + aspect, transform, desk layout, blueprint cells). Logs: `art/3d/out/a/logs/`.
- Verify: `node art/3d/scenes/a/measure.mjs` (headed Edge, vite :5198) -> `art/3d/out/a/shots/` (per-view JPEG, contact.jpg, measure.json). Proof: `/art/3d/scenes/a/proof.html?view=slab|tunnel|blueprint|studio|devices&tier=mobile`.
- Shared `art/3d/build.mjs`, `common.py`, `public/3d/manifest.json` untouched. Kit helpers: `art/3d/scenes/a/ralkit.py`.

## Assets (desktop / mobile KB, tris)
| asset | scene | KB | tris | notes |
|---|---|---|---|---|
| slab | 0 | 127 / 54 | 1152 | fake deep glass, mint caret, Slab_Text (aspect 14), floor with baked glow pool |
| tunnel | 1 | 9 / 9 | 276 | ring + node kit for InstancedMesh, 256x16 UASTC gradient |
| blueprint | 2 | 38 / 22 | 18 | 6 UI wireframe cells (offsets in assets.json) |
| laptop | 2-3 | 597 / 277 | 9468 + 5961 lines | space-black anodized, Laptop_Wire/LidWire LINES for the scan wipe |
| monitor | 3 | 118 / 48 | 1582 | Monitor_Screen 1.6, tall shots scroll |
| desk | 3 | 344 / 126 | 3280 | baked with monitors/laptop/phone in place (layout in assets.json) |
| phone | 3 | 156 / 66 | 2260 | Phone_Screen 390:844 |
| logo | 7 | 628 / 140 | 10616 | deep dark glass fix; outside the 0-3 budget |
Scenes 0-3 total: **1.42 MB desktop / 2.5, 0.62 MB mobile / 1.0**. All views 144 fps (refresh cap) in headed Edge, studio also 144 at 4x CPU throttle.

## Rubric (pass 2, 9 checks per asset, type hierarchy N/A)
| asset | score | open item |
|---|---|---|
| slab | 8/9 | palette: surface 34% vs 20 (haze + floor band too wide) |
| tunnel | 8/9 | palette: void 92% (pass 1 blew out 87% white: meshopt node scale, fixed in proof) |
| blueprint | 9/9 desktop | mobile 256 atlas blurs lines into fills: ship 512 on mobile too |
| laptop | 9/9 | pass 1 had no wire LINES (exporter flag is `use_mesh_edges` in Blender 5.3), fixed |
| monitor + desk | 8/9 | palette: surface 34% in studio view (fog + haze), cream site removed from nearest screen |
| phone | 9/9 | white mobile shot swapped for a dark one |
| logo | 8/9 | reads dark glass, but small-size rim is dim: raise bevel band stop (0.6) or rim light |
Pass count: 4/7 full pass, 3/7 at 8/9 (all palette/brightness, no blank screens, no blown whites).

## Next
1. Blueprint mobile texture 512 (`blueprint.py` tiers), rebuild `--only=blueprint`.
2. Slab + studio palette: narrower floor glow, lower haze opacity; re-measure, target surface <= 30%.
3. Logo rim brighter, consider ETC1S desktop (UASTC 1024 = 628 KB).
4. Mobile proof framing: `place()` pull-back is too far on portrait (subjects small); runtime cameras will differ anyway.
5. Integrator: wire `public/3d/a/assets.json` into the shared manifest/loader; tunnel + any instancing must apply node.matrixWorld to geometry.
