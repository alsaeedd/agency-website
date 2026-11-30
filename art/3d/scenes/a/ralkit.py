"""Kit A helpers (journey scenes 0-3): RAL light rig, dark anodized metal + fake deep glass materials,
device builders (laptop, phone, monitor), linear bake -> exposure + tonemap + dither, per-texture tier
export. Imports the shared art/3d/blender/common.py read-only (shared with the other kits)."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(HERE, "..", "..", "blender")))
import common  # noqa: E402
from common import *  # noqa: E402,F401,F403
import bmesh  # noqa: E402
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

OUTA = os.path.join(common.OUT, "a")
RAW, TEX = os.path.join(OUTA, "raw"), os.path.join(OUTA, "tex")
for _d in (RAW, TEX):
    os.makedirs(_d, exist_ok=True)
A = args()
SAMPLES = int(A.get("samples", 192))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


VOID, LAV, PURPLE, MINT, LAVTXT = lin("0c0715"), lin("a78bfa"), lin("b450ff"), lin("4af5c0"), lin("d1c4e9")
VOID_SRGB = np.array([12, 7, 21], np.float32) / 255
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
RIM_PURPLE, RIM_LAV, KEY_LAV = (0.71, 0.31, 1.0), (0.65, 0.55, 0.98), (0.8, 0.72, 1.0)


def scale3(c, k):
    return tuple(x * k for x in c)


def _L(m, a, b):
    m.node_tree.links.new(a, b)


# ---------- materials ----------
def anodized(name, base, rough=(0.26, 0.4), metallic=0.9, coat=0.0, fine=380.0, tint=0.16, bump=0.02):
    """Dark anodized metal: fine noise drives roughness + micro bump (grain); a big noise varies the tint."""
    m = principled(name, base, metallic=metallic, rough=sum(rough) / 2, coat=coat)
    p, N = bsdf(m), m.node_tree.nodes
    tc = N.new("ShaderNodeTexCoord")
    fn, bn = N.new("ShaderNodeTexNoise"), N.new("ShaderNodeTexNoise")
    fn.inputs["Scale"].default_value, fn.inputs["Detail"].default_value = fine, 2.0
    bn.inputs["Scale"].default_value, bn.inputs["Detail"].default_value = 5.0, 1.0
    for n in (fn, bn):
        _L(m, tc.outputs["Object"], n.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 0.3, 0.7
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = rough
    _L(m, fn.outputs["Fac"], mr.inputs["Value"])
    _L(m, mr.outputs["Result"], p.inputs["Roughness"])
    mt = N.new("ShaderNodeMapRange")
    mt.inputs["To Min"].default_value, mt.inputs["To Max"].default_value = 1 - tint, 1 + tint
    _L(m, bn.outputs["Fac"], mt.inputs["Value"])
    vm = N.new("ShaderNodeVectorMath")
    vm.operation = "SCALE"
    vm.inputs[0].default_value = base
    _L(m, mt.outputs["Result"], vm.inputs["Scale"])
    _L(m, vm.outputs["Vector"], p.inputs["Base Color"])
    if bump:
        b = N.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump
        _L(m, fn.outputs["Fac"], b.inputs["Height"])
        _L(m, b.outputs["Normal"], p.inputs["Normal"])
    return m


def fake_glass(name, body, stops, axis="y", emit=1.0, env=0.25, env_col=PURPLE, streak=0.2, grad=0.15, frost=0.0, coat=1.0):
    """Deep glass that survives an unlit runtime. f = |N.axis| (or max |N| component): stops map f to
    colour (walls, bright bevel band, dark body). Fake refraction = noise sampled at object pos + normal
    (what you would see through it), a soft diagonal streak, a bottom-up inner gradient, frost scratches."""
    m = principled(name, body, rough=0.06, coat=coat)
    p, N = bsdf(m), m.node_tree.nodes
    geo, sep = N.new("ShaderNodeNewGeometry"), N.new("ShaderNodeSeparateXYZ")
    _L(m, geo.outputs["Normal"], sep.inputs[0])

    def absn(i):
        a = N.new("ShaderNodeMath")
        a.operation = "ABSOLUTE"
        _L(m, sep.outputs[i], a.inputs[0])
        return a.outputs[0]

    if axis == "max":
        m1, m2 = N.new("ShaderNodeMath"), N.new("ShaderNodeMath")
        m1.operation = m2.operation = "MAXIMUM"
        _L(m, absn(0), m1.inputs[0])
        _L(m, absn(1), m1.inputs[1])
        _L(m, m1.outputs[0], m2.inputs[0])
        _L(m, absn(2), m2.inputs[1])
        f = m2.outputs[0]
    else:
        f = absn("xyz".index(axis))
    ramp = N.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1)
    e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, col in stops[1:-1]:
        e.new(pos).color = (*col, 1)
    _L(m, f, ramp.inputs["Fac"])
    acc = [ramp.outputs["Color"]]

    def add(sock):
        mx = N.new("ShaderNodeMix")
        mx.data_type, mx.blend_type = "RGBA", "ADD"
        mx.inputs[0].default_value = 1.0
        _L(m, acc[0], mx.inputs[6])
        _L(m, sock, mx.inputs[7])
        acc[0] = mx.outputs[2]

    def ramp2(sock, a, b, ca, cb):
        r = N.new("ShaderNodeValToRGB")
        el = r.color_ramp.elements
        el[0].position, el[0].color = a, (*ca, 1)
        el[1].position, el[1].color = b, (*cb, 1)
        _L(m, sock, r.inputs["Fac"])
        return r.outputs["Color"]

    tc = N.new("ShaderNodeTexCoord")
    if env:
        off = N.new("ShaderNodeVectorMath")
        off.operation = "MULTIPLY_ADD"
        _L(m, geo.outputs["Normal"], off.inputs[0])
        off.inputs[1].default_value = (0.45, 0.45, 0.45)
        _L(m, tc.outputs["Object"], off.inputs[2])
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 1.1, 4.0
        _L(m, off.outputs[0], nz.inputs["Vector"])
        add(ramp2(nz.outputs["Fac"], 0.42, 0.8, (0, 0, 0), scale3(env_col, env)))
    if streak:
        wv = N.new("ShaderNodeTexWave")
        wv.wave_type, wv.bands_direction = "BANDS", "DIAGONAL"
        wv.inputs["Scale"].default_value, wv.inputs["Distortion"].default_value = 0.5, 0.0
        _L(m, tc.outputs["Object"], wv.inputs["Vector"])
        add(ramp2(wv.outputs["Fac"], 0.84, 1.0, (0, 0, 0), scale3(LAV, streak)))
    if grad:
        sg = N.new("ShaderNodeSeparateXYZ")
        _L(m, tc.outputs["Generated"], sg.inputs[0])
        add(ramp2(sg.outputs["Z"], 0.0, 0.65, scale3(PURPLE, grad), (0, 0, 0)))
    if frost:
        fz = N.new("ShaderNodeTexNoise")
        fz.inputs["Scale"].default_value, fz.inputs["Detail"].default_value = 140.0, 6.0
        _L(m, tc.outputs["Object"], fz.inputs["Vector"])
        add(ramp2(fz.outputs["Fac"], 0.55, 0.85, (0, 0, 0), scale3(LAVTXT, frost)))
    _L(m, acc[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = emit
    return m


def image_mat(name, img):
    m = principled(name, (1, 1, 1), rough=1.0)
    t = m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = img
    _L(m, t.outputs["Color"], bsdf(m).inputs["Base Color"])
    return m


# ---------- light rig (ART-DIRECTION section 2) ----------
def ral_rig(s=1.0, center=(0, 0, 0), key=520.0, rim=1100.0, top=600.0, rim2=260.0, fill=70.0, env=1.0):
    """Void world, one big lavender key above-behind, a thin purple strip rim on the right side, a thin
    horizontal strip behind-above for the top bevels, a faint lavender kicker left, a weak front fill."""
    world_gradient(bottom=scale3((0.0006, 0.0003, 0.001), env), horizon=scale3((0.006, 0.0025, 0.013), env),
                   top=scale3((0.024, 0.016, 0.05), env))
    c = Vector(center)
    tgt = c + Vector((0, 0, 0.15 * s))
    area("Key", c + Vector((-0.8 * s, 3.2 * s, 3.6 * s)), c, key * s * s, 3.0 * s, KEY_LAV)
    area("RimStrip", c + Vector((3.8 * s, 1.4 * s, 1.2 * s)), tgt, rim * s * s, 0.16 * s, RIM_PURPLE, 5 * s)
    area("TopStrip", c + Vector((0.4 * s, 2.6 * s, 2.2 * s)), tgt, top * s * s, 5.0 * s, RIM_LAV, 0.14 * s)
    area("RimLav", c + Vector((-3.8 * s, -0.4 * s, 1.4 * s)), tgt, rim2 * s * s, 0.12 * s, RIM_LAV, 4 * s)
    area("Fill", c + Vector((0.6 * s, -5.5 * s, 1.4 * s)), tgt, fill * s * s, 4.0 * s, (0.82, 0.77, 0.91))


# ---------- bake / tonemap / export ----------
def bake_lin(objs, name, size, margin=8):
    fimg = bpy.data.images.new(name + "_lin", size, size, alpha=False, float_buffer=True)
    seen = set()
    for o in objs:
        for slot in o.material_slots:
            m = slot.material
            if m.name in seen:
                continue
            seen.add(m.name)
            n = m.node_tree.nodes.new("ShaderNodeTexImage")
            n.image = fimg
            m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.context.scene.render.bake.margin = margin
    bpy.ops.object.bake(type="COMBINED", margin=margin, use_clear=True)
    return fimg


def save_png(rgb, name, bottom_up=False, dither=True):
    """rgb: (h, w, 3) sRGB 0..1, top row first unless bottom_up. Triangular dither kills banding on the void."""
    h, w = rgb.shape[:2]
    if not bottom_up:
        rgb = rgb[::-1]
    out = np.ones((h, w, 4), np.float32)
    if dither:
        rng = np.random.default_rng(7)
        rgb = rgb + (rng.random((h, w, 1), dtype=np.float32) - rng.random((h, w, 1), dtype=np.float32)) / 255.0
    out[..., :3] = np.clip(rgb, 0, 1)
    img = bpy.data.images.new(name, w, h, alpha=False)
    img.pixels.foreach_set(out.ravel())
    img.filepath_raw = os.path.join(TEX, name + ".png")
    img.file_format = "PNG"
    img.save()
    return img


def tonemap(fimg, name, ref=None, pct=99.7, gain=1.0, post=None):
    w, h = fimg.size
    px = np.empty(w * h * 4, np.float32)
    fimg.pixels.foreach_get(px)
    rgb = px.reshape(h, w, 4)[..., :3]
    if ref is None:
        lum = rgb @ LUM
        lit = lum[lum > 1e-5]
        ref = float(np.percentile(lit, pct)) if lit.size else 1.0
    x = np.maximum(rgb, 0) * (gain / max(ref, 1e-6))
    x = np.clip(x * (1 + x / 4.0) / (1 + x), 0, 1)  # extended Reinhard, white point 2
    s = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055).astype(np.float32)
    if post is not None:
        s = post(s)
    img = save_png(s, name, bottom_up=True)
    lu = (s @ LUM).ravel()
    lu = lu[lu > 0.005]
    log(f"tonemap {name}: ref={ref:.4f} lit p50={np.percentile(lu, 50):.3f} p90={np.percentile(lu, 90):.3f} p99={np.percentile(lu, 99):.3f}")
    return img, ref


def export_glb(objs, filename, lines=False):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    path = os.path.join(RAW, filename)
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
              export_image_format="AUTO", export_cameras=False, export_lights=False)
    if lines:
        kw["use_mesh_edges"] = True  # Blender 5.x name for loose edges -> glTF LINES
    bpy.ops.export_scene.gltf(**kw)
    log(f"exported {filename}: {tris([o for o in objs if len(o.data.polygons)])} tris, {os.path.getsize(path) / 1e6:.2f} MB raw")


def export_tiers_a(objs, name, baked, lines=False):
    """baked: [(material, image, {tier: width_px})]. Writes <name>@<tier>.glb; textures downscaled here in
    Blender (sharp's resize is flaky on this machine)."""
    for t in baked[0][2]:
        for m, img, px in baked:
            tex = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE")
            w, h = img.size
            tw = px[t]
            th = max(4, round(h * tw / w))
            im = img
            if tw != w:
                im = img.copy()
                im.name = f"{img.name}_{t}"
                im.scale(tw, th)
                im.filepath_raw = os.path.join(TEX, f"{img.name}_{t}.png")
                im.file_format = "PNG"
                im.save()
            tex.image = im
        export_glb(objs, f"{name}@{t}.glb", lines)


def feature_wire(src, name, mat, angle=28):
    """Loose-edge copy of a mesh keeping only silhouette/feature edges -> glTF LINES (blueprint half)."""
    bm = bmesh.new()
    bm.from_mesh(src.data)
    for e in bm.edges:
        e.tag = (not e.is_manifold) or e.calc_face_angle(0) > math.radians(angle)
    bmesh.ops.delete(bm, geom=list(bm.faces), context="FACES_ONLY")
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.tag], context="EDGES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_edges], context="VERTS")
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    log(f"wire {name}: {len(me.edges)} edges")
    return ob


