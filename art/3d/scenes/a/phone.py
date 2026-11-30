"""Scene 3 desk phone (also usable in 4): dark titanium frame, frosted violet back. Phone_Screen UV 0..1 at
exactly 390:844. Upright, screen faces glTF +Z."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
body, screen = build_phone(phone_mats())
ral_rig(0.55, center=(0, 0, 0))
unwrap([body])
img, _ = tonemap(bake_lin([body], "phone", 1024), "phone")
apply_baked([body], img, "phone")
export_tiers_a([body, screen], "phone", [(bpy.data.materials["Baked_phone"], img, {"desktop": 1024, "mobile": 512})])
