"""Own smoke-and-fire simulation (numpy + numba). python fl.py kind scale outdir"""
import numpy as np, sys, os, time, numba as nb
from scipy.fft import dstn, idstn, dctn, idctn, dst, idst, dct, idct
from scipy.ndimage import gaussian_filter
kind, sc, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]; os.makedirs(out, exist_ok=True)
CFG = {'boom': ((6.4, 6.4, 6.4), 84, 2), 'fire': ((3.6, 3.6, 5.4), 150, 2), 'dirt': ((5.6, 5.6, 6.0), 60, 2), 'puff': ((4.8, 4.8, 4.8), 76, 2)}[kind]
(SX, SY, SZ), FR, SUB = CFG; h = 1 / (20 * sc) if kind != 'fire' else 1 / (30 * sc); nx, ny, nz = [int(round(s / h / 8) * 8) for s in (SX, SY, SZ)]; dt = 1 / 24 / SUB
print(nx, ny, nz, flush=True); F = np.float32; rng = np.random.default_rng(5)
X, Y, Z = np.meshgrid((np.arange(nx) + .5) * h - SX / 2, (np.arange(ny) + .5) * h - SY / 2, (np.arange(nz) + .5) * h, indexing='ij'); X, Y, Z = X.astype(F), Y.astype(F), Z.astype(F)
@nb.njit(parallel=True, fastmath=True)
def adv(q, u, v, w, c, o):
    nx, ny, nz = q.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                x = min(max(i - c * u[i, j, k], 0.), nx - 1.001); y = min(max(j - c * v[i, j, k], 0.), ny - 1.001); z = min(max(k - c * w[i, j, k], 0.), nz - 1.001)
                a, b, d = int(x), int(y), int(z); f, g, e = x - a, y - b, z - d
                o[i, j, k] = ((q[a, b, d] * (1 - e) + q[a, b, d + 1] * e) * (1 - g) + (q[a, b + 1, d] * (1 - e) + q[a, b + 1, d + 1] * e) * g) * (1 - f) + ((q[a + 1, b, d] * (1 - e) + q[a + 1, b, d + 1] * e) * (1 - g) + (q[a + 1, b + 1, d] * (1 - e) + q[a + 1, b + 1, d + 1] * e) * g) * f
@nb.njit(parallel=True, fastmath=True)
def fix(q, a, b, u, v, w, c, o):      # MacCormack correction, clamped to the cells it came from
    nx, ny, nz = q.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                x = min(max(i - c * u[i, j, k], 0.), nx - 1.001); y = min(max(j - c * v[i, j, k], 0.), ny - 1.001); z = min(max(k - c * w[i, j, k], 0.), nz - 1.001)
                A, B, D = int(x), int(y), int(z); lo = 1e9; hi = -1e9
                for p in range(2):
                    for r in range(2):
                        for s in range(2):
                            t = q[A + p, B + r, D + s]; lo = min(lo, t); hi = max(hi, t)
                o[i, j, k] = min(max(a[i, j, k] + .5 * (q[i, j, k] - b[i, j, k]), lo), hi)
def move(q, u, v, w):
    a = np.empty_like(q); b = np.empty_like(q); o = np.empty_like(q); c = F(dt / h); adv(q, u, v, w, c, a); adv(a, u, v, w, -c, b); fix(q, a, b, u, v, w, c, o); return o
