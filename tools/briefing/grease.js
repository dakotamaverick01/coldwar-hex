/* Grease pencil on a map sheet. Everything is given in map units (1 unit = 12.5 m, x east, z south, 0,0 = middle of the sheet).
   GREASE.Board(canvas, W, H, S): W x H units, S canvas pixels per unit. board.add(items, animate) draws; board.clear() wipes.
   tools/briefing/soviet.js builds the Soviet staff pencil on top of this board.
   Items: line, arrow (broad, hatched), sym (unit symbol as in FM 101-5-1 of 1985: a box, blue = ours, red = theirs), oval, cross, text, area. dash = a guess, not seen. */
const GREASE = (() => {
const INK = { r: '#b3140f', b: '#123f9c', k: '#191715', g: '#17683a' };
const HAND = '"Covered By Your Grace","Bradley Hand",cursive';
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

function waxOf(color) {                       // wax sits on the grain of the paper: small gaps everywhere
  const n = 160, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), r = rng(7), v = parseInt(color.slice(1), 16);
  const g = Float32Array.from({ length: n * n }, r), at = (i, j) => g[((j + n) % n) * n + (i + n) % n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const m = (at(i, j) * 2 + at(i + 1, j) + at(i, j + 1) + at(i - 1, j) + at(i, j - 1)) / 6, k = (j * n + i) * 4; d.data[k] = v >> 16; d.data[k + 1] = v >> 8 & 255; d.data[k + 2] = v & 255; d.data[k + 3] = m < 0.36 ? 40 : m < 0.43 ? 150 : 236; }
  x.putImageData(d, 0, 0); return c;
}
const smooth = (p, n = 10) => { if (p.length < 3) return p; const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let k = 0; k < n; k++) { const t = k / n, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p[p.length - 1]); return o; };
const resample = (p, step) => { const o = [p[0]]; let rest = step; for (let i = 1; i < p.length; i++) { let [x, y] = p[i - 1], dx = p[i][0] - x, dy = p[i][1] - y, L = Math.hypot(dx, dy); if (!L) continue; dx /= L; dy /= L; while (L >= rest) { x += dx * rest; y += dy * rest; o.push([x, y]); L -= rest; rest = step; } rest -= L; } o.push(p[p.length - 1]); return o; };

