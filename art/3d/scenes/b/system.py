"""Scene 7 asset: "everything is one system". A dark floating terrain disc (round and organic, no orthogonal
traces, so it never reads as a chip) carrying the 7 journey islands on a spiral path, a night city of
window-lit blocks, and the RAL mark at the centre. S7_City is baked; S7_Path (v along length, 0 = start),
S7_Mark and the S7_Screen_* minis stay separate so the runtime can pulse, light and map real screenshots."""
import math
import os
import random
import sys

from mathutils import noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b_common import *  # noqa: E402,F403
import common as C  # noqa: E402

SIZE, SIZES, SAMPLES = opts()
C.reset()
C.setup_cycles(SAMPLES)
random.seed(7)
R = 7.0


def H(x, y):
    return 0.12 * noise.noise(Vector((x * 0.3, y * 0.3, 0.7))) - 6.0 * max(math.hypot(x, y) / R - 0.8, 0) ** 2


_rb = C.rounded_box
C.rounded_box = lambda *a, **k: _rb(*a, **{"seg_c": 4, "seg_e": 1, **k})  # ponytail: minis are ~60px wide, low segments
ground_m = premium("Ground", (0.0035, 0.0022, 0.0065), metallic=0.0, rough=0.6, grain=0.25, scale=2.5, edge_k=0, bump=0.1)
plinth_m = premium("Plinth", (0.045, 0.03, 0.075), 0.85, 0.3, scale=12, edge_k=9.0, radius=0.04)
anod = premium("Anod", (0.07, 0.05, 0.10), 0.9, 0.28, scale=40, edge_k=7.0, radius=0.01)
glass = premium("Glass7", (0.02, 0.012, 0.04), 0.1, 0.05, grain=0.02, coat=1.0, edge_k=12.0, radius=0.006, bump=0)
lav = flat("GlowLav", LAV, LAV, 6.0)
mint = flat("GlowMint", MINT, MINT, 5.0)
scr_m = flat("MiniScreen", (0.1, 0.07, 0.2), (0.32, 0.22, 0.7), 1.2)


def tower_mat():
    """Dark block with sparse lavender window lights on the side walls only (brick cells, ~12% lit)."""
    m = premium("Tower", (0.03, 0.02, 0.05), 0.4, 0.4, scale=20, edge_k=0, bump=0)
    nt, N = m.node_tree, m.node_tree.nodes.new
    p = nt.nodes[m["_bsdf"]]
    L = nt.links.new
    tc, sp, ad, cb = N("ShaderNodeTexCoord"), N("ShaderNodeSeparateXYZ"), N("ShaderNodeMath"), N("ShaderNodeCombineXYZ")
    L(tc.outputs["Object"], sp.inputs[0])
    L(sp.outputs[0], ad.inputs[0])
    L(sp.outputs[1], ad.inputs[1])
    L(ad.outputs[0], cb.inputs[0])
    L(sp.outputs[2], cb.inputs[1])
    br = N("ShaderNodeTexBrick")
    L(cb.outputs[0], br.inputs["Vector"])
    for k, v in (("Scale", 1.0), ("Mortar Size", 0.008), ("Brick Width", 0.03), ("Row Height", 0.024), ("Bias", -0.08)):
        br.inputs[k].default_value = v
    br.inputs["Color1"].default_value, br.inputs["Color2"].default_value = (0, 0, 0, 1), (1, 1, 1, 1)

    def op(kind, a, b):
        n = N("ShaderNodeMath")
        n.operation = kind
        for i, s in enumerate((a, b)):
            L(s, n.inputs[i]) if not isinstance(s, (int, float)) else setattr(n.inputs[i], "default_value", s)
        return n.outputs[0]
    geo, gz = N("ShaderNodeNewGeometry"), N("ShaderNodeSeparateXYZ")
    L(geo.outputs["Normal"], gz.inputs[0])
    lit = op("GREATER_THAN", br.outputs["Color"], 0.8)
    win = op("MULTIPLY", lit, op("SUBTRACT", 1.0, br.outputs["Fac"]))
    side = op("LESS_THAN", op("ABSOLUTE", gz.outputs[2], 0.0), 0.3)
    p.inputs["Emission Color"].default_value = (0.55, 0.42, 1.0, 1)
    L(op("MULTIPLY", op("MULTIPLY", win, side), 5.0), p.inputs["Emission Strength"])
    return m


