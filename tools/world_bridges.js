/* Bridges, the border strip and signs, all placed from the map file. */
/* Neon's border and railway pieces (neon/border.js, neon/rail.js): metres, facing +z. Colors come out stronger here than on Neon's test page, so they are greyed a little. */
const PIECE = new Map();
function piece(set, name) { let g = PIECE.get(name); if (!g) { g = set === 'rail' ? NEON_RAIL.buildRailGeo(THREE, name) : NEON_BORDER.buildBorderGeo(THREE, name); if (g.index) g = g.toNonIndexed(); const c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const m = c[i] * 0.3 + c[i + 1] * 0.55 + c[i + 2] * 0.15; for (let k = 0; k < 3; k++) c[i + k] = (m + (c[i + k] - m) * 0.72) * 0.9; } if (name === 'wall_panel' || name === 'wall_broken') for (let i = 0; i < c.length; i++) if (c[i] > 0.1) c[i] = 0.60 + (c[i] - 0.33) * 0.5;      // whitewashed, one long pale wall
    PIECE.set(name, g); } return g; }
function pieceSink() {      // collects pieces into one mesh: put(piece, x, y, z, yaw, size, taller, lean along x)
  const P = [], N = [], C = [];
  return { put(g, x, y, z, yaw, s = 1, up = 1, lean = 0) { const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, cs = Math.cos(yaw), sn = Math.sin(yaw), k = s / MPU, a = P.length / 3;
      for (let i = 0; i < p.length; i += 3) { P.push(x + (p[i] * cs + p[i + 2] * sn) * k, y + p[i + 1] * k * up + p[i] * k * lean, z + (-p[i] * sn + p[i + 2] * cs) * k); N.push(n[i] * cs + n[i + 2] * sn, n[i + 1], -n[i] * sn + n[i + 2] * cs); C.push(c[i], c[i + 1], c[i + 2]); }
      return [a, P.length / 3]; },
    mesh(mat) { if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; } };
}
/* Where a vehicle breaks through the border wall or fence, that stretch goes down for the rest of the battle. */
const FENCES = [], BREACH = new Set();
function breachFence(x, z) {      // returns true when something new came down
  const key = Math.round(x) + ',' + Math.round(z); if (BREACH.has(key)) return false; BREACH.add(key); let hit = false;
  for (const f of FENCES) {
    const p = f.m.geometry.attributes.position; if (!f.keep) f.keep = p.array.slice(); let ch = false;
    if (f.panels) { for (const q of f.panels) if (Math.hypot(q.x - x, q.z - z) < q.r && p.getY(q.a) > -900) { for (let i = q.a; i < q.b; i++) p.setY(i, -999); f.down.push(q); ch = true; } if (ch) { if (f.fell) { scene.remove(f.fell); f.fell.geometry.dispose(); } const S = pieceSink(); for (const q of f.down) S.put(q.wreck, q.x, q.y, q.z, q.yaw, q.s, 1, q.lean); f.fell = S.mesh(f.m.material); } }      // wall panels are swapped for Neon's broken ones
    else
    if (f.whole) { let o = 0; for (const n of f.parts) { let cx = 0, cz = 0; for (let i = o; i < o + n; i++) { cx += p.getX(i) / n; cz += p.getZ(i) / n; } if (Math.hypot(cx - x, cz - z) < 1.35 && p.getY(o) < 900) { for (let i = o; i < o + n; i++) { const h = f.keep[i * 3 + 1] - height(cx, cz), side = ((o * 7) % 5 - 2) * 0.12; p.setXYZ(i, f.keep[i * 3] + side + h * 0.7 * Math.sin(o), height(cx, cz) + 0.03 + h * 0.13, f.keep[i * 3 + 2] + h * 0.7 * Math.cos(o)); } ch = true; } o += n; } }      // whole slabs fall over
    else for (let i = 0; i < p.count; i++) { const a = p.getX(i) + f.m.position.x, b = p.getZ(i) + f.m.position.z; if (Math.hypot(a - x, b - z) < 1.5) { const g = height(a, b) - f.m.position.y, y = p.getY(i) - g; if (y > 0.08 && y < 0.45) { p.setY(i, g + 0.04); ch = true; } } }
    if (ch) { p.needsUpdate = true; hit = true; }
  }
  return hit;
}
function mendFences() { BREACH.clear(); for (const f of FENCES) if (f.keep) { f.m.geometry.attributes.position.array.set(f.keep); f.m.geometry.attributes.position.needsUpdate = true; if (f.fell) { scene.remove(f.fell); f.fell.geometry.dispose(); f.fell = null; } if (f.down) f.down.length = 0; } }
const onTrainWay = (x, z) => [8, 2].some((i) => MAPJ.rail[i].some((p, k, l) => { const q = l[k + 1]; if (!q) return false; const ux = q[0] - p[0], uz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(p[0] + ux * t - x, p[1] + uz * t - z) < 0.35; }));      // the platform track stays free for the train (tools/happen_show.js)
{
  const ctx = { THREE, height, waterY, patch }, stone = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const BG = new Map(), BRG = (n) => { let g = BG.get(n); if (!g) { g = NEON_BRIDGE.buildBridgeGeo(THREE, n); if (g.index) g = g.toNonIndexed(); BG.set(n, g); } return g; };
  for (const b of BRIDGES) {
    if (b.kind === 'stone') {      // Neon's three-arch sandstone bridge (neon/scenery.js), sunk so its piers stand in the river bed
      const base = waterY(b.x, b.z) - 0.6, g = NEON_SCENE.buildStoneBridge(ctx, { length: b.len, width: b.width, deckY: b.ya - base });
      g.position.set(b.x, base, b.z); g.rotation.y = Math.atan2(b.ux, b.uz); scene.add(g); b.mesh = g; continue;
    }
    if (b.kind === 'fjord') {      // plain concrete deck on two piers (neon/norway.js), one 12 m piece after another
      const S = pieceSink(), n = Math.max(1, Math.round((b.len + 0.2) * MPU / 12)), st = (b.len + 0.2) / n, k = st * MPU / 12, yaw = Math.atan2(-b.uz, b.ux), G = BRG, at = (s) => [b.a[0] + b.ux * s, b.ya, b.a[1] + b.uz * s];      // Neon's deck, piers under the joints and end blocks (neon/bridge.js)
      for (let i = 0; i < n; i++) S.put(G('br_deck_12'), ...at(-0.1 + (i + 0.5) * st), yaw, k); for (let i = 1; i < n; i++) S.put(G('br_pier'), ...at(-0.1 + i * st), yaw, k); S.put(G('br_abutment'), ...at(b.len + 0.1), yaw, k); S.put(G('br_abutment'), ...at(-0.1), yaw + Math.PI, k);
      /* the earth ramps: road on top, banks down to the ground as it is drawn */
      const pos = [], col = [], road = lin(0x3f4346), edge = lin(0x76746c), bank = lin(0x576246), tri = (A, B, C, c) => { for (const q of [A, B, C]) { pos.push(...q); col.push(c.r, c.g, c.b); } }, quad = (A, B, C, D, c) => { tri(A, B, C, c); tri(A, C, D, c); };
      b.ramps.forEach((q, e) => { if (!q) return; const sg = e ? 1 : -1, m = Math.ceil(q.L / 0.5), W0 = 0.3, W1 = b.width / 2 + 0.1, row = (i) => { const d = q.L * i / m, s = e ? b.len + 0.1 + d : -0.1 - d, y = mix(b.ya, q.y, i / m) - 0.012, p = (o, yy) => [b.a[0] + b.ux * s - b.uz * o, yy, b.a[1] + b.uz * s + b.ux * o], foot = (o) => { const r = p(o, 0), g = Math.min(y, drawnY(r[0], r[2])) - 0.06, w = o + Math.sign(o) * Math.max(0.05, (y - g) * 1.3), f = p(w, 0); return [f[0], Math.min(y, drawnY(f[0], f[2])) - 0.05, f[2]]; }; return [foot(-W1), p(-W1, y), p(-W0, y), p(W0, y), p(W1, y), foot(W1)]; };
        for (let i = 0; i < m; i++) { const A = row(i), B = row(i + 1), C = [bank, edge, road, edge, bank]; for (let j = 0; j < 5; j++) if (sg > 0) quad(A[j], A[j + 1], B[j + 1], B[j], C[j]); else quad(A[j + 1], A[j], B[j], B[j + 1], C[j]); } });
      if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) for (let q = 0; q < 3; q++) { const x = P[i + 3 + q]; P[i + 3 + q] = P[i + 6 + q]; P[i + 6 + q] = x; } g.computeVertexNormals(); } const m = new THREE.Mesh(g, NOR.mat || stone); m.castShadow = m.receiveShadow = true; scene.add(m); b.rampMesh = m; }
      S.mesh(NOR.mat || stone); continue;
    }
    // the autobahn bridge: two granite arch bridges side by side with a gap between them, as built in 1936
    const parts = [], col = (g, c, n = 0) => { const a = new Float32Array(g.attributes.position.count * 3), q = lin(c); for (let i = 0; i < a.length; i += 3) { const k = 1 + n * (vnoise(i * 0.37, i * 0.11) - 0.5); a[i] = q.r * k; a[i + 1] = q.g * k; a[i + 2] = q.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
    const n = b.spans, pitch = b.len / n, R = pitch * 0.433, gap = 0.24, w = (b.width - gap) / 2, low = Math.min(...Array.from({ length: 21 }, (_, i) => height(b.a[0] + b.ux * b.len * i / 20, b.a[1] + b.uz * b.len * i / 20))) - 1.2, yAt = (s) => mix(b.ya, b.yb, s / b.len);
    const sh = new THREE.Shape(); sh.moveTo(-1.5, -0.05); sh.lineTo(b.len + 1.5, -0.05);
    const deep = low - Math.min(b.ya, b.yb); sh.lineTo(b.len + 1.5, deep);
    for (let i = n - 1; i >= 0; i--) { const c = (i + 0.5) * pitch; sh.lineTo(c + R, deep); sh.lineTo(c + R, -0.45 - R); sh.absarc(c, -0.45 - R, R, 0, Math.PI, false); sh.lineTo(c - R, deep); }
    sh.lineTo(-1.5, deep); sh.closePath();
    for (const sd of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 9 }); g.translate(0, 0, sd > 0 ? gap / 2 : -gap / 2 - w); parts.push(col(g.index ? g.toNonIndexed() : g, 0x9a9284, 0.25));
      const o = sd * (gap / 2 + w / 2), box = (L, h, d, x, y, z, c) => { const q = new THREE.BoxGeometry(L, h, d, 24, 1, 1).toNonIndexed(); q.translate(x, y, z); parts.push(col(q, c)); };
      box(b.len + 3, 0.05, w * 1.02, b.len / 2, -0.03, o, 0x77756e);                                   // roadway
      for (const e of [-1, 1]) box(b.len + 3, 0.12, 0.05, b.len / 2, 0.05, o + e * w / 2, 0xaaa294);     // parapets
      box(b.len + 3, 0.004, 0.012, b.len / 2, 0.0, o, 0xd8d6cc);                                        // lane line
    }
    const g = merge(parts.map((q) => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) > deep + 0.01 ? yAt(Math.max(0, Math.min(b.len, p.getX(i)))) : Math.min(b.ya, b.yb))); q.computeVertexNormals(); return q; }));
    { const c = new Float32Array(g.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const m = new THREE.Mesh(g, stone); m.position.set(b.a[0], 0, b.a[1]); m.rotation.y = -Math.atan2(b.uz, b.ux); m.castShadow = m.receiveShadow = true; scene.add(m); b.mesh = m;
  }
  // fords: gravel bars and stones just breaking the water, with a pair of marker posts on each bank
  for (const f of MAPJ.fords) {
    let ux = 1, uz = 0, bd = 1e9; for (const r of RIVERS) for (let i = 0; i + 1 < r.pts.length; i++) { const [ax, az] = r.pts[i], [cx, cz] = r.pts[i + 1], d = Math.hypot((ax + cx) / 2 - f.x, (az + cz) / 2 - f.z), L = Math.hypot(cx - ax, cz - az); if (d < bd && L > 0.01) { bd = d; ux = (cx - ax) / L; uz = (cz - az) / L; } }
    const parts = [], put = (g, c, x, y, z) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
    const wy = waterY(f.x, f.z), at = (s, o) => [f.x + ux * s - uz * o, f.z + uz * s + ux * o], rnd = (i) => { const v = Math.sin(i * 91.7 + f.x) * 4375.5; return v - Math.floor(v); };
    for (let i = 0; i < 9; i++) { const [x, z] = at((rnd(i) - 0.5) * 2.6, (i / 8 - 0.5) * 3.4), g = new THREE.SphereGeometry(1, 9, 5); g.scale(0.55 + rnd(i + 20) * 0.5, 0.1, 0.4 + rnd(i + 40) * 0.35); g.rotateY(rnd(i + 60) * 3); put(g, i % 2 ? 0x9b8f78 : 0x877c69, x, wy + 0.16, z); }
    for (let i = 0; i < 26; i++) { const [x, z] = at((rnd(i + 80) - 0.5) * 4.4, (rnd(i + 120) - 0.5) * 4.2), k = 0.08 + rnd(i + 160) * 0.13; put(new THREE.DodecahedronGeometry(k), i % 3 ? 0x8d8a80 : 0x6d6a62, x, wy + 0.2, z); }
    for (const s of [-1.8, 1.8]) for (const o of [-2.6, 2.6]) { const [x, z] = at(s, o), y = height(x, z); put(new THREE.BoxGeometry(0.1, 0.5, 0.1), 0xe8e2d2, x, y + 0.25, z); put(new THREE.BoxGeometry(0.12, 0.2, 0.12), 0xb5382a, x, y + 0.6, z); }
    const g = merge(parts), c = new Float32Array(g.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, stone); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  // the inner-German border: fence, control strip, towers and posts along the line in the map file, open where a road goes through
  const B = MAPJ.border, strip = (o) => { const g = NEON_SCENE.buildBorderStrip(ctx, o); scene.add(g); if (MAPJ.wall) g.traverse((m) => { if (m.isMesh) FENCES.push({ m, whole: false }); }); };
  for (let i = 0; i + 1 < B.length; i++) {
    const [ax, az] = B[i], [bx, bz] = B[i + 1], L = Math.hypot(bx - ax, bz - az), N = Math.max(1, Math.round(L / 2)); let from = null;
    const flush = (k) => { if (from !== null && (k - from) * L / N > (MAPJ.wall ? 2 : 7)) strip({ from: [mix(ax, bx, from / N), mix(az, bz, from / N)], to: [mix(ax, bx, k / N), mix(az, bz, k / N)], ...(MAPJ.wall ? { towers: (from === 0 && L > 14 || i % 4 === 0) ? 1 : 0 } : {}) }); from = null; };
    for (let k = 0; k <= N; k++) { const x = mix(ax, bx, k / N), z = mix(az, bz, k / N), ok = Math.abs(x) < 201 && Math.abs(z) < 215 && MAPJ.main.every((l) => !l.some((p) => Math.hypot(p[0] - x, p[1] - z) < (MAPJ.wall ? 0.9 : 3.2))) && nAuto.dist(x, z) > 4 && !(MAPJ.wall && MAPJ.wall.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.6)) && riverDist(x, z) > 3 && !nearLot(x, z, 0.6);
      if (ok) { if (from === null) from = k; } else flush(k - 1); }
    flush(N);
  }
  // the concrete border wall through a village (3.3 m high in reality, drawn a little taller like everything else on the map)
  if (MAPJ.wall && MAPJ.wall.length) {
    const S = pieceSink(), panel = piece('border', 'wall_panel'), wreck = piece('border', 'wall_broken'), panels = [];
    for (let i = 0; i + 1 < MAPJ.wall.length; i++) {
      const [ax, az] = MAPJ.wall[i], [bx, bz] = MAPJ.wall[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.35)), yaw = -Math.atan2(bz - az, bx - ax), s = L / n / 12 * MPU;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = mix(ax, bx, t), z = mix(az, bz, t), h0 = height(mix(ax, bx, k / n), mix(az, bz, k / n)), h1 = height(mix(ax, bx, (k + 1) / n), mix(az, bz, (k + 1) / n)), lean = (h1 - h0) / (L / n), y = (h0 + h1) / 2, [a, b] = S.put(panel, x, y, z, yaw, s, 2.2 / s, lean); panels.push({ x, y, z, yaw, s, lean, a, b, wreck, r: 0.95 }); }
    }
    const m = S.mesh(stone); FENCES.push({ m, panels, down: [] });
  }
  /* what stood behind the wall on the eastern side: raked sand, the patrol track of perforated slabs, lamps, a lighter signal fence and two watchtowers */
  if (MAPJ.wall && MAPJ.wall.length) {
    const parts = [], K = (g, c) => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
    const pts = []; for (let i = 0; i + 1 < MAPJ.wall.length; i++) { const [ax, az] = MAPJ.wall[i], [bx, bz] = MAPJ.wall[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.5)); for (let k = 0; k < n; k++) pts.push([mix(ax, bx, k / n), mix(az, bz, k / n)]); }
    const nor = pts.map((p, i) => { const a = pts[Math.max(0, i - 4)], b = pts[Math.min(pts.length - 1, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const at = (i, o) => [pts[i][0] + nor[i][0] * o, pts[i][1] + nor[i][1] * o], free = (i, o) => { const [x, z] = at(i, o); return !nearLot(x, z, 0.1) && nStr.dist(x, z) > 0.5 && riverDist(x, z) > 1 && roadDistAt(x, z) > 0.3; };
    const band = (o0, o1, up, c, every = 1) => { const v = []; for (let i = 0; i + 1 < pts.length; i++) { if (i % every !== 0 && every > 1 || !free(i, (o0 + o1) / 2) || !free(i + 1, (o0 + o1) / 2)) continue; const q = [at(i, o0), at(i + 1, o0), at(i + 1, o1), at(i, o1)]; for (const k of [0, 1, 2, 0, 2, 3]) v.push(q[k][0], drawnY(q[k][0], q[k][1]) + up, q[k][1]); } if (!v.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); K(g, c); };
    for (let k = 0; k < 4; k++) band(0.16 + k * 0.15, 0.31 + k * 0.15, 0.05, [0x8a7352, 0x957d5a, 0x846d4e, 0x90785a][k]);
    for (const o of [1.0, 1.24]) band(o, o + 0.1, 0.06, 0x9b988e);
    const box = (w, h, d, x, y, z, c, yaw = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(yaw); g.translate(x, y, z); K(g, c); };
    const S = pieceSink(), Y = (i) => -Math.atan2(nor[i][1], nor[i][0]) + Math.PI / 2, put = (name, i, o, s, turn = 0) => { const j = Math.max(0, Math.min(pts.length - 1, i)); if (!free(j, o)) return false; const [x, z] = at(j, o); S.put(piece('border', name), x, height(x, z), z, Y(j) + turn, s); return true; };
    for (let i = 4; i < pts.length; i += 9) put('lamp', i, 0.88, 1.35, Math.PI);
    for (let i = 1; i + 2 < pts.length; i += 3) if (free(i - 1, 2) && free(i, 2) && free(i + 2, 2)) { const a = at(i - 1, 2), b = at(i + 2, 2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ha = height(a[0], a[1]), hb = height(b[0], b[1]); if (L > 0.5 && L < 3) S.put(piece('border', 'signal_fence'), (a[0] + b[0]) / 2, (ha + hb) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]), L / 12 * MPU, 1.6 / (L / 12 * MPU), (hb - ha) / L); }
    let n = 0; for (const f of [0.2, 0.32, 0.72, 0.84, 0.94]) if (n < 2 && put(n ? 'tower_square' : 'tower_round', Math.floor(pts.length * f), 1.62, 1.25)) n++;
    for (const [name, f, o, s] of [['bunker', 0.45, 1.66, 1.3], ['dog_run', 0.55, 1.6, 1.3], ['dog_run', 0.12, 1.6, 1.3], ['guard_hut', 0.03, 0.85, 1.4], ['vehicle_stop', 0.02, 0.5, 1.5], ['vehicle_stop', 0.98, 0.5, 1.5]]) put(name, Math.floor(pts.length * f), o, s);
    for (let i = 6; i < pts.length; i += 22) { put('border_post', i, -0.28, 1.6, Math.PI); put('sign_west', i + 3, -0.32, 1.7, Math.PI); }      // the western side: striped posts and warning boards
    for (const l of MAPJ.main) for (const [e, q] of [[l[0], l[1]], [l[l.length - 1], l[l.length - 2]]]) {      // every road over this border ended at the fence: a vehicle barrier across the dead end, so it reads as closed and not as unfinished
      if (borderDist(e[0], e[1]) > 1.3) continue; const L = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1, x = e[0] + (q[0] - e[0]) / L * 0.5, z = e[1] + (q[1] - e[1]) / L * 0.5;
const yaw = -Math.atan2(q[1] - e[1], q[0] - e[0]) + Math.PI / 2, ux = (q[0] - e[0]) / L, uz = (q[1] - e[1]) / L;
      for (const o of [-0.7, 0, 0.7]) S.put(piece('border', 'vehicle_stop'), x - uz * o, height(x - uz * o, z + ux * o), z + ux * o, yaw + o, 2.2);
      S.put(piece('border', 'barrier'), x + ux * 0.6, height(x + ux * 0.6, z + uz * 0.6), z + uz * 0.6, yaw, 2);
    }
    FENCES.push({ m: S.mesh(stone), whole: false });
    if (parts.length) { const m = new THREE.Mesh(merge(parts), stone), c = new Float32Array(m.geometry.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.castShadow = m.receiveShadow = true; scene.add(m); FENCES.push({ m, whole: false }); }
  }
  // the ground as it is drawn (flat triangles), or the bridge deck: strips laid on the exact height sank into slopes
  const seenY = (x, z) => Math.max(drawnY(x, z), BRIDGES.length ? deckAt(x, z) : -99);
  // rails and sleepers, laid as real strips: painted rails broke up into dashes a little way off
  if (MAPJ.rail.length) {
    const v = [], c = [], q4 = (P, k) => { const e = lin(k); for (const i of [0, 1, 2, 0, 2, 3]) { v.push(P[i][0], P[i][1], P[i][2]); c.push(e.r, e.g, e.b); } };
    for (const l of MAPJ.rail) { let s = 0, next = 0; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.max(1, Math.ceil(L / 0.5)), at = (d, o, up) => { const x = ax + ux * d - uz * o, z = az + uz * d + ux * o; return [x, seenY(x, z) + up, z]; };
      if (Math.abs(ax) > 200 || Math.abs(az) > 220) { s += L; next = Math.max(next, s); continue; }
      for (let k = 0; k < n; k++) { const d0 = L * k / n, d1 = L * (k + 1) / n; if (BRIDGES.length === 0 || deckAt(ax + ux * d0, az + uz * d0) < -90) { q4([at(d0, -0.21, 0.03), at(d0, 0, 0.042), at(d1, 0, 0.042), at(d1, -0.21, 0.03)], 0x6b625a); q4([at(d0, 0, 0.042), at(d0, 0.21, 0.03), at(d1, 0.21, 0.03), at(d1, 0, 0.042)], 0x655c55); } for (const o of [-0.075, 0.055]) q4([at(d0, o, 0.075), at(d0, o + 0.02, 0.075), at(d1, o + 0.02, 0.075), at(d1, o, 0.075)], 0x8f8a84); }
      for (; next <= s + L; next += 0.16) { const d = next - s; q4([at(d, -0.12, 0.05), at(d, 0.12, 0.05), at(d + 0.05, 0.12, 0.05), at(d + 0.05, -0.12, 0.05)], 0x4a4038); }
      s += L; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, stone); m.receiveShadow = true; scene.add(m);
  }
  /* goods wagons standing on the town's sidings, clear of roads, bridges and the middle of the hexes where vehicles stop */
  if (MAPJ.yards && MAPJ.rail.length) {
    const S = pieceSink();
    const T = MAPJ.towns[0]; let count = 0;
    for (const l of MAPJ.rail) { let next = 0, s = 0; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / L, uz = (bz - az) / L;
      while (next <= s + L) { const t = (next - s) / L, x = mix(ax, bx, t), z = mix(az, bz, t), near = Math.hypot(x - T.x, z - T.z); next += 1.24; const hr = Math.round(z / 8.660254), hz = hr * 8.660254, odd = (hr & 1) * 5, hx = Math.round((x - odd) / 10) * 10 + odd;
        if (count > 40 || near > 75 || MAPJ.id === 'hof' && onTrainWay(x, z) || MAPJ.id === 'oberkotzau' && (l === MAPJ.rail[0] || l === MAPJ.rail[3] || l === MAPJ.rail[4]) || roadDistAt(x, z) < 0.95 || nearBridge(x, z, 2) || riverDist(x, z) < 1.5 || nStr.dist(x, z) < 1 || Math.hypot(hx - x, hz - z) < 2.4 || hash2(Math.floor(near / 9), Math.round(l.length)) < 0.35) continue; count++;
        const yaw = -Math.atan2(uz, ux), y = height(x, z) + 0.05, kind = hash2(count, 7), lean = height(x + ux * 0.5, z + uz * 0.5) - height(x - ux * 0.5, z - uz * 0.5), name = count === 5 ? 'shunter' : count === 19 ? 'loco' : kind < 0.42 ? 'boxcar' : kind < 0.64 ? 'tank_car' : kind < 0.88 ? 'open_car' : 'flat_car';
        S.put(piece('rail', name), x, y - 0.02, z, yaw, name === 'flat_car' ? 1.12 : 1.22, 1, lean); }
      s += L; } }
    /* what stood beside the tracks: signals along the line, a signal box, platforms at the station, a goods shed, a coal stage and a water crane near the yard */
    const beside = (x, z, r) => !nearLot(x, z, 0) && roadDistAt(x, z) > 0.55 + r && riverDist(x, z) > 1.2 && !nearBridge(x, z, 2) && railDist(x, z) > 0.2 && !STREET_SOLIDS.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 0.3) && !(MAPJ.yards || []).some((q) => Math.hypot(q[2] - x, q[3] - z) < 1.7 + r) && Math.abs(x) < 195 && Math.abs(z) < 210;
    const spots = []; for (const l of MAPJ.rail) for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az); for (let k = 0; k < L; k += 1) spots.push([mix(ax, bx, k / L), mix(az, bz, k / L), (bx - ax) / L, (bz - az) / L]); }
    const side = (name, tx, tz, reach, o, s, r, max = 1) => { let n = 0; const got = []; for (const [x, z, ux, uz] of spots.map((q) => [Math.hypot(q[0] - tx, q[1] - tz), q]).filter((q) => q[0] < reach).sort((a, b) => a[0] - b[0]).map((q) => q[1])) for (const e of [1, -1]) { if (n >= max) return n; const px = x - uz * o * e, pz = z + ux * o * e; if (railDist(px, pz) < o - 0.06 || !beside(px, pz, r) || got.some((g) => Math.hypot(g[0] - px, g[1] - pz) < 1.15)) continue; const yaw = Math.atan2(uz * e, -ux * e), A = 0.45, lean = (height(px + Math.cos(yaw) * A, pz - Math.sin(yaw) * A) - height(px - Math.cos(yaw) * A, pz + Math.sin(yaw) * A)) / (2 * A); S.put(piece('rail', name), px, height(px, pz), pz, yaw, s, 1, name === 'platform' ? lean : 0); got.push([px, pz]); n++; if (r > 0.12) STREET_SOLIDS.push({ x: px, z: pz, r }); } return n; };
    for (const l of lots) if (l.tk === 'station') side('platform', l.x, l.z, 5, 0.36, 1.15, 0.1, 3);
    side('signal_box', T.x, T.z, 60, 0.62, 1.15, 0.36); side('goods_shed', T.x, T.z, 60, 0.72, 1.1, 0.5); side('coal_stage', T.x, T.z, 60, 0.48, 1.2, 0.3); side('water_crane', T.x, T.z, 60, 0.34, 1.3, 0.1);
    let since = 30; for (const [x, z, ux, uz] of spots) if (++since > 38) { const px = x - uz * 0.34, pz = z + ux * 0.34; if (railDist(px, pz) > 0.28 && beside(px, pz, 0.05)) { S.put(piece('rail', 'signal'), px, height(px, pz), pz, Math.atan2(-ux, -uz), 1.3); since = 0; } }
    S.mesh(stone);
  }
  // the airfield: asphalt with painted markings, the apron, a small tower, two hangars and a windsock
  const PLANES = [];
  for (const l of RUNWAY) {
    const planes = [], parts = [], col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); parts.push(g); };
    const A = l[0], Z = l[l.length - 1], len = Math.hypot(Z[0] - A[0], Z[1] - A[1]), ux = (Z[0] - A[0]) / len, uz = (Z[1] - A[1]) / len, at = (s, o) => [A[0] + ux * s - uz * o, A[1] + uz * s + ux * o];
    const TR = new Map(), rough = (g, f) => { TR.set(parts[parts.length - 1], f); };      // rough: how far each corner lies inside the edge of the tarmac, for a worn edge instead of a cut one
    const flat = (s0, s1, o0, o1, up, c, st = 2, ed) => { const v = [], e = [], n = Math.max(1, Math.ceil((s1 - s0) / st)); for (let i = 0; i < n; i++) { const q = [[i, o0], [i, o1], [i + 1, o1], [i, o0], [i + 1, o1], [i + 1, o0]]; for (const [k, o] of q) { const [x, z] = at(s0 + (s1 - s0) * k / n, o); v.push(x, height(x, z) + up, z); if (ed) e.push(W - Math.abs(o)); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); col(g, c); if (ed) rough(g, e); };
    const W = 1.5, WE = W + 0.3; { for (let s = 0, k = 0; s < len; k++) { const e = Math.min(len, s + 5 + (k * 7) % 5), c = [0x645f50, 0x5c584b, 0x696453, 0x605b4d][(k * 3) % 4]; flat(s, e, -WE, 0, 0.07, c, 2, 1); flat(s, e, 0, WE, 0.07, [0x615c4e, 0x676252, 0x5c5749][k % 3], 2, 1); s = e; }      // laid in lanes and lengths, patched over the years
      for (const [a, d] of [[4, 1], [len - 4, -1]]) for (let k = 0; k < 14; k++) { const q = a + d * (1 + (k * 5) % 9), o = ((k * 11) % 9 - 4) * 0.1, l = 1.5 + (k % 4) * 0.6; flat(Math.min(q, q + d * l), Math.max(q, q + d * l), o, o + 0.07, 0.078, 0x46443f); }      // tyre rubber where they touch down
      const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 5: 'acdfg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }, num = (s0, d, txt) => [...txt].forEach((ch, i) => { const ox = (i - 0.5) * 0.62, bar = (u0, u1, v0, v1) => { const a = s0 + d * v0, b = s0 + d * v1, p = d * (ox + u0), q = d * (ox + u1); flat(Math.min(a, b), Math.max(a, b), Math.min(p, q), Math.max(p, q), 0.088, 0xdedbd0, 1); }, h = 0.21, t = 0.09, S = SEG[ch] || '';
        if (S.includes('a')) bar(-h, h, 1.2 - t, 1.2); if (S.includes('d')) bar(-h, h, 0, t); if (S.includes('g')) bar(-h, h, 0.6 - t / 2, 0.6 + t / 2); if (S.includes('b')) bar(h - t, h, 0.6, 1.2); if (S.includes('c')) bar(h - t, h, 0, 0.6); if (S.includes('e')) bar(-h, -h + t, 0, 0.6); if (S.includes('f')) bar(-h, -h + t, 0.6, 1.2); });
      const west = MAPJ.runnum ? Math.abs(uz) > Math.abs(ux) ? uz > 0 : ux > 0 : ux > 0, [n0, n1] = MAPJ.runnum || ['09', '27']; num(3.8, 1, west ? n0 : n1); num(len - 3.8, -1, west ? n1 : n0); }      // runway numbers, read by the pilot coming in
    flat(0, len, -W, -W + 0.07, 0.085, 0xdedbd0); flat(0, len, W - 0.07, W, 0.085, 0xdedbd0);
    for (let s = 6; s < len - 6; s += 4.6) flat(s, s + 2.4, -0.05, 0.05, 0.085, 0xdedbd0);
    for (const e of [1, len - 3.2]) for (let k = 0; k < 6; k++) flat(e, e + 2.2, -1.2 + k * 0.42, -1.0 + k * 0.42, 0.085, 0xdedbd0);
    for (let s = 0; s <= len; s += 4.8) for (const o of [-W - 0.25, W + 0.25]) { const [x, z] = at(s, o), q = new THREE.BoxGeometry(0.04, 0.09, 0.04); q.translate(x, height(x, z) + 0.045, z); col(q, 0xf3efdf); }      // edge lights
    for (const T of MAPJ.taxi || []) for (let i = 0; i + 1 < T.length; i++) { if ((MAPJ.apron || []).some((P) => inPoly(P, (T[i][0] + T[i + 1][0]) / 2, (T[i][1] + T[i + 1][1]) / 2))) continue; const [ax, az] = T[i], [bx, bz] = T[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * 0.8, nz = (bx - ax) / L * 0.8, ex = (bx - ax) / L * 0.2, ez = (bz - az) / L * 0.2, c = [[ax - ex + nx, az - ez + nz], [bx + ex + nx, bz + ez + nz], [bx + ex - nx, bz + ez - nz], [ax - ex - nx, az - ez - nz]], v = [], e = [], m = [[ax - ex, az - ez], [bx + ex, bz + ez]]; for (const Q of [[c[0], c[1], m[1], m[0]], [m[0], m[1], c[2], c[3]]]) for (const k of [0, 1, 2, 0, 2, 3]) { v.push(Q[k][0], height(Q[k][0], Q[k][1]) + 0.065, Q[k][1]); e.push(m.includes(Q[k]) ? 0.55 : -0.25); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); col(g, 0x646154); rough(g, e); }
    { const [x, z] = at(len - 14, 4.4), y = height(x, z), pole = new THREE.CylinderGeometry(0.03, 0.04, 1.1, 6), sock = new THREE.ConeGeometry(0.14, 0.75, 8, 1, true); pole.translate(x, y + 0.55, z); col(pole, 0xe8e4d8); sock.rotateZ(-Math.PI / 2 - 0.25); sock.translate(x + 0.4, y + 1.0, z); col(sock, 0xe0632a); }      // windsock
    for (const P of MAPJ.apron || []) { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;      // three parked light aircraft
      let n = 0; if (!NORWAY) for (let k = 0; k < 60 && n < 3; k++) { const x = cx + ((k * 7) % 11 - 5) * 1.6, z = cz + ((k * 5) % 9 - 4) * 1.9; if (!inPoly(P, x, z) || nearLot(x, z, 1.2) || (n && [...Array(n)].some((_, i) => Math.hypot(x - PLANES[i][0], z - PLANES[i][1]) < 2.4))) continue; PLANES[n++] = [x, z]; const y = height(x, z) + 0.09, yaw = 0.6 + n * 0.25, red = n === 2 ? 0x2f5f9e : 0xb63a2c;
        const put = (g, c) => { g.rotateY(yaw); g.translate(x, y, z); col(g, c); planes.push(parts.pop()); };
        const loft = (R, c, n = 8, wing) => { const v = [], pt = ([px, py, h, w], i) => { const t = (i + 0.5) / n * Math.PI * 2, q = Math.cos(t), r = Math.sin(t); return wing ? [px + q * h, py + r * w * 0.5, 0] : [px, py + r * h, q * w]; };      // a skin stretched over cross-sections: body (x, y, half height, half width) or wing (chord, thickness, at z)
          for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const p = [pt(R[k], i), pt(R[k], i + 1), pt(R[k + 1], i + 1), pt(R[k + 1], i)]; if (wing) { p[0][2] = p[1][2] = R[k][4]; p[2][2] = p[3][2] = R[k + 1][4]; } for (const j of wing ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) v.push(...p[j]); }
          for (const [K, o] of [[R[0], 1], [R[R.length - 1], 0]]) for (let i = 1; i + 1 < n; i++) { const p = [pt(K, 0), pt(K, i), pt(K, i + 1)]; if (wing) for (const q of p) q[2] = K[4]; for (const j of (o ? !wing : !!wing) ? [0, 1, 2] : [0, 2, 1]) v.push(...p[j]); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); put(g, c); };
        const box = (w, h, d, px, py, pz, c, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateX(tilt); g.translate(px, py, pz); put(g, c); }, white = 0xeeece4;
        loft([[-0.52, 0.27, 0.02, 0.012], [-0.3, 0.245, 0.045, 0.03], [-0.08, 0.22, 0.075, 0.062], [0.14, 0.215, 0.08, 0.066], [0.33, 0.21, 0.062, 0.056], [0.4, 0.205, 0.035, 0.034]], white); loft([[-0.515, 0.262, 0.012, 0.0135], [-0.3, 0.232, 0.013, 0.033], [-0.08, 0.205, 0.013, 0.066], [0.14, 0.2, 0.013, 0.07], [0.34, 0.2, 0.013, 0.058]], red);
        loft([[-0.12, 0.27, 0.025, 0.03], [-0.03, 0.315, 0.04, 0.056], [0.1, 0.315, 0.04, 0.056], [0.19, 0.275, 0.02, 0.05]], 0x2d3b42);      // cabin glass under the high wing
        loft([[0.05, 0.372, 0.07, 0.016, -0.68], [0.05, 0.36, 0.1, 0.026, -0.3], [0.05, 0.36, 0.1, 0.026, 0.3], [0.05, 0.372, 0.07, 0.016, 0.68]], white, 8, 1); for (const e of [-1, 1]) loft([[0.05, 0.372, 0.071, 0.02, e * 0.64 - 0.045], [0.05, 0.372, 0.071, 0.02, e * 0.64 + 0.045]], red, 8, 1);
        loft([[-0.47, 0.285, 0.045, 0.012, -0.22], [-0.45, 0.285, 0.065, 0.016, 0], [-0.47, 0.285, 0.045, 0.012, 0.22]], white, 8, 1);
        { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.36, 0.27], [-0.47, 0.46], [-0.54, 0.46], [-0.52, 0.27]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.014, bevelEnabled: false }); g.translate(0, 0, -0.007); put(g, red); }
        for (const e of [-1, 1]) { box(0.02, 0.24, 0.012, 0.06, 0.265, e * 0.19, white, e * 1.02); box(0.025, 0.012, 0.13, 0.0, 0.115, e * 0.1, 0xd6d2c6, e * 0.55); const t = new THREE.CylinderGeometry(0.038, 0.038, 0.025, 10); t.rotateX(Math.PI / 2); t.translate(0, 0.038, e * 0.165); put(t, 0x26262a); }
        { const t = new THREE.CylinderGeometry(0.032, 0.032, 0.022, 10); t.rotateX(Math.PI / 2); t.translate(0.3, 0.032, 0); put(t, 0x26262a); } box(0.015, 0.13, 0.015, 0.3, 0.1, 0, 0x8a8a88); box(0.01, 0.26, 0.022, 0.415, 0.205, 0, 0x2c2c2a, 0.5); box(0.03, 0.03, 0.03, 0.42, 0.205, 0, red); } }
    for (const P of MAPJ.apron || []) {      // laid on the ground in squares, so it follows every dip; what lies outside the line is cut away in the paint
      const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), x0 = Math.min(...xs) - 0.4, x1 = Math.max(...xs) + 0.4, z0 = Math.min(...zs) - 0.4, z1 = Math.max(...zs) + 0.4, q = Math.max(0.5, Math.min(1.1, Math.max(x1 - x0, z1 - z0) / 26)), nx = Math.ceil((x1 - x0) / q), nz = Math.ceil((z1 - z0) / q), D = [], v = [], e = [];
      const far = (x, z) => { let d = 9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ux = P[i][0] - P[j][0], uz = P[i][1] - P[j][1], t = Math.max(0, Math.min(1, ((x - P[j][0]) * ux + (z - P[j][1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(P[j][0] + ux * t - x, P[j][1] + uz * t - z)); } return inPoly(P, x, z) ? d : -d; };
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) D.push(far(x0 + i * q, z0 + j * q));
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]; if (k.every(([a, b]) => D[b * (nx + 1) + a] < -0.3)) continue; for (const [a, b] of k) { const x = x0 + a * q, z = z0 + b * q; v.push(x, height(x, z) + 0.06, z); e.push(D[b * (nx + 1) + a]); } }
      if (v.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); col(g, 0x6e6b5c); rough(g, e); } }
    /* worn asphalt: broken edges that grass or snow creeps over, old patches, darker lanes where wheels run. In winter it is ploughed: banks along the edge, thin blown streaks across */
    const tar = stone.clone(); tar.customProgramCacheKey = () => 'tarmac' + (WINTER ? 'W' : ''); if (WINTER) { tar.defines = { ...stone.defines, SNOW_K: '0.0' }; tar.color.setRGB(0.62, 0.66, 0.74); }
    tar.onBeforeCompile = (sh, r) => { stone.onBeforeCompile(sh, r); sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aR; varying float vR; varying vec3 vRP; void main() { vR = aR; vRP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying float vR; varying vec3 vRP;
        float trH(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float trN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(trH(i), trH(i + vec2(1.0, 0.0)), f.x), mix(trH(i + vec2(0.0, 1.0)), trH(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 p = vRP.xz + 300.0; float n1 = trN(p * 0.9), n2 = trN(p * 3.7 + 7.0), n3 = trN(p * 14.0), k3 = 1.0 - smoothstep(0.03, 0.12, fwidth(p.x) + fwidth(p.y)), e = vR + (n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.16;
          if (vR < 2.5 && e < 0.0) discard;
          diffuseColor.rgb *= 0.84 + 0.16 * n1 + 0.14 * n2 + 0.10 * (n3 - 0.5) * k3;
          float rim = 1.0 - smoothstep(0.0, 0.42, e);
          #ifdef WINTER
            float ang = 0.5, bl = trN(mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * p * vec2(0.22, 1.9)), sn = max(rim * 1.15, smoothstep(0.50, 0.92, bl * 0.75 + n2 * 0.25) * 0.55); sn = clamp(sn * (0.75 + 0.5 * n2), 0.0, 1.0);
            float k4 = 1.0 - smoothstep(0.012, 0.05, fwidth(p.x) + fwidth(p.y)), n4 = trN(p * 47.0); sn = mix(sn, smoothstep(0.30, 0.62, sn + (n3 - 0.5) * 0.42 + (n4 - 0.5) * 0.34 * k4), 0.85 * k3);      // up close the drifts end in grains and lumps, not in a blur
            vec2 jt = abs(fract(p / 1.6) - 0.5) * 1.6; diffuseColor.rgb *= 1.0 - 0.35 * k3 * (1.0 - smoothstep(0.0, 0.018 + fwidth(p.x), min(0.8 - jt.x, 0.8 - jt.y)));      // joints between the slabs
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.70, 0.78), sn);
          #else
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.105, 0.062) * (0.8 + 0.4 * n2), rim * 0.75);
          #endif
        }`); };
    const m = new THREE.Mesh(merge(parts), tar); { const c = new Float32Array(m.geometry.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); const e = new Float32Array(c.length / 3).fill(4); o = 0; for (const q of parts) { if (TR.has(q)) e.set(TR.get(q), o); o += q.attributes.position.count; } m.geometry.setAttribute('aR', new THREE.BufferAttribute(e, 1)); }
    m.receiveShadow = true; scene.add(m);
    if (planes.length) { const pm = new THREE.Mesh(merge(planes), stone), c = new Float32Array(pm.geometry.attributes.position.count * 3); let o = 0; for (const q of planes) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } pm.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); pm.castShadow = pm.receiveShadow = true; scene.add(pm); }
  }
  for (const s of MAPJ.signs || []) { const sg = NEON_SCENE.buildRoadSign(ctx, { text: s.text, kind: 'dir' }); sg.position.set(s.x, height(s.x, s.z), s.z); sg.rotation.y = Math.PI / 2; scene.add(sg); }
}
