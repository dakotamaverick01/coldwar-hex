"""Builds the trees: assets/tex/foliage.webp (branch and leaf pictures), assets/tex/bark.webp, data/trees.bin, data/trees.json.
Foliage and bark come from photo-scanned CC0 textures by Poly Haven (fir_tree_01, tree_small_02, bark_brown_02, jolcham_oak_bark_01);
the shapes are generated here. Usage: python3 tools/art/make_trees.py <folder with the downloaded 1k/2k PNG files>
Foliage sheet, 2048 x 1024: two spruce branches (512 x 1024 each, base at the bottom), then four leaf clusters (512 x 512)."""
import sys, json, math
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SRC = sys.argv[1].rstrip('/')
rng = np.random.default_rng(1985)
R = lambda a=0.0, b=1.0: float(rng.uniform(a, b))


# ------------------------------------------------------------------ pictures
def load(col, al):
    c = np.array(Image.open(f'{SRC}/{col}').convert('RGB')); a = np.array(Image.open(f'{SRC}/{al}').convert('L'))
    return np.dstack([c, a])

tw = load('fir_tree_01_twig_diff_2k.png', 'fir_tree_01_twig_alpha_2k.png')
lf = load('tree_small_02_leaves_diff_2k.png', 'tree_small_02_leaves_alpha_2k.png')

def cut(sheet, x, y, w, h):
    """One sprite, and nothing of its neighbours: the biggest connected piece inside the box."""
    s = sheet[y:y + h, x:x + w].copy(); l, n = ndi.label(s[..., 3] > 60)
    if n > 1: big = 1 + int(np.argmax(ndi.sum(s[..., 3] > 60, l, range(1, n + 1)))); s[..., 3] = np.where(ndi.binary_dilation(l == big, iterations=2), s[..., 3], 0)
    return Image.fromarray(s, 'RGBA')

TWIGS = [cut(tw, 1334, 80, 589, 678), cut(tw, 385, 93, 495, 547), cut(tw, 623, 817, 699, 774), cut(tw, 1296, 924, 667, 778)]

def leaf_sprites():
    """Single leaves: clean ovals inside the photographed leaves, cut with a leaf-shaped mask."""
    out = []
    for cx, cy, w, h, rot in [(228, 474, 300, 190, 8), (268, 752, 300, 190, 10), (672, 938, 330, 180, -4), (232, 1320, 300, 170, 22), (690, 1190, 300, 190, 6), (300, 1580, 290, 170, 8), (700, 1650, 300, 170, 4), (1595, 795, 260, 150, -8)]:
        p = Image.fromarray(lf[..., :3]).rotate(rot, center=(cx, cy), resample=Image.BICUBIC).crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2)).resize((96, 52), Image.LANCZOS)
        x = np.linspace(-1, 1, 96)[None, :]; y = np.linspace(-1, 1, 52)[:, None]
        half = 0.92 * np.sqrt(np.clip(1 - np.abs(x) ** 1.9, 0, 1)) * (0.86 - 0.14 * x); m = np.clip((half - np.abs(y)) * 14, 0, 1)
        g = np.array(p).astype(np.float32).mean(2); g = g / g[m > .5].mean()
        out.append((g, m))
    return out
LEAVES = leaf_sprites()

def over(dst, spr, x, y):
    dst.alpha_composite(spr, (max(0, int(x)), max(0, int(y)))) if x >= 0 and y >= 0 else dst.alpha_composite(spr.crop((max(0, int(-x)), max(0, int(-y)), spr.width, spr.height)), (max(0, int(x)), max(0, int(y))))

def put_twig(dst, px, py, ang, length, shade):
    """ang: 0 = up. The twig's base sits at (px, py)."""
    t = TWIGS[int(rng.integers(len(TWIGS)))]; s = length / t.height; t = t.resize((max(2, int(t.width * s * R(0.8, 1.05))), max(2, int(length))), Image.LANCZOS)
    a = np.array(t).astype(np.float32); a[..., :3] = 255 * (a[..., :3] / 255) ** 0.86 * shade * 1.04 * np.array([R(0.92, 1.1), 1.0, R(0.85, 1.05)]); t = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    big = Image.new('RGBA', (int(length * 2.3),) * 2); c = big.width // 2; big.alpha_composite(t, (c - t.width // 2, c - t.height)); big = big.rotate(-math.degrees(ang), resample=Image.BICUBIC)
    over(dst, big, px - c, py - c)

