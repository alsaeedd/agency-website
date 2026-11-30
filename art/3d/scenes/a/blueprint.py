"""Scene 2 blueprint panel: Blueprint_Panel (16:10 card, faces glTF +Z) + a 512 line-art atlas of 6 UI
wireframes (2 cols x 3 rows of 256x160 cells). Default UVs = cell 0; other cells via texture offset
(assets.json lists them, glTF UV space, top-left origin). Unlit + additive at runtime (black = clear)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ralkit import *  # noqa: E402,F401,F403

reset()
S, CW, CH = 1024, 512, 320  # drawn at 2x, averaged down to 512
Acan = np.zeros((S, S, 3), np.float32)
LV, PA, PU = (np.array(c, np.float32) / 255 for c in ((167, 139, 250), (209, 196, 233), (180, 80, 255)))


def put(x0, y0, x1, y1, c, a=1.0):
    x0, x1 = sorted((int(round(x0)), int(round(x1))))
    y0, y1 = sorted((int(round(y0)), int(round(y1))))
    reg = Acan[max(y0, 0):min(y1, S), max(x0, 0):min(x1, S)]
    np.maximum(reg, c * a, out=reg)


def cell(k):
    ox, oy = (k % 2) * CW, (k // 2) * CH

    def rect(x0, y0, x1, y1, c=LV, a=1.0, w=3):
        put(ox + x0, oy + y0, ox + x1, oy + y0 + w, c, a)
        put(ox + x0, oy + y1 - w, ox + x1, oy + y1, c, a)
        put(ox + x0, oy + y0, ox + x0 + w, oy + y1, c, a)
        put(ox + x1 - w, oy + y0, ox + x1, oy + y1, c, a)

    def bar(x, y, w, h=9, c=PA, a=0.85):
        put(ox + x, oy + y, ox + x + w, oy + y + h, c, a)

    def line(x0, y0, x1, y1, c=LV, a=0.8, w=3):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for t in np.linspace(0, 1, n):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            put(ox + x - w / 2, oy + y - w / 2, ox + x + w / 2, oy + y + w / 2, c, a)

    def xbox(x0, y0, x1, y1, a=0.6):
        rect(x0, y0, x1, y1, a=a, w=2)
        line(x0, y0, x1, y1, a=a * 0.45, w=2)
        line(x0, y1, x1, y0, a=a * 0.45, w=2)

    put(ox + 4, oy + 4, ox + CW - 4, oy + CH - 4, PU, 0.05)
    rect(4, 4, CW - 4, CH - 4, a=0.95, w=4)
    return rect, bar, line, xbox


rect, bar, line, xbox = cell(0)  # landing page
bar(28, 26, 64, 12)
for i in range(4):
    bar(300 + i * 44, 29, 30, 6, LV, 0.5)
bar(28, 84, 220, 20)
bar(28, 114, 170, 20)
bar(28, 152, 200, 7, LV, 0.55)
bar(28, 166, 160, 7, LV, 0.55)
rect(28, 194, 132, 224, w=3)
bar(46, 206, 66, 6, LV, 0.8)
xbox(276, 74, 486, 240)
for i in range(3):
    bar(28 + i * 150, 276, 110, 6, LV, 0.35)
rect, bar, line, xbox = cell(1)  # dashboard
rect(16, 16, 112, 304, a=0.55, w=2)
for i in range(7):
    bar(30, 40 + i * 32, 60 - (i % 3) * 10, 7, LV, 0.5 if i else 0.9)
bar(130, 26, 160, 10)
for i in range(3):
    rect(130 + i * 124, 52, 240 + i * 124, 118, a=0.7, w=2)
    bar(144 + i * 124, 66, 50, 7, LV, 0.5)
    bar(144 + i * 124, 86, 70, 14, PA, 0.85)
rect(130, 134, 488, 298, a=0.55, w=2)
pts = [(146 + k * 34, 270 - 90 * (0.5 + 0.5 * math.sin(k * 0.8)) - k * 6) for k in range(11)]
for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
    line(x0, y0, x1, y1, PA, 0.9, 3)
rect, bar, line, xbox = cell(2)  # card grid
for i in range(6):
    x, y = 24 + (i % 3) * 160, 24 + (i // 3) * 146
    rect(x, y, x + 144, y + 132, a=0.7, w=2)
    xbox(x + 10, y + 10, x + 134, y + 76, 0.5)
    bar(x + 10, y + 90, 90, 8)
    bar(x + 10, y + 108, 60, 6, LV, 0.5)
rect, bar, line, xbox = cell(3)  # mobile screens
for j in range(2):
    x = 70 + j * 200
    rect(x, 18, x + 150, 302, a=0.9, w=3)
    bar(x + 55, 28, 40, 6, LV, 0.6)
    xbox(x + 14, 48, x + 136, 128, 0.5)
    for i in range(5):
        rect(x + 14, 140 + i * 30, x + 136, 164 + i * 30, a=0.45, w=2)
        bar(x + 22, 148 + i * 30, 60 - i * 6, 7, PA, 0.7)
rect, bar, line, xbox = cell(4)  # form
bar(28, 28, 180, 16)
for i in range(4):
    bar(28, 70 + i * 52, 70, 6, LV, 0.55)
    rect(28, 82 + i * 52, 300, 108 + i * 52, a=0.6, w=2)
rect(330, 82, 488, 264, a=0.5, w=2)
bar(346, 100, 110, 8)
rect(28, 282, 160, 306, w=3)
rect, bar, line, xbox = cell(5)  # data table
bar(24, 24, 140, 12)
bar(24, 52, 464, 3, LV, 0.7)
for i in range(8):
    y = 66 + i * 30
    for k, wv in enumerate((90, 120, 70, 60)):
        bar(24 + k * 118, y + 8, wv * (0.6 + 0.4 * ((i + k) % 3) / 2), 7, PA if k == 0 else LV, 0.75 if k == 0 else 0.45)
    bar(476, y + 8, 8, 8, PU, 0.9)
lines = Acan.reshape(512, 2, 512, 2, 3).mean(axis=(1, 3))
img = save_png(lines, "blueprint_lines", dither=False)
mat = image_mat("Blueprint", img)
panel = rounded_rect_plane("Blueprint_Panel", 1.6, 1.0, 0.03, 0, segs=4, mat=mat)
uvl = panel.data.uv_layers[0]
for d in uvl.data:
    u0, v0 = d.uv
    d.uv = (u0 * 0.5, 1 - (1 - v0) * (CH / S))
transform_mesh(panel, Matrix.Rotation(math.pi / 2, 4, "X"))
export_tiers_a([panel], "blueprint", [(mat, img, {"desktop": 512, "mobile": 256})])