kx = (2 - 2 * np.cos(np.pi * np.arange(1, nx + 1) / nx))[:, None, None]; ky = (2 - 2 * np.cos(np.pi * np.arange(1, ny + 1) / ny))[None, :, None]; kz = (2 - 2 * np.cos(np.pi * np.arange(nz) / nz))[None, None, :]; K = -(kx + ky + kz).astype(F)
def project(u, v, w, src):
    global flip; flip ^= 1; bd = lambda q, x: np.diff(q, axis=x, prepend=q.take([0], x)); fw = lambda q, x: np.diff(q, axis=x, append=q.take([-1], x))
    if flip: w[:, :, -1] = w[:, :, -2]; d = bd(u, 0) + bd(v, 1) + np.diff(w, axis=2, prepend=0) - src * h
    else: w[:, :, 0] = 0; d = fw(u, 0) + fw(v, 1) + fw(w, 2) - src * h
    q = dct(dst(dst(d, 2, axis=0, workers=4), 2, axis=1, workers=4), 2, axis=2, workers=4) / K; p = idst(idst(idct(q, 2, axis=2, workers=4), 2, axis=1, workers=4), 2, axis=0, workers=4).astype(F); g = fw if flip else bd
    u -= g(p, 0); v -= g(p, 1); w -= g(p, 2)
    for q in (u, v, w): q *= EDGE; np.clip(q, -34, 34, out=q)
flip = 0
EDGE = np.clip(np.minimum(np.minimum(SX / 2 - abs(X), SY / 2 - abs(Y)), SZ - Z) / .3, .6, 1).astype(F)
def confine(u, v, w, e):
    wx = np.gradient(w, axis=1) - np.gradient(v, axis=2); wy = np.gradient(u, axis=2) - np.gradient(w, axis=0); wz = np.gradient(v, axis=0) - np.gradient(u, axis=1); m = np.sqrt(wx * wx + wy * wy + wz * wz)
    wx, wy, wz, m = [gaussian_filter(q, 1.1) for q in (wx, wy, wz, m)]; a, b, c = np.gradient(m); n = np.sqrt(a * a + b * b + c * c) + 1e-5; a /= n; b /= n; c /= n; e = e * dt * 2.2
    u += e * (b * wz - c * wy); v += e * (c * wx - a * wz); w += e * (a * wy - b * wx)
