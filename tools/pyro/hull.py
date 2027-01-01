"""Fire and smoke around a real hull (own work, numpy + numba). python hull.py kill|burn|jet|fuel outdir
   x = along the vehicle, y = to its right side, z = up; one unit = one unit of the vehicle models (hull 2.5 long). The hull is a solid block, so flames come out of the openings and wrap around it."""
import numpy as np, sys, os, time, numba as nb
from scipy.fft import dst, idst, dct, idct
from scipy.ndimage import gaussian_filter
kind, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); F = np.float32; rng = np.random.default_rng(11)
SX, SY, SZ, h, T_END = {'kill': (5.6, 4.8, 6.0, .05, 3.5), 'burn': (3.2, 2.4, 3.6, .0333, 4.4), 'jet': (2.8, 2.4, 5.6, .04, 2.6), 'fuel': (4.8, 4.0, 5.6, .05, 3.3)}[kind]
nx, ny, nz = [int(round(s / h / 8) * 8) for s in (SX, SY, SZ)]; SUB = 2; dt = 1 / 24 / SUB
X, Y, Z = [a.astype(F) for a in np.meshgrid((np.arange(nx) + .5) * h - nx * h / 2, (np.arange(ny) + .5) * h - ny * h / 2, (np.arange(nz) + .5) * h, indexing='ij')]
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
def fix(q, a, b, u, v, w, c, o):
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
kx = (2 - 2 * np.cos(np.pi * np.arange(1, nx + 1) / nx))[:, None, None]; ky = (2 - 2 * np.cos(np.pi * np.arange(1, ny + 1) / ny))[None, :, None]; kz = (2 - 2 * np.cos(np.pi * np.arange(nz) / nz))[None, None, :]; K = -(kx + ky + kz).astype(F); flip = 0
LX, LY = nx * h / 2, ny * h / 2; EDGE = np.clip(np.minimum(np.minimum(LX - abs(X), LY - abs(Y)), nz * h - Z) / .3, .6, 1).astype(F)
XC = X; X = X - F(1.0 if kind == 'fuel' else 0)                                     # the fuel fire sits behind the middle of the vehicle
def project(u, v, w, src):
    global flip; flip ^= 1; bd = lambda q, x: np.diff(q, axis=x, prepend=q.take([0], x)); fw = lambda q, x: np.diff(q, axis=x, append=q.take([-1], x))
    if flip: w[:, :, -1] = w[:, :, -2]; d = bd(u, 0) + bd(v, 1) + np.diff(w, axis=2, prepend=0) - src * h
    else: w[:, :, 0] = 0; d = fw(u, 0) + fw(v, 1) + fw(w, 2) - src * h
    q = dct(dst(dst(d, 2, axis=0, workers=4), 2, axis=1, workers=4), 2, axis=2, workers=4) / K; p = idst(idst(idct(q, 2, axis=2, workers=4), 2, axis=1, workers=4), 2, axis=0, workers=4).astype(F); g = fw if flip else bd
    u -= g(p, 0); v -= g(p, 1); w -= g(p, 2)
    for q in (u, v, w): q *= EDGE; q *= FREE; np.clip(q, -30, 30, out=q)
def confine(u, v, w, e):
    wx = np.gradient(w, axis=1) - np.gradient(v, axis=2); wy = np.gradient(u, axis=2) - np.gradient(w, axis=0); wz = np.gradient(v, axis=0) - np.gradient(u, axis=1); m = np.sqrt(wx * wx + wy * wy + wz * wz)
    wx, wy, wz, m = [gaussian_filter(q, 1.1) for q in (wx, wy, wz, m)]; a, b, c = np.gradient(m); n = np.sqrt(a * a + b * b + c * c) + 1e-5; a /= n; b /= n; c /= n; e = e * dt * 2.2
    u += e * (b * wz - c * wy); v += e * (c * wx - a * wz); w += e * (a * wy - b * wx)
