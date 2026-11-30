"""RAL wordmark as violet glass. The look is baked as an emissive gradient plus glossy highlights so it
reads under MeshBasicMaterial: bright lavender walls/bevels, vivid purple face, a diagonal glass streak."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F401,F403

A = args()
SIZE = int(A.get("size", 2048))
reset()
setup_cycles(int(A.get("samples", 256)))

m = principled("LogoGlass", (0.12, 0.02, 0.35), rough=0.1, coat=1.0)
nt = m.node_tree
N, L, p = nt.nodes, nt.links.new, bsdf(m)
geo, sep = N.new("ShaderNodeNewGeometry"), N.new("ShaderNodeSeparateXYZ")
ab = N.new("ShaderNodeMath")
ab.operation = "ABSOLUTE"
L(geo.outputs["Normal"], sep.inputs[0])
L(sep.outputs["Y"], ab.inputs[0])  # |Ny|: 1 on the front/back faces, 0 on the extruded walls
ramp = N.new("ShaderNodeValToRGB")
e = ramp.color_ramp.elements
e[0].position, e[0].color = 0.0, (0.97, 0.88, 1.0, 1)   # walls: near-white lavender
e[1].position, e[1].color = 1.0, (0.16, 0.025, 0.5, 1)  # face: deep violet
e.new(0.45).color = (0.6, 0.22, 1.0, 1)
L(ab.outputs[0], ramp.inputs["Fac"])
tc, wave = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeTexWave")
wave.wave_type, wave.bands_direction = "BANDS", "DIAGONAL"
wave.inputs["Scale"].default_value = 0.55
wave.inputs["Distortion"].default_value = 0.0
L(tc.outputs["Object"], wave.inputs["Vector"])
sramp = N.new("ShaderNodeValToRGB")
se = sramp.color_ramp.elements
se[0].position, se[0].color = 0.82, (0, 0, 0, 1)
se[1].position, se[1].color = 1.0, (0.8, 0.65, 1.0, 1)
L(wave.outputs["Fac"], sramp.inputs["Fac"])
add = N.new("ShaderNodeMix")
add.data_type, add.blend_type = "RGBA", "ADD"
add.inputs["Factor"].default_value = 1.0
L(ramp.outputs["Color"], add.inputs[6])
L(sramp.outputs["Color"], add.inputs[7])
L(add.outputs[2], p.inputs["Emission Color"])
p.inputs["Emission Strength"].default_value = 1.4

ob = logo_object("RAL_Logo", 2.4, 0.07, 0.018, bevel_res=3, res_u=4)
ob.data.materials.append(m)
transform_mesh(ob, Matrix.Rotation(math.pi / 2, 4, "X"))  # stand up, face -Y (glTF +Z)
smooth(ob, 35)
studio()
unwrap([ob], margin=0.004, angle=50)
img = bake([ob], "logo", SIZE)
apply_baked([ob], img, "logo")
export_tiers([ob], "logo", img, [int(s) for s in A.get("sizes", str(SIZE)).split(",")])
