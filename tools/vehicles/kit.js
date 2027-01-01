/* ============================================================
   VEHICLE KIT (22 Dec 2026): the shape builder behind every tank, carrier and truck.
   Models are written in real metres (x forward, y up, z right, ground = 0), so sizes match the real thing, and are
   shrunk to map units at the end. One recipe makes both versions of a vehicle: near (battle camera) and far (map).
   Result per vehicle: { hull, turret, tX, tY, muz: [forward of the turret ring, height] } with position, normal, color and aCamo per corner.
   aCamo: 1 = NATO paint, 2 = Soviet paint, +0.25 = on the turret (no road dirt), 0 / 0.25 = plain colour, below 0 = bare surface, -4 = painted marking.
   ============================================================ */
const VEH_S = 0.36;                            // map units per metre
const VMAT = {                                 // [colour, takes camouflage paint, kind of bare surface: -1 gun steel, -2 glass, -3 bare steel (see LV_UNIT in tools/visual/living.js)]
  p: [0xededed, 1], p2: [0xd6d6d6, 1], p3: [0xbcbcbc, 1], pd: [0x969696, 1],
  trk: [0x35322c, 0, -3], rub: [0x1d1e1b, 0], st: [0x3a3c37, 0, -3], blk: [0x0d0e0c, 0], grl: [0x23251f, 0], gun: [0x34372f, 0, -1],
  gls: [0x2b383b, 0, -2], lens: [0xc9c4a6, 0], red: [0x6e1712, 0], cnv: [0x5f5b3f, 0], cnv2: [0x4c4a35, 0], wood: [0x6f5233, 0], bark: [0x4d3b28, 0], wht: [0xe4e2d6, 0], crm: [0xd9cba6, 0], blu: [0x2c5478, 0], crs: [0xb3231c, 0],
  net: [0x465030, 0], uni: [0x474f33, 0], uniS: [0x2b2d28, 0], skin: [0xb98c6c, 0], drum: [0xcfcfcf, 1], sand: [0x8c7b57, 0],
};
class MB {
  constructor(near, camo, up) { this.near = near; this.camo = camo; this.up = up ? 0.25 : 0; this.P = []; this.N = []; this.C = []; this.K = []; this.W = []; this.spin = null; this.col = {}; }
  /* everything built inside f turns around the axle at (x, y); r = radius where it touches the ground or the track (see aRoll in tools/visual/drive.py) */
  turns(x, y, r, f) { const o = this.spin; this.spin = this.near ? [x, y, r, 2] : null; f(); this.spin = o; return this; }
  /* t = flat list of triangle corners of one closed shape. Its winding is put right by the sign of its volume, so mirrored parts need no care. */
  put(t, mat, o = {}) {
    const n = t.length / 9; if (!n) return this;
    if (o.r || o.at) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...(o.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)), v = new THREE.Vector3(); for (let i = 0; i < t.length; i += 3) { v.set(t[i], t[i + 1], t[i + 2]).applyMatrix4(m); t[i] = v.x; t[i + 1] = v.y; t[i + 2] = v.z; } }
    let vol = 0; const [cx, cy, cz] = t;
    for (let i = 0; i < t.length; i += 9) { const ax = t[i] - cx, ay = t[i + 1] - cy, az = t[i + 2] - cz, bx = t[i + 3] - cx, by = t[i + 4] - cy, bz = t[i + 5] - cz, dx = t[i + 6] - cx, dy = t[i + 7] - cy, dz = t[i + 8] - cz; vol += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx); }
    if (vol < 0 && !o.asis) for (let i = 0; i < t.length; i += 9) for (let j = 0; j < 3; j++) { const q = t[i + 3 + j]; t[i + 3 + j] = t[i + 6 + j]; t[i + 6 + j] = q; }
    const F = new Float32Array(n * 3), cos = Math.cos((o.cr || 32) * Math.PI / 180), at = new Map(), keys = new Array(n * 3), N = this.N;
    for (let i = 0; i < n; i++) { const j = i * 9, ax = t[j + 3] - t[j], ay = t[j + 4] - t[j + 1], az = t[j + 5] - t[j + 2], bx = t[j + 6] - t[j], by = t[j + 7] - t[j + 1], bz = t[j + 8] - t[j + 2]; F[i * 3] = ay * bz - az * by; F[i * 3 + 1] = az * bx - ax * bz; F[i * 3 + 2] = ax * by - ay * bx;
      for (let c = 0; c < 3; c++) { const q = j + c * 3, k = Math.round(t[q] * 1000) * 73856093 ^ Math.round(t[q + 1] * 1000) * 19349663 ^ Math.round(t[q + 2] * 1000) * 83492791; keys[i * 3 + c] = k; const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); } }
    const L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = Math.hypot(F[i * 3], F[i * 3 + 1], F[i * 3 + 2]) || 1e-12;
    for (let i = 0; i < n; i++) { if (L[i] < 1e-9) continue;
      for (let c = 0; c < 3; c++) { let x = 0, y = 0, z = 0; for (const f of at.get(keys[i * 3 + c])) { const d = (F[f * 3] * F[i * 3] + F[f * 3 + 1] * F[i * 3 + 1] + F[f * 3 + 2] * F[i * 3 + 2]) / (L[f] * L[i]); if (d > cos) { x += F[f * 3]; y += F[f * 3 + 1]; z += F[f * 3 + 2]; } }
        const l = Math.hypot(x, y, z) || 1, q = i * 9 + c * 3; N.push(x / l, y / l, z / l); this.P.push(t[q], t[q + 1], t[q + 2]); if (o.move) { const e = (i * 3 + c) * 2; this.W.push(o.move[e], o.move[e + 1], 0, 3); } else if (this.spin) this.W.push(...this.spin); else this.W.push(0, 0, 0, 1); }
      const m = o.mats ? o.mats[i] : mat, c = this.col[m] || (this.col[m] = new THREE.Color(VMAT[m][0])), k = (VMAT[m][1] ? this.camo : VMAT[m][2] || 0) + this.up; for (let q = 0; q < 3; q++) { this.C.push(c.r, c.g, c.b); this.K.push(k); } }
    return this;
  }
  /* rings of points joined into a closed body; every ring has the same number of points */
  skin(mat, rings, o = {}) {
    const t = [], n = rings[0].length, tri = (a, b, c) => t.push(...a, ...b, ...c);
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][(i + 1) % n], d = rings[r + 1][i]; tri(a, b, c); tri(a, c, d); }
    const cap = (R, flip) => { let x = 0, y = 0, z = 0; R.forEach((a, i) => { const b = R[(i + 1) % n]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); });
      const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), u = ax >= ay && ax >= az ? 1 : 0, v = ax >= ay && ax >= az ? 2 : ay >= az ? 2 : 1, s = R.map((q) => new THREE.Vector2(q[u], q[v])), cw = THREE.ShapeUtils.area(s) < 0;
      const ring = cw ? s.slice().reverse() : s, ix = (i) => cw ? n - 1 - i : i, want = (flip ? -1 : 1);
      for (const f of THREE.ShapeUtils.triangulateShape(ring, [])) { const [a, b, c] = f.map((i) => R[ix(i)]); const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if ((nx * x + ny * y + nz * z) * want > 0) tri(a, b, c); else tri(a, c, b); } };
    if (!o.open) { if (!o.back) cap(rings[0], true); cap(rings[rings.length - 1], false); }
    return this.put(t, mat, o);
  }
  inset(poly, b) {                             // move every side of an outline inward by b
    const n = poly.length; let A = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }); const s = A > 0 ? 1 : -1;
    return poly.map((p, i) => { const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n], e1 = [p[0] - a[0], p[1] - a[1]], e2 = [c[0] - p[0], c[1] - p[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1, n1 = [-e1[1] / l1 * s, e1[0] / l1 * s], n2 = [-e2[1] / l2 * s, e2[0] / l2 * s], d = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * b / d, p[1] + (n1[1] + n2[1]) * b / d]; });
  }
  /* side outline [[x, y], ...] pushed out from z0 to z1; b = bevel on the two outer edges */
  prism(mat, prof, z0, z1, b = 0, o) { if (z0 > z1) [z0, z1] = [z1, z0]; const at = (pr, z) => pr.map((p) => [p[0], p[1], z]); if (!b || !this.near) return this.skin(mat, [at(prof, z0), at(prof, z1)], o); const q = this.inset(prof, b); return this.skin(mat, [at(q, z0), at(prof, z0 + b), at(prof, z1 - b), at(q, z1)], o); }
  /* top outline [[x, z], ...] from height y0 to y1, narrowing to `top` */
  plan(mat, bot, top, y0, y1, b = 0, o) { const at = (pl, y) => pl.map((p) => [p[0], typeof y === 'function' ? y(p[0]) : y, p[1]]), R = [at(bot, y0)]; if (b && this.near) { const yb = typeof y1 === 'function' ? (x) => y1(x) - b : y1 - b; R.push(at(top, yb), at(this.inset(top, b), y1)); } else R.push(at(top, y1)); return this.skin(mat, R, o); }
  box(mat, x, y, z, l, h, w, b = 0, r) {
    const X = l / 2, Y = h / 2, Z = w / 2; b = this.near ? Math.min(b, X * 0.6, Y * 0.6, Z * 0.6) : 0; const o = { at: [x, y, z], r };
    if (!b) return this.skin(mat, [[[-X, -Y, -Z], [X, -Y, -Z], [X, Y, -Z], [-X, Y, -Z]], [[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]]], o);
    return this.prism(mat, [[-X, -Y + b], [-X + b, -Y], [X - b, -Y], [X, -Y + b], [X, Y - b], [X - b, Y], [-X + b, Y], [-X, Y - b]], -Z, Z, b, o);
  }
  /* turned part: prof = [[distance along the axis, radius], ...]; mats = one per band */
  turn(mats, axis, c, prof, seg = 14, o = {}) {
    seg = this.near ? seg : Math.max(5, Math.round(seg * (o.keep || 0.55))); const R = prof.map(([t, r]) => { const q = []; for (let i = 0; i < seg; i++) { const a = (i + 0.5) / seg * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; q.push(axis === 'x' ? [t, u, v] : axis === 'y' ? [u, t, v] : [u, v, t]); } return q; });
    const list = Array.isArray(mats); let M = null; if (list) { M = []; for (let b = 0; b < prof.length - 1; b++) for (let i = 0; i < seg * 2; i++) M.push(o.alt && o.alt[b] && (i >> 1) % 2 ? o.alt[b] : mats[Math.min(b, mats.length - 1)]); /* alt: darker openings in a wheel, so you can see it turn */ if (!o.back) for (let i = 0; i < seg - 2; i++) M.push(mats[0]); for (let i = 0; i < seg; i++) M.push(mats[mats.length - 1]); }
    return this.skin(list ? mats[0] : mats, R, { cr: Math.max(32, 390 / seg), at: c, r: o.r, mats: M, back: o.back });
  }
  cyl(mat, axis, x, y, z, r, len, seg = 12, r2 = r, rot) { return this.turn(mat, axis, [x, y, z], [[-len / 2, r], [len / 2, r2]], seg, { r: rot }); }
  tube(mat, pts, r, seg = 6) {                 // bent rod, cable or rail
    const R = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 1, 0.01).cross(d); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize(); const v = d.clone().cross(u), q = []; for (let k = 0; k < seg; k++) { const an = k / seg * Math.PI * 2, c = Math.cos(an) * r, s = Math.sin(an) * r; q.push([p[0] + u.x * c + v.x * s, p[1] + u.y * c + v.y * s, p[2] + u.z * c + v.z * s]); } return q; });
    return this.skin(mat, R, { cr: 75 });
  }
  fine(f) { if (this.near) f(); return this; }
  /* a painted marking from marks.js, close-up version only: middle, direction the text runs, direction that is up, width, height */
  mark(name, c, r, u, w, h = w) { if (MAPJ.nation === 'DK' || MAPJ.nation === 'NO') return this;      /* US and West German markings do not belong on Danish vehicles */
    if (!this.near) return this; const [x, y, W, H] = LV_MARKS[name], q = (a, b) => [0, 1, 2].map((i) => c[i] + r[i] * a * w / 2 + u[i] * b * h / 2), n = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { this.P.push(...q(a, b)); this.N.push(...n); this.C.push((x + (a + 1) / 2 * W) / 1024, (y + (1 - b) / 2 * H) / 1024, 0); this.K.push(-4 + this.up); this.W.push(0, 0, 0, 1); }
    return this;
  }
  /* the usual pair on a plate that leans back by angle a and faces forward: unit on the vehicle's right, number on its left */
  codes(l, n, x, y, z, a, w, h) { const u = [-Math.sin(a), Math.cos(a), 0]; this.mark(l, [x, y, z], [0, 0, -1], u, w, h); return this.mark(n, [x, y, -z], [0, 0, -1], u, w * 0.78, h); }
  codesBack(l, n, x, y, z, w, h) { this.mark(l, [x, y, -z], [0, 0, 1], [0, 1, 0], w, h); return this.mark(n, [x, y, z], [0, 0, 1], [0, 1, 0], w * 0.78, h); }
  geo(S) {
    if (!this.P.length) return null; const g = new THREE.BufferGeometry(), P = new Float32Array(this.P); for (let i = 0; i < P.length; i++) P[i] *= S;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.C), 3)); g.setAttribute('aCamo', new THREE.BufferAttribute(new Float32Array(this.K), 1)); if (this.near && this.W.some((w, i) => i % 4 === 3 && w > 1)) { const W = new Float32Array(this.W); for (let i = 0; i < W.length; i++) if (i % 4 < 3) W[i] *= S; g.setAttribute('aRoll', new THREE.BufferAttribute(W, 4)); } return g;
  }

  /* ---------- parts shared by many vehicles ---------- */
  /* one road wheel: rubber tyre, dished steel disc, hub */
  wheel(x, y, z, r, w, o = {}) { if (this.near && !this.spin) return this.turns(x, y, r, () => this.wheel(x, y, z, r, w, o));
    const s = Math.sign(z), rim = o.rim || 'p2', q = (t) => t * s;
    if (!this.near) return this.turn(['rub', rim, 'pd'], 'z', [x, y, z], [[q(-w / 2), r], [q(w / 2), r * 0.97], [q(w * 0.36), r * 0.3]], 13, { back: 1 });
    /* near: two discs with a gap for the track's guide teeth */
    const full = w, d = w * 0.36; this.turn(['rub', 'blk'], 'z', [x, y, z], [[q(-full / 2), r], [q(-full * 0.08), r], [q(-full * 0.1), r * 0.3]], 12, { back: 1 }); z += s * (full - d) / 2; w = d;
    return this.turn(['rub', 'rub', rim, rim, rim, 'pd'], 'z', [x, y, z], [[q(-w / 2), r], [q(w / 2), r], [q(w * 0.52), r * 0.8], [q(w * (0.52 + ((o.dish || 0.2) * 0.6 - 0.52) * 0.34)), r * 0.65], [q(w * (o.dish || 0.2) * 0.6), r * 0.36], [q(w * 0.44), r * 0.28], [q(w * 0.5), r * 0.17]], o.seg || 14, { back: 1, alt: { 3: 'grl' } });
  }
  /* sprocket (teeth) or idler */
  drum(x, y, z, r, w, teeth, o = {}) { if (this.near && !this.spin) return this.turns(x, y, r, () => this.drum(x, y, z, r, w, teeth, o));
    const s = Math.sign(z); this.turn(['pd', 'p2', 'p3', 'pd'], 'z', [x, y, z], [[-s * w / 2, r * 0.9], [s * w / 2, r * 0.9], [s * w * 0.42, r * 0.5], [s * w * 0.62, r * 0.36]], 14, { back: 1 });
    if (teeth) this.fine(() => { for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; this.box('st', x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97, z + s * w * 0.42, r * 0.2, r * 0.17, w * 0.14, 0, [0, 0, a]); } });
  }
  /* the track: a belt around all wheels, made of separate links near the camera. c = [[x, y, r], ...] the wheels it runs round, rest = tops it lies on */
  track(z, w, c, rest = [], o = {}) {
    const th = 0.105, pts = [], n = this.near ? 28 : 10; for (const [x, y, r] of c) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([x + Math.cos(a) * (r + th / 2), y + Math.sin(a) * (r + th / 2)]); }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
    let H = half(pts).concat(half(pts.slice().reverse()));      // the outline, counter-clockwise
    const L = H.map((p, i) => { const q = H[(i + 1) % H.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), tot = L.reduce((a, b) => a + b, 0), at = (d) => { d = ((d % tot) + tot) % tot; let i = 0; while (d > L[i]) d -= L[i++]; const p = H[i], q = H[(i + 1) % H.length], f = d / (L[i] || 1); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
    const xs = rest.map((p) => p[0]).sort((a, b) => a - b), xa = Math.min(...c.map((q) => q[0])), xb = Math.max(...c.map((q) => q[0])), mid = (Math.min(...H.map((p) => p[1])) + Math.max(...H.map((p) => p[1]))) / 2;
    const sag = (p) => { if (p[1] < mid || p[0] <= xa || p[0] >= xb) return p; if (o.lie) { let y = -9; for (const [x, yy, r] of [...rest, ...c]) y = Math.max(y, yy + r + th / 2 - (p[0] - x) ** 2 * 0.22); return [p[0], Math.min(p[1], y)]; } const st = [xa, ...xs, xb]; let i = 0; while (i < st.length - 2 && p[0] > st[i + 1]) i++; const f = (p[0] - st[i]) / (st[i + 1] - st[i]); return [p[0], p[1] - (o.sag || 0.05) * 4 * f * (1 - f)]; };
    const N = this.near ? Math.round(tot / (o.pitch || 0.18)) : 26, Q = []; for (let i = 0; i < N; i++) Q.push(sag(at(i / N * tot)));
    const nor = Q.map((p, i) => { const a = Q[(i + N - 1) % N], b = Q[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const ring = (h, e) => Q.map((p, i) => [p[0] + nor[i][0] * h, p[1] + nor[i][1] * h, z + e]);
    const k = this.near ? 0.55 : 1, A = ring(th * (this.near ? 0.25 : 0.5), -w / 2 * (this.near ? 0.94 : 1)), B = ring(th * (this.near ? 0.25 : 0.5), w / 2 * (this.near ? 0.94 : 1)), C2 = ring(-th * 0.5 * k, w / 2 * (this.near ? 0.94 : 1)), D = ring(-th * 0.5 * k, -w / 2 * (this.near ? 0.94 : 1));
    const t = []; for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const [a, b] of this.near ? [[A, B], [B, C2], [C2, D], [D, A]] : [[A, B], z > 0 ? [B, C2] : [D, A]]) t.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j]); }
    this.put(t, 'trk', { cr: 50 });
    this.fine(() => { const link = [], move = []; for (let i = 0; i < N; i++) { const p = Q[i], q = Q[(i + 1) % N], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (o.hide && y > mid && x > o.hide[0] && x < o.hide[1]) continue; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = Math.sin(a), ny = -Math.cos(a), h = th * 0.38;
      /* one link: outer face, two ends, two edges (the side toward the wheels is never seen) */
      const dx = Math.cos(a) * l * (o.pads ? 0.36 : 0.31), dy = Math.sin(a) * l * (o.pads ? 0.36 : 0.31), g = th * 0.62, c = (s1, up, e) => [x + dx * s1 + nx * up, y + dy * s1 + ny * up, z + e * w / 2], ctr = [x + nx * g * 0.3, y + ny * g * 0.3, z], q4 = (A, B, C, D) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; if ((u[1] * v[2] - u[2] * v[1]) * (A[0] + C[0] - 2 * ctr[0]) + (u[2] * v[0] - u[0] * v[2]) * (A[1] + C[1] - 2 * ctr[1]) + (u[0] * v[1] - u[1] * v[0]) * (A[2] + C[2] - 2 * ctr[2]) > 0) link.push(...A, ...B, ...C, ...A, ...C, ...D); else link.push(...A, ...C, ...B, ...A, ...D, ...C); };
      q4(c(-1, g, -1), c(1, g, -1), c(1, g, 1), c(-1, g, 1)); q4(c(-1, 0, -1), c(-1, g, -1), c(-1, g, 1), c(-1, 0, 1)); q4(c(1, g, -1), c(1, 0, -1), c(1, 0, 1), c(1, g, 1)); const e = Math.sign(z); q4(c(-1, 0, e), c(-1, g, e), c(1, g, e), c(1, 0, e));
      const o0 = Q[(i + N - 1) % N], da = Math.atan2(p[1] - o0[1], p[0] - o0[0]) - a, cs = Math.cos(da), sn = Math.sin(da); for (let k = move.length / 2 * 3; k < link.length; k += 3) { const ux = link[k] - x, uy = link[k + 1] - y; move.push((o0[0] + p[0]) / 2 + ux * cs - uy * sn - link[k], (o0[1] + p[1]) / 2 + ux * sn + uy * cs - link[k + 1]); } }      // move: from each corner to the same corner of the link before it; rolling forward slides every link one place along, again and again
      this.put(link, o.pads ? 'rub' : 'trk', { asis: true, move }); });
  }
  /* louvres on a plate that faces backward (x) */
  louvreX(x, y0, y1, z0, z1, n, o = {}) { const w = z1 - z0, h = y1 - y0, m = this.near ? n : 0; this.box('blk', x, (y0 + y1) / 2, (z0 + z1) / 2, 0.05, h, w); if (!m) { for (let i = 0; i < 3; i++) this.box('p3', x - 0.03, y0 + h * (i + 0.5) / 3, (z0 + z1) / 2, 0.03, h / 7, w); return; } for (let i = 0; i < m; i++) this.box(o.m || 'p2', x - 0.045, y0 + h * (i + 0.5) / m, (z0 + z1) / 2, 0.02, h / m * 0.85, w, 0, [0, 0, 0.75]);
    for (const e of [z0, z1, ...(o.mid ? [(z0 + z1) / 2] : [])]) this.box('p2', x - 0.04, (y0 + y1) / 2, e, 0.09, h + 0.06, 0.045); for (const e of [y0, y1]) this.box('p2', x - 0.04, e, (z0 + z1) / 2, 0.09, 0.045, w + 0.045); }
  /* grille on a deck */
  grilleY(y, x0, x1, z0, z1, n, along = 'z') { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, l = x1 - x0, w = z1 - z0; this.box('blk', X, y, Z, l, 0.03, w); if (!this.near) { this.box('grl', X, y + 0.015, Z, l * 0.9, 0.02, w * 0.9); return; } for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; if (along === 'z') this.box('p3', x0 + l * f, y + 0.02, Z, l / n * 0.42, 0.035, w, 0, [0, 0, 0.35]); else this.box('p3', X, y + 0.02, z0 + w * f, l, 0.035, w / n * 0.42, 0, [0.35, 0, 0]); } for (const e of [z0, z1]) this.box('p2', X, y + 0.02, e, l + 0.05, 0.05, 0.04); for (const e of [x0, x1]) this.box('p2', e, y + 0.02, Z, 0.04, 0.05, w); }
  lamp(x, y, z, r = 0.09, guard = true, s = 1) { if (!this.near) return this.box('lens', x, y, z, 0.12, r * 1.6, r * 1.6); this.turn(['pd', 'pd', 'lens'], 'x', [x, y, z], [[-0.09 * s, r * 0.6], [0.0, r], [0.05 * s, r], [0.045 * s, r * 0.82]], 10); if (guard) this.fine(() => { this.tube('st', [[x - 0.05, y - r, z - r * 1.3], [x + 0.12, y - r * 0.6, z - r * 1.3], [x + 0.12, y + r * 1.2, z - r * 1.3], [x - 0.08, y + r * 1.4, z - r * 1.3]], 0.012, 4); this.tube('st', [[x - 0.05, y - r, z + r * 1.3], [x + 0.12, y - r * 0.6, z + r * 1.3], [x + 0.12, y + r * 1.2, z + r * 1.3], [x - 0.08, y + r * 1.4, z + r * 1.3]], 0.012, 4); }); }
  /* what crews hang on the back plate (24 Dec: you see your own vehicles from behind most of the time). x = the plate, close-up version only.
     cable: [y, half width, sag]   cans: [[y, z], ...]   links: [y, z, how many]   sack: [[y, z, length], ...]   chain: [y, half width] */
  gear(x, o) {
    this.fine(() => {
      if (o.cable) { const [y, w, sag] = o.cable, p = []; for (let i = 0; i <= 8; i++) { const f = i / 4 - 1; p.push([x - 0.07 - 0.03 * (1 - f * f), y - sag * (1 - f * f), f * w]); } this.tube('st', p, 0.03, 5); for (const e of [-1, 1]) this.turn('pd', 'x', [x - 0.07, y, e * w], [[-0.03, 0.085], [0.03, 0.085]], 9); }
      for (const [y, z] of o.cans || []) { this.box('p3', x - 0.11, y, z, 0.18, 0.44, 0.33, 0.035); this.box('pd', x - 0.215, y, z, 0.02, 0.3, 0.05, 0, [0.72, 0, 0]); this.box('pd', x - 0.215, y, z, 0.02, 0.3, 0.05, 0, [-0.72, 0, 0]); this.box('blk', x - 0.11, y - 0.05, z, 0.205, 0.035, 0.36); this.cyl('pd', 'y', x - 0.11, y + 0.25, z - 0.09, 0.035, 0.07, 7); }
      if (o.links) { const [y, z, n] = o.links; for (let i = 0; i < n; i++) { const q = z + (i - (n - 1) / 2) * 0.2; this.box('trk', x - 0.05, y, q, 0.075, 0.3, 0.17, 0.012); this.box('st', x - 0.095, y, q, 0.03, 0.09, 0.13); } this.box('pd', x - 0.06, y - 0.17, z, 0.11, 0.03, n * 0.2 + 0.06); }
      for (const [y, z, l] of o.sack || []) { this.cyl('cnv2', 'z', x - 0.16, y, z, 0.15, l, 10); for (const e of [-0.3, 0.3]) this.cyl('blk', 'z', x - 0.16, y, z + e * l, 0.158, 0.03, 10); }
    });
    return this;
  }
  tail(x, y, z) { this.box(this.near ? 'pd' : 'red', x, y, z, 0.07, 0.11, 0.2, 0.012); this.fine(() => { this.box('red', x - 0.04, y, z - 0.045, 0.02, 0.055, 0.07); this.box('lens', x - 0.04, y, z + 0.05, 0.02, 0.04, 0.05); }); }
  hook(x, y, z) { this.fine(() => { this.box('pd', x, y, z, 0.14, 0.1, 0.05); this.tube('st', [[x, y + 0.02, z - 0.07], [x - 0.12, y - 0.02, z - 0.07], [x - 0.17, y - 0.07, z], [x - 0.12, y - 0.02, z + 0.07], [x, y + 0.02, z + 0.07]], 0.022, 5); }); }
  hatch(x, y, z, r = 0.3, o = {}) { this.turn(['pd', 'p2', 'p2'], 'y', [x, y, z], [[-0.03, r * 1.12], [0.03, r * 1.12], [0.05, r], [0.085, r * 0.9]], 13, { back: 1 }); this.fine(() => { this.box('st', x - r * 1.05, y + 0.06, z, 0.12, 0.06, 0.18); this.tube('st', [[x + r * 0.3, y + 0.08, z - 0.08], [x + r * 0.3, y + 0.13, z - 0.06], [x + r * 0.3, y + 0.13, z + 0.06], [x + r * 0.3, y + 0.08, z + 0.08]], 0.012, 4); for (let i = 0; i < (o.scopes || 0); i++) { const a = -1.0 + 2.0 * i / Math.max(1, o.scopes - 1), px = x + Math.cos(a) * r * 1.28, pz = z + Math.sin(a) * r * 1.28; this.box('pd', px, y + 0.07, pz, 0.11, 0.1, 0.17, 0.01, [0, -a, 0]); this.box('gls', px + Math.cos(a) * 0.055, y + 0.08, pz + Math.sin(a) * 0.055, 0.012, 0.055, 0.13, 0, [0, -a, 0]); } }); }
  mg(x, y, z, len = 1.1, o = {}) { this.box('gun', x, y, z, len * 0.42, 0.12, 0.1, 0.015); this.cyl('gun', 'x', x + len * 0.55, y + 0.02, z, 0.026, len * 0.75, 7); this.fine(() => { this.cyl('gun', 'x', x + len * 0.32, y + 0.02, z, 0.042, len * 0.22, 8); this.box('cnv', x + 0.02, y - 0.07, z + (o.can || 0.15), 0.26, 0.2, 0.13, 0.01); this.cyl('st', 'y', x, y - 0.17, z, 0.03, 0.24, 6); this.box('st', x - len * 0.24, y, z, 0.05, 0.13, 0.05); }); }
  aerial(x, y, z, h = 2.2, lean = 0.12) { this.fine(() => { this.cyl('blk', 'y', x, y + 0.09, z, 0.045, 0.18, 7, 0.03); this.tube('blk', [[x, y + 0.15, z], [x - lean * 0.3, y + h * 0.5, z], [x - lean, y + h, z]], 0.012, 4); }); }
  roll(x, y, z, r, len, axis = 'z', mat = 'cnv') { this.cyl(mat, axis, x, y, z, r, len, 10); this.fine(() => { for (const e of [-0.3, 0.3]) this.cyl('blk', axis, x + (axis === 'x' ? e * len : 0), y, z + (axis === 'z' ? e * len : 0), r * 1.04, 0.035, 10); }); }
  can(x, y, z, ry = 0) { this.box('p2', x, y, z, 0.17, 0.46, 0.34, 0.03, [0, ry, 0]); this.fine(() => this.box('pd', x, y + 0.25, z, 0.05, 0.05, 0.22, 0, [0, ry, 0])); }
  cable(pts) { this.fine(() => { this.tube('st', pts, 0.022, 5); for (const p of [pts[0], pts[pts.length - 1]]) this.cyl('st', 'y', p[0], p[1], p[2], 0.06, 0.04, 8); }); }
  smoke(x, y, z, s, n, o = {}) { const dy = o.dy || 0; for (let i = 0; i < n; i++) { if (!this.near && i % 3) continue; const row = o.rows ? i % o.rows : 0, k = o.rows ? Math.floor(i / o.rows) : i, a = -s * (0.35 + k * 0.16); this.cyl('p3', 'x', x - k * 0.13, y + row * 0.13 + k * dy, z + s * k * (o.dz || 0.02), 0.048, 0.28, 8, 0.048, [0, a, 0.5]); } }
  rack(x0, x1, y0, y1, zw, o = {}) {           // basket of steel tube behind a turret
    const y = [y0, (y0 + y1) / 2, y1]; this.box('pd', (x0 + x1) / 2, y0, 0, x1 - x0, 0.025, zw * 2);
    if (this.near) { for (const h of y) this.tube('st', [[x1, h, -zw], [x0, h, -zw], [x0, h, zw], [x1, h, zw]], 0.02, 5); for (let i = 0; i <= 6; i++) this.tube('st', [[x0, y0, -zw + i * zw / 3], [x0, y1, -zw + i * zw / 3]], 0.014, 4); } else this.box('st', x0, (y0 + y1) / 2, 0, 0.03, y1 - y0, zw * 2);
  }
  crew(x, y, z, su, o = {}) {                  // the commander, head and shoulders out of the hatch
    if (!this.near) return; const u = su ? 'uniS' : 'uni', h = su ? 'blk' : 'net';
    this.skin(u, [[-0.02, 0.17, 0.23], [0.22, 0.17, 0.27], [0.34, 0.12, 0.2], [0.4, 0.06, 0.07]].map(([t, a, b]) => Array.from({ length: 8 }, (_, i) => { const q = (i + 0.5) / 8 * Math.PI * 2; return [x + Math.cos(q) * a, y + t, z + Math.sin(q) * b]; })), { cr: 60 });
    for (const s of [1, -1]) this.tube(u, [[x, y + 0.27, z + s * 0.23], [x + 0.12, y + 0.08, z + s * 0.33], [x + 0.34, y + 0.06, z + s * 0.2]], 0.065, 6);
    this.turn('skin', 'y', [x + 0.02, y + 0.5, z], [[-0.13, 0.06], [-0.05, 0.095], [0.05, 0.1], [0.1, 0.06]], 9); this.turn(h, 'y', [x, y + 0.53, z], [[-0.06, 0.125], [0.03, 0.135], [0.1, 0.1], [0.14, 0.03]], 10); this.box('blk', x + 0.115, y + 0.56, z, 0.05, 0.06, 0.17, 0.01);
    for (const s of [1, -1]) this.cyl(h, 'z', x, y + 0.49, z + s * 0.12, 0.05, 0.04, 8);
  }
  digits(txt, x, y, z, h, o = {}) {            // white hull number on a side wall; o.tilt = how far the wall leans in
    const SEG = { 0: [0, 2, 3, 4, 5, 6], 1: [4, 6], 2: [0, 1, 2, 4, 5], 3: [0, 1, 2, 4, 6], 4: [1, 3, 4, 6], 5: [0, 1, 2, 3, 6], 6: [0, 1, 2, 3, 5, 6], 7: [0, 4, 6], 8: [0, 1, 2, 3, 4, 5, 6], 9: [0, 1, 2, 3, 4, 6] }, w = h * 0.52, t = h * 0.15, s = Math.sign(z);
    this.fine(() => [...txt].forEach((ch, i) => { for (const g of SEG[ch]) { const cv = o.curve, hz = g < 3, dx = hz ? 0 : (g === 3 || g === 5 ? -1 : 1) * (w - t) / 2, dy = hz ? (g === 0 ? 1 : g === 1 ? 0 : -1) * (h - t) / 2 : (g < 5 ? 1 : -1) * (h - t) / 4, cx = x + s * ((i - (txt.length - 1) / 2) * w * 1.5 + dx), tl = o.tilt || 0; this.box('wht', cx, y + dy, (cv ? s * cv(cx) : z) - s * dy * tl, hz ? w : t, hz ? t : h / 2, 0.012, 0, [-s * Math.atan(tl), cv ? s * Math.atan((cv(cx + 0.05) - cv(cx - 0.05)) / -0.1) : 0, 0]); } }));
  }
}
const sym = (h) => h.concat(h.slice().reverse().filter((p) => Math.abs(p[1]) > 1e-6).map((p) => [p[0], -p[1]]));      // half an outline (z >= 0, front to back) to a whole one
const oval = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return f(a); });
