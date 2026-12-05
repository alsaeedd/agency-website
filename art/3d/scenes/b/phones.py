"""Scene 4 asset: four DIFFERENT phone models (shape only, never a brand mark), one per S4 slot, plus the RAL HR
phone in scene 6 reuses model 1. Each model i ships S4_P<i> (baked body), S4_P<i>_Screen (UV 0..1, cover-fit at
runtime), S4_P<i>_Cam (front camera: island or punch-hole) and S4_P<i>_Dot (mint notify dot), all centred on the
origin in the same local frame. Keep MODELS in sync with PHONE_MODELS in src/three/world.ts (screen w/h, radius).

  0  iPhone Pro look: dark titanium, flat sides, Dynamic Island pill, square camera bump with 3 lenses
  1  Galaxy S Ultra look: squarer corners, thin bezels, centre punch-hole, 3 lenses stacked down the back
  2  Pixel look: rounder body, centre punch-hole, full-width camera bar across the back, lilac frame
  3  Galaxy Z Flip look (open): taller 22:9 screen, hinge knuckles at mid-height, cover screen on the back

Bake: each body is baked alone (the other models parked far away) into its own quadrant of one 2x2 atlas, so no
model shades another and every model keeps the old single-phone texel density at 2x the atlas size."""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b_common import *  # noqa: E402,F403
import common as C  # noqa: E402

SIZE, SIZES, SAMPLES = opts()
C.reset()
C.setup_cycles(SAMPLES)
R = 844 / 390

MODELS = [
    dict(PW=0.74, PH=1.60, PT=0.080, RC=0.110, RE=0.022, SW=0.690, SH=0.690 * R, SR=0.085, cam="island"),
    dict(PW=0.76, PH=1.62, PT=0.084, RC=0.050, RE=0.026, SW=0.725, SH=0.725 * R, SR=0.035, cam="hole"),
    dict(PW=0.74, PH=1.60, PT=0.088, RC=0.130, RE=0.034, SW=0.685, SH=0.685 * R, SR=0.100, cam="hole"),
    dict(PW=0.69, PH=1.65, PT=0.068, RC=0.085, RE=0.020, SW=0.645, SH=0.645 * 2.42, SR=0.070, cam="hole"),
]

lens = premium("Lens", (0.01, 0.008, 0.02), metallic=0.0, rough=0.04, coat=1.0, edge_k=9.0, radius=0.004, bump=0)
gl = premium("FrontGlass", (0.004, 0.003, 0.008), metallic=0.0, rough=0.05, coat=1.0, grain=0.02, edge_k=0, bump=0)
blackglass = premium("CoverGlass", (0.006, 0.005, 0.01), metallic=0.0, rough=0.08, coat=1.0, grain=0.02, edge_k=3.0, bump=0)
flash = flat("Flash", (0.55, 0.5, 0.42))
hinge = premium("Hinge", (0.03, 0.028, 0.04), metallic=0.95, rough=0.3, scale=80, edge_k=6.0, radius=0.006)
FRAMES = [
    premium("Titanium", (0.10, 0.085, 0.13), metallic=0.92, rough=0.30, scale=60, edge_k=7.0, radius=0.010),
    premium("TitaniumGray", (0.30, 0.29, 0.34), metallic=0.95, rough=0.34, scale=80, edge_k=4.0, radius=0.012),
    premium("Lilac", (0.36, 0.26, 0.52), metallic=0.9, rough=0.3, scale=70, edge_k=4.0, radius=0.014),
    premium("Violet", (0.13, 0.06, 0.24), metallic=0.92, rough=0.28, scale=60, edge_k=6.5, radius=0.010),
]
BACKS = [
    premium("BackGlass", (0.035, 0.022, 0.06), metallic=0.25, rough=0.42, grain=0.18, scale=140, edge_k=0),
    premium("BackPhantom", (0.012, 0.009, 0.02), metallic=0.1, rough=0.12, coat=1.0, grain=0.04, edge_k=0, bump=0),
    premium("BackPorcelain", (0.30, 0.26, 0.38), metallic=0.05, rough=0.5, grain=0.12, scale=120, edge_k=0),
    premium("BackLilac", (0.10, 0.055, 0.18), metallic=0.2, rough=0.45, grain=0.15, scale=140, edge_k=0),
]
cam_black = C.principled("IslandBlack", (0.002, 0.001, 0.004), rough=0.1)
scr_mat = C.principled("ScreenDim", (0.02, 0.015, 0.04))
mint = flat("MintLive", MINT, MINT, 4.0)


def at(ob, x, y, z=0.0):
    C.transform_mesh(ob, Matrix.Translation((x, y, z)))
    return ob