# ---------- device builders (1 unit = 10 cm) ----------
def _scr(name, screen_emit):
    return principled(name, (0.01, 0.008, 0.016), rough=0.2, emit=(0.55, 0.35, 1.0) if screen_emit else None,
                      emit_strength=screen_emit)


def laptop_mats(screen_emit=0.0):
    return dict(
        alu=anodized("Alu", (0.014, 0.012, 0.02), rough=(0.26, 0.4)),
        keys=principled("Keys", (0.005, 0.0045, 0.007), rough=0.55),
        deck=principled("Deck", (0.004, 0.0035, 0.006), rough=0.75),
        pad=anodized("Pad", (0.028, 0.023, 0.038), rough=(0.14, 0.22), metallic=0.85, bump=0.004),
        bez=principled("Bezel", (0.002, 0.002, 0.003), rough=0.1, coat=1.0),
        glow=principled("LogoGlow", (0.2, 0.12, 0.45), rough=0.1, emit=LAV, emit_strength=2.0),
        scr=_scr("Screen", screen_emit), wire=principled("Wire", LAV, rough=1.0))


def build_laptop(M, wire=True):
    W, D, H = 3.0, 2.1, 0.07
    parts = [rounded_box("Laptop_Base", W, D, H, 0.13, 0.03, loc=(0, 0, H / 2), mat=M["alu"])]
    parts.append(rounded_box("deck", 2.62, 1.0, 0.002, 0.05, 0, loc=(0, 0.43, H + 0.001), seg_c=4, mat=M["deck"], drop_bottom=True))
    rows = [[1] * 14, [1] * 13 + [1.5], [1.5] + [1] * 12 + [1], [1.75] + [1] * 11 + [1.75],
            [2.25] + [1] * 10 + [2.25], [1, 1, 1, 1.25, 5.0, 1.25, 1, 1, 1, 1]]
    KW, gap = 2.52, 0.024
    u, y = KW / 14.5, 0.92
    for ri, row in enumerate(rows):
        h = u * (0.55 if ri == 0 else 1.0)
        sx, x = KW / sum(row), -KW / 2
        for w in row:
            ww = w * sx
            parts.append(rounded_box("key", ww - gap, h - gap, 0.016, 0.02, 0.004, loc=(x + ww / 2, y - h / 2, H + 0.008),
                                     seg_c=2, seg_e=1, mat=M["keys"], drop_bottom=True))
            x += ww
        y -= h
    parts.append(rounded_box("pad", 1.3, 0.8, 0.002, 0.06, 0, loc=(0, -0.54, H + 0.001), seg_c=6, mat=M["pad"], drop_bottom=True))
    parts.append(cylinder("hinge", 0.05, 2.3, (0, 1.0, H + 0.02), segs=16, mat=M["deck"], axis="X"))
    base = join(parts, "Laptop_Base")
    LT, LL = 0.045, 2.06
    lid = rounded_box("Laptop_Lid", W, LL, LT, 0.13, 0.02, loc=(0, -LL / 2, LT / 2), mat=M["alu"])
    lid.data.materials.append(M["bez"])
    assign_by_normal(lid, lambda n: 1 if n.z < -0.95 else None)
    logo = logo_object("lidlogo", 0.62, 0.0006, 0.0, res_u=2)
    transform_mesh(logo, Matrix.Translation((0, -LL * 0.52, LT + 0.0007)) @ Matrix.Rotation(math.pi, 4, "X"))
    logo.data.materials.clear()
    logo.data.materials.append(M["glow"])
    lid = join([lid, logo], "Laptop_Lid")
    wires = [feature_wire(base, "Laptop_Wire", M["wire"]), feature_wire(lid, "Laptop_LidWire", M["wire"])] if wire else []
    lid.location = (0, D / 2 - 0.02, H + 0.004)
    lid.rotation_euler.x = -math.radians(112)
    screen = rounded_rect_plane("Laptop_Screen", 2.80, 1.75, 0.035, -0.0008, normal_up=True, mat=M["scr"])
    transform_mesh(screen, Matrix.Translation((0, -0.18 - 1.75 / 2, 0)) @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Scale(-1, 4, (1, 0, 0)))
    screen.parent = lid
    lid.parent = base
    if wires:
        wires[0].parent, wires[1].parent = base, lid
    for o in (base, lid):
        smooth(o)
    return base, lid, screen, wires


