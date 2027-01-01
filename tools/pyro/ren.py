"""python ren.py dir out.npz size x0 x1 z1 step: turns the grids into lit tiles: light from right, left, top, front, heat, cover"""
import numpy as np, sys, glob
from scipy.ndimage import zoom
def tile(d, f, W, H, kd, kl, flip=False):
    d = np.maximum(d, 0).astype(np.float32); f = f.astype(np.float32); s = kd; t = d * s; c = np.cumsum(t, 1); Tv = np.exp(-(c - t)); w = Tv * (1 - np.exp(-t)); a = w.sum(1)
    L = lambda q: .62 * np.exp(-kl * q) + .38 * np.exp(-kl * .22 * q); cx = np.cumsum(t, 0); cz = np.cumsum(t, 2); cy = c
    o = [(w * L(l)).sum(1) for l in (cx[-1:] - cx, cx, cz[:, :, -1:] - cz, cy, cy[:, -1:] - cy)]; e = (Tv * f * s * .5).sum(1)
    O = np.stack([*[q / np.maximum(a, 1e-4) for q in o], e, a], -1)            # x, z, channels: not multiplied by cover
    O[..., :5] *= a[..., None]; r = zoom(O, (W / O.shape[0], H / O.shape[1], 1), order=1, grid_mode=True, mode='nearest'); r = r.transpose(1, 0, 2)[::-1]; return r
