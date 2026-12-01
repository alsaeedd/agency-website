"""Shared helpers for the RAL 3D pipeline (Blender 4.2+ / 5.x, run headless).

Each asset script: build geometry with "look" materials -> studio light rig ->
UV unwrap into one atlas -> Cycles COMBINED bake (float) -> auto-exposure +
tonemap -> PNG -> swap to a single baked material -> export raw GLB to art/3d/out/raw.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # art/3d
OUT = os.path.join(ROOT, "out")


def log(*a):
    print("[ral3d]", *a, flush=True)


def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return dict(x.split("=", 1) for x in a if "=" in x)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=128):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False  # bakes ignore the denoiser anyway
    dev = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                prefs.compute_device_type = t
            except TypeError:
                continue
            try:
                prefs.refresh_devices()
            except AttributeError:
                prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == t]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == t
                sc.cycles.device = "GPU"
                dev = f"{t} ({gpus[0].name})"
                break
    except Exception as e:  # noqa: BLE001
        log("GPU setup failed, using CPU:", e)
    log("cycles device:", dev)
    return dev


# ---------- materials ----------
def _nodes(owner):
    try:
        owner.use_nodes = True
    except Exception:  # noqa: BLE001  (5.x: always on / deprecated)
        pass
    return owner.node_tree


def principled(name, color, metallic=0.0, rough=0.5, coat=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name)
    nt = _nodes(m)
    p = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if p is None:
        nt.nodes.clear()
        p = nt.nodes.new("ShaderNodeBsdfPrincipled")
        o = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(p.outputs[0], o.inputs["Surface"])
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.03
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = emit_strength
    m["_bsdf"] = p.name
    return m


def bsdf(m):
    return m.node_tree.nodes[m["_bsdf"]]


# ---------- geometry ----------
def bm_to_obj(name, bm, mat=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def rounded_box(name, sx, sy, sz, rc, re, loc=(0, 0, 0), seg_c=8, seg_e=3, mat=None, profile=0.5, drop_bottom=False):
    """Box with rounded vertical corners (radius rc) and softened top/bottom edges (re)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    if rc > 0:
        ve = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.9]
        bmesh.ops.bevel(bm, geom=ve, offset=rc, offset_type="OFFSET", segments=seg_c, profile=profile,
                        affect="EDGES", clamp_overlap=True)
    if re > 0:
        he = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > math.radians(60)]
        bmesh.ops.bevel(bm, geom=he, offset=re, offset_type="OFFSET", segments=seg_e, profile=0.5,
                        affect="EDGES", clamp_overlap=True)
    if drop_bottom:
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.99], context="FACES")
    bmesh.ops.translate(bm, vec=Vector(loc), verts=bm.verts)
    return bm_to_obj(name, bm, mat)


def cylinder(name, r, depth, loc, segs=24, mat=None, axis="Z"):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=depth)
    if axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    bmesh.ops.translate(bm, vec=Vector(loc), verts=bm.verts)
    return bm_to_obj(name, bm, mat)


def rounded_rect_plane(name, w, h, r, z, segs=6, normal_up=True, mat=None):
    """Flat rounded-rect ngon with UVs mapped 0..1 over its bounds (screen surfaces)."""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(segs + 1):
            a = math.radians(a0 + 90 * i / segs)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z)) for x, y in pts]
    f = bm.faces.new(vs if normal_up else list(reversed(vs)))
    bmesh.ops.triangulate(bm, faces=[f])
    uv = bm.loops.layers.uv.new("UVMap")
    for face in bm.faces:
        for lp in face.loops:
            lp[uv].uv = ((lp.vert.co.x + w / 2) / w, (lp.vert.co.y + h / 2) / h)
    return bm_to_obj(name, bm, mat)


