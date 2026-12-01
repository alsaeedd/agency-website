"""Trace the RAL wordmark PNG (alpha mask) into polygon contours for Blender.

Run with system Python (needs Pillow-free OpenCV + numpy):
    python art/3d/trace_logo.py [path/to/logo.png] [preview.png]
Writes art/3d/src/logo_contours.json (committed, so the Blender step needs no OpenCV).
"""
import json, os, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else r"C:/Users/Suhaib/Desktop/RAL/Brand/RAL/Logo with no Background (2).png"
PREVIEW = sys.argv[2] if len(sys.argv) > 2 else None
UP = 4  # supersample before thresholding so curves come out smooth

img = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)
alpha = img[:, :, 3] if img.ndim == 3 and img.shape[2] == 4 else 255 - cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
big = cv2.resize(alpha, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC)
big = cv2.GaussianBlur(big, (0, 0), UP * 0.8)
_, mask = cv2.threshold(big, 127, 255, cv2.THRESH_BINARY)
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((UP * 2, UP * 2), np.uint8))

contours, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
min_area = (mask.shape[0] * 0.004) ** 2
keep = [c for c in contours if cv2.contourArea(c) > min_area]
xs = np.concatenate([c[:, 0, 0] for c in keep]); ys = np.concatenate([c[:, 0, 1] for c in keep])
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
w = float(x1 - x0); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2

out = []
for c in keep:
    p = cv2.approxPolyDP(c, UP * 0.45, True)[:, 0, :].astype(float)
    # normalise: width 1.0, centred, Y up
    pts = [[round((x - cx) / w, 5), round(-(y - cy) / w, 5)] for x, y in p]
    out.append(pts)

json.dump({"source": os.path.basename(SRC), "aspect": round((y1 - y0) / w, 4), "contours": out},
          open(os.path.join(HERE, "src", "logo_contours.json"), "w"))
print(f"contours={len(out)} points={sum(len(c) for c in out)} aspect={(y1-y0)/w:.3f}")

if PREVIEW:
    prev = np.zeros((400, 1000, 3), np.uint8)
    for pts in out:
        poly = np.array([[500 + x * 900, 200 - y * 900] for x, y in pts], np.int32)
        cv2.polylines(prev, [poly], True, (250, 139, 167), 2)
    cv2.imwrite(PREVIEW, prev)