def plinth(name, x, y, r, ht):
    zt = H(x, y) + ht
    return C.rounded_box(name, 2 * r, 2 * r, ht + 0.4, r * 0.97, 0.05, loc=(x, y, zt - (ht + 0.4) / 2), seg_c=9, seg_e=2, mat=plinth_m), zt


# ---- the 7 miniatures, each built at the origin facing -Y; returns (baked parts, screen meshes) ----
def slab():
    return [C.rounded_box("Slab", 0.55, 0.14, 1.0, 0.03, 0.02, loc=(0, 0, 0.5), mat=anod),
            box("SlabLine", (-0.25, 0), (0.25, 0), 0.02, 0.012, lav, 1.006)], []


def tunnel():
    out = []
    for k in range(6):
        r = 0.42 - 0.045 * k
        bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=5, major_radius=r, minor_radius=0.028)
        o = bpy.context.active_object
        o.data.materials.append(anod)
        o.data.transform(Matrix.Translation((0, -0.45 + 0.18 * k, r + 0.03)) @ UP)
        out.append(o)
    return out + [box("TunnelLine", (0, -0.55), (0, 0.5), 0.05, 0.01, lav, 0.01)], []


def laptop():
    M = Matrix.Translation((0, 0.24, 0.03)) @ Matrix.Rotation(math.radians(-15), 4, "X") @ Matrix.Translation((0, 0, 0.24)) @ UP
    lid = C.rounded_box("LL", 0.72, 0.48, 0.016, 0.03, 0.006, mat=anod)
    s = C.rounded_rect_plane("S7_Screen_Laptop", 0.66, 0.4125, 0.01, 0.0085, mat=scr_m)
    for o in (lid, s):
        o.data.transform(M)
    return [C.rounded_box("LB", 0.72, 0.5, 0.03, 0.03, 0.008, loc=(0, 0, 0.015), mat=anod), lid], [s]


def studio():
    prof = [(-0.5, 0.0), (0.0, 0.0)] + [(0.25 * math.sin(math.radians(a)), 0.25 - 0.25 * math.cos(math.radians(a)))
                                        for a in range(15, 91, 15)] + [(0.25, 0.65)]
    bm = bmesh.new()
    for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
        bm.faces.new([bm.verts.new(v) for v in ((-0.45, y0, z0), (0.45, y0, z0), (0.45, y1, z1), (-0.45, y1, z1))])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    cyc = C.bm_to_obj("Cyc", bm, anod)
    C.smooth(cyc, 30)
    out = [cyc, C.cylinder("Ped", 0.08, 0.12, (0, -0.1, 0.06), segs=20, mat=glass)]
    for i, x in enumerate((-0.36, 0.36)):
        out += [C.cylinder(f"Pole{i}", 0.01, 0.5, (x, -0.32, 0.25), segs=8, mat=anod),
                C.rounded_box(f"Soft{i}", 0.2, 0.05, 0.15, 0.01, 0.005, loc=(x, -0.32, 0.55), mat=lav)]
    return out, []


def phones():
    objs, scr = [], []
    for k, yaw in enumerate((-30, -10, 10, 30)):
        M = Matrix.Translation((0, 0.3, 0)) @ Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Translation((0, -0.4, 0.22)) @ UP
        parts = [C.rounded_box(f"Ph{k}", 0.2, 0.42, 0.025, 0.03, 0.006, mat=anod),
                 C.cylinder(f"PD{k}", 0.012, 0.004, (0.06, 0.17, 0.016), segs=10, mat=mint)]
        s = C.rounded_rect_plane(f"S7_Screen_Phone{k}", 0.185, 0.4004, 0.022, 0.0128, mat=scr_m)  # 390x844
        for o in parts + [s]:
            o.data.transform(M)
        objs += parts
        scr.append(s)
    return objs, scr


