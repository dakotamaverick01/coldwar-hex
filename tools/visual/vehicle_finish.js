/* Vehicle finish (22 Dec): works out, once per model, where the sharp edges and the shaded corners are, so the paint shader can wear the edges and darken the gaps.
   aF per vertex: xyz = distance to the three triangle sides that are sharp outer edges (9 where a side is not one), w = how open the spot is (0 deep gap, 1 open). */
function finishModel(m, far) {
  if (!m || !m.hull) return m;
  const parts = [[m.hull, 0, 0], ...(m.turret ? [[m.turret, m.tX || 0, m.tY || 0]] : [])], R = 0.085, nx = 60, ny = 34, nz = 32, ox = -2.5, oy = -0.2, oz = -1.36, V = new Float32Array(nx * ny * nz);
  if (!far) for (const p of parts) p[0] = splitLong(p[0], 0.42);
  for (const [g, tx, ty] of parts) {          // fill a coarse block model of the whole vehicle
    const P = g.attributes.position.array;
    for (let i = 0; i < P.length; i += 9) {
      const e = Math.max(Math.hypot(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]), Math.hypot(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2])), n = Math.min(24, Math.ceil(e / R) + 1);
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const u = a / n, v = b / n, w = 1 - u - v;
        const x = Math.floor((P[i] * w + P[i + 3] * u + P[i + 6] * v + tx - ox) / R), y = Math.floor((P[i + 1] * w + P[i + 4] * u + P[i + 7] * v + ty - oy) / R), z = Math.floor((P[i + 2] * w + P[i + 5] * u + P[i + 8] * v - oz) / R);
        if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) V[x + nx * (y + ny * z)] = 1; }
    }
  }
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) for (let y = 0; y < 2; y++) V[x + nx * (y + ny * z)] = 1;      // the ground
  const blur = (A) => { const B = new Float32Array(A.length); let S = A; for (const [st, n] of [[1, nx], [nx, ny], [nx * ny, nz]]) { const T = new Float32Array(A.length); for (let i = 0; i < A.length; i++) { const k = Math.floor(i / st) % n; T[i] = (S[i] * 2 + (k > 0 ? S[i - st] : 0) + (k < n - 1 ? S[i + st] : 0)) / 4; } S = T; } B.set(S); return B; };
  const B1 = blur(V), B2 = blur(blur(blur(B1)));
  const at = (B, x, y, z) => { x = (x - ox) / R - 0.5; y = (y - oy) / R - 0.5; z = (z - oz) / R - 0.5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k; let s = 0;
    for (let q = 0; q < 8; q++) { const a = i + (q & 1), b = j + (q >> 1 & 1), c = k + (q >> 2); if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue; s += B[a + nx * (b + ny * c)] * (q & 1 ? f : 1 - f) * (q >> 1 & 1 ? g : 1 - g) * (q >> 2 ? h : 1 - h); } return s; };
  parts.forEach(([g, tx, ty], w) => {
    const P = g.attributes.position.array, N = g.attributes.normal.array, nv = P.length / 3, F = new Float32Array(nv * 4), FN = new Float32Array(nv), key = (i) => Math.round(P[i * 3] * 500) + 4000 + (Math.round(P[i * 3 + 1] * 500) + 4000) * 8192 + (Math.round(P[i * 3 + 2] * 500) + 4000) * 67108864;
    const E = new Map(), id = new Map(), ids = new Int32Array(nv); for (let i = 0; i < nv; i++) { const k = key(i); let q = id.get(k); if (q === undefined) id.set(k, q = id.size); ids[i] = q; }
    const T = nv / 3, fn = new Float32Array(T * 3), ar = new Float32Array(T);
    for (let t = 0; t < T; t++) { const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1e-9; fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l; ar[t] = l;
      for (let s = 0; s < 3; s++) { const a = ids[t * 3 + (s + 1) % 3], b = ids[t * 3 + (s + 2) % 3], k = a < b ? a * 65536 + b : b * 65536 + a; const e = E.get(k); if (e) e.push(t * 3 + s); else E.set(k, [t * 3 + s]); } }
    F.fill(9);
    for (const e of E.values()) { if (e.length !== 2) continue; const [p, q] = e, a = Math.floor(p / 3), b = Math.floor(q / 3), d = fn[a * 3] * fn[b * 3] + fn[a * 3 + 1] * fn[b * 3 + 1] + fn[a * 3 + 2] * fn[b * 3 + 2]; if (d > 0.62) continue;
      const c = a * 3 + (p % 3 + 1) % 3, v = (P[q * 3] - P[c * 3]) * fn[a * 3] + (P[q * 3 + 1] - P[c * 3 + 1]) * fn[a * 3 + 1] + (P[q * 3 + 2] - P[c * 3 + 2]) * fn[a * 3 + 2]; if (v > -1e-4) continue;      // inner corner
      for (const h of [p, q]) { const t = Math.floor(h / 3), s = h % 3, a1 = t * 3 + (s + 1) % 3, b1 = t * 3 + (s + 2) % 3, L = Math.hypot(P[a1 * 3] - P[b1 * 3], P[a1 * 3 + 1] - P[b1 * 3 + 1], P[a1 * 3 + 2] - P[b1 * 3 + 2]) || 1e-6;
        F[h * 4 + s] = ar[t] / L; F[a1 * 4 + s] = 0; F[b1 * 4 + s] = 0; } }
    for (let i = 0; i < nv; i++) { const x = P[i * 3] + tx, y = P[i * 3 + 1] + ty, z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2];
      const o1 = at(B1, x + a * 0.15, y + b * 0.15, z + c * 0.15), o2 = at(B2, x + a * 0.30, y + b * 0.30, z + c * 0.30); F[i * 4 + 3] = Math.max(0.12, Math.min(1, 1.12 - 0.75 * Math.max(0, o1 - 0.12) - 1.35 * Math.max(0, o2 - 0.10))); }
    g.setAttribute('aF', new THREE.BufferAttribute(F, 4));
    if (w) m.turret = g; else m.hull = g;
  });
  return m;
}
function splitLong(g, L) {                    // halve long triangle sides (same choice on both sides of an edge, so no cracks) until the shading has somewhere to sit
  const at = ['position', 'normal', 'color', 'aCamo'].filter((k) => g.attributes[k]), sz = at.map((k) => g.attributes[k].itemSize), n = sz.reduce((a, b) => a + b, 0), src = at.map((k) => g.attributes[k].array); let out = [];
  const vert = (i) => { const v = []; at.forEach((_, q) => { for (let j = 0; j < sz[q]; j++) v.push(src[q][i * sz[q] + j]); }); return v; }, mid = (a, b) => a.map((x, i) => (x + b[i]) / 2), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const go = (a, b, c, d) => { const ab = len(a, b) > L, bc = len(b, c) > L, ca = len(c, a) > L; if (d > 4 || !(ab || bc || ca)) { out.push(a, b, c); return; }
    const k = ab + bc + ca, x = ab && mid(a, b), y = bc && mid(b, c), z = ca && mid(c, a); d++;
    if (k === 3) { go(a, x, z, d); go(x, b, y, d); go(z, y, c, d); go(x, y, z, d); }
    else if (k === 1) { if (ab) { go(a, x, c, d); go(x, b, c, d); } else if (bc) { go(b, y, a, d); go(y, c, a, d); } else { go(c, z, b, d); go(z, a, b, d); } }
    else if (!ab) { go(c, z, y, d); go(z, a, b, d); go(z, b, y, d); } else if (!bc) { go(a, x, z, d); go(x, b, c, d); go(x, c, z, d); } else { go(b, y, x, d); go(y, c, a, d); go(y, a, x, d); } };
  const nv = src[0].length / 3; for (let i = 0; i < nv; i += 3) go(vert(i), vert(i + 1), vert(i + 2), 0);
  const F = new Float32Array(out.length * n); out.forEach((v, i) => F.set(v, i * n)); const r = new THREE.BufferGeometry(); let o = 0;
  at.forEach((k, q) => { const A = new Float32Array(out.length * sz[q]); for (let i = 0; i < out.length; i++) for (let j = 0; j < sz[q]; j++) A[i * sz[q] + j] = F[i * n + o + j]; o += sz[q]; r.setAttribute(k, new THREE.BufferAttribute(A, sz[q])); });
  return r;
}
