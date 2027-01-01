/* ============================================================
   LIVING SOLDIERS (1 Jan 2027). Neon's body and moves (neon/infantry_body.js, infantry_moves.js).
   Every move is worked out once, as a list of corner positions, and kept in a picture on the graphics chip. A soldier is then only a place, a heading and
   "between picture A and picture B", so all men with the same uniform and weapon on the whole map are ONE draw call.
   MEN.sets: uniform/weapon -> far and near version. v.men: the soldiers of one platoon. m.q: moves still to play, m.stance: how he rests.
   Only looks: rules and saves know nothing of it. Gun crews and mules (CREW) keep their fixed shapes.
   ============================================================ */
const MEN = { S: 0.382, sets: new Map(), jobs: [], list: [], W: 2048, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), clips: {}, frames: [], off: new URLSearchParams(location.search).has('oldmen') };
for (const n of ['aim_kneel', 'aim_prone', 'aim_stand', 'run', 'rush_low', 'run_to_kneel', 'kneel_to_prone', 'prone_to_run', 'fire_kneel', 'fire_prone', 'fire_stand', 'mg_prone', 'at_kneel', 'duck', 'hit_fall_back', 'hit_fall_side']) { const q = NEON_MEN.INF_MOVES[n]; MEN.clips[n] = { a: MEN.frames.length, n: q.frames.length, time: q.time, loop: q.loop, step: q.distance * MEN.S }; for (let i = 0; i < q.frames.length; i++) MEN.frames.push([n, q.loop ? q.time * i / q.frames.length : q.time * Math.min(0.9999, i / (q.frames.length - 1))]); }
const menShade = (sh, tex) => { sh.uniforms.uMT = { value: tex }; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
  uniform highp usampler2D uMT; attribute vec4 aFr;
  uvec4 menAt(float f) { int i = int(f) * int(aFr.w) + gl_VertexID; return texelFetch(uMT, ivec2(i % ${MEN.W}, i / ${MEN.W}), 0); }
  vec3 menP(uvec4 t) { return vec3(t.xyz) * ${(2.4 / 65535).toFixed(10)} - 1.2; }
  vec3 menN(uvec4 t) { vec2 e = vec2(float(t.w & 255u), float(t.w >> 8u)) / 127.5 - 1.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); float k = max(-n.z, 0.0); n.xy += vec2(n.x >= 0.0 ? -k : k, n.y >= 0.0 ? -k : k); return normalize(n); }`)
  .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = normalize(mix(menN(menAt(aFr.x)), menN(menAt(aFr.y)), aFr.z) + vec3(0.0, 1e-4, 0.0));')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = mix(menP(menAt(aFr.x)), menP(menAt(aFr.y)), aFr.z);'); };
function menSet(side, role) {
  const key = side + role; let s = MEN.sets.get(key); if (s) return s; s = { side, role, far: null, near: null, ask: false }; MEN.sets.set(key, s); MEN.jobs.unshift({ s, near: false, f: 0 }); return s;
}
/* one picture of one move: about a millisecond, so a few are made per frame after the battle has opened */
function menBake(ms) {
  const t0 = performance.now(), J = MEN.jobs[0]; if (!J) return;
  do {
    const [n, t] = MEN.frames[J.f], H = NEON_MEN.createSoldierMB(THREE, J.near, J.s.side === 'SU' ? (WINTER ? 6 : 0) : J.s.side === 'MUJ' ? 0 : J.s.side === 'UK' ? 1 : 6, false); NEON_MEN.buildSoldier(H, J.s.side, J.s.role, NEON_MEN.poseAt(n, t), 3); const g = H.geo(MEN.S), P = g.attributes.position.array, Q = g.attributes.normal.array, N = P.length / 3;
    if (!J.g) { J.g = g; J.N = N; J.h = Math.ceil(N * MEN.frames.length / MEN.W); J.d = new Uint16Array(MEN.W * J.h * 4); }
    if (N === J.N) for (let i = 0; i < N; i++) { const o = (J.f * N + i) * 4, j = i * 3; for (let q = 0; q < 3; q++) J.d[o + q] = Math.max(0, Math.min(65535, Math.round((P[j + q] + 1.2) / 2.4 * 65535))); const l = Math.abs(Q[j]) + Math.abs(Q[j + 1]) + Math.abs(Q[j + 2]) || 1; let x = Q[j] / l, y = Q[j + 1] / l; if (Q[j + 2] < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } J.d[o + 3] = Math.round((x + 1) * 127.5) | Math.round((y + 1) * 127.5) << 8; }
    if (g !== J.g) g.dispose();
    if (++J.f >= MEN.frames.length) { MEN.jobs.shift(); menDone(J); return; }
  } while (performance.now() - t0 < ms);
}
function menDone(J) {
  const tex = new THREE.DataTexture(J.d, MEN.W, J.h, THREE.RGBAIntegerFormat, THREE.UnsignedShortType); tex.internalFormat = 'RGBA16UI'; tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.10 }), { unit: true }), prev = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'men'; mat.onBeforeCompile = (sh, r) => { prev(sh, r); menShade(sh, tex); };
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.customProgramCacheKey = () => 'menD'; dep.onBeforeCompile = (sh) => menShade(sh, tex);
  const max = J.s.role === 'rifle' ? 260 : 130, fr = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); fr.setUsage(THREE.DynamicDrawUsage); J.g.setAttribute('aFr', fr); const im = new THREE.InstancedMesh(J.g, mat, max); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.customDepthMaterial = dep; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false; im.userData.sv = 0; scene.add(im); J.s[J.near ? 'near' : 'far'] = { im, fr, max, N: J.N, n: 0 };
}
const menTeam = (v) => v.u.ty.foot && v.u.ty.body === 'team' && !CREW[v.u.type], menHas = (v) => !MEN.off && (menTeam(v) || !!v.u.ty.inf && !v.u.ty.foot);
const MEN_ROLES = ['rifle', 'mg', 'at', 'leader'];
function menReady(v) { const L = lookOf(v.u); let ok = true; for (const r of menTeam(v) ? ['at', 'rifle'] : MEN_ROLES) { const s = menSet(L, r); if (!s.far) ok = false; if (v.near && !s.near && !s.ask) { s.ask = true; MEN.jobs.push({ s, near: true, f: 0 }); } } return ok; }

/* ---- one soldier ---- */
const REST = { stand: 'aim_stand', kneel: 'aim_kneel', prone: 'aim_prone' };
const newMan = (role, x, z, yaw, stance, i) => ({ role, x, z, yaw, stance, rest: stance, home: [x, z, yaw], clip: REST[stance], t: hash2(i, 31) * 2.4, q: [], A: 0, B: 0, k: 0, fade: 0, y: null, tint: 0.90 + hash2(i, 77) * 0.2, size: 0.96 + hash2(i, 55) * 0.08, go: null, wait: 0, lag: hash2(i, 91), i });
function menPlay(m, c) { if (m.clip === c) return; m.from = m.k > 0.5 ? m.B : m.A; m.fade = 1; m.clip = c; m.t = MEN.clips[c].loop ? m.lag * MEN.clips[c].time : 0; }
function menGo(m, x, z, yaw, stance, low, wait = 0) { m.go = { x, z, yaw, stance, low }; m.wait = wait; m.q = m.stance === 'prone' ? ['prone_to_run'] : []; m.fire = 0; }
function menDown(m, wait) { if (m.stance === 'prone' || m.dead) return; m.wait = wait; m.q = m.stance === 'stand' ? ['run_to_kneel', 'kneel_to_prone'] : ['kneel_to_prone']; m.stance = 'prone'; }
function menStep(m, h) {
  if (m.fade > 0) m.fade = Math.max(0, m.fade - h / 0.13);
  if (m.wait > 0) { m.wait -= h; if (m.wait > 0) { menAnim(m, h); return; } }
  const C = MEN.clips[m.clip], end = !C.loop && m.t >= C.time - 1e-3;
  if (m.q.length && (C.loop || end)) { menPlay(m, m.q.shift()); menAnim(m, h); return; }
  if (m.dead || !C.loop && !end) { menAnim(m, h); return; }
  if (m.go) {
    const g = m.go, dx = g.x - m.x, dz = g.z - m.z, d = Math.hypot(dx, dz), v = g.v || (g.low ? 1.9 : 2.2); if (d > 0.14) { const y = Math.atan2(dz, dx), e = Math.atan2(Math.sin(y - m.yaw), Math.cos(y - m.yaw)); m.yaw += Math.sign(e) * Math.min(Math.abs(e), 9 * h); const s = Math.min(d, v * h * Math.max(0.25, Math.cos(e))); m.x += dx / d * s; m.z += dz / d * s; m.y = null; m.stance = 'stand'; menPlay(m, g.low ? 'rush_low' : 'run'); m.rate = Math.min(2, v / (MEN.clips[m.clip].step / MEN.clips[m.clip].time)); menAnim(m, h * m.rate); return; }
    m.go = null; if (g.gone) { m.out = false; return; } m.face = g.yaw; if (g.stance !== 'stand') { menPlay(m, 'run_to_kneel'); if (g.stance === 'prone') m.q = ['kneel_to_prone']; } m.stance = g.stance;
  }
  if (m.face !== undefined) { const e = Math.atan2(Math.sin(m.face - m.yaw), Math.cos(m.face - m.yaw)); if (Math.abs(e) > 0.03) { m.yaw += Math.sign(e) * Math.min(Math.abs(e), (m.stance === 'prone' ? 1.6 : 4) * h); m.y = null; } else m.face = undefined; }
  if (m.fire > 0) { m.fire -= h; const s = m.stance, c = m.role === 'mg' && s === 'prone' ? 'mg_prone' : m.role === 'at' && s === 'kneel' ? 'at_kneel' : 'fire_' + s; if (c === 'at_kneel') m.fire = 0; menPlay(m, c); menAnim(m, h); return; }
  menPlay(m, REST[m.stance]); menAnim(m, h);
}
function menAnim(m, h) {
  const C = MEN.clips[m.clip]; m.t += h; if (C.loop) m.t %= C.time; else m.t = Math.min(m.t, C.time); const f = C.loop ? m.t / C.time * C.n : m.t / C.time * (C.n - 1), a = Math.min(C.n - 1, Math.floor(f)); m.A = C.a + a; m.B = C.a + (C.loop ? (a + 1) % C.n : Math.min(C.n - 1, a + 1)); m.k = f - a;
  if (m.fade > 0) { const to = m.k > 0.5 ? m.B : m.A; m.A = m.from; m.B = to; m.k = 1 - m.fade; }
}

/* ---- a platoon's soldiers ---- */
function menSlots(v, t) {                     // where they belong: [role, x, z, yaw, stance]
  const dug = inHole(v); if (menTeam(v)) return v.mem.flatMap((m, i) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw), w = (x, z) => [v.x + m.ox + x * c - z * s, v.z + m.oz + x * s + z * c]; return [['at', ...w(0.48, -0.43), m.yaw, 'kneel', m], ['rifle', ...w(-0.33, 0.57), m.yaw, i % 3 % 2 || dug ? 'prone' : 'kneel', m]]; });
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), spots = squadSpots(v, t); return SQUAD_ROLE.map((r, i) => { const lx = (3.65 + (hash2(i, 9) - 0.5) * 1.5) * 0.95, lz = ((i - 3.5) * 0.9 + (i < 4 ? -0.75 : 0.75) + (hash2(i, 3) - 0.5) * 0.36) * 0.95, p = spots ? [v.x + spots[i][0], v.z + spots[i][1]] : [v.x + lx * c - lz * s, v.z + lx * s + lz * c]; return [r, ...p, v.yaw + (hash2(i, v.u.id) - 0.5) * 0.6, r === 'mg' ? 'prone' : r === 'at' ? 'kneel' : dug && SQUAD_LOW[i] === 'stand' ? 'kneel' : SQUAD_LOW[i]]; });
}
const menLeft = (v) => menTeam(v) ? 99 : Math.max(2, Math.ceil(8 * v.u.hp / Math.max(1, v.u.ty.n)));
function menDie(m, side) { m.dead = 14; m.q = []; m.go = null; m.wait = 0; m.fire = 0; menPlay(m, side ? 'hit_fall_side' : 'hit_fall_back'); }
function menOut(v, t) {                       // they leave the carriers and run to their places, or simply stand there when nobody is close enough to see it
  const S = menSlots(v, t), run = v.near && v.menRode && !menTeam(v); v.men = S.map(([r, x, z, yaw, st, mem], i) => { const m = newMan(r, x, z, yaw, st, v.u.id * 11 + i); m.mem = mem; return m; }); v.men.length = Math.min(v.men.length, menLeft(v)); v.menRode = false;
  if (run && v.mem.length) v.men.forEach((m, i) => { const q = v.mem[i % v.mem.length], c = Math.cos(q.yaw), s = Math.sin(q.yaw), [x, z, yaw] = m.home, st = m.stance; m.x = v.x + q.ox - c * 1.15; m.z = v.z + q.oz - s * 1.15; m.yaw = q.yaw + Math.PI; m.stance = 'stand'; m.hide = 0.15 + Math.floor(i / v.mem.length) * 0.35 + Math.random() * 0.1; menPlay(m, 'rush_low'); m.fade = 0; menGo(m, x, z, yaw, st, i % 3 === 0, 0); });
}
/* the platoon drives off: the men run for the nearest carrier */
function menIn(v) { for (const m of v.men) { if (m.dead) continue; let b = null, bd = 9; for (const q of v.mem) { const d = Math.hypot(v.x + q.ox - m.x, v.z + q.oz - m.z); if (d < bd) { bd = d; b = q; } } if (!b) continue; menGo(m, v.x + b.ox, v.z + b.oz, 0, 'stand', false, Math.random() * 0.15); m.q = []; m.go.v = Math.min(3.6, Math.max(2.4, (bd - 0.8) / 0.7)); m.into = b; } v.menIn = 0.95; v.menRode = true; }
/* a round has landed at (x, z): who is close throws himself down, others run a few steps to somewhere better */
function menAlarm(v, x, z, tx, tz) {
  if (!v.men || v.menIn > 0) return; const team = menTeam(v), away = Math.atan2(v.z - tz, v.x - tx); v.menT = 0; let lose = team ? 0 : v.men.filter((m) => !m.dead).length - menLeft(v); const near = v.men.filter((m) => !m.dead).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  near.forEach((m, i) => {
    if (i < lose) { menDie(m, i % 2); return; } m.face = Math.atan2(tz - m.z, tx - m.x) + (Math.random() - 0.5) * 0.5; if (m.go && !team) return; const d = Math.hypot(m.x - x, m.z - z), wait = 0.05 + d * 0.05 + Math.random() * 0.3;
    if (!team && !inHole(v) && (m.stance !== 'prone' ? Math.random() < 0.6 : d > 1 && Math.random() < 0.3)) for (let k = 0; k < 8; k++) { const a = Math.random() < 0.7 ? away + (Math.random() - 0.5) * 2.4 : Math.random() * 6.28, r = 1.4 + Math.random() * 1.8, px = m.x + Math.cos(a) * r, pz = m.z + Math.sin(a) * r; if (menFree(v, px, pz, m)) { menGo(m, px, pz, m.face, 'prone', true, wait); return; } }
    menDown(m, wait);
  });
}
function menFree(v, x, z, me) { return lotGap(x, z) > 0.2 && !wet(x, z) && !treeN[wIdx(x, z)] && Math.hypot(x - v.x, z - v.z) < 7 && v.mem.every((q) => { const p = q.re && q.re.to; return Math.hypot(v.x + q.ox - x, v.z + q.oz - z) > 1.5 && !(p && Math.hypot(p[0] - x, p[1] - z) < 1.7); }) && v.men.every((q) => q === me || Math.hypot((q.go ? q.go.x : q.x) - x, (q.go ? q.go.z : q.z) - z) > 0.6); }
function menFire(v, x, z, secs) { if (!v.men) return; for (const m of v.men) { if (m.dead || m.go) continue; m.face = Math.atan2(z - m.z, x - m.x) + (Math.random() - 0.5) * 0.12; m.fire = secs * (0.6 + Math.random() * 0.5); if (m.wait <= 0) m.wait = Math.random() * 0.4; } }
const _mm = new THREE.Matrix4(), _mq = new THREE.Quaternion(), _mq2 = new THREE.Quaternion(), _mp = new THREE.Vector3(), _ms = new THREE.Vector3(), _mn = new THREE.Vector3(), _mc = new THREE.Color(), _sph = new THREE.Sphere(new THREE.Vector3(), 8);
function menTick(dt) {
  if (MEN.off || !G) return; MEN.tk = (MEN.tk || 0) + 1; if (frames > 20) menBake(FXS.cine ? 1.5 : 4); MEN.fr.setFromProjectionMatrix(MEN.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const h = Math.min(0.06, dt) * Math.min(2, Math.max(1, spd()));
  for (const s of MEN.sets.values()) { if (s.far) s.far.n = 0; if (s.near) s.near.n = 0; }
  for (const v of vis.values()) {
    if (!menHas(v)) continue; const team = menTeam(v), ready = v.group.visible && menReady(v), t = terrAt(v.u.r, v.u.c), on = ready && upYet(v) && !v.wreck && !!t && (team || !v.path && t.kind !== 'river' && t.kind !== 'bridge');
    v.menOk = ready; if (v.squad && ready) v.squad.visible = false; if (team) for (const m of v.mem) m.hull.visible = !ready;
    if (!on) { if (v.men && v.path && ready && !team) { if (v.menIn === undefined) { if (v.near) menIn(v); else { v.men = null; v.menRode = true; } } } else if (v.men && !v.men.some((m) => m.dead) || !ready) { v.men = null; v.menIn = undefined; } else if (v.men) v.men = v.men.filter((m) => { if (!m.dead) menDie(m, m.i % 2); return true; }); if (v.path) v.menRode = true; if (!v.men) continue; }
    const key = team ? 'team' + v.mem.length : t.r + ',' + t.c + ',' + !!inHole(v) + ',' + Math.round(v.u.face / 0.35);
    if (on && (!v.men || v.menIn !== undefined)) { const dead = (v.men || []).filter((m) => m.dead); v.menIn = undefined; menOut(v, t); v.men.push(...dead); v.menKey = key; v.menT = 99; }
    else if (on && !team && v.menKey !== key) { v.menKey = key; menSlots(v, t).forEach(([r, x, z, yaw, st], i) => { const m = v.men[i]; if (!m || m.dead) return; m.home = [x, z, yaw]; m.rest = st; if (v.near) menGo(m, x, z, yaw, st, false, Math.random() * 0.5); else { m.x = x; m.z = z; m.yaw = yaw; m.stance = st; m.y = null; m.go = null; m.q = []; } }); }
    _sph.center.set(v.x, v.group.position.y, v.z); const seen = MEN.fr.intersectsSphere(_sph), lively = seen && v.near; v.menT = (v.menT ?? 99) + h;
    if (v.menIn > 0 && (v.menIn -= h) <= 0) { v.men = v.men.filter((m) => m.dead); if (!v.men.length) { v.men = null; continue; } }
    if (!team && on && v.menT > 4 && v.menT < 90 && !FXS.cine) { v.menT = 99; for (const m of v.men) if (!m.dead && Math.hypot(m.home[0] - m.x, m.home[1] - m.z) > 0.3) menGo(m, ...m.home, m.rest, false, Math.random() * 1.2); }
    for (let i = v.men.length - 1; i >= 0; i--) {
      const m = v.men[i]; if (m.dead) { m.dead -= h; if (m.dead <= 0 && (!FXS.cine || !seen)) { v.men.splice(i, 1); continue; } }
      if (team && !m.dead) { if (!v.mem.includes(m.mem)) menDie(m, i % 2); else menFollow(v, m, i, h); }
      if (m.hide > 0) { m.hide -= h; if (m.hide > 0) continue; }
      if (m.into && m.go) { m.go.x = v.x + m.into.ox; m.go.z = v.z + m.into.oz; if (Math.hypot(m.go.x - m.x, m.go.z - m.z) < 0.95) { v.men.splice(i, 1); continue; } }
      if (lively || m.go || m.q.length || m.wait > 0 || m.dead || m.fade > 0 || m.face !== undefined) menStep(m, h); else if (m.clip !== REST[m.stance]) menStep(m, h); else if (!m.B) menAnim(m, 0);
      if (!seen) continue; const s = MEN.sets.get(lookOf(v.u) + m.role), L = v.near && s.near || s.far; if (L.n >= L.max) continue; if (m.go || m.y === null || !MEN.clips[m.clip].loop && m.t < MEN.clips[m.clip].time) L.im.userData.sv = MEN.tk; 
      if (m.y === null) { m.y = standY(m.x, m.z); const e = 0.3; m.nx = (standY(m.x - e, m.z) - standY(m.x + e, m.z)) / (2 * e); m.nz = (standY(m.x, m.z - e) - standY(m.x, m.z + e)) / (2 * e); }
      _mq.setFromAxisAngle(_up, -m.yaw); const lie = m.dead || m.stance === 'prone' ? 1 : 0.15; if (Math.abs(m.nx) + Math.abs(m.nz) > 0.03) _mq.premultiply(_mq2.setFromUnitVectors(_up, _mn.set(m.nx * lie, 1, m.nz * lie).normalize()));
      _mm.compose(_mp.set(m.x, m.y, m.z), _mq, _ms.setScalar(0.95 * m.size)); const o = L.n++; L.im.setMatrixAt(o, _mm); L.im.setColorAt(o, _mc.setScalar(m.tint)); L.fr.setXYZW(o, m.A, m.B, m.k, L.N);
    }
  }
  for (const s of MEN.sets.values()) for (const L of [s.far, s.near]) if (L) { L.im.count = L.n; L.im.visible = L.n > 0; if (L.n) for (const a of [L.im.instanceMatrix, L.im.instanceColor, L.fr]) { a.clearUpdateRanges(); a.addUpdateRange(0, L.n * a.itemSize); a.needsUpdate = true; } }
}
/* men who walk everywhere stay with their place in the platoon and run when it moves */
function menFollow(v, m, i, h) {
  const q = m.mem, c = Math.cos(q.yaw), s = Math.sin(q.yaw), a = m.role === 'at', lx = a ? 0.48 : -0.33, lz = a ? -0.43 : 0.57, x = v.x + q.ox + lx * c - lz * s, z = v.z + q.oz + lx * s + lz * c, d = Math.hypot(x - m.x, z - m.z); if (d < 0.01 && !m.trot) { m.home = [x, z, q.yaw]; return; }
  if (v.path) { const sp = d / Math.max(h, 1e-3); m.x = x; m.z = z; m.yaw = turnTo(m.yaw, q.yaw, Math.min(1, h * 10)); m.y = null; m.go = null; m.fire = 0; if (m.stance === 'prone') { m.stance = 'stand'; m.q = []; } m.stance = 'stand'; m.q = []; menPlay(m, 'run'); m.t += h * Math.max(0, Math.min(2.2, sp / 1.38) - 1); m.trot = true; m.wait = 0; m.hold = 1; }
  else if (m.trot) { m.trot = false; m.x = x; m.z = z; m.y = null; m.stance = 'stand'; menGo(m, x, z, q.yaw, m.rest, false); } else if (d > 0.05 && !m.go) menGo(m, x, z, q.yaw, m.rest, false);
}