def graph():
    pts = [Vector(p) for p in ((-0.35, -0.1, 0.25), (-0.05, 0.2, 0.5), (0.3, -0.15, 0.35), (0.05, -0.3, 0.7),
                               (0.38, 0.25, 0.62), (-0.3, 0.3, 0.75))]
    objs = []
    for i, p in enumerate(pts):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.075)
        bmesh.ops.translate(bm, vec=p, verts=bm.verts)
        o = C.bm_to_obj(f"GN{i}", bm, anod)
        C.smooth(o, 80)
        objs.append(o)
    for i, (a, b) in enumerate(((0, 1), (1, 2), (0, 3), (2, 3), (1, 4), (2, 4), (1, 5), (3, 4))):
        d = pts[b] - pts[a]
        o = tube(f"GE{i}", 0.011, 6, mint)
        o.data.transform(Matrix.Translation(pts[a]) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
                         @ Matrix.Diagonal((1, 1, d.length, 1)))
        objs.append(o)
    return objs, []


def hrdesk():
    Mm = Matrix.Translation((-0.08, 0.05, 0.53)) @ UP
    pan = C.rounded_box("HM", 0.5, 0.32, 0.014, 0.012, 0.004, mat=anod)
    s = C.rounded_rect_plane("S7_Screen_HR", 0.47, 0.29375, 0.006, 0.0075, mat=scr_m)  # 1440x900
    for o in (pan, s):
        o.data.transform(Mm)
    objs = [C.rounded_box("HD", 0.9, 0.42, 0.03, 0.02, 0.006, loc=(0, 0, 0.3), mat=anod), pan,
            C.rounded_box("HN", 0.05, 0.02, 0.2, 0.008, 0.003, loc=(-0.08, 0.07, 0.4), mat=anod),
            C.rounded_box("HF", 0.18, 0.1, 0.008, 0.03, 0.003, loc=(-0.08, 0.07, 0.319), mat=anod)]
    objs += [C.rounded_box(f"HL{i}", 0.03, 0.38, 0.29, 0.01, 0.004, loc=(x, 0, 0.145), mat=anod) for i, x in enumerate((-0.4, 0.4))]
    scr = [s]
    for k in range(3):
        Mc = Matrix.Translation((0.36 + 0.04 * k, -0.05 - 0.07 * k, 0.55 + 0.12 * k)) @ Matrix.Rotation(math.radians(-20 - 8 * k), 4, "Z") @ UP
        c = C.rounded_box(f"HC{k}", 0.13, 0.173, 0.006, 0.012, 0.002, mat=glass)
        cs = C.rounded_rect_plane(f"S7_Screen_Card{k}", 0.12, 0.16, 0.008, 0.0035, mat=scr_m)  # 3:4 payslip
        for o in (c, cs):
            o.data.transform(Mc)
        objs.append(c)
        scr.append(cs)
    return objs, scr


# ---- terrain disc with a cliff skirt (floating diorama) ----
bm = bmesh.new()
NR, NS = 20, 96
ctr = bm.verts.new((0, 0, H(0, 0)))
rings = []
for i in range(1, NR + 2):
    rr = R * i / NR if i <= NR else R * 1.025
    rings.append([bm.verts.new((rr * math.cos(a), rr * math.sin(a), H(rr * math.cos(a), rr * math.sin(a)) if i <= NR else -0.7))
                  for a in (2 * math.pi * j / NS for j in range(NS))])
for j in range(NS):
    bm.faces.new((ctr, rings[0][j], rings[0][(j + 1) % NS]))
for i in range(NR):
    for j in range(NS):
        k = (j + 1) % NS
        bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]))
ground = C.bm_to_obj("S7_City", bm, ground_m)
C.smooth(ground, 50)


def spiral(t):
    r, a = 5.7 - 3.5 * t, 0.6 + 1.85 * math.pi * t
    return r * math.cos(a), r * math.sin(a)


ST = [spiral(i / 6) for i in range(7)]
PATH = [spiral(-0.04 + 1.22 * i / 400) for i in range(401)]