def keys(i, PW, PT, ti, spec):
    """spec: (side, y, length); side -1 left, 1 right."""
    return [C.rounded_box(f"K{i}_{k}", 0.02, h, PT * 0.38, 0.009, 0.004, loc=(s * (PW / 2 + 0.004), y, 0), mat=ti)
            for k, (s, y, h) in enumerate(spec)]


def lens_ring(n, r, x, y, z, ti, ring=0.014):
    return [C.cylinder(f"{n}r", r + ring, 0.014, (x, y, z), segs=28, mat=ti),
            C.cylinder(f"{n}l", r, 0.016, (x, y, z - 0.004), segs=28, mat=lens)]


def build(i, M):
    PW, PH, PT, RC, RE = M["PW"], M["PH"], M["PT"], M["RC"], M["RE"]
    SW, SH, SR = M["SW"], M["SH"], M["SR"]
    ti, bk = FRAMES[i], BACKS[i]
    zb = -PT / 2
    body = C.rounded_box(f"S4_P{i}", PW, PH, PT, RC, RE, mat=ti, seg_c=10, seg_e=4)
    front = C.rounded_rect_plane(f"F{i}", PW - 0.016, PH - 0.016, RC - 0.008, PT / 2 + 0.0005, segs=10, mat=gl)
    parts = [front]
    smoothed = [body]
    if i == 0:  # square bump, three lenses in a triangle, action + volume left, power right
        parts.append(C.rounded_rect_plane(f"B{i}", PW - 0.016, PH - 0.016, RC - 0.008, zb - 0.0005, segs=10, normal_up=False, mat=bk))
        bump_ = C.rounded_box(f"Bump{i}", 0.30, 0.30, 0.02, 0.07, 0.008, loc=(-PW / 2 + 0.2, PH / 2 - 0.2, zb - 0.009), mat=ti)
        smoothed.append(bump_)
        parts.append(bump_)
        for k, (x, y) in enumerate(((0.14, 0.14), (0.26, 0.14), (0.14, 0.26))):
            le = C.cylinder(f"L{i}_{k}", 0.048, 0.03, (-PW / 2 + x, PH / 2 - y, zb - 0.022), segs=20, mat=lens)
            smoothed.append(le)
            parts.append(le)
        ks = keys(i, PW, PT, ti, ((-1, 0.40, 0.08), (-1, 0.24, 0.14), (-1, 0.06, 0.14), (1, 0.18, 0.24)))
    elif i == 1:  # glossy back, no bump: three big rings down the left, a small lens + flash beside them
        parts.append(C.rounded_rect_plane(f"B{i}", PW - 0.016, PH - 0.016, RC - 0.008, zb - 0.0005, segs=10, normal_up=False, mat=bk))
        x0, y0 = -PW / 2 + 0.16, PH / 2 - 0.17
        for k in range(3):
            parts += lens_ring(f"L{i}_{k}", 0.05, x0, y0 - k * 0.155, zb - 0.007, ti)
        parts += lens_ring(f"L{i}_s", 0.028, x0 + 0.14, y0 - 0.02, zb - 0.006, ti, ring=0.008)
        parts.append(C.cylinder(f"Fl{i}", 0.018, 0.006, (x0 + 0.14, y0 - 0.13, zb - 0.003), segs=16, mat=flash))
        ks = keys(i, PW, PT, ti, ((1, 0.34, 0.20), (1, 0.10, 0.11)))
    elif i == 2:  # porcelain back, a full-width camera bar with a dark glass window holding two lenses + flash
        parts.append(C.rounded_rect_plane(f"B{i}", PW - 0.016, PH - 0.016, RC - 0.008, zb - 0.0005, segs=10, normal_up=False, mat=bk))
        yb = PH / 2 - 0.29
        bar = C.rounded_box(f"Bar{i}", PW - 0.004, 0.19, 0.03, 0.09, 0.012, loc=(0, yb, zb - 0.012), mat=ti, seg_c=10)
        win = C.rounded_box(f"Win{i}", 0.46, 0.11, 0.006, 0.055, 0.002, loc=(0, yb, zb - 0.028), mat=blackglass, seg_c=10)
        smoothed += [bar, win]
        parts += [bar, win]
        for k, x in enumerate((-0.14, -0.03)):
            parts.append(C.cylinder(f"L{i}_{k}", 0.036, 0.006, (x, yb, zb - 0.0315), segs=24, mat=lens))
        parts.append(C.cylinder(f"Fl{i}", 0.016, 0.004, (0.13, yb, zb - 0.0315), segs=16, mat=flash))
        ks = keys(i, PW, PT, ti, ((1, 0.32, 0.12), (1, 0.08, 0.24)))
    else:  # open flip: hinge knuckles at mid-height, a hinge band across the back, the cover screen on the top half
        lo = C.rounded_rect_plane(f"B{i}", PW - 0.016, PH / 2 - 0.08, RC - 0.008, zb - 0.0005, segs=10, normal_up=False, mat=bk)
        parts.append(at(lo, 0, -PH / 4 - 0.03))
        cover = C.rounded_rect_plane(f"Cv{i}", PW - 0.04, PH / 2 - 0.1, 0.07, zb - 0.0012, segs=10, normal_up=False, mat=blackglass)
        parts.append(at(cover, 0, PH / 4 + 0.03))
        band = C.rounded_box(f"Band{i}", PW - 0.012, 0.1, 0.006, 0.02, 0.002, loc=(0, 0, zb - 0.002), mat=hinge, seg_c=4)
        parts.append(band)
        for s in (-1, 1):
            hk = C.rounded_box(f"H{i}_{s}", 0.034, 0.19, PT * 0.96, 0.012, 0.006, loc=(s * (PW / 2 + 0.006), 0, 0), mat=hinge, seg_c=4)
            smoothed.append(hk)
            parts.append(hk)
        for k, y in enumerate((PH / 2 - 0.12, PH / 2 - 0.24)):
            parts += lens_ring(f"L{i}_{k}", 0.036, -PW / 2 + 0.11, y, zb - 0.008, ti, ring=0.01)
        ks = keys(i, PW, PT, ti, ((1, 0.38, 0.17), (1, 0.18, 0.09)))
    for o in smoothed + ks:
        C.smooth(o, 50)
    body = C.join([body, *parts, *ks], f"S4_P{i}")
    C.transform_mesh(body, UP)

    scr = screen(f"S4_P{i}_Screen", SW, SH, SR, PT / 2 + 0.0009, scr_mat)
    if M["cam"] == "island":
        cam = C.rounded_rect_plane(f"S4_P{i}_Cam", 0.2, 0.055, 0.0275, PT / 2 + 0.0055, segs=8, mat=cam_black)
        at(cam, 0, SH / 2 - 0.06)
    else:
        cam = C.cylinder(f"S4_P{i}_Cam", 0.018, 0.001, (0, SH / 2 - 0.045, PT / 2 + 0.005), segs=24, mat=cam_black)
    C.transform_mesh(cam, UP)
    dot = C.cylinder(f"S4_P{i}_Dot", 0.022, 0.006, (SW / 2 - 0.07, SH / 2 - 0.06, PT / 2 + 0.003), segs=20, mat=mint)
    C.transform_mesh(dot, UP)
    return body, [scr, cam, dot]