def noise(s): n = gaussian_filter(rng.standard_normal((nx, ny, nz)).astype(F), s / h, mode='wrap'); return n / n.std()
u, v, w, den, fuel, T = [np.zeros((nx, ny, nz), F) for _ in range(6)]; n1, n2, n3 = noise(.16), noise(.07), noise(.045); P = [noise(.28) * .28 + noise(.11) * .05 for _ in range(3)]; CU = [(np.gradient(P[2], axis=1) - np.gradient(P[1], axis=2)) / h, (np.gradient(P[0], axis=2) - np.gradient(P[2], axis=0)) / h, (np.gradient(P[1], axis=0) - np.gradient(P[0], axis=1)) / h]; t0 = time.time()
ball = lambda x, y, z, r, k=1.0: np.clip((r * (1 + .28 * n1 + .16 * n2 + .13 * n3) * k - np.sqrt((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2)) / (2 * h), 0, 1)
jets = [(a := i / 9 * 6.283 + rng.random() * .6, rng.random()) for i in range(9)]
for f in range(1, FR + 1):
    for s in range(SUB):
        t = (f - 1) / 24 + s * dt; src = 0
        if kind == 'boom':
            if t < .07:
                m = ball(0, 0, .5, .5); fuel = np.maximum(fuel, m * 1.25); T = np.maximum(T, m)
                R = np.sqrt(X * X + Y * Y + (Z - .25) ** 2) + .05; sp = 19 * m * (1 + .4 * n1 + .35 * n2); u += (X / R * sp - u) * m; v += (Y / R * sp - v) * m; w += ((Z - .1) / R * sp * 1.15 - w) * m
                for a, q in jets: m = ball(.45 * np.cos(a), .45 * np.sin(a), .4 + .4 * q, .15 + .07 * q); sp = 22 + 8 * q; u += (np.cos(a) * sp * (1 - .55 * q) - u) * m; v += (np.sin(a) * sp * (1 - .55 * q) - v) * m; w += (sp * (.25 + .8 * q) - w) * m; fuel = np.maximum(fuel, m); T = np.maximum(T, m)
            burn = fuel * (1 - np.exp(-dt * 2.3)); fuel -= burn; den += burn * 3.6; T = np.minimum(T + burn * 2.4, 2); src = burn / dt * .75; T *= np.exp(-dt * 1.15); w += dt * (T * 7.5 - den * .05); ce = 3; drag = 1.5; eddy = 5
        elif kind == 'fire':
            g = .75 + .35 * np.sin(t * 7.1) * np.sin(t * 3.3 + 1); k = np.roll(n1, int(t * 31) % nz, 2); m = np.zeros_like(X)
            for x, y, r in ((0, 0, .34), (.36, .12, .2), (-.33, -.16, .23), (.05, .36, .17)): m = np.maximum(m, np.clip((r * (1 + .5 * k) * (.8 + .3 * g) - np.sqrt((X - x) ** 2 + (Y - y) ** 2 + ((Z - .12) * 2) ** 2)) / (2 * h), 0, 1))
            fuel = np.maximum(fuel, m); T = np.maximum(T, m * .8); w += (1.0 - w) * m * .3
            burn = fuel * (1 - np.exp(-dt * 3.0)); fuel -= burn; den += burn * .85; T = np.minimum(T + burn * 1.9, 2); src = burn / dt * .22; T *= np.exp(-dt * 1.5); w += dt * T * 6.2; ce = 2; drag = .5; eddy = 3
        elif kind == 'puff':
            if t < .09: m = ball(0, 0, 2.0, .8); den = np.maximum(den, m * 2.2); T = np.maximum(T, m); R = np.sqrt(X * X + Y * Y + (Z - 2.0) ** 2) + .05; sp = 4.2 * m * (1 + .25 * n1 + .5 * n2); u += X / R * sp - u * m; v += Y / R * sp - v * m; w += (Z - 2.0) / R * sp - w * m
            T *= np.exp(-dt * 1.0); w += dt * T * 1.5; ce = 2.5; drag = 1.3; eddy = 6
        else:
            if t < .15:
                m = ball(0, 0, .2, .3); den = np.maximum(den, m * 3); w += (26 - w) * m; u += (n1 * 2.5 - u) * m; v += (n2 * 2.5 - v) * m
                for i in range(3):
                    for a, q in jets: a += i * .35; l = .2 + .55 * ((q * 7 + i * .37) % 1); sp = (16 + 15 * ((q * 3 + i * .31) % 1)) * (1 - .2 * i); m = ball(.3 * np.cos(a), .3 * np.sin(a), .24, .09 + .05 * q); den = np.maximum(den, m * 3); u += (np.cos(a) * sp * l - u) * m; v += (np.sin(a) * sp * l - v) * m; w += (sp - w) * m
            w -= dt * 8 * np.minimum(den, 1.2); ce = 2; drag = .7; eddy = 3
        m = np.clip(den * 1.5 + fuel, 0, 1) * dt * eddy
        for q, c in zip((u, v, w), CU): q += np.roll(c, -int(t * 1.4 / h) % nz, 2) * m
        confine(u, v, w, ce); k = F(np.exp(-drag * dt)); u *= k; v *= k; w *= k
        project(u, v, w, src); u, v, w, den, fuel, T = [move(q, u, v, w) for q in (u, v, w, den, fuel, T)]
        edge = np.clip(np.minimum(np.minimum(SX / 2 - abs(X), SY / 2 - abs(Y)), SZ - Z) / .35, 0, 1); den *= 1 - (1 - edge) * .3
    np.savez(f'{out}/{f:03d}.npz', d=den.astype(np.float16), f=(np.clip(T, 0, 2) * np.clip(fuel * 2.5 + (T - .55) * .8, 0, 1)).astype(np.float16))
    if f % 12 == 0: print(f, round(time.time() - t0), den.max(), T.max(), fuel.max(), abs(w).max(), flush=True)
