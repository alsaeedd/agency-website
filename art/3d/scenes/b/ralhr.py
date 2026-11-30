"""Scene 6 asset: RAL HR. Dark stone desk + anodized monitor (screen 1440x900 = 1.6) baked together, and one
deep-glass portrait payslip card (3:4) with a lavender edge light, meant to be instanced along an arc.
The card is baked where it floats beside the monitor, then re-centred at the origin for instancing."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b_common import *  # noqa: E402,F403
import common as C  # noqa: E402

SIZE, SIZES, SAMPLES = opts()
C.reset()
C.setup_cycles(SAMPLES)

stone = premium("DeskStone", (0.028, 0.018, 0.045), metallic=0.0, rough=0.34, grain=0.16, scale=6, coat=0.5,
                edge_k=5.0, radius=0.012, bump=0.03)
alu = premium("Anodized", (0.07, 0.055, 0.10), metallic=0.9, rough=0.28, scale=50, edge_k=6.0, radius=0.008)
bez = premium("Bezel", (0.004, 0.003, 0.008), metallic=0.0, rough=0.05, coat=1.0, grain=0.02, edge_k=0, bump=0)
cg = premium("CardGlass", (0.03, 0.018, 0.06), metallic=0.1, rough=0.05, coat=1.0, grain=0.03, scale=20,
             edge_k=14.0, radius=0.006, rim_dir=(0.6, -0.6, 0.5), bump=0)
dim = C.principled("ScreenDim", (0.02, 0.015, 0.04))

MZ = 0.74  # monitor centre height above the desk top (z=0)
M = Matrix.Translation((0, 0, MZ)) @ UP
desk = C.rounded_box("Desk", 2.4, 1.1, 0.07, 0.04, 0.012, loc=(0, 0.1, -0.035), mat=stone, drop_bottom=True)
panel = C.rounded_box("Panel", 1.50, 0.96, 0.032, 0.022, 0.007, mat=alu, seg_c=8)
glass = C.rounded_rect_plane("Glass", 1.488, 0.948, 0.018, 0.0164, segs=8, mat=bez)
backb = C.rounded_box("BackBulge", 0.9, 0.55, 0.05, 0.1, 0.02, loc=(0, -0.05, -0.035), mat=alu)
for o in (panel, glass, backb):
    o.data.transform(M)
neck = C.rounded_box("Neck", 0.13, 0.04, 0.6, 0.018, 0.008, loc=(0, 0.085, 0.3), mat=alu)
foot = C.rounded_box("Foot", 0.46, 0.26, 0.016, 0.08, 0.006, loc=(0, 0.07, 0.008), mat=alu)
for o in (desk, panel, backb, neck, foot):
    C.smooth(o, 50)
mon = C.join([desk, panel, glass, backb, neck, foot], "S6_Desk")
scr = C.rounded_rect_plane("S6_Monitor_Screen", 1.44, 0.90, 0.008, 0.017, segs=6, mat=dim)
scr.data.transform(M)

AT = Matrix.Translation((1.45, -0.25, 0.85)) @ Matrix.Rotation(math.radians(-25), 4, "Z")
card = C.rounded_box("S6_Card", 0.42, 0.56, 0.014, 0.03, 0.005, mat=cg, seg_c=8)
C.smooth(card, 50)
cscr = C.rounded_rect_plane("S6_Card_Screen", 0.39, 0.52, 0.016, 0.0075, segs=6, mat=dim)  # 3:4 payslip crop
for o in (card, cscr):
    o.data.transform(AT @ UP)

rig(1.5, (0, 0, 0.6), bounce=False, fill=0.12)
C.area("ScreenGlow", (0, -0.1, MZ), (0, -1.5, 0.0), 35, 1.4, (0.75, 0.68, 1.0), 0.9)   # screen spill on the desk
C.area("Backlight", (0, 0.2, MZ + 0.2), (0, 0.6, 0), 80, 0.8, (0.71, 0.31, 1.0))      # purple bias-light pool

C.unwrap([mon, card], margin=0.004)
img = C.bake([mon, card], "ralhr", SIZE, margin=8, gain=1.05)
C.apply_baked([mon, card], img, "ralhr")
inv = AT.inverted()
for o in (card, cscr):
    o.data.transform(inv)
C.export_tiers([mon, card, scr, cscr], "ralhr", img, SIZES)
C.log(f"ralhr: {C.tris([mon, card, scr, cscr])} tris total")