models = [build(i, M) for i, M in enumerate(MODELS)]
rig(1.2, (0, 0, 0))

half = SIZE // 2
atlas = np.zeros((SIZE, SIZE, 4), np.float32)
atlas[..., 3] = 1
bpy.context.scene.render.bake.margin = 8
for i, (body, extra) in enumerate(models):
    for j, (b2, e2) in enumerate(models):  # park every other model far away: nothing shades this one
        for o in (b2, *e2):
            o.location = (0, 0, 0) if j == i else (60.0 * (j + 1), 0, 0)
    C.unwrap([body], margin=0.008)
    fimg = bpy.data.images.new(f"phone{i}_lin", half, half, alpha=False, float_buffer=True)
    for slot in body.material_slots:
        nt = slot.material.node_tree
        n = nt.nodes.get("BakeTarget")
        if n is None:
            n = nt.nodes.new("ShaderNodeTexImage")
            n.name = "BakeTarget"
        n.image = fimg
        nt.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.bake(type="COMBINED", margin=8, use_clear=True)
    px = np.empty(half * half * 4, np.float32)
    fimg.pixels.foreach_get(px)
    qx, qy = i % 2, i // 2
    atlas[qy * half:(qy + 1) * half, qx * half:(qx + 1) * half] = px.reshape(half, half, 4)
    uv = body.data.uv_layers.active.data
    co = np.empty(len(uv) * 2, np.float32)
    uv.foreach_get("uv", co)
    co = co.reshape(-1, 2) * 0.5 + np.array([qx * 0.5, qy * 0.5], np.float32)
    uv.foreach_set("uv", co.ravel())
    C.log(f"phone {i} baked into quadrant {qx},{qy}")
for body, extra in models:
    for o in (body, *extra):
        o.location = (0, 0, 0)

big = bpy.data.images.new("phones_lin", SIZE, SIZE, alpha=False, float_buffer=True)
big.pixels.foreach_set(atlas.ravel())
img = C._tonemap_to_png(big, "phones", SIZE, 1.2)
bodies = [m[0] for m in models]
extras = [o for m in models for o in m[1]]
C.apply_baked(bodies, img, "phones")
C.export_tiers(bodies + extras, "phones", img, SIZES)
C.log(f"phones: {C.tris(bodies + extras)} tris total")
