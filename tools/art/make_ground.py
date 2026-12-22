"""Packs the ground pictures: assets/tex/ground.webp (5 square layers above each other; left: colour detail around 0.5, right: height) and
assets/tex/tufts.webp (4 grass tufts side by side, grey-green so the ground colour can tint them). Sources: Poly Haven, CC0 (names below).
Usage: python3 tools/art/make_ground.py <folder with the downloaded files>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SRC, N = sys.argv[1].rstrip('/'), 512
LAYERS = [('leafy_grass', 0.55), ('brown_mud_dry', 1.0), ('forest_floor', 0.8), ('stony_dirt_path', 0.7), ('withered_grass', 0.7)]      # grass, soil, forest litter, road gravel, straw
out = np.zeros((N * len(LAYERS), N * 2, 3), np.uint8)
blur = lambda a, s: ndi.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='wrap')
for i, (n, hue) in enumerate(LAYERS):
    c = np.array(Image.open(f'{SRC}/{n}_Diffuse_1k.jpg').convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
    c = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    c = c / (blur(c, 70) + 1e-4) * 0.5; g = c.mean(2, keepdims=True); c = g + (c - g) * hue      # large blotches out (they show the repeat), local detail in
    h = np.array(Image.open(f'{SRC}/{n}_Displacement_1k.png').resize((N, N), Image.LANCZOS)).astype(np.float32); h = h if h.ndim == 2 else h[..., 0]; h = h - blur(h, 40); h = np.clip(0.5 + h / (h.std() * 6), 0, 1)
    out[i * N:(i + 1) * N, :N] = np.clip(c, 0, 1) * 255; out[i * N:(i + 1) * N, N:] = h[..., None] * 255
Image.fromarray(out, 'RGB').save('assets/tex/ground.webp', quality=80, method=6)

col = np.array(Image.open(f'{SRC}/grass_medium_01_Diffuse_2k.png').convert('RGB')).astype(np.float32); dry = np.array(Image.open(f'{SRC}/grass_medium_01_dry_diff_2k.png').convert('RGB').resize((2048, 2048))).astype(np.float32)
al = np.array(Image.open(f'{SRC}/grass_medium_01_Alpha_2k.png').convert('L'))
sheet = Image.new('RGBA', (1024, 256))
for k, (x0, y0, x1, y1, src) in enumerate([(380, 1540, 1010, 1815, col), (460, 1815, 1000, 2015, col), (1170, 1540, 1660, 1760, dry), (1140, 1790, 1580, 2015, dry)]):
    a = al[y0:y1, x0:x1].copy(); l, n = ndi.label(a > 50); big = 1 + int(np.argmax(ndi.sum(a > 50, l, range(1, n + 1)))); a = np.where(ndi.binary_dilation(l == big, iterations=2), a, 0)
    c = src[y0:y1, x0:x1]; m = c[a > 128].mean(0); g = c.mean(2, keepdims=True) / m.mean(); c = 128 * (g * 0.7 + 0.3 * c / m)
    t = Image.fromarray(np.dstack([np.clip(c, 0, 255), a]).astype(np.uint8), 'RGBA'); s = min(240 / t.width, 236 / t.height); t = t.resize((int(t.width * s), int(t.height * s)), Image.LANCZOS); sheet.paste(t, (k * 256 + 128 - t.width // 2, 254 - t.height))
a = np.array(sheet); idx = ndi.distance_transform_edt(a[..., 3] < 100, return_distances=False, return_indices=True); a[..., :3] = a[idx[0], idx[1], :3]
Image.fromarray(a, 'RGBA').save('assets/tex/tufts.webp', quality=82, alpha_quality=88, method=6, exact=True)
