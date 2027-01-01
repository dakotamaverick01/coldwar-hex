"""python pack.py kill|burn|dirt simdir out-prefix: picks the steps, shrinks the grid and writes four grey pictures: cover (d), heat (h), glow from the fire inside (g), light from above (a).
   One picture: steps from left to right, slices from top to bottom; a tile is x to the right, height downward from the top."""
import numpy as np, sys
from scipy.ndimage import zoom, gaussian_filter
from PIL import Image
kind, src, out = sys.argv[1:4]
W = {'kill': (48, 44, 52, 32), 'burn': (40, 32, 48, 24), 'dirt': (52, 40, 44, 24), 'jet': (28, 24, 56, 24), 'fuel': (44, 36, 52, 28)}[kind]; nx, ny, nz, n = W
import glob; fs = sorted(glob.glob(src + '/*.npz')); N = len(fs)
if kind == 'burn': L = n; at = [N - L * 2 + i * 2 for i in range(L)]                      # two seconds that loop
else: at = [int(round(1 + (N - 2) * (i / (n - 1)) ** (1.0 if kind == 'jet' else 1.55))) for i in range(n)]
def rd(i): z = np.load(fs[i]); return z['d'].astype(np.float32), z['f'].astype(np.float32)
V = []
for i, q in enumerate(at):
    d, f = rd(q)
    if kind == 'burn' and i >= n - 8:                                                    # the end melts into the time before the start
        k = (i - (n - 8) + 1) / 9; e, g = rd(at[0] - (n - i) * 2); d = d * (1 - k) + e * k; f = f * (1 - k) + g * k
    z = [a / b for a, b in zip((nx, ny, nz), d.shape)]; d, f = [np.maximum(zoom(gaussian_filter(a, .45), z, order=1, grid_mode=True, mode='nearest'), 0) for a in (d, f)]
    d = d + f * {'burn': .8, 'kill': .25, 'jet': .9, 'fuel': .3}.get(kind, 0)      # bright gas covers too
    e = lambda m: np.clip((np.minimum(np.arange(m), m - 1 - np.arange(m)) + .5) / 4, 0, 1); k = e(nx)[:, None, None] * e(ny)[None, :, None] * np.clip((nz - .5 - np.arange(nz)) / 5, 0, 1)[None, None]; k = k * k * (3 - 2 * k)
    if kind != 'dirt': d, f = d * k, f * k                  # nothing touches the walls of the box
    hh = 5.2 / 48 if kind == 'kill' else 3.2 / 40 if kind == 'burn' else 2.8 / 28 if kind == 'jet' else 4.8 / 44 if kind == 'fuel' else 5.2 / 52; c = np.cumsum(d[:, :, ::-1], 2)[:, :, ::-1]
    V.append(np.stack([1 - np.exp(-d * .7), np.clip(f / 2, 0, 1) ** .6, np.clip(gaussian_filter(f, 3.2) * 1.3 + gaussian_filter(f, 6) * 1.2, 0, 1) ** .5, np.exp(-gaussian_filter(c, .8) * hh * 1.1)]))
V = np.array(V)      # step, channel, x, y, z
for c, nme in enumerate('dhga'):
    A = V[:, c].transpose(2, 3, 0, 1)[:, ::-1].reshape(ny * nz, n * nx); Image.fromarray((A * 255 + .5).astype(np.uint8)).convert('L').save(f'{out}_{nme}.webp', quality={'d': 72, 'h': 72}.get(nme, 55), method=6)
print(at, V[:, 0].max(), V[:, 1].max())
