"""Scenes 2-3 laptop, space-black anodized. Nodes: Laptop_Base, Laptop_Lid (hinge pivot, rotation.x 0 = closed,
baked open at -112deg), Laptop_Screen (UV 0..1, 16:10 = 1440x900), Laptop_Wire + Laptop_LidWire (glTF LINES
for the blueprint half of scene 2)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
base, lid, screen, wires = build_laptop(laptop_mats())
ral_rig(1.0, center=(0, 0.3, 0.5))
unwrap([base, lid])
img, _ = tonemap(bake_lin([base, lid], "laptop", 2048), "laptop")
apply_baked([base, lid], img, "laptop")
export_tiers_a([base, lid, screen, *wires], "laptop", [(bpy.data.materials["Baked_laptop"], img, {"desktop": 2048, "mobile": 1024})], lines=True)
