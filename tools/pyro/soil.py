"""Soil thrown by a flat shot (own work): python soil.py outdir. Thousands of crumbs in jets, heavy ones fly on, light ones are braked and hang as dust. Same box and files as hull.py."""
import numpy as np, sys, os
from scipy.ndimage import gaussian_filter, map_coordinates
out = sys.argv[1]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(4); h = .05; nx, ny, nz = 104, 80, 88; J = 40; N = 9000
a = np.clip(rng.normal(0, .62, J), -1.5, 1.5); el = np.clip(rng.normal(.72, .30, J), .10, 1.2); sp = rng.uniform(5, 13.5, J) * (1 - .22 * abs(a)); tt = rng.uniform(0, .07, J); w = rng.uniform(.5, 1.5, J)
j = np.repeat(np.arange(J), N); n = len(j); r = rng.random(n) ** .8; s = sp[j] * (.12 + .88 * r); A = a[j] + rng.normal(0, .030, n); E = el[j] + rng.normal(0, .030, n); light = rng.random(n); drag = .5 + 5.5 * light ** 2.2; grav = 11 * (1 - .93 * light ** 1.5)
P = np.stack([-1.5 + .55 * rng.random(n) + 1.2 * tt[j] * 6, rng.normal(0, .07, n), np.full(n, .03)]); V = np.stack([np.cos(A) * np.cos(E) * s, np.sin(A) * np.cos(E) * s, np.sin(E) * s])
ns = [gaussian_filter(rng.standard_normal((48, 48, 48)), 2.2, mode='wrap') for _ in range(3)]; ns = [np.roll(ns[2], -1, 1) - ns[2] - np.roll(ns[1], -1, 2) + ns[1], np.roll(ns[0], -1, 2) - ns[0] - np.roll(ns[2], -1, 0) + ns[2], np.roll(ns[1], -1, 0) - ns[1] - np.roll(ns[0], -1, 1) + ns[0]]; ns = [q / q.std() for q in ns]; dt = 1 / 48; W = w[j] * (.5 + light)
for f in range(1, 64):
    for _ in range(2):
        go = (f / 24 > tt[j]); V -= V * drag * dt * go; V[2] -= grav * dt * go; cu = np.stack([map_coordinates(q, (P * 5 + np.array([[0], [0], [f * .25]])) % 47, order=1) for q in ns]); V += cu * dt * 4 * light * go; V[0] += .25 * dt * light; P += V * dt * go; g = P[2] < .02; P[2][g] = .02; V[:, g] *= .2
    k = (f / 24 > tt[j]) * W * np.exp(-np.maximum(0, f / 24 - .45 - 1.3 * light) * 3) * ~((P[2] < .03) & (light < .5)); H, _ = np.histogramdd(P.T, bins=(nx, ny, nz), range=((-2.6, 2.6), (-2, 2), (0, 4.4)), weights=k); d = gaussian_filter(H, .6) * .17
    np.savez(f'{out}/{f:03d}.npz', d=d.astype(np.float16), f=np.zeros_like(d, np.float16))
