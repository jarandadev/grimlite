"""Libro del logo: el icono del Predicador en morado y, en lugar de la cruz,
la tapa lisa, sin la cruz. Genera public/logo-book.webp.

Uso: python scripts/logo-book.py
"""
import numpy as np
from PIL import Image
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
src = ROOT / 'public/characters/preacher_g.webp'
out = ROOT / 'public/logo-book.webp'
hue = 272
im = np.array(Image.open(src).convert('RGBA')).astype(float)
H, W = im.shape[:2]
rgb = im[..., :3] / 255

# 1) Quitar la cruz: píxeles claros dentro de su caja, rellenados con la
#    textura de la tapa desplazada (en varias direcciones hasta dar con tapa).
x0, x1, y0, y1 = 186, 238, 142, 194
light = (im[..., 0] > 95) & (im[..., 1] > 130)
# Solo la cruz: la zona clara conectada a su centro (el marco no se toca).
mask = np.zeros((H, W), bool)
stack = [(160, 212)]
while stack:
    y, x = stack.pop()
    if not (y0 <= y < y1 and x0 <= x < x1) or mask[y, x] or not light[y, x]:
        continue
    mask[y, x] = True
    stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
# Ensanchada para llevarse también el borde suave de la cruz.
m2 = mask.copy()
for dy in range(-3, 4):
    for dx in range(-3, 4):
        m2 |= np.roll(np.roll(mask, dy, 0), dx, 1)
mask = m2
offsets = [(-26, 6), (26, -6), (12, 22), (-12, -22), (-34, 20), (30, 12)]
ys, xs = np.where(mask)
for y, x in zip(ys, xs):
    for dx, dy in offsets:
        sx, sy = x + dx, y + dy
        if not mask[sy, sx] and not light[sy, sx]:
            im[y, x] = im[sy, sx]; break

# 2) Azul → morado: solo los píxeles saturados (las hojas y líneas claras no).
import colorsys
r, g, b = [im[..., i] / 255 for i in range(3)]
mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
hsv = np.vectorize(colorsys.rgb_to_hsv)
h, ss, v = hsv(r, g, b)
sel = (ss > 0.18) & (h > 0.45) & (h < 0.72)
shift = (hue / 360) - 0.555
h2 = np.where(sel, (h + shift) % 1, h)
v2 = np.where(sel, np.minimum(1, v * 1.04), v)
ss = np.where(sel, ss * 0.75, ss)
rr, gg, bb = np.vectorize(colorsys.hsv_to_rgb)(h2, ss, v2)
im[..., 0], im[..., 1], im[..., 2] = rr * 255, gg * 255, bb * 255

base = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA')
# Sin márgenes transparentes: cuadrado ajustado al libro.
l, t, r_, b2 = base.getbbox()
side = max(r_ - l, b2 - t) + 8
cx2, cy2 = (l + r_) // 2, (t + b2) // 2
base = base.crop((cx2 - side // 2, cy2 - side // 2, cx2 + side // 2, cy2 + side // 2))
base.save(out, 'WEBP', quality=90, method=6)
print(out.name, out.stat().st_size, 'bytes')
