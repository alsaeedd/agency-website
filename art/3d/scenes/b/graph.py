"""Scene 5 asset: one glossy dark capsule node (instance x24) + 4 custom glyphs (mail, chat, sheet, person),
a unit glass tube and a mint core (UV v runs along the length for the scroll pulse). Glyphs are custom
strokes, not brand logos. Node and glyphs face -Y (glTF +Z). Tubes run along Blender +Z (glTF +Y), length 1."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b_common import *  # noqa: E402,F403
import common as C  # noqa: E402

SIZE, SIZES, SAMPLES = opts()
C.reset()
C.setup_cycles(SAMPLES)
NW, NH, NT = 1.0, 0.62, 0.30

shell = premium("NodeShell", (0.035, 0.022, 0.07), metallic=0.55, rough=0.16, coat=1.0, grain=0.05, scale=30,
                edge_k=6.0, radius=0.03)
inset = premium("NodeFace", (0.008, 0.005, 0.016), metallic=0.0, rough=0.06, coat=1.0, grain=0.02, edge_k=0, bump=0)
gly = premium("Glyph", (0.55, 0.42, 1.0), metallic=0.6, rough=0.25, edge_k=2.0, radius=0.004, bump=0)

node = C.rounded_box("S5_Node", NW, NH, NT, 0.30, 0.10, mat=shell, seg_c=12, seg_e=4)
C.smooth(node, 50)
face = C.rounded_rect_plane("Face", NW - 0.16, NH - 0.16, 0.22, NT / 2 + 0.001, segs=10, mat=inset)
node = C.join([node, face], "S5_Node")
C.transform_mesh(node, UP)

S, W, T, Z = 0.13, 0.026, 0.02, NT / 2 + 0.012
rect = lambda n, h: polyline(n, [(-S, -h), (S, -h), (S, h), (-S, h), (-S, -h)], W, T, gly, Z)  # noqa: E731
mail = C.join([rect("S5_Glyph_Mail", 0.7 * S), polyline("MV", [(-S, 0.7 * S), (0, 0), (S, 0.7 * S)], W, T, gly, Z)],
              "S5_Glyph_Mail")
chat = C.join([polyline("S5_Glyph_Chat", ring_pts(0, 0.02, S * 0.95, 14, -110, 230), W, T, gly, Z),
               polyline("CT", [(-0.33 * S, -0.88 * S), (-0.75 * S, -1.15 * S)], W, T, gly, Z)]
              + [box(f"CD{i}", (x - 0.001, 0.02), (x + 0.001, 0.02), 0.035, T, gly, Z) for i, x in enumerate((-0.45 * S, 0, 0.45 * S))],
              "S5_Glyph_Chat")
sheet = C.join([rect("S5_Glyph_Sheet", 0.8 * S)]
               + [box(f"SH{i}", (-S, y), (S, y), W * 0.7, T, gly, Z) for i, y in enumerate((-0.27 * S, 0.27 * S))]
               + [box("SV", (-0.33 * S, -0.8 * S), (-0.33 * S, 0.8 * S), W * 0.7, T, gly, Z)], "S5_Glyph_Sheet")
person = C.join([polyline("S5_Glyph_Person", ring_pts(0, 0.38 * S, 0.38 * S, 12), W, T, gly, Z),
                 polyline("PB", ring_pts(0, -1.0 * S, 0.85 * S, 8, 25, 155), W, T, gly, Z)], "S5_Glyph_Person")
glyphs = [mail, chat, sheet, person]
for g in glyphs:
    C.transform_mesh(g, UP)

tube_ = tube("S5_Tube", 0.05, 18, C.principled("TubeGlass", (0.30, 0.22, 0.62), rough=0.05))
core = tube("S5_TubeCore", 0.014, 8, flat("PulseMint", MINT, MINT, 3.0))
rig(1.0, (0, 0, 0))
finish([node] + glyphs, [tube_, core], "graph", SIZE, SIZES)