baked, screens, stations = [ground], [], []
for i, ((x, y), fn) in enumerate(zip(ST, (slab, tunnel, laptop, studio, phones, graph, hrdesk))):
    p, zt = plinth(f"P{i}", x, y, 0.95 - 0.03 * i, 0.2 + 0.03 * (i % 3))
    objs, scr = fn()
    yaw = math.atan2(-y, -x) + math.pi / 2  # each island faces the centre
    M = Matrix.Translation((x, y, zt)) @ Matrix.Rotation(yaw, 4, "Z")
    for o in objs + scr:
        o.data.transform(M)
    baked += [p] + objs
    screens += scr
    stations.append((fn.__name__, round(x, 3), round(zt, 3), round(y, 3), round(yaw, 4)))
pc, zc = plinth("Pc", 0, 0, 1.05, 0.32)
baked.append(pc)

# ---- night city: blocks on polar (curving) streets, kept off the path, islands and centre ----
tower = tower_mat()
blocks, centres, tries = [], [], 0
while len(blocks) < 230 and tries < 6000:
    tries += 1
    rr, a = R * math.sqrt(random.uniform(0.03, 0.88)), random.uniform(0, 2 * math.pi)
    x, y = rr * math.cos(a), rr * math.sin(a)
    if rr < 1.5 or any(math.hypot(x - sx, y - sy) < 1.25 for sx, sy in ST) \
            or any(math.hypot(x - px, y - py) < 0.42 for px, py in PATH[::3]) \
            or any(math.hypot(x - cx, y - cy) < 0.24 for cx, cy in centres):
        continue
    Lb, w = random.uniform(0.08, 0.24), random.uniform(0.07, 0.16)
    h = random.uniform(0.04, 0.14) + random.random() ** 4 * 0.75
    t = (-math.sin(a) * Lb / 2, math.cos(a) * Lb / 2)
    z0 = H(x, y) - 0.06
    blocks.append(box(f"B{len(blocks)}", (x - t[0], y - t[1]), (x + t[0], y + t[1]), w, h + 0.06, tower, z0 + (h + 0.06) / 2))
    centres.append((x, y))
C.log(f"city blocks: {len(blocks)}")

# ---- path ribbon (emissive in the bake so it leaves a glow trail on the ground) ----
bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
Ls = [0.0]
for i in range(1, len(PATH)):
    Ls.append(Ls[-1] + math.dist(PATH[i], PATH[i - 1]))
prev = None
for i, (x, y) in enumerate(PATH):
    a, b = PATH[max(i - 1, 0)], PATH[min(i + 1, len(PATH) - 1)]
    tx, ty = b[0] - a[0], b[1] - a[1]
    n = math.hypot(tx, ty)
    nx, ny = -ty / n * 0.05, tx / n * 0.05
    z = H(x, y) + 0.02
    pair = (bm.verts.new((x + nx, y + ny, z)), bm.verts.new((x - nx, y - ny, z)), Ls[i] / Ls[-1])
    if prev:
        f = bm.faces.new((prev[1], pair[1], pair[0], prev[0]))
        for lp, u in zip(f.loops, ((1, prev[2]), (1, pair[2]), (0, pair[2]), (0, prev[2]))):
            lp[uv].uv = u
    prev = pair
path = C.bm_to_obj("S7_Path", bm, flat("PathGlow", LAV, LAV, 5.0))

mark = C.logo_object("S7_Mark", 1.4, 0.05, 0.012, bevel_res=1, res_u=2)
mark.data.materials.clear()
mark.data.materials.append(flat("MarkGlow", (0.7, 0.6, 1.0), (0.7, 0.6, 1.0), 5.0))
mark.data.transform(Matrix.Translation((0, 0, zc + 0.004)))

city = C.join(baked + blocks, "S7_City")
bm = bmesh.new()
bm.from_mesh(city.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.97], context="FACES")  # never seen from above
bm.to_mesh(city.data)
bm.free()

rig(5.0, (0, 0, 0), bounce=False, fill=0.1)
import json  # noqa: E402
with open(os.path.join(C.OUT, "system_stations.json"), "w") as fh:  # glTF space: (x, z, -y), yaw about +Y
    json.dump([{"island": n, "pos": [x, z, -y], "rotY": yaw} for n, x, z, y, yaw in stations], fh)
finish([city], [path, mark] + screens, "system", SIZE, SIZES, gain=0.62)