PHONE = dict(PW=0.722, PH=1.505, PT=0.078, SW=0.672, SH=0.672 * 844 / 390)


def phone_mats(screen_emit=0.0):
    return dict(
        frame=anodized("Frame", (0.05, 0.042, 0.062), rough=(0.18, 0.3), metallic=0.95),
        front=principled("FrontGlass", (0.002, 0.002, 0.003), rough=0.06, coat=1.0),
        back=anodized("BackGlass", (0.02, 0.013, 0.032), rough=(0.38, 0.5), metallic=0.15, coat=0.35, fine=600.0, bump=0.006),
        lens=principled("Lens", (0.003, 0.003, 0.006), rough=0.05, coat=1.0),
        ring=anodized("Ring", (0.2, 0.17, 0.25), rough=(0.15, 0.22), metallic=1.0, bump=0.0),
        scr=_scr("PhoneScreen", screen_emit))


def build_phone(M):
    PW, PH, PT, SW, SH = (PHONE[k] for k in ("PW", "PH", "PT", "SW", "SH"))
    body = rounded_box("Phone", PW, PH, PT, 0.11, 0.02, seg_c=10, seg_e=3, mat=M["frame"], profile=0.55)
    body.data.materials.append(M["front"])
    body.data.materials.append(M["back"])
    assign_by_normal(body, lambda n: 1 if n.z > 0.97 else (2 if n.z < -0.97 else None))
    parts = [body, rounded_box("island", 0.2, 0.058, 0.002, 0.029, 0, loc=(0, PH / 2 - 0.07, PT / 2 + 0.0012),
                               seg_c=6, mat=M["lens"], drop_bottom=True)]
    bx, by = -PW / 2 + 0.19, PH / 2 - 0.19
    parts.append(rounded_box("bump", 0.31, 0.31, 0.016, 0.075, 0.006, loc=(bx, by, -PT / 2 - 0.006), seg_c=8, seg_e=2, mat=M["back"]))
    for dx, dy in ((-0.068, 0.068), (-0.068, -0.068), (0.07, 0)):
        parts.append(cylinder("ring", 0.06, 0.016, (bx + dx, by + dy, -PT / 2 - 0.016), segs=28, mat=M["ring"]))
        parts.append(cylinder("lens", 0.046, 0.016, (bx + dx, by + dy, -PT / 2 - 0.0185), segs=28, mat=M["lens"]))
    for yy, ln, side in ((0.36, 0.09, -1), (0.2, 0.15, -1), (0.03, 0.15, -1), (0.22, 0.24, 1)):
        parts.append(rounded_box("btn", 0.012, ln, 0.026, 0.005, 0.003, loc=(side * (PW / 2 + 0.004), yy, 0), seg_c=2, seg_e=1, mat=M["frame"]))
    body = join(parts, "Phone")
    screen = rounded_rect_plane("Phone_Screen", SW, SH, 0.085, PT / 2 + 0.0004, segs=8, mat=M["scr"])
    up = Matrix.Rotation(math.pi / 2, 4, "X")  # stand upright, screen faces -Y (glTF +Z)
    for o in (body, screen):
        transform_mesh(o, up)
    screen.parent = body
    smooth(body)
    return body, screen


