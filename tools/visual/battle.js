/* ============================================================
   BATTLE MOMENTS: slow motion on a kill, camera shake and flash, blown-off Soviet turrets,
   and scars that stay on the land for the whole mission (track marks, craters, scorch).
   ============================================================ */
const FXS = { cine: false, ts: 1, slowUntil: 0, shake: 0, flash: 0, dof: 0, dofGoal: 0, tosses: [], holes: [] };
const scarMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: U,
  vertexShader: `attribute vec4 aD; varying vec4 vD; varying vec2 vUv; varying vec3 vWPos; void main(){ vD = aD; vUv = uv; vWPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `${GLSL_FOG}
    varying vec4 vD; varying vec2 vUv; varying vec3 vWPos;      // vD: kind (0 track, 1 crater, 2 scorch), strength, seed
    void main(){ vec3 c; float a;
      if (vD.x < 0.5) { float e = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x), l = 0.72 + 0.28 * step(0.5, fract(vUv.y * 5.0));
        a = e * l * vD.y * (0.7 + 0.3 * lt_noise(vWPos.xz * 3.0)); c = vec3(0.050, 0.036, 0.022); }
      else { vec2 p = vUv * 2.0 - 1.0; float r = length(p), an = atan(p.y, p.x), n = lt_noise(vec2(an * 2.6 + vD.z * 9.0, r * 3.0)) * 0.6 + lt_noise(vec2(an * 7.0, r * 5.0 + vD.z * 5.0)) * 0.4;
        float edge = 1.0 - smoothstep(0.35 + 0.45 * n, 0.62 + 0.45 * n, r);
        float bowl = 1.0 - smoothstep(0.10, 0.34, r), rim = smoothstep(0.24, 0.36, r) * (1.0 - smoothstep(0.36, 0.55, r));
        c = vD.x < 1.5 ? mix(vec3(0.17, 0.12, 0.07), vec3(0.035, 0.026, 0.018), bowl) + rim * vec3(0.10, 0.07, 0.04) * (0.5 + n) : vec3(0.014, 0.012, 0.010);
        a = edge * vD.y * (vD.x < 1.5 ? 0.92 : 0.86 - 0.35 * r); }
      vec3 gn = normalize(cross(dFdx(vWPos), dFdy(vWPos))); gn *= sign(gn.y + 1e-5);      // the lower the sun, the less light lands on the ground (else craters glow at dusk)
      float low = clamp(dot(gn, uSunDir) / 0.5, 0.0, 1.2);
      gl_FragColor = vec4(applyFog(c * (uSunCol * 0.5 * low + 0.35) * cloudShade(vWPos), vWPos), clamp(a, 0.0, 1.0)); }` });
function scarPool(quads, verts, faces) {
  const g = new THREE.BufferGeometry(), mk = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(quads * verts * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const P = mk('position', 3), T = mk('uv', 2), D = mk('aD', 4), idx = [];
  for (let q = 0; q < quads; q++) for (const f of faces) idx.push(q * verts + f);
  g.setIndex(idx); const m = new THREE.Mesh(g, scarMat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  return { P, T, D, n: 0, quads, verts, mesh: m, touch(q) { P.addUpdateRange(q * verts * 3, verts * 3); T.addUpdateRange(q * verts * 2, verts * 2); D.addUpdateRange(q * verts * 4, verts * 4); P.needsUpdate = T.needsUpdate = D.needsUpdate = true; } };
}
const TRK = scarPool(7000, 4, [0, 1, 2, 1, 3, 2]);
const CG = 8, CRT = scarPool(60, CG * CG, (() => { const f = []; for (let j = 0; j < CG - 1; j++) for (let i = 0; i < CG - 1; i++) { const a = j * CG + i; f.push(a, a + CG, a + 1, a + 1, a + CG, a + CG + 1); } return f; })());
function clearScars() { for (const p of [TRK, CRT]) { p.D.array.fill(0); p.P.array.fill(0); p.n = 0; p.D.needsUpdate = p.P.needsUpdate = true; } FXS.tosses.length = FXS.holes.length = 0; FXS.ts = 1; FXS.slowUntil = 0; FXS.dofGoal = 0; }
function crater(x, z, R, kind) {
  const q = CRT.n++ % CRT.quads, s = Math.random(); FXS.holes.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, R, kind]); if (FXS.holes.length > CRT.quads) FXS.holes.shift();
  for (let j = 0; j < CG; j++) for (let i = 0; i < CG; i++) { const u = i / (CG - 1), v = j / (CG - 1), k = q * CRT.verts + j * CG + i, px = x + (u - 0.5) * 2 * R, pz = z + (v - 0.5) * 2 * R;
    CRT.P.setXYZ(k, px, height(px, pz) + 0.07, pz); CRT.T.setXY(k, u, v); CRT.D.setXYZW(k, kind, 1, s, 0); }
  CRT.touch(q);
}
function trackMark(v) {          // two strips behind each moving vehicle; in column only the first one draws, the rest drive in its tracks
  if (v.air || v.u.ty.foot) return; if (!v.trkOn) { v.trkOn = true; v.trkFrom = TRK.n; }
  for (const m of v.mem) {
    const L = m.trk, x = v.x + m.ox, z = v.z + m.oz; if (!m.own) { m.trk = null; continue; }
    if (!L) { m.trk = { x, z, yaw: m.yaw, l: 0 }; continue; }
    const d = Math.hypot(x - L.x, z - L.z); if (d < 0.8) continue;
    if (d < 6 && riverDist(x, z) > 1.5) {
      const onRoad = roadDistAt(x, z) < 0.5, half = 0.36, w = 0.11, str = onRoad ? 0.25 : v.u.ty.truck ? 0.45 : 0.85;
      for (const s of [-1, 1]) { const q = TRK.n++ % TRK.quads; let k = q * 4;
        for (const [px, pz, yaw, l] of [[L.x, L.z, L.yaw, L.l], [x, z, m.yaw, L.l + d]]) for (const e of [-1, 1]) { const o = s * half + e * w, ax = px - Math.sin(yaw) * o, az = pz + Math.cos(yaw) * o;
          TRK.P.setXYZ(k, ax, height(ax, az) + 0.07, az); TRK.T.setXY(k, e * 0.5 + 0.5, l); TRK.D.setXYZW(k, 0, str, 0, 0); k++; }
        TRK.touch(q); }
    }
    m.trk = { x, z, yaw: m.yaw, l: L.l + d };
  }
}
function trackEnd(v) { v.trkOn = false; for (const m of v.mem) m.trk = null; }
function trackUndo(v) { if (v.trkFrom === undefined) return; for (let n = v.trkFrom; n < TRK.n; n++) { const q = n % TRK.quads; for (let k = q * 4; k < q * 4 + 4; k++) TRK.D.setXYZW(k, 0, 0, 0, 0); TRK.touch(q); } TRK.n = v.trkFrom; trackEnd(v); }
function onImpact(p, res, tgt, cine) {
  U.uGnd.value.set(p.x, height(p.x, p.z), p.z);
  const dry = riverDist(p.x, p.z) > 1.6;
  if (res.killed) { if (dry) crater(p.x, p.z, 2.4, 2); FXS.shake = cine ? 0.55 : 0.2; FXS.flash = cine ? 1 : 0.12; if (cine) { FXS.slowUntil = performance.now() + 1250 / Math.min(2, spd()); FXS.dofGoal = 0.85; } }
  else if (!res.hit) { if (dry) crater(p.x, p.z, 1.5 + Math.random() * 0.5, 1); FXS.shake = 0.18; }
  else FXS.shake = 0.28;
  townHit(p, res);
}
function townHit(p, res) {      // shells that land by a house take it apart
  if (!res.killed && Math.random() < 0.45) return;      // some shells only hit the garden
  const h = hitTown(p.x, p.z, res.killed ? 1.2 : 1.7, res.killed && Math.random() < 0.35); if (!h) return;
  for (let k = 0; k < 5; k++) { const a = k * 1.26; NFX.dust({ x: h.x + Math.cos(a) * h.r, y: h.y + 0.3, z: h.z + Math.sin(a) * h.r }, { x: -Math.cos(a), y: 0, z: -Math.sin(a) }); }
  const live = emitters.filter((e) => e.kind === 'wreck'), own = live.filter((e) => e.house); if (own.length > 3) own[0].until = 0; else if (live.length > 9) live[0].until = 0;      // four burning houses, ten fires in all
  emitters.push({ kind: 'wreck', house: 1, fire: NFX.burn({ x: h.x, y: h.y + (h.level > 1 ? 0.35 : 0.75), z: h.z }), until: U.uTime.value + (h.level > 1 ? 80 : 35) });
}
const BLOWS = { T72: 1, T64: 1, T80: 1 };      // autoloader tanks carry their rounds under the crew: a hit often throws the turret clear
const turretBlows = (v, m) => !!(BLOWS[v.u.type] && m.turret && Math.random() < 0.65);
const LIE = { y: 0.29, x: Math.PI + 0.12, z: -0.02 };      // upside down, resting on its roof
/* f: the entry in `fallen`; where the turret comes down is written there, for the save */
function tossTurret(m, f) {
  const a = Math.random() * Math.PI * 2, t = m.turret;
  FXS.tosses.push({ t, f, vx: Math.cos(a) * 1.7, vz: Math.sin(a) * 1.7, vy: 9.5, rx: (Math.random() - 0.5) * 7, rz: 3 + Math.random() * 3, yaw: 2 });
}
function battleTick(dt, rawDt) {
  const now = performance.now(), goal = now < FXS.slowUntil ? 0.2 : 1; FXS.ts += (goal - FXS.ts) * Math.min(1, rawDt * (goal < 1 ? 30 : 5));
  FXS.dof += (FXS.dofGoal - FXS.dof) * Math.min(1, rawDt * 5); FXS.flash *= Math.exp(-rawDt * 9); FXS.shake *= Math.exp(-rawDt * 5);
  for (let i = FXS.tosses.length - 1; i >= 0; i--) { const o = FXS.tosses[i], t = o.t; o.vy -= 11 * dt; t.position.x += o.vx * dt; t.position.z += o.vz * dt; t.position.y += o.vy * dt; t.rotation.x += o.rx * dt; t.rotation.z += o.rz * dt; t.rotation.y += o.yaw * dt;
    if (t.position.y < LIE.y && o.vy < 0) { t.position.y = LIE.y; t.rotation.x = LIE.x; t.rotation.z = LIE.z; o.f.t = [t.position.x, t.position.z, t.rotation.y].map((n) => Math.round(n * 100) / 100); FXS.tosses.splice(i, 1); const p = t.getWorldPosition(new THREE.Vector3()); NFX.dust(p, { x: 1, y: 0, z: 0 }); FXS.shake = Math.max(FXS.shake, 0.15); } }
}
const _cut = new THREE.Vector3();
function battleCut(rawDt) {        // where the battle camera's subject sits on screen, for thinning the trees in front of it
  const f = FXS.focus; FXS.cut = (FXS.cut || 0) + ((FXS.cine && f ? 1 : 0) - (FXS.cut || 0)) * Math.min(1, rawDt * 7); const u = U.uCut.value; if (!f || FXS.cut < 0.02) { u.w = 0; return; }
  camera.updateMatrixWorld(); _cut.set(f.x, standY(f.x, f.z) + 0.9, f.z).applyMatrix4(camera.matrixWorldInverse); const d = -_cut.z; if (d < 1) { u.w = 0; return; }
  _cut.applyMatrix4(camera.projectionMatrix); const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  u.set((_cut.x * 0.5 + 0.5) * s.x, (_cut.y * 0.5 + 0.5) * s.y, d - 1.4, 3.1 * camera.projectionMatrix.elements[5] * s.y * 0.5 / d * FXS.cut);
}
function battleCamera() { if (FXS.shake > 0.01) { const k = FXS.shake * Math.min(0.5, cam.dist * 0.012), t = performance.now() * 0.001; camera.position.x += Math.sin(t * 71) * k; camera.position.y += Math.sin(t * 83 + 1) * k * 0.7; camera.position.z += Math.sin(t * 67 + 2) * k; } battleCut(0.016); }

/* The battle camera tries a couple of dozen places and takes the one from which most of the platoon is really on the picture:
   between the film bars, not behind a house or a hill, not in a smoke screen, with few trees and friends in the way.
   o: offs = turns off the straight view, ahead = how far past the subject to look (along o.along, or straight away from the camera), dist, lift, pitch. -> what flyTo() needs */
function houseTop(x, z, pad = 0) { let t = -1e9; for (const l of lotsAt(x, z)) { if (l.top === undefined) continue; const dx = x - l.x, dz = z - l.z; if (!l.L || !l.B) { if (Math.hypot(dx, dz) < l.r * 0.8 + pad) t = Math.max(t, l.top); continue; } const c = Math.cos(l.yaw), s = Math.sin(l.yaw); if (Math.abs(dx * c - dz * s) < l.L / 2 / MPU + pad && Math.abs(dx * s + dz * c) < l.B / 2 / MPU + pad) t = Math.max(t, l.top); } return t; }
const inSmoke = (x, y, z) => { if (!G || !G.smoke.size || y > height(x, z) + 7) return false; const h = HX.pointToHex(x, z); return G.smoke.has(HXK(h.r, h.c)); };
function bestView(v, base, o) {
  const D = o.dist * cur.distMul, tanY = Math.tan(cur.fov * Math.PI / 360), tanX = tanY * innerWidth / innerHeight, pts = v.mem && v.mem.length && !v.air && !v.ship ? v.mem.map((m) => [v.x + m.ox, floatY(v.x + m.ox, v.z + m.oz) + 0.45, v.z + m.oz]) : [[v.x, v.air ? v.fly + 0.4 : floatY(v.x, v.z) + 1, v.z]];
  const others = [...vis.values()].filter((w) => w !== v && w !== v.of && w.group.visible && w.u.alive && !w.air && Math.hypot(w.x - v.x, w.z - v.z) < o.dist + 8);
  const hulls = [...vis.values()].filter((w) => w !== v && w.group.visible && !w.air && Math.hypot(w.x - v.x, w.z - v.z) < o.dist + 12).flatMap((w) => (w.mem && w.mem.length ? w.mem : [{ ox: 0, oz: 0 }]).map((m) => [w.x + m.ox, height(w.x + m.ox, w.z + m.oz), w.z + m.oz]));
  let best = null, bs = -1e9;
  for (const up of o.wide ? [0.1, 0.35, 0.6, 0.85] : [0, 0.2, 0.42, 0.7]) for (const off of o.offs) for (const ah of o.ahead) {
    const yaw = base + off, cy = Math.cos(yaw), sy = Math.sin(yaw), [ax, az] = o.along || [-cy, -sy], tx = v.x + ax * ah, tz = v.z + az * ah, ty = standY(tx, tz) + 0.3 + (o.lift || 0), pitchOff = (o.pitch || 0) + up;
    const pt = clearPitch(tx, tz, ty, yaw, D, Math.max(0.04, Math.min(1.35, autoPitch(o.dist) + pitchOff))), cp = Math.cos(pt), sp = Math.sin(pt), px = tx + cy * cp * D, pz = tz + sy * cp * D, py = Math.max(ty + sp * D, height(px, pz) + 0.5);
    let s = -Math.abs(off) * 0.8 - pt * 2.6 - ah * -0.05; if (houseTop(px, pz, 0.5) > py - 0.4) s -= 8; if (inSmoke(px, py, pz)) s -= 4; if (hulls.some(([x, y, z]) => Math.hypot(x - px, z - pz) < 2.6 && py < y + 2.4)) s -= 8;      // not right behind another vehicle, whose stern would fill the picture
   
    if (s + 10 <= bs) continue;             // even a perfect view from here could not win
    const seen = new Set(); let trees = 0, crowd = 0, fog = 0, got = 0, side = 0;
    for (let n = 0; n < pts.length; n++) {
      const [x, y, z] = pts[n]; if (n && s + 3 + 7 * (got + pts.length - n) / pts.length - Math.min(3.5, trees * 0.35) - Math.min(4, crowd * 1.5) <= bs) { got = -9; break; }
      const dx = x - px, dy = y - py, dz = z - pz, w = -(dx * cy + dz * sy) * cp - dy * sp, X = (dx * sy - dz * cy) / (w * tanX), Y = (dy * cp - (dx * cy + dz * sy) * sp) / (w * tanY); if (w < 1.5) continue; side += X / pts.length;
      let k = Math.abs(X) < 0.76 && Y > -0.62 && Y < 0.7 ? 1 : Math.abs(X) < 1 && Y > -0.74 && Y < 0.8 ? 0.35 : 0; if (!k) continue; const L = Math.hypot(dx, dy, dz); let hid = 0;
      for (let d = 1; d < L - 0.9 && k; d += 0.6) {
        const f = d / L, qx = px + dx * f, qy = py + dy * f, qz = pz + dz * f; if (height(qx, qz) > qy || houseTop(qx, qz) > qy + 0.15) { k = 0; break; }
        if (inSmoke(qx, qy, qz)) fog += 0.6 / L;
        for (const r of lodBuckets.get(Math.floor(qx / LOD_CELL) + ',' + Math.floor(qz / LOD_CELL)) || []) if (!r.down && !seen.has(r) && Math.hypot(r.x - qx, r.z - qz) < 0.8 && height(r.x, r.z) + 2.9 > qy) { seen.add(r); trees++; hid++; }
        for (const w2 of others) if (!seen.has(w2) && Math.hypot(w2.x - qx, w2.z - qz) < 2.2 && height(w2.x, w2.z) + 1.8 > qy) { seen.add(w2); crowd++; }
      }
      got += k / (1 + hid * 0.45);      // a tank behind three trees is not on the picture
    }
    if (got < 0) continue;
    s += (got ? 3 : 0) + 7 * got / pts.length - Math.min(3.5, trees * 0.35) - Math.min(4, crowd * 1.5) - fog * 3 / pts.length - Math.max(0, Math.abs(side) - 0.3) * 4;      // and not pressed against the edge of the picture
    if (s > bs) { bs = s; best = { tx, tz, dist: o.dist, lift: o.lift || 0, yaw, pitchOff, part: got / pts.length }; }
  }
  /* less than half of the platoon to be seen from any of these places: go round to every side, come closer and look down more, until there is a clear view */
  if (!o.wide && (!best || best.part < 0.5)) for (const near of [1, 0.72]) { const q = bestView(v, base, { ...o, wide: true, dist: Math.max(9, o.dist * near), offs: [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, 2.09, -2.09, 2.62, -2.62, 3.14], ahead: [0.6] }); if (q && (!best || q.part > best.part + 0.12)) best = q; if (best && best.part > 0.6) break; }
  return best;
}
/* pick the side with the clearest view: fewest trees, houses and hills between the camera and the subject */
function clearYaw(tx, tz, dist, base, offs) {
  const others = [...vis.values()].filter((v) => v.group.visible && Math.hypot(v.x - tx, v.z - tz) > 1.5 && Math.hypot(v.x - tx, v.z - tz) < dist + 6);
  const D = dist * cur.distMul, ph = Math.max(0.1, autoPitch(dist)), ty = standY(tx, tz) + 0.9; let best = base, bs = 1e9; clearYaw.up = 0;
  for (const up of [0, 0.2]) for (const off of offs) {      // in thick woods look down more steeply, over the treetops
    const y = base + off, ux = Math.cos(y), uz = Math.sin(y); let s = Math.abs(off) * 0.8 + (up ? 2.5 : 0);
    const seen = new Set();
    for (let d = 1.6; d < D; d += 0.7) {
      const x = tx + ux * d, z = tz + uz * d, ly = ty + Math.tan(ph + up) * d; if (height(x, z) + 0.2 > ly) s += 3;
      for (const v of others) if (!seen.has(v) && Math.hypot(v.x - x, v.z - z) < 2.6 + d * 0.06 && ly < height(v.x, v.z) + 3) { seen.add(v); s += 5; }
      if (nearLot(x, z, 0.1) && ly < height(x, z) + 2.2) s += 2;
      const cx = Math.floor(x / LOD_CELL), cz = Math.floor(z / LOD_CELL);
      for (const r of lodBuckets.get(cx + ',' + cz) || []) if (!seen.has(r) && Math.hypot(r.x - x, r.z - z) < 0.9 && height(r.x, r.z) + 1.9 > ly) { seen.add(r); s += d < 5 ? 1.6 : 1; }
    }
    if (s < bs) { bs = s; best = y; clearYaw.up = up; }
  }
  return best;
}
