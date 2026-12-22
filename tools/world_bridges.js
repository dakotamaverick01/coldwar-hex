/* Bridges, the border strip and signs, all placed from the map file. */
/* Where a vehicle breaks through the border wall or fence, that stretch goes down for the rest of the battle. */
const FENCES = [], BREACH = new Set();
function breachFence(x, z) {      // returns true when something new came down
  const key = Math.round(x) + ',' + Math.round(z); if (BREACH.has(key)) return false; BREACH.add(key); let hit = false;
  for (const f of FENCES) {
    const p = f.m.geometry.attributes.position; if (!f.keep) f.keep = p.array.slice(); let ch = false;
    if (f.whole) { let o = 0; for (const n of f.parts) { let cx = 0, cz = 0; for (let i = o; i < o + n; i++) { cx += p.getX(i) / n; cz += p.getZ(i) / n; } if (Math.hypot(cx - x, cz - z) < 1.35 && p.getY(o) < 900) { for (let i = o; i < o + n; i++) { const h = f.keep[i * 3 + 1] - height(cx, cz), side = ((o * 7) % 5 - 2) * 0.12; p.setXYZ(i, f.keep[i * 3] + side + h * 0.7 * Math.sin(o), height(cx, cz) + 0.03 + h * 0.13, f.keep[i * 3 + 2] + h * 0.7 * Math.cos(o)); } ch = true; } o += n; } }      // whole slabs fall over
    else for (let i = 0; i < p.count; i++) { const a = p.getX(i) + f.m.position.x, b = p.getZ(i) + f.m.position.z; if (Math.hypot(a - x, b - z) < 1.5) { const g = height(a, b) - f.m.position.y, y = p.getY(i) - g; if (y > 0.08 && y < 0.45) { p.setY(i, g + 0.04); ch = true; } } }
    if (ch) { p.needsUpdate = true; hit = true; }
  }
  return hit;
}
function mendFences() { BREACH.clear(); for (const f of FENCES) if (f.keep) { f.m.geometry.attributes.position.array.set(f.keep); f.m.geometry.attributes.position.needsUpdate = true; } }
{
  const ctx = { THREE, height, waterY, patch }, stone = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  for (const b of BRIDGES) {
    if (b.kind === 'stone') {      // Neon's three-arch sandstone bridge (neon/scenery.js), sunk so its piers stand in the river bed
      const base = waterY(b.x, b.z) - 0.6, g = NEON_SCENE.buildStoneBridge(ctx, { length: b.len, width: b.width, deckY: b.ya - base });
      g.position.set(b.x, base, b.z); g.rotation.y = Math.atan2(b.ux, b.uz); scene.add(g); continue;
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
    const m = new THREE.Mesh(g, stone); m.position.set(b.a[0], 0, b.a[1]); m.rotation.y = -Math.atan2(b.uz, b.ux); m.castShadow = m.receiveShadow = true; scene.add(m);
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
    for (let k = 0; k <= N; k++) { const x = mix(ax, bx, k / N), z = mix(az, bz, k / N), ok = Math.abs(x) < 201 && Math.abs(z) < 215 && MAPJ.main.every((l) => !l.some((p) => Math.hypot(p[0] - x, p[1] - z) < 3.2)) && nAuto.dist(x, z) > 4 && !(MAPJ.wall && MAPJ.wall.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.6)) && riverDist(x, z) > 3 && !nearLot(x, z, 0.6);
      if (ok) { if (from === null) from = k; } else flush(k - 1); }
    flush(N);
  }
  // the concrete border wall through a village (3.3 m high in reality, drawn a little taller like everything else on the map)
  if (MAPJ.wall && MAPJ.wall.length) {
    const parts = [], col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
    for (let i = 0; i + 1 < MAPJ.wall.length; i++) {
      const [ax, az] = MAPJ.wall[i], [bx, bz] = MAPJ.wall[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.0)), yaw = -Math.atan2(bz - az, bx - ax);
      for (let k = 0; k < n; k++) {      // one slab per 12 m, with a dark joint, and a round pipe along the top so nobody could get a grip
        const t = (k + 0.5) / n, x = mix(ax, bx, t), z = mix(az, bz, t), y = height(x, z), slab = new THREE.BoxGeometry(L / n - 0.03, 0.62, 0.07), pipe = new THREE.CylinderGeometry(0.06, 0.06, L / n, 6);
        slab.rotateY(yaw); slab.translate(x, y + 0.27, z); col(slab, (i + k) % 3 ? 0xd9d6cb : 0xcbc8bc);
        pipe.rotateZ(Math.PI / 2); pipe.rotateY(yaw); pipe.translate(x, y + 0.6, z); col(pipe, 0xb7b4a9);
      }
    }
    const m = new THREE.Mesh(merge(parts), stone); { const c = new Float32Array(m.geometry.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    m.castShadow = m.receiveShadow = true; scene.add(m); FENCES.push({ m, whole: true, parts: parts.map((q) => q.attributes.position.count) });
  }
  // the airfield: asphalt with painted markings, the apron, a small tower, two hangars and a windsock
  const PLANES = [];
  for (const l of RUNWAY) {
    const parts = [], col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), q = lin(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); parts.push(g); };
    const A = l[0], Z = l[l.length - 1], len = Math.hypot(Z[0] - A[0], Z[1] - A[1]), ux = (Z[0] - A[0]) / len, uz = (Z[1] - A[1]) / len, at = (s, o) => [A[0] + ux * s - uz * o, A[1] + uz * s + ux * o];
    const flat = (s0, s1, o0, o1, up, c, st = 2) => { const v = [], n = Math.max(1, Math.ceil((s1 - s0) / st)); for (let i = 0; i < n; i++) { const q = [[i, o0], [i, o1], [i + 1, o1], [i, o0], [i + 1, o1], [i + 1, o0]]; for (const [k, o] of q) { const [x, z] = at(s0 + (s1 - s0) * k / n, o); v.push(x, height(x, z) + up, z); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); col(g, c); };
    const W = 1.5; flat(0, len, -W, W, 0.07, 0x5d5d5a); flat(0, len, -W, -W + 0.07, 0.085, 0xdedbd0); flat(0, len, W - 0.07, W, 0.085, 0xdedbd0);
    for (let s = 6; s < len - 6; s += 4.6) flat(s, s + 2.4, -0.05, 0.05, 0.085, 0xdedbd0);
    for (const e of [1, len - 3.2]) for (let k = 0; k < 6; k++) flat(e, e + 2.2, -1.2 + k * 0.42, -1.0 + k * 0.42, 0.085, 0xdedbd0);
    for (let s = 0; s <= len; s += 4.8) for (const o of [-W - 0.25, W + 0.25]) { const [x, z] = at(s, o), q = new THREE.BoxGeometry(0.07, 0.12, 0.07); q.translate(x, height(x, z) + 0.06, z); col(q, 0xf3efdf); }      // edge lights
    for (const T of MAPJ.taxi || []) for (let i = 0; i + 1 < T.length; i++) { const [ax, az] = T[i], [bx, bz] = T[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * 0.55, nz = (bx - ax) / L * 0.55, ex = (bx - ax) / L * 0.2, ez = (bz - az) / L * 0.2, c = [[ax - ex + nx, az - ez + nz], [bx + ex + nx, bz + ez + nz], [bx + ex - nx, bz + ez - nz], [ax - ex - nx, az - ez - nz]], v = []; for (const k of [0, 1, 2, 0, 2, 3]) v.push(c[k][0], height(c[k][0], c[k][1]) + 0.065, c[k][1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); col(g, 0x62615d); }
    { const [x, z] = at(len - 14, 4.4), y = height(x, z), pole = new THREE.CylinderGeometry(0.03, 0.04, 1.1, 6), sock = new THREE.ConeGeometry(0.14, 0.75, 8, 1, true); pole.translate(x, y + 0.55, z); col(pole, 0xe8e4d8); sock.rotateZ(-Math.PI / 2 - 0.25); sock.translate(x + 0.4, y + 1.0, z); col(sock, 0xe0632a); }      // windsock
    for (const P of MAPJ.apron || []) { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;      // three parked light aircraft
      let n = 0; for (let k = 0; k < 60 && n < 3; k++) { const x = cx + ((k * 7) % 11 - 5) * 1.6, z = cz + ((k * 5) % 9 - 4) * 1.9; if (!inPoly(P, x, z) || nearLot(x, z, 1.2) || (n && [...Array(n)].some((_, i) => Math.hypot(x - PLANES[i][0], z - PLANES[i][1]) < 2.4))) continue; PLANES[n++] = [x, z]; const y = height(x, z) + 0.09, yaw = 0.6 + n * 0.25, red = n === 2 ? 0x2f5f9e : 0xb63a2c;
        const put = (g, c) => { g.rotateY(yaw); g.translate(x, y, z); col(g, c); };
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
    for (const P of MAPJ.apron || []) { const g0 = new THREE.ShapeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], -p[1])))); g0.rotateX(-Math.PI / 2); const p = g0.attributes.position; let top = -99; for (let i = 0; i < p.count; i++) top = Math.max(top, height(p.getX(i), p.getZ(i))); for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) + 0.09); col(g0.index ? g0.toNonIndexed() : g0, 0x6c6b66); }
    const m = new THREE.Mesh(merge(parts), stone); { const c = new Float32Array(m.geometry.attributes.position.count * 3); let o = 0; for (const q of parts) { c.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    m.receiveShadow = true; scene.add(m);
  }
  for (const s of MAPJ.signs || []) { const sg = NEON_SCENE.buildRoadSign(ctx, { text: s.text, kind: 'dir' }); sg.position.set(s.x, height(s.x, s.z), s.z); sg.rotation.y = Math.PI / 2; scene.add(sg); }
}
