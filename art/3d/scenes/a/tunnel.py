"""Scene 1 data tunnel kit (unlit, nothing baked): Tunnel_Ring = hairline annulus r=1 in the glTF XY plane
(axis +Z, 256 tris, u runs around it), Tunnel_Node = 80-tri icosphere. One 256x16 gradient: dashed purple ->
lavender band on u 0.04..1, node colour at u < 0.03. Instance 120 rings + nodes; pulses = instance colour."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

reset()
SEG = 128
bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
cols = []
for i in range(SEG + 1):
    a = 2 * math.pi * i / SEG
    cols.append([bm.verts.new((r * math.cos(a), 0, r * math.sin(a))) for r in (0.984, 1.0)])
for i in range(SEG):
    (a0, b0), (a1, b1) = cols[i], cols[i + 1]
    f = bm.faces.new((a0, b0, b1, a1))  # normal -Y (glTF +Z)
    for lp in f.loops:
        j = i + (1 if lp.vert in (a1, b1) else 0)
        lp[uv].uv = (0.04 + 0.96 * j / SEG, 1.0 if lp.vert in (b0, b1) else 0.0)
ring = bm_to_obj("Tunnel_Ring", bm)
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.035)
uv = bm.loops.layers.uv.new("UVMap")
for f in bm.faces:
    for lp in f.loops:
        lp[uv].uv = (0.012, 0.5)
node = bm_to_obj("Tunnel_Node", bm)
Wt, Ht = 256, 16
u = (np.arange(Wt) + 0.5) / Wt
v = (np.arange(Ht) + 0.5) / Ht
P, Lv, Pa = (np.array(c, np.float32) / 255 for c in ((180, 80, 255), (167, 139, 250), (209, 196, 233)))
hue = 0.62 + 0.38 * np.sin(u * 2 * np.pi * 2 + 0.7)
col = P[None] * (1 - hue[:, None]) + Lv[None] * hue[:, None]
bright = (0.7 + 0.3 * np.abs(np.sin(u * 2 * np.pi * 3 + 1.3) * np.sin(u * 2 * np.pi * 7))) * (((u * 36) % 1.0) < 0.72)
row = col * bright[:, None]
row[u < 0.03] = Pa
across = np.exp(-(((v - 0.5) / 0.5) ** 2))
tex = across[:, None, None] * row[None, :, :]
img = save_png(tex.astype(np.float32), "tunnel_grad", dither=False)
mat = image_mat("TunnelGrad", img)
for o in (ring, node):
    o.data.materials.append(mat)
export_tiers_a([ring, node], "tunnel", [(mat, img, {"desktop": 256, "mobile": 256})])