def assign_by_normal(ob, rule):
    """rule(normal) -> material index or None."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for f in bm.faces:
        i = rule(f.normal)
        if i is not None:
            f.material_index = i
    bm.to_mesh(ob.data)
    bm.free()


def smooth(ob, angle=40):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if not e.is_manifold or e.calc_face_angle(0) > math.radians(angle):
            e.smooth = False
    bm.to_mesh(ob.data)
    bm.free()


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]


def transform_mesh(ob, mat4):
    ob.data.transform(mat4)
    ob.data.update()


def logo_object(name, width, extrude, bevel, bevel_res=2, res_u=3, corner_deg=38):
    """RAL wordmark from the traced contours (art/3d/src/logo_contours.json) -> mesh object."""
    data = json.load(open(os.path.join(ROOT, "src", "logo_contours.json")))
    cu = bpy.data.curves.new(name + "_cu", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = bevel_res
    cu.resolution_u = res_u
    cu.offset = -bevel * 0.5 if bevel else 0
    for pts in data["contours"]:
        P = [Vector((x * width, y * width, 0)) for x, y in pts]
        n = len(P)
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(n - 1)
        sp.use_cyclic_u = True
        for i, bp in enumerate(sp.bezier_points):
            bp.co = P[i]
        for i, bp in enumerate(sp.bezier_points):
            d1, d2 = P[i] - P[i - 1], P[(i + 1) % n] - P[i]
            sharp = d1.length < 1e-6 or d2.length < 1e-6 or math.degrees(d1.angle(d2)) > corner_deg
            bp.handle_left_type = bp.handle_right_type = "VECTOR" if sharp else "AUTO"
    cob = bpy.data.objects.new(name + "_curve", cu)
    bpy.context.scene.collection.objects.link(cob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(cob.evaluated_get(dg))
    bpy.data.objects.remove(cob)
    me.name = name
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(me)
    bm.free()
    return ob


# ---------- lighting ----------
def world_gradient(bottom=(0.002, 0.001, 0.004), horizon=(0.05, 0.015, 0.11), top=(0.16, 0.12, 0.26)):
    w = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = w
    nt = _nodes(w)
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*bottom, 1)
    els[1].position, els[1].color = 1.0, (*top, 1)
    mid = els.new(0.5)
    mid.color = (*horizon, 1)
    bg = nt.nodes.new("ShaderNodeBackground")
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs["Surface"])


def area(name, loc, target, energy, size, color=(1, 1, 1), size_y=None):
    li = bpy.data.lights.new(name, "AREA")
    li.energy, li.color, li.size = energy, color, size
    if size_y:
        li.shape, li.size_y = "RECTANGLE", size_y
    ob = bpy.data.objects.new(name, li)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


def studio(s=1.0):
    """Front is -Y, up is +Z. Lavender key + top softbox, vivid-purple rim right, lavender rim left."""
    world_gradient()
    area("Key", (-3 * s, -4 * s, 5 * s), (0, 0, 0), 900 * s * s, 3 * s, (1.0, 0.95, 1.0))
    area("Top", (0, 0.5 * s, 6 * s), (0, 0, 0), 700 * s * s, 5 * s, (0.86, 0.8, 1.0))
    area("RimPurple", (4.5 * s, 3 * s, 1.8 * s), (0, 0, 0.3 * s), 1600 * s * s, 1.2 * s, (0.71, 0.31, 1.0), 4 * s)
    area("RimLav", (-4.5 * s, 2.5 * s, 1.5 * s), (0, 0, 0.3 * s), 700 * s * s, 1.0 * s, (0.65, 0.55, 0.98), 4 * s)
    area("Fill", (0, -6 * s, 0.6 * s), (0, 0, 0.3 * s), 260 * s * s, 4 * s, (0.82, 0.77, 0.91))


# ---------- unwrap / bake / export ----------
def unwrap(objs, margin=0.003, angle=60):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name="UVMap")
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin)
    bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")


def _tonemap_to_png(fimg, name, size, gain=1.2):
    px = np.empty(size * size * 4, np.float32)
    fimg.pixels.foreach_get(px)
    rgb = px.reshape(-1, 4)[:, :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    lit = lum[lum > 1e-5]
    ref = float(np.percentile(lit, 99.5)) if lit.size else 1.0
    x = np.maximum(rgb, 0) * (gain / max(ref, 1e-6))
    x = x * (1 + x / 4.0) / (1 + x)  # extended Reinhard, white point 2
    x = np.clip(x, 0, 1)
    srgb = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)
    out = np.ones((size * size, 4), np.float32)
    out[:, :3] = srgb
    img = bpy.data.images.new(name + "_baked", size, size, alpha=False)
    img.pixels.foreach_set(out.ravel())
    os.makedirs(os.path.join(OUT, "tex"), exist_ok=True)
    path = os.path.join(OUT, "tex", name + ".png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    log(f"baked {name}: {size}px exposure-ref={ref:.3f} -> {os.path.getsize(path) / 1e6:.2f} MB png")
    return img


def bake(objs, name, size, margin=12, gain=1.2):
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
    return _tonemap_to_png(fimg, name, size, gain)


def apply_baked(objs, img, name):
    m = bpy.data.materials.new("Baked_" + name)
    nt = _nodes(m)
    nt.nodes.clear()
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = 1.0
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    nt.links.new(p.outputs[0], o.inputs["Surface"])
    for ob in objs:
        ob.data.materials.clear()
        ob.data.materials.append(m)
        ob.data.polygons.foreach_set("material_index", [0] * len(ob.data.polygons))
    return m


def tris(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


def export(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    os.makedirs(os.path.join(OUT, "raw"), exist_ok=True)
    path = os.path.join(OUT, "raw", filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True,
                              export_apply=True, export_yup=True, export_image_format="AUTO",
                              export_cameras=False, export_lights=False)
    log(f"exported {filename}: {tris(objs)} tris, {os.path.getsize(path) / 1e6:.2f} MB raw")


def export_tiers(objs, name, img, sizes):
    """Export one raw GLB per texture tier (name@<size>.glb). Downscaling happens here in Blender,
    which keeps the Node side free of sharp/libvips (its resize path is flaky on Windows)."""
    tex = next(n for n in bpy.data.materials["Baked_" + name].node_tree.nodes if n.type == "TEX_IMAGE")
    full = img.size[0]
    for s in sorted(set(sizes), reverse=True):
        im = img
        if s != full:
            im = img.copy()
            im.name = f"{name}_{s}"
            im.scale(s, s)
            im.filepath_raw = os.path.join(OUT, "tex", f"{name}_{s}.png")
            im.file_format = "PNG"
            im.save()
        tex.image = im
        export(objs, f"{name}@{s}.glb")