def noise(s): n = gaussian_filter(rng.standard_normal((nx, ny, nz)).astype(F), s / h, mode='wrap'); return n / n.std()
u, v, w, den, fuel, T = [np.zeros((nx, ny, nz), F) for _ in range(6)]; n1, n2, n3 = noise(.16), noise(.08), noise(.05)
P = [noise(.28) * .28 + noise(.11) * .05 for _ in range(3)]; CU = [(np.gradient(P[2], axis=1) - np.gradient(P[1], axis=2)) / h, (np.gradient(P[0], axis=2) - np.gradient(P[2], axis=0)) / h, (np.gradient(P[1], axis=0) - np.gradient(P[0], axis=1)) / h]
box = lambda x0, x1, y1, z0, z1: (X > x0) & (X < x1) & (abs(Y) < y1) & (Z > z0) & (Z < z1)
SOLID = box(-1.22, 1.22, .6, .12, .46) | box(-1.1, 1.05, .6, 0, .2)
FREE = F(1) - SOLID.astype(F); FREE = np.minimum(FREE, 1)
ball = lambda x, y, z, r: np.clip((r * (1 + .28 * n1 + .2 * n2) - np.sqrt((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2)) / (2 * h), 0, 1) * FREE
ring = lambda r0, r1, z0, z1: (((np.hypot(X - .05, Y) > r0) & (np.hypot(X - .05, Y) < r1) & (Z > z0) & (Z < z1)) * np.clip(.7 + .5 * n1, 0, 1)).astype(F)
def put(m, U, V, W, f, t): # a source pushes the gas with it
    global fuel, T, u, v, w
    fuel = np.maximum(fuel, m * f); T = np.maximum(T, m * t); k = np.minimum(m, 1); u += (U - u) * k; v += (V - v) * k; w += (W - w) * k
HOLES = [(.95, 0, .56, .13), (-.85, .2, .56, .17), (-.55, -.3, .56, .14)]; SIDE = (-.15, .72, .34)
t0 = time.time(); nf = int(T_END * 24)
print(nx, ny, nz, nf, flush=True)
for f in range(1, nf + 1):
    for s in range(SUB):
        t = (f - 1) / 24 + s * dt; src = 0
        if kind == 'kill':
            if t < .13: m = ball(*SIDE, .13); put(m, n1 * 2, 11 * (1 - t * 5), 1.5 + n2 * 2, .7, 1)
            if .08 < t < .36: k = (t - .08) / .28; put(ring(.26, .46, .48, .62), (X - .05) * 7, Y * 7, 7 + 8 * k, .7, 1); [put(ball(*q), n1 * 2, n2 * 2, 8 + 5 * k, .8, 1) for q in HOLES]
            if .33 < t < .42:
                m = ball(0, 0, .85, .62); R = np.sqrt(X * X + Y * Y + (Z - .6) ** 2) + .05; sp = 13 * (1 + .45 * n1 + .4 * n2); put(m, X / R * sp, Y / R * sp, (Z - .35) / R * sp * 1.15, 1.25, 1.1)
                for i in range(7): a = i * .9 + .3; m = ball(.6 * np.cos(a), .6 * np.sin(a), .75, .17); put(m, np.cos(a) * 13, np.sin(a) * 13, 5 + 7 * ((i * .37) % 1), 1, 1)
            if t > .42: g = (.6 + .4 * np.sin(t * 9) * np.sin(t * 5.3)); put(ring(.1, .42, .46, .56) * .8, 0 * X, 0 * X, 2.0 * g, .75, .9); [put(ball(x, y, z, r * (.8 + .4 * g)), 0 * X, 0 * X, 1.6, .7, .9) for x, y, z, r in HOLES]; put(ball(*SIDE, .13 * (.7 + .5 * g)), 0 * X, 1.3, .6, .6, .9)
            burn = fuel * (1 - np.exp(-dt * 2.3)); fuel -= burn; den += burn * 3.3; T = np.minimum(T + burn * 2.3, 2); src = burn / dt * .6; T *= np.exp(-dt * 1.25); w += dt * (T * 6.5 - den * .05); ce = 2.6; drag = 1.4; eddy = 4.5
        elif kind == 'jet':                                                             # the propellant burns: a torch out of the turret ring and the hatches, in surges, growing
            g = (.45 + .55 * min(t / 1.1, 1)) * (.82 + .3 * np.sin(t * 17) * np.sin(t * 6.1 + 1)) * (1 if t < 2.0 else max(0, 1 - (t - 2.0) / .4))
            if g > .05:
                put(ring(0, .21, .46, .95), (X - .05) * 1.2 + n2, Y * 1.2 + n1, 22 * g, .8, 1.1)
                for i, q in enumerate(HOLES): put(ball(q[0], q[1], q[2], q[3] * .85), n1 * 1.2, n2 * 1.2, (19, 14, 16)[i] * g * (.75 + .35 * np.sin(t * (11 + 3 * i) + i)), .9, 1)
                put(ball(*SIDE, .10), 0 * X, 7 * g, 1.2, .7, 1)
            burn = fuel * (1 - np.exp(-dt * 5.0)); fuel -= burn; den += burn * .55; T = np.minimum(T + burn * 2.4, 2); src = burn / dt * .2; T *= np.exp(-dt * 2.3); w += dt * T * 5; ce = 3; drag = .25; eddy = 3.5
        elif kind == 'fuel':                                                            # diesel: thrown back and up, rolls slowly, burns on the ground behind, black smoke
            if t < .13: put(ball(-1.34, .1, .36, .15), -11 * (1 - t * 5), n1 * 2, 2 + n2 * 2, .8, 1)
            if .08 < t < .34: k = (t - .08) / .26; put(ball(-.78, 0, .62, .36), -3.0 + n1 * 2.5 + n2 * 4 + n3 * 3, Y * 6 + n2 * 4 + n3 * 3, 8 + n3 * 5 + n2 * 3, 1.25, 1.05); put(ball(-1.45, .25, .4, .26), -6.5 + n2 * 4, 2 + n1 * 4, 3.2 + n3 * 3, 1.2, 1)
            if .22 < t < .32: put(ball(-1.0, -.45, .6, .28), -3.5 + n1 * 4, -6 + n2 * 4, 6 + n3 * 3, 1.1, 1)
            if t > .3:
                g = .7 + .4 * np.sin(t * 8.3) * np.sin(t * 4.1); k = min((t - .3) / .9, 1)
                for x, y, z, q in [(-.85, .18, .52, .2), (-.55, -.3, .52, .15), (-1.3, .1, .36, .15)]: put(ball(x, y, z, q * (.75 + .4 * g)), -.4 + 0 * X, 0 * X, 1.7, .8, .9)
                for x, y, q in [(-1.6, .2, .2), (-1.9, -.25, .17), (-1.75, .6, .16), (-2.1, .25, .13)]: put(ball(x, y, .05, q * (.5 + .7 * k) * (.8 + .3 * g)), 0 * X, 0 * X, 1.1, .65, .85)
            burn = fuel * (1 - np.exp(-dt * 1.45)); fuel -= burn; den += burn * 2.5; T = np.minimum(T + burn * 2.5, 2); src = burn / dt * .55; T *= np.exp(-dt * .95); w += dt * (T * 5.2 - den * .05); ce = 3.2; drag = 1.3; eddy = 6
        else:
            g = .75 + .35 * np.sin(t * 7.1) * np.sin(t * 3.3 + 1); k = np.roll(n1, int(t * 31) % nz, 2); m = np.zeros_like(X)
            for x, y, z, r in [(.95, .05, .5, .15), (-.85, .2, .5, .22), (-.55, -.3, .5, .17), (.05, .0, .50, .30), (-.15, .66, .36, .17), (.35, -.5, .48, .11)]: m = np.maximum(m, np.clip((r * (1 + .5 * k) * (.8 + .3 * g) - np.sqrt((X - x) ** 2 + (Y - y) ** 2 + ((Z - z) * 1.5) ** 2)) / (2 * h), 0, 1) * FREE)
            fuel = np.maximum(fuel, m); T = np.maximum(T, m * .8); w += (1.0 - w) * m * .3
            burn = fuel * (1 - np.exp(-dt * 3.4)); fuel -= burn; den += burn * .8; T = np.minimum(T + burn * 1.9, 2); src = burn / dt * .2; T *= np.exp(-dt * 1.55); w += dt * T * 5.2; ce = 2; drag = .6; eddy = 3
        m = np.clip(den * 1.5 + fuel, 0, 1) * dt * eddy
        for q, c in zip((u, v, w), CU): q += np.roll(c, -int(t * 1.4 / h) % nz, 2) * m
        confine(u, v, w, ce); k = F(np.exp(-drag * dt)); u *= k; v *= k; w *= k
        if kind == 'burn': u += dt * .5
        project(u, v, w, src); project(u, v, w, src); u, v, w, den, fuel, T = [move(q, u, v, w) for q in (u, v, w, den, fuel, T)]
        edge = np.clip(np.minimum(np.minimum(LX - abs(XC), LY - abs(Y)), nz * h - Z) / .35, 0, 1); den *= 1 - (1 - edge) * .3
        for q in (den, fuel, T): q *= FREE
    np.savez(f'{out}/{f:03d}.npz', d=den.astype(np.float16), f=(np.clip(T, 0, 2) * np.clip(fuel * 2.5 + (T - .55) * .8, 0, 1)).astype(np.float16))
    if f % 12 == 0: print(f, round(time.time() - t0), den.max(), T.max(), abs(w).max(), flush=True)
