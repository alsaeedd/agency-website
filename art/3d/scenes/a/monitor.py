"""Scene 3 monitor (generic, unbranded): 60 cm 16:10 panel on a neck + foot. Monitor_Screen UV 0..1 at 1.6
(1440x900); tall full-page shots scroll with texture.repeat.y = 900/H and offset.y."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

head(__file__)
mon, scr = build_monitor(monitor_mats())
ral_rig(2.2, center=(0, 0, 2.6))
unwrap([mon])
img, _ = tonemap(bake_lin([mon], "monitor", 2048), "monitor")
apply_baked([mon], img, "monitor")
export_tiers_a([mon, scr], "monitor", [(bpy.data.materials["Baked_monitor"], img, {"desktop": 1024, "mobile": 512})])
