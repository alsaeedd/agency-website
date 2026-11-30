"""Scene 0 prompt slab: frosted violet glass bar with bright bevels, mint caret (Slab_Caret, blink at runtime),
Slab_Text plane for the typed prompt (UV 0..1, aspect 14), Slab_Floor with a baked purple glow pool + contact
shadow that fades to #0c0715 at its rim."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
W, D, H, Z0 = 3.6, 0.7, 0.5, 0.16
glass = fake_glass("SlabGlass", body=(0.03, 0.012, 0.07), axis="max",
                   stops=[(0.55, (1.1, 0.95, 1.25)), (0.78, scale3(LAV, 0.9)), (0.93, (0.06, 0.022, 0.13)), (1.0, (0.03, 0.012, 0.07))],
                   env=0.3, streak=0.18, grad=0.22, frost=0.05)
slab = rounded_box("Slab", W, D, H, 0.22, 0.14, loc=(0, 0, Z0 + H / 2), seg_c=10, seg_e=5, mat=glass)
smooth(slab, 50)
caret = rounded_box("Slab_Caret", 0.026, 0.012, 0.19, 0.005, 0.004, loc=(-1.32, -D / 2 - 0.006, Z0 + H / 2), seg_c=2, seg_e=1,
                    mat=principled("Caret", MINT, rough=0.3, emit=MINT, emit_strength=4.0))
bm = bmesh.new()
vs = [bm.verts.new((x, y, 0)) for x, y in ((-5, -3), (5, -3), (5, 3), (-5, 3))]
f = bm.faces.new(vs)
uvl = bm.loops.layers.uv.new("UVMap")
for lp in f.loops:
    lp[uvl].uv = ((lp.vert.co.x + 5) / 10, (lp.vert.co.y + 3) / 6)
floor = bm_to_obj("Slab_Floor", bm, anodized("Floor", (0.01, 0.008, 0.014), rough=(0.25, 0.45), metallic=0.0, coat=0.5, fine=60.0, tint=0.1, bump=0.0))
ral_rig(1.3, center=(0, 0, 0.4))
area("Bounce", (0, 0, Z0 * 0.45), (0, 0, -1), 90, 3.2, RIM_PURPLE, 0.5)
area("BounceWide", (0.3, 0, Z0 * 0.5), (0.3, 0, -1), 30, 3.6, (0.52, 0.4, 0.86), 1.5)


def vignette(s):
    h, w = s.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx + 0.5) / w * 2 - 1) ** 2 + ((yy + 0.5) / h * 2 - 1) ** 2)
    k = np.clip((0.8 - r) / 0.5, 0, 1)
    k = k * k * (3 - 2 * k)
    return VOID_SRGB + (s - VOID_SRGB) * k[..., None]


unwrap([slab], margin=0.004, angle=50)
img_s, ref = tonemap(bake_lin([slab], "slab", 1024), "slab")
img_f, _ = tonemap(bake_lin([floor], "slabfloor", 1024), "slabfloor", ref=ref, post=vignette)  # before the slab loses its emission
apply_baked([slab], img_s, "slab")
apply_baked([floor], img_f, "slabfloor")
txt = rounded_rect_plane("Slab_Text", 2.8, 0.2, 0.01, 0, segs=1, mat=principled("SlabText", (0.02, 0.01, 0.04)))
transform_mesh(txt, Matrix.Translation((0.11, -D / 2 - 0.004, Z0 + H / 2)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
export_tiers_a([slab, caret, txt, floor], "slab", [(bpy.data.materials["Baked_slab"], img_s, {"desktop": 1024, "mobile": 512}),
                                                  (bpy.data.materials["Baked_slabfloor"], img_f, {"desktop": 512, "mobile": 256})])
