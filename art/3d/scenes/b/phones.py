"""Scene 4 asset: one dark-titanium phone (instance it N times) + screen (390x844) + island + mint notify dot.
All meshes share one local frame: apply the same instance matrix to each."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b_common import *  # noqa: E402,F403
import common as C  # noqa: E402

SIZE, SIZES, SAMPLES = opts()
C.reset()
C.setup_cycles(SAMPLES)
PW, PH, PT = 0.74, 1.60, 0.08
SW, SH = 0.69, 0.69 * 844 / 390  # 390x844 exact

ti = premium("Titanium", (0.10, 0.085, 0.13), metallic=0.92, rough=0.30, scale=60, edge_k=7.0, radius=0.010)
gl = premium("FrontGlass", (0.004, 0.003, 0.008), metallic=0.0, rough=0.05, coat=1.0, grain=0.02, edge_k=0, bump=0)
lens = premium("Lens", (0.01, 0.008, 0.02), metallic=0.0, rough=0.04, coat=1.0, edge_k=9.0, radius=0.004, bump=0)
back = premium("BackGlass", (0.035, 0.022, 0.06), metallic=0.25, rough=0.42, grain=0.18, scale=140, edge_k=0)

body = C.rounded_box("S4_Phone", PW, PH, PT, 0.11, 0.022, mat=ti, seg_c=10, seg_e=4)
front = C.rounded_rect_plane("Front", PW - 0.016, PH - 0.016, 0.10, PT / 2 + 0.0005, segs=10, mat=gl)
backp = C.rounded_rect_plane("Back", PW - 0.016, PH - 0.016, 0.10, -PT / 2 - 0.0005, segs=10, normal_up=False, mat=back)
bump_ = C.rounded_box("Bump", 0.30, 0.30, 0.02, 0.07, 0.008, loc=(-PW / 2 + 0.2, PH / 2 - 0.2, -PT / 2 - 0.009), mat=ti)
lenses = [C.cylinder(f"L{i}", 0.048, 0.03, (-PW / 2 + x, PH / 2 - y, -PT / 2 - 0.022), segs=20, mat=lens)
          for i, (x, y) in enumerate(((0.14, 0.14), (0.26, 0.14), (0.14, 0.26)))]
keys = [C.rounded_box(f"K{i}", 0.02, h, 0.03, 0.009, 0.004, loc=(PW / 2 + 0.004, y, 0), mat=ti)
        for i, (y, h) in enumerate(((0.38, 0.16), (0.12, 0.22), (-0.14, 0.22)))]
for o in (body, bump_, *lenses, *keys):
    C.smooth(o, 50)
body = C.join([body, front, backp, bump_, *lenses, *keys], "S4_Phone")
C.transform_mesh(body, UP)

scr = screen("S4_Phone_Screen", SW, SH, 0.085, PT / 2 + 0.0009, C.principled("ScreenDim", (0.02, 0.015, 0.04)))
island = C.rounded_rect_plane("S4_Phone_Island", 0.2, 0.055, 0.0275, PT / 2 + 0.0013, segs=8,
                              mat=C.principled("IslandBlack", (0.002, 0.001, 0.004), rough=0.1))
island.data.transform(Matrix.Translation((0, SH / 2 - 0.06, 0)))
C.transform_mesh(island, UP)
dot = C.cylinder("S4_Phone_Dot", 0.022, 0.006, (SW / 2 - 0.07, SH / 2 - 0.06, PT / 2 + 0.003), segs=20,
                 mat=flat("MintLive", MINT, MINT, 4.0))
C.transform_mesh(dot, UP)

rig(1.2, (0, 0, 0))
finish([body], [scr, island, dot], "phones", SIZE, SIZES)
