"""Shared helpers for builder-B scenes (4 phones, 5 graph, 6 RAL HR, 7 system).
Wraps art/3d/blender/common.py (unchanged) with the ART-DIRECTION rig and premium bake-safe materials."""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "blender"))
import common as C  # noqa: E402
from common import *  # noqa: E402,F401,F403

UP = Matrix.Rotation(math.pi / 2, 4, "X")  # built flat (+Z face) -> stands up facing -Y (glTF +Z)
MINT = (0.07, 0.92, 0.53)  # #4af5c0 linear
LAV = (0.39, 0.25, 0.96)   # #a78bfa linear
PURPLE = (0.46, 0.08, 1.0)


def opts():
    a = C.args()
    size = int(a.get("size", 1024))
    sizes = [int(s) for s in a.get("sizes", f"{size},{size // 2}").split(",")]
    return size, sizes, int(a.get("samples", 192))


def rig(s=1.0, t=(0, 0, 0), bounce=True, fill=0.12):
    """World #0c0715 @0.03, one soft lavender key above+behind, thin purple strip rim opposite,
    emissive purple bounce plane under the subject (bakes a glow pool)."""
    w = bpy.data.worlds.new("Void")
    bpy.context.scene.world = w
    nt = C._nodes(w)
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (0.0037, 0.0021, 0.0075, 1)
    bg.inputs[1].default_value = 0.03
    nt.links.new(bg.outputs[0], nt.nodes.new("ShaderNodeOutputWorld").inputs[0])
    T = Vector(t)
    C.area("Key", T + Vector((-1.6, 2.4, 3.2)) * s, T, 520 * s * s, 2.6 * s, (0.80, 0.72, 1.0))
    C.area("Rim", T + Vector((2.9, 1.0, 0.7)) * s, T + Vector((0, 0, 0.2 * s)), 1100 * s * s, 0.22 * s, (0.71, 0.31, 1.0), 3.2 * s)
    if fill:
        C.area("Fill", T + Vector((-0.8, -4.5, 0.9)) * s, T, 520 * fill * s * s, 3.5 * s, (0.62, 0.55, 0.9))
    if bounce:
        pl = C.rounded_rect_plane("Bounce", 3.0 * s, 3.0 * s, 1.4 * s, 0, segs=10,
                                  mat=C.principled("BounceGlow", (0, 0, 0), emit=PURPLE, emit_strength=2.2))
        pl.location = T + Vector((0, 0.3 * s, -0.9 * s))


def _edge(nt, p, color, k, radius, rim_dir):
    """Bake-safe edge light: 1 - dot(bevelN, N) (Fresnel is useless in bakes), biased toward rim_dir."""
    bev = nt.nodes.new("ShaderNodeBevel")
    bev.inputs["Radius"].default_value = radius
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    d = nt.nodes.new("ShaderNodeVectorMath")
    d.operation = "DOT_PRODUCT"
    nt.links.new(bev.outputs["Normal"], d.inputs[0])
    nt.links.new(geo.outputs["Normal"], d.inputs[1])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(d.outputs["Value"], inv.inputs[1])
    dd = nt.nodes.new("ShaderNodeVectorMath")
    dd.operation = "DOT_PRODUCT"
    nt.links.new(geo.outputs["Normal"], dd.inputs[0])
    dd.inputs[1].default_value = Vector(rim_dir).normalized()
    bias = nt.nodes.new("ShaderNodeMapRange")
    bias.inputs[1].default_value, bias.inputs[2].default_value = -1.0, 1.0
    bias.inputs[3].default_value, bias.inputs[4].default_value = 0.25, 1.0
    nt.links.new(dd.outputs["Value"], bias.inputs[0])
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(inv.outputs[0], m1.inputs[0])
    nt.links.new(bias.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new("ShaderNodeMath")
    m2.operation = "MULTIPLY"
    m2.inputs[1].default_value = k
    nt.links.new(m1.outputs[0], m2.inputs[0])
    p.inputs["Emission Color"].default_value = (*color, 1)
    nt.links.new(m2.outputs[0], p.inputs["Emission Strength"])


def premium(name, color, metallic=0.9, rough=0.32, grain=0.12, scale=40.0, coat=0.0,
            edge=LAV, edge_k=5.0, radius=0.012, rim_dir=(1, 0.4, 0.6), bump=0.05):
    """Dark anodized metal / deep glass: noise roughness variation + fine bump grain + baked edge light."""
    m = C.principled(name, color, metallic=metallic, rough=rough, coat=coat)
    nt = m.node_tree
    p = nt.nodes[m["_bsdf"]]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs[3].default_value, mr.inputs[4].default_value = max(rough - grain, 0.02), rough + grain
    nt.links.new(nz.outputs["Fac"], mr.inputs[0])
    nt.links.new(mr.outputs[0], p.inputs["Roughness"])
    if bump:
        nz2 = nt.nodes.new("ShaderNodeTexNoise")
        nz2.inputs["Scale"].default_value = scale * 8
        nt.links.new(tc.outputs["Object"], nz2.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump
        b.inputs["Distance"].default_value = 0.002
        nt.links.new(nz2.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    if edge_k:
        _edge(nt, p, edge, edge_k, radius, rim_dir)
    return m


def flat(name, color, emit=None, strength=0.0):
    return C.principled(name, color, rough=0.6, emit=emit, emit_strength=strength)


def box(name, a, b, w, t, mat=None, z=0.0):
    """Stroke bar from 2D point a to b (XY), width w, thickness t (Z), centred at height z."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    a, b = Vector((*a, 0)), Vector((*b, 0))
    d = b - a
    M = Matrix.Translation(((a + b) / 2) + Vector((0, 0, z))) @ Matrix.Rotation(math.atan2(d.y, d.x), 4, "Z") \
        @ Matrix.Diagonal((d.length + w, w, t, 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return C.bm_to_obj(name, bm, mat)


def ring_pts(cx, cy, r, n, a0=0.0, a1=360.0):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
            for i in range(n + 1)]


def polyline(name, pts, w, t, mat=None, z=0.0):
    return C.join([box(f"{name}{i}", pts[i], pts[i + 1], w, t, mat, z) for i in range(len(pts) - 1)], name)


def tube(name, r, segs=16, mat=None, length=1.0):
    """Open cylinder along +Z from 0..length. UV: u around, v along length (UV-scroll pulses)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rings = [[bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z))
              for i in range(segs)] for z in (0.0, length)]
    for i in range(segs):
        j = (i + 1) % segs
        f = bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
        for lp, (u, v) in zip(f.loops, ((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))):
            lp[uv].uv = (u / segs, v)
    ob = C.bm_to_obj(name, bm, mat)
    C.smooth(ob, 80)
    return ob


def screen(name, w, h, r, z, mat):
    """Screen plane built flat then stood up; UV 0..1, v=1 at top (exporter flips: glTF v=0 top)."""
    ob = C.rounded_rect_plane(name, w, h, r, z, segs=6, mat=mat)
    C.transform_mesh(ob, UP)
    return ob


def finish(bake_objs, extra, name, size, sizes, gain=1.2):
    C.unwrap(bake_objs, margin=0.004)
    img = C.bake(bake_objs, name, size, margin=8, gain=gain)
    C.apply_baked(bake_objs, img, name)
    C.export_tiers(bake_objs + extra, name, img, sizes)
    C.log(f"{name}: {C.tris(bake_objs + extra)} tris total")
