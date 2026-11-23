# -*- coding: utf-8 -*-
# paper_make4.py -- patch-transplant the bottom-right watermark from a clean same-row region (keeps native tileable edges + horizontal laid lines)
from PIL import Image

SRC = r"A:\如是AI\shamayin\nuwa-2.0\web\assets\paper-raw2.png"
DST = r"A:\如是AI\shamayin\nuwa-2.0\web\assets\paper-rushi.png"
N = 1024

img = Image.open(SRC).convert("RGB").resize((N, N), Image.LANCZOS)
px = img.load()

# watermark zone (bottom-right, generous): x 700..1024, y 740..1024
WX0, WY0, WX1, WY1 = 700, 740, 1024, 1024
# clean source: same rows (laid lines are horizontal -> y alignment preserved), x 60..384
SX0 = 60
W, H = WX1 - WX0, WY1 - WY0
FE = 36  # feather px

def feather(dx, dy):
    fx = min(dx, W - 1 - dx) / FE
    fy = min(dy, H - 1 - dy) / FE
    f = min(1.0, max(0.0, min(fx, fy)))
    return f * f * (3 - 2 * f)

for dy in range(H):
    for dx in range(W):
        f = feather(dx, dy)
        sx, sy = SX0 + dx, WY0 + dy
        r1, g1, b1 = px[WX0 + dx, WY0 + dy]
        r2, g2, b2 = px[sx, sy]
        px[WX0 + dx, WY0 + dy] = tuple(int(v1 * (1 - f) + v2 * f + 0.5) for v1, v2 in ((r1, r2), (g1, g2), (b1, b2)))

# normalize brightness to 234
tot = 0
for y in range(0, N, 4):
    for x in range(0, N, 4):
        r, g, b = px[x, y]
        tot += 0.299 * r + 0.587 * g + 0.114 * b
mean = tot / ((N // 4) ** 2)
gain = min(1.35, max(0.75, 234.0 / max(1.0, mean)))
print("mean_before=%.1f gain=%.3f" % (mean, gain))
for y in range(N):
    for x in range(N):
        r, g, b = px[x, y]
        px[x, y] = tuple(min(255, max(0, int(v * gain + 0.5))) for v in (r, g, b))
img.save(DST, optimize=True)
print("saved " + DST)
