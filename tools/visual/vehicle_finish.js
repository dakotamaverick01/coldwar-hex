/* Vehicle finish (22 Dec): works out, once per model, where the sharp edges and the shaded corners are, so the paint shader can wear the edges and darken the gaps.
   aF per vertex: xyz = distance to the three triangle sides that are sharp outer edges (9 where a side is not one), w = how open the spot is (0 deep gap, 1 open). */
function finishModel(m, far) {
  if (!m || !m.hull) return m;
  const parts = [[m.hull, 0, 0], ...(m.turret ? [[m.turret, m.tX || 0, m.tY || 0]] : [])], R = 0.06, nx = 88, ny = 40, nz = 44, ox = -2.5, oy = -0.18, oz = -1.32, V = new Uint8Array(nx * ny * nz);
  if (!far) for (const p of parts) p[0] = splitLong(p[0], 0.55);
  for (const [g, tx, ty] of parts) {          // fill a coarse block model of the whole vehicle
    const P = g.attributes.position.array;
    for (let i = 0; i < P.length; i += 9) {
      const e = Math.max(Math.hypot(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]), Math.hypot(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2])), n = Math.min(24, Math.ceil(e / R) + 1);
      for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const u = a / n, v = b / n, w = 1 - u - v;
        const x = Math.floor((P[i] * w + P[i + 3] * u + P[i + 6] * v + tx - ox) / R), y = Math.floor((P[i + 1] * w + P[i + 4] * u + P[i + 7] * v + ty - oy) / R), z = Math.floor((P[i + 2] * w + P[i + 5] * u + P[i + 8] * v - oz) / R);
        if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) V[x + nx * (y + ny * z)] = 1; }
    }
  }
  if (!m.air) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) for (let y = 0; y < 3; y++) V[x + nx * (y + ny * z)] = 1;      // the ground
  const RAYS = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.39996; RAYS.push([Math.cos(a) * r, y, Math.sin(a) * r]); }      // how much open sky and air a spot sees: feel along rays through the block model
  const seen = new Map();      // corners shared by several triangles are worked out once
  const open = (x, y, z, a, b, c) => { const key = (Math.round(x * 100) + 400) + (Math.round(y * 100) + 100) * 1024 + (Math.round(z * 100) + 200) * 1048576 + (Math.round(a * 4) + 4 + (Math.round(b * 4) + 4) * 9 + (Math.round(c * 4) + 4) * 81) * 536870912, had = seen.get(key); if (had !== undefined) return had; let s = 0, t = 0; x += a * 0.07; y += b * 0.07; z += c * 0.07;
    for (const [p, q, r] of RAYS) { const d = p * a + q * b + r * c; if (d < 0.18) continue; t += d;
      for (let k = 1; k < 11; k++) { const e = k * 0.062, i = Math.floor((x + p * e - ox) / R), j = Math.floor((y + q * e - oy) / R), l = Math.floor((z + r * e - oz) / R); if (i < 0 || j < 0 || l < 0 || i >= nx || j >= ny || l >= nz) break; if (V[i + nx * (j + ny * l)]) { s += d * (1 - k / 13); break; } } }
    const v = 1 - s / t; seen.set(key, v); return v; };
  parts.forEach(([g, tx, ty], w) => {
    const P = g.attributes.position.array, N = g.attributes.normal.array, nv = P.length / 3, F = new Float32Array(nv * 4), FN = new Float32Array(nv), key = (i) => Math.round(P[i * 3] * 500) + 4000 + (Math.round(P[i * 3 + 1] * 500) + 4000) * 8192 + (Math.round(P[i * 3 + 2] * 500) + 4000) * 67108864;
    const E = new Map(), id = new Map(), ids = new Int32Array(nv); for (let i = 0; i < nv; i++) { const k = key(i); let q = id.get(k); if (q === undefined) id.set(k, q = id.size); ids[i] = q; }
    const T = nv / 3, fn = new Float32Array(T * 3), ar = new Float32Array(T);
    for (let t = 0; t < T; t++) { const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1e-9; fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l; ar[t] = l;
      for (let s = 0; s < 3; s++) { const a = ids[t * 3 + (s + 1) % 3], b = ids[t * 3 + (s + 2) % 3], k = a < b ? a * 65536 + b : b * 65536 + a; const e = E.get(k); if (e) e.push(t * 3 + s); else E.set(k, [t * 3 + s]); } }
    F.fill(9);
    for (const e of E.values()) { if (e.length !== 2) continue; const [p, q] = e, a = Math.floor(p / 3), b = Math.floor(q / 3), d = fn[a * 3] * fn[b * 3] + fn[a * 3 + 1] * fn[b * 3 + 1] + fn[a * 3 + 2] * fn[b * 3 + 2]; if (d > 0.74) continue;
      const c = a * 3 + (p % 3 + 1) % 3, v = (P[q * 3] - P[c * 3]) * fn[a * 3] + (P[q * 3 + 1] - P[c * 3 + 1]) * fn[a * 3 + 1] + (P[q * 3 + 2] - P[c * 3 + 2]) * fn[a * 3 + 2]; if (v > -1e-4) continue;      // inner corner
      for (const h of [p, q]) { const t = Math.floor(h / 3), s = h % 3, a1 = t * 3 + (s + 1) % 3, b1 = t * 3 + (s + 2) % 3, L = Math.hypot(P[a1 * 3] - P[b1 * 3], P[a1 * 3 + 1] - P[b1 * 3 + 1], P[a1 * 3 + 2] - P[b1 * 3 + 2]) || 1e-6;
        F[h * 4 + s] = ar[t] / L; F[a1 * 4 + s] = 0; F[b1 * 4 + s] = 0; } }
    for (let i = 0; i < nv; i++) { const x = P[i * 3] + tx, y = P[i * 3 + 1] + ty, z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2];
      F[i * 4 + 3] = Math.max(0.12, Math.min(1, 1.18 * open(x, y, z, a, b, c) - 0.04)); }
    g.setAttribute('aF', new THREE.BufferAttribute(F, 4));
    if (w) m.turret = g; else m.hull = g;
  });
  return m;
}
function splitLong(g, L) {                    // halve long triangle sides (same choice on both sides of an edge, so no cracks) until the shading has somewhere to sit
  const at = ['position', 'normal', 'color', 'aCamo', 'aRoll'].filter((k) => g.attributes[k]), sz = at.map((k) => g.attributes[k].itemSize), n = sz.reduce((a, b) => a + b, 0), src = at.map((k) => g.attributes[k].array); let out = [];
  const vert = (i) => { const v = []; at.forEach((_, q) => { for (let j = 0; j < sz[q]; j++) v.push(src[q][i * sz[q] + j]); }); return v; }, mid = (a, b) => a.map((x, i) => (x + b[i]) / 2), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const thin = (a, b, c) => { const l = len(a, b), m = len(b, c), n = len(c, a), h = (l + m + n) / 2; return 2 * Math.sqrt(Math.max(0, h * (h - l) * (h - m) * (h - n))) / Math.max(l, m, n) < 0.07; };      // rods and gun barrels gain nothing
  const go = (a, b, c, d) => { const ab = len(a, b) > L, bc = len(b, c) > L, ca = len(c, a) > L; if (!d && thin(a, b, c)) { out.push(a, b, c); return; } if (d > 4 || !(ab || bc || ca)) { out.push(a, b, c); return; }
    const k = ab + bc + ca, x = ab && mid(a, b), y = bc && mid(b, c), z = ca && mid(c, a); d++;
    if (k === 3) { go(a, x, z, d); go(x, b, y, d); go(z, y, c, d); go(x, y, z, d); }
    else if (k === 1) { if (ab) { go(a, x, c, d); go(x, b, c, d); } else if (bc) { go(b, y, a, d); go(y, c, a, d); } else { go(c, z, b, d); go(z, a, b, d); } }
    else if (!ab) { go(c, z, y, d); go(z, a, b, d); go(z, b, y, d); } else if (!bc) { go(a, x, z, d); go(x, b, c, d); go(x, c, z, d); } else { go(b, y, x, d); go(y, c, a, d); go(y, a, x, d); } };
  const nv = src[0].length / 3; for (let i = 0; i < nv; i += 3) go(vert(i), vert(i + 1), vert(i + 2), 0);
  const F = new Float32Array(out.length * n); out.forEach((v, i) => F.set(v, i * n)); const r = new THREE.BufferGeometry(); let o = 0;
  at.forEach((k, q) => { const A = new Float32Array(out.length * sz[q]); for (let i = 0; i < out.length; i++) for (let j = 0; j < sz[q]; j++) A[i * sz[q] + j] = F[i * n + o + j]; o += sz[q]; r.setAttribute(k, new THREE.BufferAttribute(A, sz[q])); });
  return r;
}