def spruce_branch():
    W, H = 768, 1536; im = Image.new('RGBA', (W, H)); L = H * 0.985; jobs = []
    n = 24
    for i in range(n):
        t = (i + 0.4) / n; y = H - 4 - t * L * 0.97
        for sd in (-1, 1):
            reach = W * 0.47 * min(1, (t + 0.10) * 3.4) * (1 - t) ** 0.62 * R(0.72, 1.05) + 26; ang = sd * R(0.85, 1.08) * (1 - 0.35 * t)
            k = max(1, int(reach / 58))
            for q in range(k): jobs.append((R(0, 1) + (q == k - 1) * 0.6, W / 2 + math.sin(ang) * reach * q / k, y - math.cos(ang) * reach * q / k, ang + R(-0.22, 0.22), min(180, reach / k * 1.9 + 34)))
    for i in range(20): jobs.append((1.2 + R(), W / 2 + R(-8, 8), H - 10 - i / 20 * L * 0.93, R(-0.2, 0.2), 130))
    jobs.sort(key=lambda j: j[0])
    for j in jobs: put_twig(im, *j[1:5], 0.66 + 0.40 * min(1.3, j[0]))
    return im.resize((512, 1024), Image.LANCZOS)

def leaf_cluster(n, size, spread, gaps):
    """A branch end about 2.5 m across: many small leaves in layers, grey so the game can tint them, with some variety of hue."""
    W = 1024; rgb = np.zeros((W, W, 3), np.float32); al = np.zeros((W, W), np.float32); jobs = []
    subs = [(R(0, 6.283), math.sqrt(R(0.0, 1)) * 0.36 * W * spread, R(0.10, 0.17) * W) for _ in range(gaps)]
    for i in range(n):
        a, r, sr = subs[int(rng.integers(len(subs)))]; q, rr = R(0, 6.283), abs(rng.normal(0, 0.72)) * sr
        jobs.append((R(), W / 2 + math.cos(a) * r + math.cos(q) * rr, W / 2 + math.sin(a) * r + math.sin(q) * rr, R(0, 360)))
    im = Image.new('RGBA', (W, W)); from PIL import ImageDraw; d = ImageDraw.Draw(im)
    for a, r, sr in subs:
        x, y = W / 2 + math.cos(a) * r, W / 2 + math.sin(a) * r; d.line([(W / 2, W / 2), (x, y)], fill=(70, 60, 50, 255), width=5)
        for k in range(3): q = R(0, 6.283); d.line([(x, y), (x + math.cos(q) * sr, y + math.sin(q) * sr)], fill=(70, 60, 50, 255), width=3)
    jobs.sort()
    for z, x, y, rot in jobs:
        g, m = LEAVES[int(rng.integers(len(LEAVES)))]; v = 118 * (0.50 + 0.75 * z) * R(0.85, 1.2); hue = R()
        tint = np.array([1.05, 0.99, 0.86]) if hue < 0.62 else np.array([0.98, 1.02, 0.86]) if hue < 0.85 else np.array([1.08, 0.91, 0.80])
        a = np.dstack([np.clip(g[..., None] * v * tint, 0, 255), m * 255]).astype(np.uint8); s = size * R(0.75, 1.25)
        t = Image.fromarray(a, 'RGBA').resize((max(3, int(s)), max(2, int(s * 0.54 * R(0.55, 1.0)))), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        x -= t.width / 2; y -= t.height / 2
        if x < 2 or y < 2 or x + t.width > W - 2 or y + t.height > W - 2: continue
        im.alpha_composite(t, (int(x), int(y)))
    return im.resize((512, 512), Image.LANCZOS)

def bleed(im):
    """Colour under the see-through parts continues the nearest leaf, so edges never pick up a dark or white line."""
    a = np.array(im); idx = ndi.distance_transform_edt(a[..., 3] < 100, return_distances=False, return_indices=True); a[..., :3] = a[idx[0], idx[1], :3]; return Image.fromarray(a, 'RGBA')

sheet = Image.new('RGBA', (2048, 1024))
for i in range(2): sheet.paste(spruce_branch(), (i * 512, 0))
for i, a in enumerate([(2300, 36, 1.0, 20), (2700, 32, 1.02, 24), (2000, 38, 1.0, 17), (1700, 34, 1.08, 22)]): sheet.paste(leaf_cluster(*a), (1024 + (i % 2) * 512, (i // 2) * 512))
sheet = bleed(sheet); sheet.save('assets/tex/foliage.webp', quality=84, alpha_quality=90, method=6, exact=True)
bark = Image.new('RGB', (1024, 512))
for i, f in enumerate(['bark_brown_02_Diffuse_1k.png', 'jolcham_oak_bark_01_Diffuse_1k.png']):
    a = np.array(Image.open(f'{SRC}/{f}').convert('RGB').resize((512, 512), Image.LANCZOS)).astype(np.float32); a *= 128 / a.mean((0, 1)); a = a.mean(2, keepdims=True) * 0.75 + a * 0.25; bark.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (i * 512, 0))
bark.save('assets/tex/bark.webp', quality=78, method=6)


# ------------------------------------------------------------------ shapes
class Mesh:
    def __init__(s): s.p, s.n, s.u, s.s, s.i = [], [], [], [], []
    def v(s, p, n, uv, sh): s.p.append(p); s.n.append(n); s.u.append(uv); s.s.append(sh); return len(s.p) - 1
nrm = lambda v: v / (np.linalg.norm(v) + 1e-9)
UP = np.array([0.0, 1.0, 0.0])

def tube(m, pts, rad, sides, shade, ub):
    """ub: which half of the bark picture (0 conifer, 0.5 broadleaf)"""
    rows = []; ln = 0
    for k, p in enumerate(pts):
        d = nrm(np.array(pts[min(k + 1, len(pts) - 1)]) - np.array(pts[max(k - 1, 0)])); a = nrm(np.cross(d, [0.31, 0.2, 0.93])); b = np.cross(d, a)
        if k: ln += np.linalg.norm(np.array(p) - np.array(pts[k - 1]))
        rows.append([m.v(np.array(p) + (a * math.cos(q) + b * math.sin(q)) * rad[k], a * math.cos(q) + b * math.sin(q), (ub + 0.02 + 0.46 * j / sides, ln * 2.2), shade[k]) for j in range(sides + 1) for q in [j / sides * 2 * math.pi]])
    for r0, r1 in zip(rows, rows[1:]):
        for j in range(sides): m.i += [r0[j], r0[j + 1], r1[j], r0[j + 1], r1[j + 1], r1[j]]

def spruce(h, radius, start, levels, per, droop, gap, seed):
    global rng; rng = np.random.default_rng(seed); B, L = Mesh(), Mesh(); bend = np.array([R(-.02, .02), 0, R(-.02, .02)]) * h
    axis = lambda t: np.array([0, t * h, 0]) + bend * math.sin(t * 3)
    tube(B, [axis(t) for t in (-0.02, 0.05, 0.4, 0.75, 0.97)], [r * h for r in (0.022, 0.0165, 0.012, 0.006, 0.0015)], 6, [0.45, 0.6, 0.6, 0.55, 0.5], 0.0)
    az = R(0, 6.28)
    prof = lambda t: radius * h * (max(0.0, (1 - t)) ** 0.82) * min(1, 0.55 + (t - start) * 4)
    for k in range(levels):
        t = start + (0.975 - start) * ((k + 0.9 * R()) / levels) ** 0.68; n = per if t < 0.8 else max(5, per - 1)
        for j in range(n):
            az += 2 * math.pi / n * (1 + R(-0.18, 0.18)) + (0.55 if j == 0 else 0)
            if R() < gap * (1 - t): continue
            ln = max(0.024 * h, prof(t) * (1 + 0.20 * t)) * R(0.70, 1.18); out = np.array([math.cos(az), 0, math.sin(az)]); side = np.array([-out[2], 0, out[0]])
            elev = (-droop * (1 - 0.6 * t) * R(0.7, 1.7) + 1.05 * t ** 3.5) ; hw = ln * 0.40 * (1 + 0.42 * t); col = 0.25 * int(rng.integers(2)); flip = rng.random() < 0.5
            base = axis(t); rows = []
            for s in range(4):
                q = s / 3; e = elev + 0.34 * q * q * (1 - t); c = base + out * ln * q * math.cos(e) + UP * (ln * q * math.sin(e)); roof = 0.95 * hw * math.sin(math.pi * min(1, q * 0.8 + 0.2))
                row = []
                for w in (-1, 0, 1):
                    p = c + side * w * hw - UP * abs(w) * roof; rr = math.hypot(p[0], p[2]) / (prof(t) + 1e-6); sh = min(1, 0.32 + 0.56 * min(1.0, rr) ** 1.1) * (0.85 + 0.15 * t)
                    nn = nrm(nrm(np.array([p[0], 0, p[2]]) + out * 0.02) * 0.75 + UP * 0.62 + side * w * 0.35); row.append(L.v(p, nn, (col + 0.25 * (0.5 + 0.5 * w * (-1 if flip else 1)), q), sh))
                rows.append(row)
            for a, b in zip(rows, rows[1:]):
                for w in (0, 1): L.i += [a[w], a[w + 1], b[w], a[w + 1], b[w + 1], b[w]]
    ring = []      # a dark heart of old twigs, so neither the bare pole nor the sky shows between the whorls
    for t, f in ((start + 0.02, 0.10), (start + 0.10, 0.50), (0.50, 0.34), (0.75, 0.30), (0.93, 0.22)):
        c = axis(t); r = prof(t) * f; ring.append([L.v(c + np.array([math.cos(a), 0, math.sin(a)]) * r, nrm(np.array([math.cos(a), 0.5, math.sin(a)])), (0.125 + 0.03 * math.cos(a), 0.25 + 0.25 * t + 0.02 * math.sin(a)), 0.16 + 0.10 * t) for a in np.linspace(0, 2 * math.pi, 7)])
    for a, b in zip(ring, ring[1:]):
        for j in range(6): L.i += [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]
    for q in range(2):      # the leader at the very top
        o = np.array([math.cos(q * 1.57 + .4), 0, math.sin(q * 1.57 + .4)]); c = axis(0.915); w = 0.010 * h; hh = 0.085 * h
        ids = [L.v(c + o * s * w * (1 - 0.9 * y) + UP * (hh * y), nrm(UP * 0.4 + o * s), (0.125 + s * 0.05, 0.45 + 0.5 * y), 0.50) for y in (0, 1) for s in (-1, 1)]; L.i += [ids[0], ids[1], ids[2], ids[1], ids[3], ids[2]]
    return B, L

def broad(h, lobes, cards, size, trunk, seed, tight=1.0):
    """lobes: (height, distance from the stem, radius) as parts of h; leaf clusters sit on the outside of these balls."""
    global rng; rng = np.random.default_rng(seed); B, L = Mesh(), Mesh(); balls = []; a0 = R(0, 6.28)
    for i, (y, d, r) in enumerate(lobes): a = a0 + i * 2.4 + R(-.3, .3); balls.append((np.array([math.cos(a) * d, y, math.sin(a) * d]) * h, r * h))
    fork = np.array([R(-.02, .02), trunk, R(-.02, .02)]) * h; top = max(b[0][1] + b[1] for b in balls); mid = np.mean([b[0] for b in balls], 0)
    tube(B, [np.array([0, -0.02 * h, 0]), np.array([0, 0.05 * h, 0]), fork], [0.040 * h, 0.026 * h, 0.020 * h], 7, [0.55, 0.8, 0.7], 0.5)
    for c, r in balls:
        m1 = fork * 0.45 + c * 0.55 + UP * -0.04 * h + rng.normal(0, 0.012 * h, 3); tube(B, [fork, m1, c], [0.015 * h, 0.010 * h, 0.004 * h], 5, [0.65, 0.55, 0.4], 0.5)
        for _ in range(3): tube(B, [m1 * 0.4 + c * 0.6, c + nrm(rng.normal(0, 1, 3) + UP * 0.3) * r * 0.8], [0.006 * h, 0.0015 * h], 3, [0.5, 0.45], 0.5)
    tot = sum(r * r for _, r in balls)
    for c, r in balls:
        n = max(6, round(cards * r * r / tot))
        for k in range(n):
            y = 1 - 2 * (k + 0.5) / n; q = k * 2.39996 + R(-.3, .3); d = np.array([math.sqrt(1 - y * y) * math.cos(q), y, math.sqrt(1 - y * y) * math.sin(q)])
            if d[1] < -0.55 and R() < 0.6: continue
            p = c + d * r * R(0.62, 1.0) * np.array([1, 0.88, 1])
            if any(np.linalg.norm(p - c2) < r2 * 0.55 for c2, r2 in balls if c2 is not c): continue
            f = nrm(d + rng.normal(0, 0.55, 3)); a = nrm(np.cross(f, rng.normal(0, 1, 3))); b = np.cross(f, a); s = size * h * R(0.8, 1.25); ci = int(rng.integers(4)); u0, v0 = 0.5 + 0.25 * (ci % 2), 0.5 * (1 - ci // 2)
            out = nrm(p - mid + UP * 0.10 * h); depth = np.linalg.norm((p - mid) / h); ids = []
            for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                pp = p + (a * sx + b * sy) * s + f * (-0.22 * s if sx * sy > 0 else 0.1 * s); nn = nrm(nrm(pp - c) * 0.8 + out * 0.55 + UP * 0.25)
                sh = min(1, 0.40 + 0.34 * np.dot(nrm(pp - c), UP) + 0.60 * min(1, np.linalg.norm(pp - c) / (r * 1.15)) * tight - 0.18 * (pp[1] < c[1])); ids.append(L.v(pp, nn, (u0 + 0.125 + sx * 0.122, v0 + 0.25 + sy * 0.244), max(0.22, sh)))
            L.i += [ids[0], ids[1], ids[2], ids[1], ids[3], ids[2]]
    k = h / top      # exact height
    for m in (B, L): m.p = [p * k for p in m.p]
    return B, L

OAK = [(0.62, 0.0, 0.24), (0.52, 0.27, 0.19), (0.55, 0.26, 0.20), (0.50, 0.28, 0.17), (0.56, 0.25, 0.19), (0.78, 0.09, 0.19), (0.74, 0.16, 0.17), (0.40, 0.22, 0.13)]
BEECH = [(0.45, 0.10, 0.20), (0.42, 0.18, 0.15), (0.60, 0.13, 0.20), (0.62, 0.12, 0.19), (0.76, 0.06, 0.18), (0.88, 0.02, 0.13), (0.34, 0.15, 0.12)]
BIRCH = [(0.40, 0.09, 0.13), (0.50, 0.12, 0.14), (0.58, 0.08, 0.14), (0.68, 0.09, 0.13), (0.78, 0.05, 0.12), (0.90, 0.01, 0.09), (0.44, 0.14, 0.10)]
LIME = [(0.52, 0.05, 0.24), (0.46, 0.20, 0.19), (0.50, 0.20, 0.18), (0.48, 0.19, 0.19), (0.70, 0.10, 0.20), (0.72, 0.12, 0.18), (0.85, 0.02, 0.15)]
VAR = [('spruce', 'Norway spruce, full', spruce(1.2, 0.215, 0.05, 25, 7, 0.42, 0.02, 11)), ('spruce', 'Norway spruce, slim', spruce(1.2, 0.170, 0.07, 26, 6, 0.55, 0.05, 12)),
       ('spruce', 'Norway spruce, forest', spruce(1.2, 0.200, 0.24, 21, 7, 0.40, 0.14, 13)), ('spruce', 'Norway spruce, old', spruce(1.2, 0.235, 0.10, 22, 7, 0.50, 0.12, 14)),
       ('broad', 'oak', broad(1.0, OAK, 430, 0.078, 0.26, 21)), ('broad', 'beech', broad(1.0, BEECH, 400, 0.074, 0.24, 22)), ('broad', 'birch', broad(1.0, BIRCH, 320, 0.064, 0.28, 23)), ('broad', 'lime', broad(1.0, LIME, 420, 0.080, 0.24, 24))]
buf = b''
def push(a):
    global buf; o = len(buf); buf += a.tobytes(); buf += b'\0' * (-len(buf) % 4); return [o, int(a.size)]
F = lambda x: np.asarray(x, np.float32).ravel()
out = {'note': 'Generated by tools/art/make_trees.py. Arrays are little-endian in trees.bin.', 'variants': []}
for kind, name, (B, L) in VAR:
    rec = {'kind': kind, 'name': name, 'tris': (len(B.i) + len(L.i)) // 3}
    for k, m in (('bark', B), ('leaves', L)): rec[k] = {'pos': push(F(m.p)), 'nor': push(F(m.n)), 'uv': push(F(m.u)), 'shade': push(F(m.s)), 'idx': push(np.asarray(m.i, np.uint16))}
    out['variants'].append(rec); print(name, 'bark', len(B.i) // 3, 'leaves', len(L.i) // 3)
open('data/trees.bin', 'wb').write(buf); json.dump(out, open('data/trees.json', 'w'))
import os; print('foliage', os.path.getsize('assets/tex/foliage.webp') // 1024, 'KB, bark', os.path.getsize('assets/tex/bark.webp') // 1024, 'KB, shapes', len(buf) // 1024, 'KB')