class Board {
  constructor(canvas, W, H, S = 4) { Object.assign(this, { hand: HAND, inks: INK, canvas, W, H, S, wax: {}, run: 0, seed: rng(11) }); canvas.width = W * S; canvas.height = H * S; this.c = canvas.getContext('2d'); }
  ink(k) { return this.wax[k] || (this.wax[k] = this.c.createPattern(waxOf(this.inks[k]), 'repeat')); }
  clear() { this.run++; this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  /* every item becomes strokes: { p: points, c: color, w: width, d: dash } or { t: text } */
  strokes(it) {
    const c = it.c || 'k', w = it.w || 2.2, o = [], S = (p, ww = w, d = it.dash) => o.push({ p, c, w: ww, d });
    if (it.k === 'line') S(smooth(it.p)); 
    if (it.k === 'oval') S(Array.from({ length: 40 }, (_, i) => { const a = -2.2 + i / 39 * 6.75, g = 1 + i * 0.0016; return [it.x + Math.cos(a) * it.rx * g, it.z + Math.sin(a) * (it.rz || it.rx) * g]; }));
    if (it.k === 'cross') { const r = it.r || 5; S([[it.x - r, it.z - r], [it.x + r, it.z + r]]); S([[it.x + r, it.z - r * 1.1], [it.x - r, it.z + r]]); }
    if (it.k === 'arrow') {                    // a broad arrow: two sides that close in on the neck, a big head, hatching
      const m = smooth(it.p, 14), n = m.length, A = it.a || 15, B = it.b || 6, hd = it.head || 15, L = [], R = [], len = m.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - m[i - 1][0], q[1] - m[i - 1][1]) : 0), 0); let run = 0;
      for (let i = 0; i < n; i++) { const a = m[Math.max(i - 1, 0)], b = m[Math.min(i + 1, n - 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (i) run += Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]); if (run > len - hd) break; const h = (B + (A - B) * (1 - run / len) ** 1.6) / 2 * (1 + 0.5 * (1 - run / len) ** 6); L.push([m[i][0] + dz / l * h, m[i][1] - dx / l * h]); R.push([m[i][0] - dz / l * h, m[i][1] + dx / l * h]); }
      const e = m[n - 1], k = L.length - 1, bx = (L[k][0] + R[k][0]) / 2, bz = (L[k][1] + R[k][1]) / 2, dx = e[0] - bx, dz = e[1] - bz, l = Math.hypot(dx, dz) || 1, hw = hd * 0.72, p1 = [bx + dz / l * hw - dx / l * 2, bz - dx / l * hw - dz / l * 2], p2 = [bx - dz / l * hw - dx / l * 2, bz + dx / l * hw - dz / l * 2];
      S(L); S(R); S([L[k], p1, e, p2, R[k]], w * 1.1);
      if (!it.open) { const a = it.from ?? 0.3; for (let i = Math.floor(k * a); i < k; i += Math.max(1, Math.round(k * 3.4 / len))) { const j = Math.min(k, i + Math.round(k * 4 / len)); o.push({ p: [L[i], R[j]], c, w: w * 0.62 }); }
        for (let t = 0.12; t < 0.92; t += 0.15) o.push({ p: [[p1[0] + (e[0] - p1[0]) * t, p1[1] + (e[1] - p1[1]) * t], [p2[0] + (e[0] - p2[0]) * t * 0.94, p2[1] + (e[1] - p2[1]) * t * 0.94]], c, w: w * 0.8 }); }
    }
    if (it.k === 'sym') {
      const s = it.s || 1, x = it.x, z = it.z, a = 12 * s, b = 7.6 * s, K = it.type; o.push({ box: [x - a, z - b, a * 2, b * 2] }); S([[x - a, z - b], [x + a, z - b * 1.03], [x + a * 1.01, z + b], [x - a * 1.02, z + b], [x - a, z - b * 1.1]]);
      const I = (p) => o.push({ p, c, w: w * 0.85 }), oval = () => I(Array.from({ length: 22 }, (_, i) => { const t = i / 21 * 6.5 - 1.5, q = Math.abs(Math.cos(t)) ** 0.8 * Math.sign(Math.cos(t)); return [x + q * a * 0.62, z + Math.sin(t) * b * 0.55]; }));
      if (K === 'tank' || K === 'mech' || K === 'cavarm') oval(); if (K === 'inf' || K === 'mech') { I([[x - a, z - b], [x + a, z + b]]); I([[x - a, z + b], [x + a, z - b]]); } if (K === 'recon' || K === 'cavarm') I([[x - a, z + b], [x + a, z - b]]); if (K === 'at') I([[x - a, z + b], [x, z - b], [x + a, z + b]]);
      if (K === 'arty') for (let r = 0.4; r < 2.2; r += 0.5) I(Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 8 * 6.3) * r * s, z + Math.sin(i / 8 * 6.3) * r * s])); if (K === 'heli') { I([[x - a * 0.6, z - b * 0.5], [x + a * 0.6, z + b * 0.5], [x + a * 0.6, z - b * 0.5], [x - a * 0.6, z + b * 0.5], [x - a * 0.6, z - b * 0.5]]); }
      if (K === 'hq') I([[x - a, z + b], [x - a, z + b * 2.4]]);
      const u = it.size || '', n = u.length; for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * 4 * s; if (u[i] === '|') I([[q, z - b - 6 * s], [q, z - b - 1.6 * s]]); else for (let r = 0.3; r < 1.3; r += 0.45) I(Array.from({ length: 7 }, (_, j) => [q + Math.cos(j) * r * s, z - b - 3.6 * s + Math.sin(j) * r * s])); }
      if (it.t) o.push({ t: it.t, x: it.tx ?? x + a + 3, z: it.tz ?? z + 3.4, c, s: it.ts || 13 });
    }
    if (it.k === 'text') o.push({ t: it.t, x: it.x, z: it.z, c, s: it.s || 13, r: it.r || 0, a: it.a });
    return o;
  }
  size(s) { return Math.max(s * (this.ts || 1), this.min || 0); }      // min: small writing grows when the whole sheet is on the screen
  rect(s, x = s.x, z = s.z) {                  // the space a text takes: [left, top, right, bottom]
    const c = this.c, f = this.size(s.s), l = s.t.split('\n'), a = (s.r || 0) * Math.PI / 180; c.font = `100px ${this.hand}`; const w = Math.max(...l.map((q) => c.measureText(q).width)) * f / 100, x0 = s.a === 'center' ? -w / 2 : s.a === 'right' ? -w : 0, X = [], Z = [];
    for (const [u, v] of [[x0, -f * 0.8], [x0 + w, -f * 0.8], [x0, f * (l.length - 0.85)], [x0 + w, f * (l.length - 0.85)]]) { X.push(x + u * Math.cos(a) - v * Math.sin(a)); Z.push(z + u * Math.sin(a) + v * Math.cos(a)); }
    return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
  }
  /* all strokes of all items. A label that would sit on another label or on a symbol moves to the nearest free spot */
  lay(items) {
    const L = items.flatMap((it) => this.strokes(it).map((s) => Object.assign(s, { it }))), T = L.filter((s) => s.t), box = L.filter((s) => s.box).map((s) => [s.box[0], s.box[1], s.box[0] + s.box[2], s.box[1] + s.box[3], s.it]);
    const lap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), R = new Map(T.map((s) => [s, this.rect(s)])), W = this.W / 2, H = this.H / 2;
    const heads = items.filter((it) => it.k === 'arrow' || it.k === 'thrust' || it.k === 'cross').map((it) => { const [x, z] = it.p ? it.p[it.p.length - 1] : [it.x, it.z]; return [x - 7, z - 7, x + 7, z + 7]; });
    const bad = (s, q) => { let n = 0; for (const b of box) n += lap(q, b); for (const t of T) if (t !== s) n += lap(q, R.get(t)) * 1.5; for (const h of heads) n += lap(q, h) * 0.5; return n + (Math.max(0, -W - q[0]) + Math.max(0, q[2] - W) + Math.max(0, -H - q[1]) + Math.max(0, q[3] - H)) * 40; };
    for (let turn = 0; turn < 2; turn++) for (const s of T) {
      let best = bad(s, R.get(s)); if (best < 6) continue; const f = this.size(s.s), q = R.get(s), w = q[2] - q[0], o = s.it, x0 = s.x, z0 = s.z, go = [];
      if (o.k === 'sym') { const a = 12 * (o.s || 1), b = 7.6 * (o.s || 1), l = s.t.split('\n').length, mid = o.z + f * 0.28; go.push([o.x + a + 3, mid], [o.x - a - 3 - w, mid], [o.x - w / 2, o.z + b + f * 0.95], [o.x - w / 2, o.z - b - 7 - f * (l - 1)], [o.x - a, o.z + b + f * 0.95], [o.x + a - w, o.z + b + f * 0.95]); }
      for (const d of [0.4, 0.8, 1.2, 1.7]) go.push([x0, z0 - f * d], [x0, z0 + f * d], [x0 + f * d, z0], [x0 - f * d, z0], [x0 + f * d, z0 + f * d], [x0 - f * d, z0 + f * d], [x0 + f * d, z0 - f * d], [x0 - f * d, z0 - f * d]);
      go.forEach(([x, z], i) => { const r = this.rect(s, x, z), n = bad(s, r) + i * 0.8; if (n < best - 4) { best = n; s.x = x; s.z = z; R.set(s, r); } });
    }
    return L;
  }
  prep(st) {
    if (st.box || st.t) return st; const r = this.seed, p = resample(st.p, 1.1), n = p.length, ph = r() * 9, wob = n < 14 ? 0.15 : 0.42;
    st.q = p.map((a, i) => [a[0] + Math.sin(i * 0.21 + ph) * wob + (r() - 0.5) * 0.25, a[1] + Math.cos(i * 0.17 + ph * 2) * wob + (r() - 0.5) * 0.25, 0.86 + 0.2 * Math.sin(i * 0.11 + ph) + (r() - 0.5) * 0.14]); return st;
  }
  part(st, a, b) {                             // from share a to share b of one stroke
    const c = this.c, k = this.S; if (st.box) { c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(244,239,224,.74)'; c.fillRect(...st.box.map((v) => v * k + 0)); return; }
    const X = (v) => (v + this.W / 2) * k, Z = (v) => (v + this.H / 2) * k;
    if (st.t) { c.save(); c.translate(X(st.x), Z(st.z)); c.rotate((st.r || 0) * Math.PI / 180); c.font = `${st.s * k}px ${this.hand}`; c.textAlign = st.a || 'left'; const lines = st.t.split('\n'), w = Math.max(...lines.map((l) => c.measureText(l).width)), x0 = st.a === 'center' ? -w / 2 : st.a === 'right' ? -w : 0, H = st.s * k; c.beginPath(); c.rect(x0 + w * a - (a ? 0 : 6), -H * 1.2, w * (b - a) + (b >= 1 ? 8 : 0) + (a ? 0 : 6), H * (lines.length + 0.7)); c.clip(); c.lineJoin = 'round'; lines.forEach((l, i) => { c.strokeStyle = 'rgba(243,238,223,.9)'; c.lineWidth = Math.max(k * 2.6, H * 0.26); c.strokeText(l, 0, i * H * 0.92); }); lines.forEach((l, i) => { c.fillStyle = this.ink(st.c); c.fillText(l, 0, i * H * 0.92); c.strokeStyle = this.ink(st.c); c.lineWidth = k * 0.35; c.strokeText(l, 0, i * H * 0.92); }); c.restore(); return; }
    const q = st.q, n = q.length - 1, i0 = Math.floor(a * n), i1 = Math.ceil(b * n); c.strokeStyle = this.ink(st.c); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = i0; i < i1; i++) { if (st.d && i % 11 > 6) continue; c.lineWidth = st.w * k * 0.62 * q[i][2]; c.beginPath(); c.moveTo(X(q[i][0]), Z(q[i][1])); c.lineTo(X(q[i + 1][0]), Z(q[i + 1][1])); c.stroke(); }
  }
  add(items, animate, ms = 1500) {
    const L = this.lay(items).map((s) => { if (s.t) s.s = this.size(s.s); return this.prep(s); }); for (const s of L) if (s.box) { s.box[0] += this.W / 2; s.box[1] += this.H / 2; }
    if (!animate) { for (const s of L) this.part(s, 0, 1); return Promise.resolve(); }
    const cost = L.map((s) => (s.box ? 0.01 : s.t ? 16 + s.t.length * 1.2 : 5 + s.q.length)), sum = cost.reduce((a, b) => a + b, 0), run = ++this.run; let i = 0, done = 0, t0 = performance.now(), was = 0;
    return new Promise((res) => { const f = (now) => { if (run !== this.run) return res(); const to = Math.min(1, Math.max(0, now - t0) / ms) * sum; while (i < L.length && done + cost[i] <= to + 1e-6) { this.part(L[i], was, 1); done += cost[i++]; was = 0; } if (i < L.length) { const b = (to - done) / cost[i]; if (b > was) { this.part(L[i], was, b); was = b; } requestAnimationFrame(f); } else res(); }; requestAnimationFrame(f); });
  }
  /* the part of the map that holds every label, symbol and circle: the camera must show all of it */
  bounds(items) {
    const b = [1e9, 1e9, -1e9, -1e9], put = (x, z) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); };
    for (const it of items) if (it.k === 'arrow' || it.k === 'thrust') put(...it.p[it.p.length - 1]);
    for (const s of this.lay(items)) { const k = s.it.k; if (s.t) { const q = this.rect(s); put(q[0], q[1]); put(q[2], q[3]); } else if (s.p && (k === 'sym' || k === 'oval')) for (const q of s.p) put(q[0], q[1]); }
    return b;
  }
  finish(items) { this.clear(); this.add(items, false); }
}
return { Board, INK, smooth, resample };
})();
