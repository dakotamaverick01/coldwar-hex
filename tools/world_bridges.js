/* Bridges, the border strip and signs, all placed from the map file. */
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
  // the inner-German border: fence, control strip, towers and posts along the line in the map file, open where a road goes through
  const B = MAPJ.border;
  for (let i = 0; i + 1 < B.length; i++) {
    const [ax, az] = B[i], [bx, bz] = B[i + 1], L = Math.hypot(bx - ax, bz - az), N = Math.max(1, Math.round(L / 2)); let from = null;
    const flush = (k) => { if (from !== null && (k - from) * L / N > 7) scene.add(NEON_SCENE.buildBorderStrip(ctx, { from: [mix(ax, bx, from / N), mix(az, bz, from / N)], to: [mix(ax, bx, k / N), mix(az, bz, k / N)] })); from = null; };
    for (let k = 0; k <= N; k++) { const x = mix(ax, bx, k / N), z = mix(az, bz, k / N), ok = Math.abs(x) < 201 && Math.abs(z) < 215 && MAPJ.main.every((l) => !l.some((p) => Math.hypot(p[0] - x, p[1] - z) < 3.2)) && nAuto.dist(x, z) > 4 && riverDist(x, z) > 3 && !nearLot(x, z, 0.6);
      if (ok) { if (from === null) from = k; } else flush(k - 1); }
    flush(N);
  }
  for (const s of MAPJ.signs || []) { const sg = NEON_SCENE.buildRoadSign(ctx, { text: s.text, kind: 'dir' }); sg.position.set(s.x, height(s.x, s.z), s.z); sg.rotation.y = Math.PI / 2; scene.add(sg); }
}