MON = dict(W=6.0, H=3.8, T=0.1, SW=5.68, SH=3.55, PZ=3.3)  # 60 cm 16:10 panel, screen 1440x900 aspect


def monitor_mats(screen_emit=0.0):
    return dict(alu=anodized("MonAlu", (0.015, 0.0125, 0.021), rough=(0.26, 0.4)),
                bez=principled("MonBezel", (0.002, 0.002, 0.003), rough=0.12, coat=1.0), scr=_scr("MonScreen", screen_emit))


def build_monitor(M):
    W, H, T, SW, SH, PZ = (MON[k] for k in ("W", "H", "T", "SW", "SH", "PZ"))
    head_ = rounded_box("Monitor", W, H, T, 0.07, 0.02, seg_c=6, seg_e=2, mat=M["alu"])
    head_.data.materials.append(M["bez"])
    assign_by_normal(head_, lambda n: 1 if n.z > 0.95 else None)
    back = rounded_box("mback", 3.4, 2.2, 0.24, 0.3, 0.07, loc=(0, -0.2, -T / 2 - 0.1), seg_c=8, seg_e=3, mat=M["alu"])
    scr = rounded_rect_plane("Monitor_Screen", SW, SH, 0.02, T / 2 + 0.0015, segs=3, mat=M["scr"])
    transform_mesh(scr, Matrix.Translation((0, 0.05, 0)))
    up = Matrix.Translation((0, 0, PZ)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    for o in (head_, back, scr):
        transform_mesh(o, up)
    neck = rounded_box("neck", 0.55, 0.2, PZ - 0.2, 0.08, 0.03, loc=(0, 0.33, (PZ - 0.2) / 2 + 0.06), seg_c=4, seg_e=2, mat=M["alu"])
    foot = rounded_box("foot", 2.6, 1.9, 0.08, 0.35, 0.025, loc=(0, 0.25, 0.04), seg_c=8, seg_e=2, mat=M["alu"])
    mon = join([head_, back, neck, foot], "Monitor")
    scr.parent = mon
    smooth(mon, 40)
    return mon, scr


def head(script_file):
    sys.path.insert(0, os.path.dirname(os.path.abspath(script_file)))
    reset()
    setup_cycles(SAMPLES)
