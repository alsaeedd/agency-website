"""Phone standing upright, screen facing -Y (glTF +Z). Separate Phone_Screen (UV 0..1, about 9:19.5)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F401,F403

A = args()
SIZE = int(A.get("size", 2048))
reset()
setup_cycles(int(A.get("samples", 256)))
frame = principled("Frame", (0.32, 0.22, 0.48), metallic=0.95, rough=0.28)
front = principled("FrontGlass", (0.003, 0.003, 0.004), rough=0.08, coat=1.0)
back = principled("BackGlass", (0.12, 0.07, 0.2), metallic=0.2, rough=0.45, coat=0.6)
lens = principled("Lens", (0.004, 0.004, 0.008), rough=0.05, coat=1.0)
ring = principled("Ring", (0.5, 0.42, 0.62), metallic=1.0, rough=0.2)
scr = principled("Screen", (0.01, 0.008, 0.016), rough=0.2)

PW, PH, PT = 0.74, 1.52, 0.078
body = rounded_box("Phone", PW, PH, PT, 0.115, 0.02, seg_c=10, seg_e=3, mat=frame, profile=0.55)
body.data.materials.append(front)
body.data.materials.append(back)
assign_by_normal(body, lambda n: 1 if n.z > 0.97 else (2 if n.z < -0.97 else None))
parts = [body, rounded_box("island", 0.2, 0.058, 0.002, 0.029, 0, loc=(0, PH / 2 - 0.07, PT / 2 + 0.0012),
                           seg_c=6, mat=lens, drop_bottom=True)]
bx, by = -PW / 2 + 0.19, PH / 2 - 0.19
parts.append(rounded_box("bump", 0.31, 0.31, 0.016, 0.075, 0.006, loc=(bx, by, -PT / 2 - 0.006), seg_c=8, seg_e=2, mat=back))
for dx, dy in ((-0.068, 0.068), (-0.068, -0.068), (0.07, 0)):
    parts.append(cylinder("ring", 0.06, 0.016, (bx + dx, by + dy, -PT / 2 - 0.016), segs=28, mat=ring))
    parts.append(cylinder("lens", 0.046, 0.016, (bx + dx, by + dy, -PT / 2 - 0.0185), segs=28, mat=lens))
for yy, ln, side in ((0.36, 0.09, -1), (0.2, 0.15, -1), (0.03, 0.15, -1), (0.22, 0.24, 1)):
    parts.append(rounded_box("btn", 0.012, ln, 0.026, 0.005, 0.003, loc=(side * (PW / 2 + 0.004), yy, 0),
                             seg_c=2, seg_e=1, mat=frame))
body = join(parts, "Phone")
screen = rounded_rect_plane("Phone_Screen", PW - 0.05, PH - 0.05, 0.088, PT / 2 + 0.0004, segs=8, mat=scr)
up = Matrix.Rotation(math.pi / 2, 4, "X")  # stand upright, screen faces -Y
for o in (body, screen):
    transform_mesh(o, up)
screen.parent = body
smooth(body)

studio()
unwrap([body])
img = bake([body], "phone", SIZE)
apply_baked([body], img, "phone")
export_tiers([body, screen], "phone", img, [int(s) for s in A.get("sizes", str(SIZE)).split(",")])
