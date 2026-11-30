"""Scene 3 studio desk + props (keyboards, mice): 4.4 m dark glossy desk, top surface at z=0. Baked with the
3 monitors, the laptop and the phone in place (their shadows, AO and purple screen spill land on the desk);
only the desk ships. Layout (glTF coords) is in assets.json so runtime placement matches the bake."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
L, D, T = 44.0, 8.0, 0.4
MX = (-15.0, -7.0, 1.0)
top = anodized("DeskTop", (0.009, 0.007, 0.013), rough=(0.16, 0.34), metallic=0.0, coat=0.7, fine=45.0, tint=0.12, bump=0.0)
leg = anodized("DeskLeg", (0.012, 0.01, 0.017))
kbd = anodized("Kbd", (0.016, 0.013, 0.022))
mouse = anodized("Mouse", (0.014, 0.012, 0.02), rough=(0.2, 0.3))
kt = principled("KeyTop", (0.01, 0.009, 0.014), rough=0.5)
N = kt.node_tree.nodes
br, tc = N.new("ShaderNodeTexBrick"), N.new("ShaderNodeTexCoord")
br.offset = 0.25
for k, v in (("Scale", 1.72), ("Mortar Size", 0.025), ("Brick Width", 0.5), ("Row Height", 0.47)):
    br.inputs[k].default_value = v
br.inputs["Color1"].default_value = (0.016, 0.014, 0.022, 1)
br.inputs["Color2"].default_value = (0.012, 0.01, 0.017, 1)
br.inputs["Mortar"].default_value = (0.002, 0.0015, 0.003, 1)
kt.node_tree.links.new(tc.outputs["Object"], br.inputs["Vector"])
kt.node_tree.links.new(br.outputs["Color"], bsdf(kt).inputs["Base Color"])
parts = [rounded_box("Desk", L, D, T, 0.08, 0.06, loc=(0, 0, -T / 2), seg_c=4, seg_e=3, mat=top)]
for sx in (-1, 1):
    for sy in (-1, 1):
        parts.append(rounded_box("leg", 0.45, 0.45, 7.2, 0.06, 0.02, loc=(sx * (L / 2 - 1.6), sy * (D / 2 - 0.9), -T - 3.6), seg_c=3, seg_e=1, mat=leg))
parts.append(rounded_box("beam", L - 3.4, 0.3, 0.5, 0.04, 0.02, loc=(0, D / 2 - 0.9, -T - 0.4), seg_c=2, seg_e=1, mat=leg))
for x in MX:
    k = rounded_box("kbd", 4.4, 1.35, 0.1, 0.07, 0.03, loc=(x, -2.0, 0.05), seg_c=4, seg_e=2, mat=kbd)
    k.data.materials.append(kt)
    assign_by_normal(k, lambda n: 1 if n.z > 0.97 else None)
    parts += [k, rounded_box("mouse", 0.62, 1.05, 0.3, 0.28, 0.13, loc=(x + 3.0, -2.0, 0.15), seg_c=6, seg_e=4, mat=mouse)]
desk = join(parts, "Desk")
smooth(desk, 40)
# occluders + emitters (not exported): monitors, laptop, phone exactly where assets.json places them
Mm = monitor_mats(screen_emit=3.0)
for x in MX:
    mon, _ = build_monitor(Mm)
    mon.location = (x, 1.6, 0)
base, _, _, _ = build_laptop(laptop_mats(screen_emit=2.5), wire=False)
base.location, base.rotation_euler.z = (9.5, -0.4, 0), math.radians(-8)
ph, _ = build_phone(phone_mats(screen_emit=1.5))
ph.rotation_euler = (math.radians(-90), 0, math.radians(20))
ph.location = (13.4, -2.0, PHONE["PT"] / 2)
world_gradient(bottom=(0.0006, 0.0003, 0.001), horizon=(0.006, 0.0025, 0.013), top=(0.024, 0.016, 0.05))
area("Key", (0, 14, 20), (0, 0, 0), 17000, 48, KEY_LAV, 7)
area("RimBack", (0, 10, 4.5), (0, 0, 1.5), 22000, 48, RIM_PURPLE, 0.35)
area("RimL", (-30, -2, 4), (-10, 0, 1), 6000, 0.6, RIM_LAV, 9)
area("RimR", (30, 1, 4), (10, 0, 1), 9000, 0.6, RIM_PURPLE, 9)
area("Fill", (0, -26, 6), (0, 0, 0), 1200, 40, (0.82, 0.77, 0.91), 6)
unwrap([desk], margin=0.002, angle=60)
img, _ = tonemap(bake_lin([desk], "desk", 2048), "desk", pct=99.5)
apply_baked([desk], img, "desk")
export_tiers_a([desk], "desk", [(bpy.data.materials["Baked_desk"], img, {"desktop": 2048, "mobile": 1024})])
