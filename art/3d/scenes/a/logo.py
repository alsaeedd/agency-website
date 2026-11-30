"""RAL wordmark as deep dark glass: near-black violet body, bright baked bevel band and lavender walls, fake
refraction (normal-offset noise) + inner gradient + one soft streak. Reads correctly on an unlit material."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
g = fake_glass("LogoGlass", body=(0.018, 0.004, 0.045), axis="y",
               stops=[(0.0, (0.26, 0.2, 0.5)), (0.3, (0.44, 0.36, 0.78)), (0.64, (1.55, 1.36, 1.7)),
                      (0.84, (0.08, 0.022, 0.2)), (1.0, (0.018, 0.004, 0.045))],
               env=0.22, streak=0.16, grad=0.14)
ob = logo_object("RAL_Logo", 2.4, 0.07, 0.018, bevel_res=2, res_u=3)
ob.data.materials.clear()
ob.data.materials.append(g)
transform_mesh(ob, Matrix.Rotation(math.pi / 2, 4, "X"))  # stand up, face -Y (glTF +Z)
smooth(ob, 35)
ral_rig(1.2, center=(0, 0, 0.4))
unwrap([ob], margin=0.004, angle=50)
img, _ = tonemap(bake_lin([ob], "logo", 2048), "logo")
apply_baked([ob], img, "logo")
export_tiers_a([ob], "logo", [(bpy.data.materials["Baked_logo"], img, {"desktop": 1024, "mobile": 512})])
