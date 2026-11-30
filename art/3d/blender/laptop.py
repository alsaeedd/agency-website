"""Laptop: base + hinged lid (origin on the hinge) + separate Laptop_Screen (UV 0..1, 16:10).
Runtime: lid.rotation.x = 0 closed, about -112deg open (as exported). Screen texture: flipY=false."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F401,F403

A = args()
SIZE = int(A.get("size", 2048))
reset()
setup_cycles(int(A.get("samples", 256)))
alu = principled("Alu", (0.05, 0.042, 0.068), metallic=0.85, rough=0.36)
keyc = principled("Keys", (0.014, 0.012, 0.019), rough=0.5)
deck = principled("Deck", (0.008, 0.007, 0.011), rough=0.7)
pad = principled("Pad", (0.07, 0.058, 0.092), metallic=0.8, rough=0.22)
bez = principled("Bezel", (0.003, 0.003, 0.004), rough=0.12, coat=1.0)
glow = principled("LogoGlow", (0.5, 0.35, 0.9), rough=0.1, emit=(0.66, 0.55, 0.98), emit_strength=6.0)
scr = principled("Screen", (0.01, 0.008, 0.016), rough=0.2)

W, D, H = 3.0, 2.1, 0.07
parts = [rounded_box("Laptop_Base", W, D, H, 0.13, 0.03, loc=(0, 0, H / 2), mat=alu)]
parts.append(rounded_box("deck", 2.62, 1.0, 0.002, 0.05, 0, loc=(0, 0.43, H + 0.001), seg_c=4, mat=deck, drop_bottom=True))
rows = [[1] * 14, [1] * 13 + [1.5], [1.5] + [1] * 12 + [1], [1.75] + [1] * 11 + [1.75],
        [2.25] + [1] * 10 + [2.25], [1, 1, 1, 1.25, 5.0, 1.25, 1, 1, 1, 1]]
KW, gap = 2.52, 0.024
u = KW / 14.5
y = 0.92
for ri, row in enumerate(rows):
    h = u * (0.55 if ri == 0 else 1.0)
    sx = KW / sum(row)
    x = -KW / 2
    for w in row:
        ww = w * sx
        parts.append(rounded_box("key", ww - gap, h - gap, 0.016, 0.02, 0.004, loc=(x + ww / 2, y - h / 2, H + 0.008),
                                 seg_c=2, seg_e=1, mat=keyc, drop_bottom=True))
        x += ww
    y -= h
parts.append(rounded_box("pad", 1.3, 0.8, 0.002, 0.06, 0, loc=(0, -0.54, H + 0.001), seg_c=6, mat=pad, drop_bottom=True))
parts.append(cylinder("hinge", 0.05, 2.3, (0, 1.0, H + 0.02), segs=16, mat=deck, axis="X"))
base = join(parts, "Laptop_Base")

LT, LL = 0.045, 2.06
lid = rounded_box("Laptop_Lid", W, LL, LT, 0.13, 0.02, loc=(0, -LL / 2, LT / 2), mat=alu)
lid.data.materials.append(bez)
assign_by_normal(lid, lambda n: 1 if n.z < -0.95 else None)
logo = logo_object("lidlogo", 0.62, 0.0006, 0.0, res_u=2)
# lid back faces +Z in lid space; flip the logo so it reads correctly from behind once the lid is open
transform_mesh(logo, Matrix.Translation((0, -LL * 0.52, LT + 0.0007)) @ Matrix.Rotation(math.pi, 4, "X"))
logo.data.materials.append(glow)
lid = join([lid, logo], "Laptop_Lid")
lid.location = (0, D / 2 - 0.02, H + 0.004)
lid.rotation_euler.x = -math.radians(112)

# Screen on the lid's underside (normal -Z in lid space). UV: u left->right, v hinge(0)->top edge(1).
screen = rounded_rect_plane("Laptop_Screen", 2.80, 1.75, 0.035, -0.0008, normal_up=True, mat=scr)  # the X mirror below flips it to face -Z
transform_mesh(screen, Matrix.Translation((0, -0.18 - 1.75 / 2, 0)) @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Scale(-1, 4, (1, 0, 0)))
screen.parent = lid
lid.parent = base
for o in (base, lid):
    smooth(o)

studio()
unwrap([base, lid])
img = bake([base, lid], "laptop", SIZE)
apply_baked([base, lid], img, "laptop")
export_tiers([base, lid, screen], "laptop", img, [int(s) for s in A.get("sizes", str(SIZE)).split(",")])
