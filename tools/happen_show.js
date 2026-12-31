/* ============================================================
   THINGS THAT HAPPEN, ON SCREEN (31 Dec 2026): the question sheet, bridges that are gone, the train and the people who wait for it, the report afterwards.
   The rules are in tools/events.js (ask, blow, train, out). Everything here is drawn again from G, so a saved battle needs nothing extra.
   ============================================================ */
const FACES = { Katrin: ['katrin_work', 'katrin_afraid'] }, faceOf = (who, worry) => FACES[who] && `./neon/portraits/${FACES[who][worry ? 1 : 0]}.webp`;
const happenMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
/* ---- the question: a sheet at the bottom, so the map stays in view and can still be moved ---- */
function askSheet(from, A) {      // -> promise of the answer's number
  const old = document.getElementById('gAsk'); if (old) old.remove(); const f = faceOf(A.face || from, A.worry), el = mk('div', 'gAsk', `<div class="hd">${f ? `<i style="background-image:url(${f})"></i>` : ''}<div><small>${from}</small><h2>${A.title}</h2></div></div><p>${A.text}</p>${A.options.map((o, i) => `<button data-i="${i}"><b>${o.label}</b>${o.note ? `<span>${o.note}</span>` : ''}</button>`).join('')}`);
  gBanner.style.opacity = 0; S.asking = true; document.body.classList.add('asking');
  return new Promise((ok) => { const done = (i) => { el.remove(); S.asking = false; nowSeen = ''; document.body.classList.remove('asking'); ok(i); };
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) done(+b.dataset.i); });
    if (AUTO) setTimeout(() => { if (el.isConnected) done(A.options.length < 2 ? 0 : params.has('pick') ? Math.min(A.options.length - 1, +(params.get('pick')[askSheet.n = (askSheet.n || 0) + 1, askSheet.n - 1] || 0)) : Math.floor(Math.random() * A.options.length)); }, 1500); });
}
{ const st = document.createElement('style'); st.textContent = `
#gAsk { position:fixed; left:0; right:0; bottom:0; z-index:40; max-width:520px; margin:0 auto; padding:14px 16px calc(env(safe-area-inset-bottom,0px) + 14px); background:#f0ead9; color:#1d1a14; border-top:4px solid #b9481f; box-shadow:0 -6px 24px rgba(0,0,0,.45); max-height:66vh; overflow:auto; animation:askUp .35s ease-out; }
@keyframes askUp { from { transform:translateY(100%); } }
#gAsk .hd { display:flex; gap:12px; align-items:center; } #gAsk .hd i { flex:none; width:58px; height:66px; border-radius:3px; border:2px solid #fff; box-shadow:0 1px 5px #0007; background:#333 50% 18%/cover; } #gAsk small { font-size:13px; font-weight:700; color:#a23c17; } #gAsk h2 { margin:1px 0 0; font-size:20px; line-height:1.15; }
#gAsk p { margin:9px 0 4px; font-size:15px; line-height:1.38; }
#gAsk button { display:block; width:100%; text-align:left; margin-top:8px; padding:11px 14px; min-height:52px; border-radius:5px; border:2px solid #2b2f26; background:#fffdf5; color:#1d1a14; font-family:inherit; } #gAsk button b { display:block; font-size:16px; } #gAsk button span { display:block; margin-top:3px; font-size:13.5px; line-height:1.3; color:#4d4a3f; } #gAsk button:active { background:#b9481f; color:#fff; } #gAsk button:active span { color:inherit; }
body.asking #gEnd, body.asking #gFast, body.asking #gNext, body.asking #gObj, body.asking #gTurn, body.asking #gPause, body.asking #gAir { visibility:hidden; }
body.nowOn #gBanner { top:52%; }
#gNow { position:fixed; z-index:2; left:12px; right:12px; max-width:480px; display:none; text-align:left; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-left:7px solid #b9481f; border-radius:4px; padding:8px 10px; font:15px/1.34 -apple-system,system-ui,sans-serif; } #gNow small { display:block; font-size:12.5px; font-weight:800; color:#a23c17; } #gNow u { font-weight:700; white-space:nowrap; }
#gBanner.face { text-align:left; padding:10px 16px 10px 10px; min-width:min(80vw,330px); } #gBanner.face i { float:left; width:52px; height:60px; margin-right:11px; border-radius:8px; background:#333 50% 18%/cover; }
.news { margin:12px 0 10px; padding:10px 0 9px; border-top:3px double #1d1a17; border-bottom:1px solid #1d1a17; } .news b { display:block; font-size:22px; line-height:1.12; margin-bottom:5px; } .news small { display:block; letter-spacing:.04em; margin-bottom:5px; } .did { margin:8px 0 12px; padding-left:18px; } .did li { margin:4px 0; }`; document.head.appendChild(st); }

/* ---- bridges that are gone ---- */
function brokenBridge(b) {      // the same sandstone bridge (tools/visual/bridge.js) with its middle torn out: every triangle is cut at a slanted, uneven edge
  const g = b.mesh, src = g.geometry.index ? g.geometry.toNonIndexed() : g.geometry, A = ['position', 'normal', 'aM', 'aQ'].map((n) => src.attributes[n]), out = [[], [], [], []], L = b.len, W = b.width, Y = b.ya - g.position.y, count = A[0].count;
  const get = (i) => A.flatMap((a) => Array.from(a.array.slice(i * a.itemSize, (i + 1) * a.itemSize))), put = (v) => { out[0].push(v[0], v[1], v[2]); out[1].push(v[3], v[4], v[5]); out[2].push(v[6]); out[3].push(v[7], v[8]); };
  for (const s of [-1, 1]) {
    const cut = (v) => s * v[2] - L * (s > 0 ? 0.33 : 0.27) - 0.12 * Math.sin(v[0] * 7 + s) - 0.05 * Math.sin(v[0] * 23) + (v[1] - Y) * 0.35;
    for (let i = 0; i < count; i += 3) {
      let poly = [get(i), get(i + 1), get(i + 2)]; const D = poly.map(cut); if (D.every((d) => d <= 0)) continue;
      if (D.some((d) => d < 0)) { const q = []; for (let k = 0; k < 3; k++) { const a = poly[k], c = poly[(k + 1) % 3], da = D[k], dc = D[(k + 1) % 3]; if (da > 0) q.push(a); if (da > 0 !== dc > 0) { const t = da / (da - dc); q.push(a.map((x, j) => x + (c[j] - x) * t)); } } poly = q; }
      for (let k = 1; k + 1 < poly.length; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) put(v);
    }
  }
  const add = (q, kind, x, y, z, rx = 0, ry = 0, rz = 0) => { q = q.index ? q.toNonIndexed() : q; q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); q.computeVertexNormals(); const p = q.attributes.position.array, n = q.attributes.normal.array; for (let i = 0; i < p.length; i += 3) put([p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], kind, 0, 0]); };
  const R = (i) => { const v = Math.sin(i * 127.1 + L * 31) * 43758.5; return v - Math.floor(v); }, wy = waterY(b.x, b.z) - g.position.y;
  add(new THREE.BoxGeometry(W * 0.94, 0.15, L * 0.34), 2, 0.05, wy + 0.2, -L * 0.13, 0.5, 0.1, 0.1); add(new THREE.BoxGeometry(W * 0.8, 0.15, L * 0.22), 2, -0.1, wy + 0.16, L * 0.19, -0.62, -0.2, -0.16);      // slabs of the roadway hang into the river
  for (let i = 0; i < 34; i++) { const z = (R(i) - 0.5) * L * 0.86, k = 0.07 + R(i + 40) * 0.15; add(new THREE.DodecahedronGeometry(k), 0, (R(i + 80) - 0.5) * W * 1.7, wy + 0.02 + R(i + 9) * 0.12, z, R(i) * 3, R(i + 5) * 3, 0); }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(W * 0.98, 0.3, 0.07), 0, 0, Y - 0.16, s * L * (s > 0 ? 0.35 : 0.29), 0.3 * s, 0, 0);      // the raw edge
  const q = new THREE.BufferGeometry(); [['position', 3], ['normal', 3], ['aM', 1], ['aQ', 2]].forEach(([n, k], i) => q.setAttribute(n, new THREE.Float32BufferAttribute(out[i], k)));
  const m = new THREE.Mesh(q, g.material); m.castShadow = m.receiveShadow = true; m.position.copy(g.position); m.rotation.copy(g.rotation); scene.add(m); return m;
}
const bridgeKey = (b) => { const h = HX.pointToHex(b.x, b.z); return HXK(h.r, h.c); };
function showBridges() {      // every bridge as it is now: whole or gone
  const gone = new Set(G && G.blown || []); let n = 0;
  for (const b of BRIDGES) { const out = gone.has(bridgeKey(b)); if (!b.mesh || !!b.out === out) continue; b.out = out; n++; if (out && !b.ruin) b.ruin = brokenBridge(b); b.mesh.visible = !out; if (b.ruin) b.ruin.visible = out;
    for (let z = b.z - 6; z <= b.z + 6; z += WC) for (let x = b.x - 6; x <= b.x + 6; x += WC) wayCost[wIdx(x, z)] = 0;
    const t = TERR.get(bridgeKey(b)); if (t) { if (out && t.line) { t.line0 = t.line; t.line = null; } else if (!out && t.line0) { t.line = t.line0; t.line0 = null; } } }
  return n;
}
async function showBlow(e) {
  const bs = BRIDGES.filter((b) => e.at.some(([r, c]) => bridgeKey(b) === HXK(r, c))); if (!bs.length) return;
  const b = bs[0], seen = (b) => { const h = HX.pointToHex(b.x, b.z); return h; }; seen(b);
  camGoal = null; flyTo({ tx: b.x, tz: b.z, dist: 21, yaw: 1.62, pitchOff: 0.03 }, 1.3); await wait(1700);
  for (const [i, q] of bs.entries()) {
    const y = q.ya, at = (s, h = 0) => new THREE.Vector3(q.x + q.ux * s, y + h, q.z + q.uz * s);
    if (i) { camGoal = null; flyTo({ tx: (b.x + q.x) / 2 + 2, tz: q.z - 6, dist: 74, yaw: 1.4, pitchOff: 0 }, 1.1); await wait(500); }
    for (const s of [-1.1, 0.9, 0]) { const p = at(s, s ? 0.1 : 0.4); NFX.setScale(s ? 1 : 1.5); NFX.impact(p, 'kill'); NFX.setScale(1); onImpact(p, { killed: true, hit: false }, null, false); SND.boom('kill', p.x, p.z); if (s) await wait(170); }
    showBridges();
    for (let k = 0; k < 16; k++) { const p = at((Math.random() - 0.5) * q.len); puff(p.x + (Math.random() - 0.5) * 2, waterAt(q.x, q.z) + 0.6 + Math.random() * 1.4, p.z + (Math.random() - 0.5) * 2, { color: k % 3 ? 0xb9ad98 : 0xdfe6e8, size: 2.2 + Math.random() * 2.4, life: 4 + Math.random() * 4, grow: 1.1, rise: 0.5, op: 0.8, drift: 0.5, must: k < 8 }); }
    await wait(i ? 1300 : 1700);
  }
  for (const u of e.off || []) { const v = vis.get(u.id); if (v) { const p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; placeVis(v); } }
}
/* ---- a fire in the middle of town ---- */
let blaze = [];
function setBlaze(hexes, quiet) {
  for (const h of hexes) { const c = spotOf(h.r, h.c); let n = 0;
    const near = TOWN_LOTS.map((l) => [Math.hypot(l.x - c.x, l.z - c.z), l]).filter((q) => q[0] < 5.2).sort((a, b) => a[0] - b[0]);
    for (const [, l] of near) { if (n >= 3) break; n++; if (!quiet) hitTown(l.x, l.z, 1.2, true); const e = { kind: 'wreck', fire: NFX.burn({ x: l.x, y: l.y + 1.1, z: l.z }), until: 1e9 }; emitters.push(e); blaze.push(e); } }
}
function blazeNow() { const f = (G.mission.events || []).find((e) => (e.do || []).some((a) => a.burn)), at = f && G.fired && G.fired.get(f.id); return at && G.turn < at + 4 ? f.do.find((a) => a.burn).burn : null; }
const inBlaze = (e) => G && G.mission && blazeNow() && (G.mission.objectives.find((o) => o.name === blazeNow()) || { hexes: [] }).hexes.some(([r, c]) => { const p = HX.hexCenter(r, c); return Math.hypot(p.x - e.x, p.z - e.z) < 12; });      // smoke of burning houses is dark
function tickBlaze() { if (blaze.length && (!G || !G.mission || !blazeNow())) { for (const e of blaze) e.until = 0; blaze = []; } }

/* ---- the train, and the people on the platform ---- */
const TRAIN = { L: 0, pts: null, cars: [], s: 0, stop: 0, v: 0, to: null, crowd: null };
function trainWay() {      // the open track south of the platform roofs, then out to the south-east: pieces of the map's own railway joined up
  if (TRAIN.pts) return TRAIN.pts; const r = MAPJ.rail, raw = [...r[8], ...r[2], ...r[3].slice(1)].map((p) => [p[0], p[1]]), P = [raw[0]];
  const c = new THREE.CatmullRomCurve3(raw.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = Math.round(c.getLength() / 0.4); P.length = 0; for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); P.push([q.x, q.z]); } TRAIN.L = c.getLength(); return TRAIN.pts = P; }
function trainAt(s) { const P = trainWay(), f = Math.max(0, Math.min(P.length - 1.001, s / TRAIN.L * (P.length - 1))), i = Math.floor(f), k = f - i; return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; }
function coachGeo() {      // a German express coach, 26.4 m, drawn in metres along x: dark blue and cream, gray roof
  const v = [[], [], []], box = (x, y, z, l, h, w, c) => { const g = new THREE.BoxGeometry(l, h, w).toNonIndexed(), k = lin(c); g.translate(x, y, z); v[0].push(...g.attributes.position.array); v[1].push(...g.attributes.normal.array); for (let i = 0; i < 36; i++) v[2].push(k.r, k.g, k.b); };
  box(0, 1.55, 0, 26, 1.1, 2.82, 0x2f4a56); box(0, 2.65, 0, 26, 1.1, 2.8, 0xc9bd9c); box(0, 3.35, 0, 26, 0.34, 2.78, 0x2f4a56); box(0, 3.68, 0, 25.8, 0.34, 2.5, 0x6d6c67); box(0, 3.92, 0, 25.6, 0.2, 1.7, 0x77766f);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) box(-10 + i * 2, 2.68, s * 1.41, 1.35, 0.85, 0.03, i % 4 === 1 ? 0xd9b96a : 0x26323a); for (const x of [-12.2, 12.2]) for (const s of [-1, 1]) box(x, 2.0, s * 1.42, 0.85, 1.9, 0.03, 0x3d5966);
  for (const x of [-9.5, 9.5]) { box(x, 0.62, 0, 3.4, 0.6, 2.2, 0x26241f); for (const d of [-1.25, 1.25]) box(x + d, 0.46, 0, 0.9, 0.9, 1.6, 0x3a352e); } box(0, 0.8, 0, 7, 0.5, 2.0, 0x2c2a26); for (const s of [-1, 1]) box(s * 13.1, 1.2, 0, 0.3, 0.8, 1.2, 0x1f1d1a);
  const g = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(v[i], 3))); return g;
}
const TSC = 1.22 / MPU, CARS = ['loco', 'coach', 'coach', 'coach', 'coach', 'coach', 'loco'], CLEN = { loco: 12.6 * TSC, coach: 26.9 * TSC };
function trainShow(on) {
  if (on && !TRAIN.cars.length) { const co = coachGeo(); let d = 0; for (const k of CARS) { const m = new THREE.Mesh(k === 'loco' ? piece('rail', 'loco') : co, happenMat); m.scale.setScalar(TSC); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; TRAIN.cars.push({ m, d: d + CLEN[k] / 2, half: CLEN[k] * 0.36, loco: k === 'loco' }); d += CLEN[k]; } TRAIN.len = d; }
  for (const c of TRAIN.cars) { if (on) scene.add(c.m); else scene.remove(c.m); }
}
function trainPlace(s) {      // s: where the front end (towards the station) stands
  TRAIN.s = s; for (const c of TRAIN.cars) { const a = trainAt(s + c.d - c.half), b = trainAt(s + c.d + c.half), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ya = standY(a[0], a[1]), yb = standY(b[0], b[1]); c.m.position.set(x, (ya + yb) / 2 + 0.05, z); c.m.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(yb - ya, 2 * c.half)); c.m.visible = s + c.d < TRAIN.L - 1; }
}
const TSTOP = 33;      // where its front end stops, along that track
const trainFar = () => TRAIN.L - 0.5;
function stationView(secs, up = 0) { const mid = trainAt(TSTOP + 4.5), yaw = 0.75; camGoal = null; flyTo({ tx: mid[0] + up * Math.cos(yaw), tz: mid[1] + up * Math.sin(yaw), dist: 8 + up * 0.3, yaw, pitchOff: 0.1 }, secs); }      // up: leave room below for the question
async function trainRun(to) {      // 'in': it rolls in and stops; 'out': it leaves
  trainWay(); trainShow(true); const from = TSTOP + (to === 'in' ? 58 : 0), end = TSTOP + (to === 'in' ? 0 : 66), secs = to === 'in' ? 6.2 : 6.5; trainPlace(from);
  stationView(1.2); S.quiet = 2;      // no unit signs over the people
  await new Promise((ok) => { TRAIN.run = { t: 0, from, end, secs, in: to === 'in', ok }; }); S.quiet = false; if (to !== 'in') trainShow(false);
}
/* people: figures of about a dozen boxes, all in one mesh a group, so they cost three draw calls */
function crowdGeo(list) {
  const v = [[], [], []], k = 2.2 / MPU;
  for (const [x, z, yaw, kind, i] of list) { const y0 = standY(x, z) + 0.02, cs = Math.cos(yaw), sn = Math.sin(yaw), r = (n) => { const q = Math.sin(i * 91.7 + n * 47.3) * 4375.5; return q - Math.floor(q); };
    const box = (px, py, pz, l, h, w, c) => { const g = new THREE.BoxGeometry(l, h, w).toNonIndexed(), a = g.attributes.position.array, q = g.attributes.normal.array, col = lin(c); for (let j = 0; j < a.length; j += 3) { const X = a[j] + px, Z = a[j + 2] + pz; v[0].push(x + (X * cs + Z * sn) * k, y0 + (a[j + 1] + py) * k, z + (-X * sn + Z * cs) * k); v[1].push(q[j] * cs + q[j + 2] * sn, q[j + 1], -q[j] * sn + q[j + 2] * cs); v[2].push(col.r, col.g, col.b); } };
    const coat = [0x4b4f5e, 0x6d4a3a, 0x3f5246, 0x7a6a52, 0x8a3f38, 0x54606e, 0x9a8b6c, 0x2f3440][Math.floor(r(1) * 8)], hair = [0x3a2c20, 0x6b5136, 0x8b8578, 0x241d18][Math.floor(r(2) * 4)], sz = kind === 'child' ? 0.68 : 0.94 + r(3) * 0.12;
    if (kind === 'bed') { box(0, 0.72, 0, 1.95, 0.1, 0.72, 0xb9bcb8); box(0.12, 0.84, 0, 1.45, 0.18, 0.6, 0xe9e6dc); box(-0.78, 0.86, 0, 0.32, 0.12, 0.5, 0xf4f2ea); box(-0.74, 0.97, 0, 0.22, 0.2, 0.2, 0xc99a7c); for (const a of [-0.85, 0.85]) for (const b of [-0.28, 0.28]) box(a, 0.34, b, 0.06, 0.68, 0.06, 0x8f938f); if (i % 3 === 0) { box(-0.95, 1.2, 0.3, 0.04, 1.5, 0.04, 0x9aa09c); box(-0.95, 1.85, 0.3, 0.12, 0.24, 0.08, 0xf0ece0); } continue; }
    const nurse = kind === 'nurse', C = nurse ? 0xf1efe8 : coat; for (const b of [-0.1, 0.1]) box(0, 0.38 * sz, b, 0.17, 0.76 * sz, 0.16, nurse ? 0xd8b8a0 : 0x2c2e36); box(0, 1.06 * sz, 0, 0.3, 0.74 * sz, 0.46, C); for (const b of [-0.29, 0.29]) box(0.03, 1.06 * sz, b, 0.16, 0.62 * sz, 0.13, C); box(0, 1.56 * sz, 0, 0.23, 0.25, 0.2, 0xd2a184); box(-0.03, 1.68 * sz, 0, 0.26, 0.11, 0.23, nurse ? 0xffffff : hair);
    if (kind !== 'child' && !nurse && r(5) < 0.55) box(0.08, 0.32, 0.5, 0.5, 0.42, 0.18, [0x6e4a2c, 0x3f3a33, 0x7c2f2a][Math.floor(r(6) * 3)]); }
  const g = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(v[i], 3))); const m = new THREE.Mesh(g, happenMat); m.castShadow = m.receiveShadow = true; return m;
}
function crowdMake() {      // one group: the patients in front, everybody else right behind them, so all of it fits on a phone
  const R0 = (i) => { const q = Math.sin(i * 78.233 + 4.1) * 43758.5; return q - Math.floor(q); }, spot = (s, o) => { const a = trainAt(s), b = trainAt(s + 0.3), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return [a[0] + uz * o, a[1] - ux * o, -Math.atan2(uz, ux)]; };      // o > 0: the side of the station building
  const beds = [], some = [], rest = []; let i = 0;
  for (let k = 0; k < 14; k++) { const [x, z, y] = spot(TSTOP + 4.5 + (k >> 1) * 0.62, -0.5 - (k % 2) * 0.62); beds.push([x, z, y + (R0(k) - 0.5) * 0.25, 'bed', i++]); }
  for (let k = 0; k < 4; k++) { const [x, z, y] = spot(TSTOP + 4.8 + k * 1.24, -0.81); beds.push([x, z, y + 1.4, 'nurse', i++]); }
  for (let k = 0; k < 118; k++) { const [x, z, y] = spot(TSTOP + R0(k) * 4, -0.4 - R0(k + 200) * 1.2); if (railDist(x, z) < 0.22) continue; (k % 4 === 0 ? some : rest).push([x, z, y - 1.57 + (R0(k + 400) - 0.5) * 1.8, R0(k + 600) < 0.2 ? 'child' : 'man', i++]); }
  TRAIN.crowd = { beds: crowdGeo(beds), some: crowdGeo(some), rest: crowdGeo(rest) };
}
function crowdShow() {      // who is still on the platform
  const Q = G && G.people; if (!Q) { if (TRAIN.crowd) for (const m of Object.values(TRAIN.crowd)) scene.remove(m); return; }
  if (!TRAIN.crowd) crowdMake(); const c = G.chose.train, left = { beds: !Q.katrin, some: !Q.out, rest: !Q.out || c === 0 }; if (G.flags.half) { left.some = c === 0 ? true : false; left.beds = true; left.rest = true; }
  for (const [k, m] of Object.entries(TRAIN.crowd)) if (left[k]) scene.add(m); else scene.remove(m);
}
function startHappenings() {      // called by startGame, before the platoons are drawn: this battle's bridges, train and people
  for (const e of blaze) e.until = 0; blaze = []; TRAIN.run = null; trainShow(false); askSheet.n = 0; const a = document.getElementById('gAsk'); if (a) a.remove(); S.asking = S.quiet = false; nowSeen = ''; document.body.classList.remove('asking');
  showBridges(); crowdShow(); if (G.people && G.people.train === 'in') { trainWay(); trainShow(true); trainPlace(TSTOP); }
  const b = G.mission.type !== 'naval' && G.fired && blazeNow(); if (b) setBlaze((G.mission.objectives.find((o) => o.name === b) || { hexes: [] }).hexes.map(([r, c]) => ({ r, c })), true);
}
function happenTick(dt) {
  const q = TRAIN.run; if (q) { q.t += dt * Math.min(3, spd()); const f = Math.min(1, q.t / q.secs), e = q.in ? 1 - (1 - f) ** 2.2 : f ** 2.2; trainPlace(q.from + (q.end - q.from) * e);
    for (const c of TRAIN.cars) if (c.loco && c.m.visible && Math.random() < dt * 9) puff(c.m.position.x, c.m.position.y + 0.5, c.m.position.z, { color: 0x55524c, size: 0.5, life: 2.2, grow: 0.9, rise: 0.8, op: 0.45, drift: 0.4 });
    if (f >= 1) { TRAIN.run = null; q.ok(); } }
  tickBlaze();
}
/* before turn 1: the job, the danger and the first move, each seen where it is. The last picture stays, so the first tap is already in view */
async function hello(M) {
  S.busy = true; hud(); await wait(400);
  for (const [i, q] of M.hello.entries()) { S.quiet = q.at === 'train' ? 2 : q.at === 'Boone' ? 0 : 1;      // 2: no signs in the picture yet, 1: no green trail yet
    const u = typeof q.at === 'string' && G.units.find((x) => x.name === q.at); refreshHighlights();
    if (u) lookBoone(1.4, 7); else if (q.at === 'train') { trainWay(); stationView(1.6, 2.4); for (const [t, s, side, up] of q.signs) { const p = trainAt(TSTOP + s); spotTag('hello', 0, t, [{ r: 0, c: 0 }], '#ffe08a'); spotTags[spotTags.length - 1].p.set(p[0], standY(p[0], p[1]) + up, p[1] + side); } }
    else { const p = spotOf(q.at[0], q.at[1]); camGoal = null; flyTo({ tx: p.x - 4, tz: p.z + 14, dist: 112, yaw: 1.62, pitchOff: 0.05 }, 1.6); for (const [t, r, c, red] of q.signs) { spotTag('hello', 0, t, [{ r, c }], '#ffe08a'); if (red) spotTags[spotTags.length - 1].el.style.setProperty('background', '#c9402c', 'important'); } }
    await wait(1500); await askSheet(`${i + 1} of ${M.hello.length} · ${q.from}`, q); dropTags((t) => t.kind === 'hello');
  }
  S.quiet = false; S.busy = false; refreshHighlights(); hud();
}

/* ---- "Do this now": one line that always says the next thing to do. A tap on it shows where ---- */
const gNow = mk('button', 'gNow'); gNow.addEventListener('click', () => { if (tutOn()) { if (!S.busy) tutLook(); return; } const n = S.busy ? null : nowStep(); if (n && n.at) { if (n.boone) lookBoone(0.9, 0); else if (S.sel && S.sel.side === 'US' && shotAt(S.sel)) lookShot(S.sel, 0.9); else { const p = spotOf(n.at[0], n.at[1]); camGoal = null; flyTo({ tx: p.x, tz: p.z + 4, dist: 75, yaw: cam.yaw }, 0.9); } } });
const booneOf = () => G && G.people && G.units.find((u) => u.name === 'Boone' && u.alive && terrAt(u.r, u.c).bank !== 'US');      // only while he is still across
let leadKey = '', lead = null;
function booneWay() {      // -> { path, stop, turns }: his way home, and how far he gets this turn
  const u = booneOf(); if (!u) return null; const key = [u.r, u.c, u.moved, G.turn, G.blown.length, G.units.filter((x) => x.alive).length].join(); if (key === leadKey) return lead; leadKey = key;
  const w = R.wayOut(u, new Set([...TERR.values()].filter((t) => t.bank === 'US' && t.kind !== 'river').map((t) => t.r + ',' + t.c))); if (!w) return lead = null;
  const rc = u.moved ? null : R.reach(u).best; let stop = null; if (rc) for (const h of w.path) if (rc.has(h.r + ',' + h.c)) stop = h;
  return lead = { path: w.path, turns: w.turns, stop };
}
function lookBoone(secs, up) { const u = booneOf(), w = booneWay(); if (!u) return; const p = spotOf(u.r, u.c), e = w && w.path.length < 9 ? w.path[w.path.length - 1] : w && w.stop || u, q = spotOf(e.r, e.c); camGoal = null; flyTo({ tx: (p.x + q.x) / 2, tz: (p.z + q.z) / 2 + 3 + up, dist: Math.max(84, Math.hypot(p.x - q.x, p.z - q.z) * 3.1), yaw: 1.62, pitchOff: 0.08 }, secs); }
function nowHexes() {      // Boone's way home and where he can stop this turn
  const w = !AUTO && !S.quiet && G && G.turn < 8 && S.phase === 'player' && booneWay(), u = w && booneOf(); if (!w || (S.sel && S.sel !== u)) return [];
  const G1 = [0.25, 0.9, 0.35], out = S.sel === u ? [] : w.path.slice(1).map((h) => ({ r: h.r, c: h.c, col: [...G1, 0.16], flat: 1 }));
  if (w.stop) out.push({ r: w.stop.r, c: w.stop.c, col: [...G1, 0.95] }); if (!u.moved && S.sel !== u) out.push({ r: u.r, c: u.c, col: [1, 0.8, 0.1, 1], ring: true }, { r: u.r, c: u.c, col: [1, 0.8, 0.1, 0.45] });
  return out;
}
/* what the platoon you have selected can do about it: fire, or leave the turn to the next one */
function shotLine(goal) {
  const u = S.sel && S.sel.side === 'US' ? S.sel : null; if (u && S.aim) return 'Tap Fire.'; if (u && shotAt(u)) return 'Tap a red enemy to fire.';
  const n = shotsLeft().length, no = u ? (u.fired ? '' : 'No shot here. ') : goal + ' ';
  return n ? `${no}${n} can fire: tap Next.` : `${no}Tap End turn when ready.`;
}
/* overwatch, told once, before it first happens: after the first move, or at the first End turn */
async function tellWatch() {
  if (AUTO || !G.mission.hello || G.flags.told || G.turn > 1) return; G.flags.told = true; learn('over', 1); const was = S.busy; S.busy = true; hud();
  await askSheet('Good to know', { title: 'Overwatch', text: 'A platoon that hasn’t fired shoots by itself when an enemy drives into view. Theirs do too, so moving in sight is risky.', options: [{ label: 'OK' }] }); S.busy = was; hud();
}
const nowStop = (u) => { const w = !AUTO && u === booneOf() && booneWay(); return w && w.stop ? w.stop.r + ',' + w.stop.c : ''; };
function nowStep() {      // -> { t: what to do, at: where }
  if (!G || !G.people || S.phase !== 'player') return null; const T = G.turn, f = G.fired, b = booneOf(), w = b && booneWay(), st = G.objectives.find((o) => o.name === G.people.name), hall = G.objectives.find((o) => o.name === 'Town hall'), at = (o) => [o.hexes[0].r, o.hexes[0].c], mineIn = (o) => R.alive('US').filter((u) => o.hexes.some((h) => h.r === u.r && h.c === u.c));
  const hit = (G.barrages || []).filter((q) => q.by === 'SU').flatMap((q) => q.hexes), red = R.alive('US').find((u) => !u.moved && !u.done && !u.ty.air && hit.some((h) => h.r === u.r && h.c === u.c));
  if (T < 8 && b && !b.moved && !b.done && w && w.stop) {
    const at = [b.r, b.c];
    return { boone: 1, at, t: S.sel !== b ? G.blown.includes('-7,0') ? 'Drive Boone south to the next bridge. Tap him.' : 'Tap Boone.' : S.target ? 'Tap it again to go.' : 'Tap the green hex.' };
  }
  if (red) return { t: 'Shells will hit the red area. Move out.', at: [red.r, red.c] };
  if (T === 1) return { t: 'The others are dug in. Tap End turn.' };
  const jet = G.strikes.US.length && G.struck.US !== T && [...seenUS].find((e) => strikeKinds().some((k) => R.strikeOdds('US', e, k))); if (jet) return { t: `Air strike ready. Tap ${gAir.textContent.replace(/ ×.*/, '')}, then an enemy.`, at: [jet.r, jet.c] };
  if (!f.has('orders')) return hall && hall.owner !== 'US' ? { at: at(hall), t: 'Take back the town hall.' } : { at: hall && at(hall), t: shotLine('Hold the town hall.') };
  if (!st) return null; const foe = [...seenUS].some((u) => st.hexes.some((h) => h.r === u.r && h.c === u.c)), ours = st.owner === 'US' && !foe, left = G.maxTurn - T + 1;
  if (G.flags.train) return { at: at(st), t: !ours ? 'Clear the station this turn, or the train leaves.' : left < 2 ? shotLine('Hold the station one more turn.') : shotLine(`Hold the station ${left} more turns.`) };
  if (T >= 10) return { at: at(st), t: 'Clear the station. The train waits until turn 11.' };
  if (!ours) return { at: at(st), t: 'Clear the station. The train comes on turn 10.' };
  return { at: at(st), t: T >= 8 ? 'Guard the station. Infantry is swimming over.' : `Move back to the station. The train comes in ${10 - T} turns.` };
}
let nowSeen = '';
function nowHud() {      // called at the end of hud()
  gTutSkip.style.display = 'none'; if (tutOn()) { tutBox(); return; } const n = AUTO || S.asking || S.busy || S.air ? null : nowStep(); gNow.style.display = n ? 'block' : 'none'; document.body.classList.toggle('nowOn', !!n); if (!n) return;
  const k = n.boone ? [G.mission.id, G.turn, G.blown.length, S.sel === booneOf(), booneOf().r, booneOf().c].join() : ''; if (k && k !== nowSeen) lookBoone(0.9, 0); nowSeen = k;      // his next step is always in view
  gNow.innerHTML = `<small>Now</small>${n.t}${n.at && (n.boone || !S.sel || shotAt(S.sel)) ? ' <u>Show me</u>' : ''}`; gNow.style.top = Math.round(Math.max(gObj.getBoundingClientRect().bottom, gAir.getBoundingClientRect().bottom) + 8) + 'px';
}
/* the platoon the story is about carries its name on the map until it is safe */
function followTags() { for (const t of spotTags) if (t.kind === 'who') { const u = t.id, v = vis.get(u.id); if (!u.alive || terrAt(u.r, u.c).bank === 'US' || !v) { dropTags((q) => q === t); return; } t.p.set(v.x, standY(v.x, v.z) + 1, v.z + 2.4); } }

/* ---- afterwards: what the papers say, and what your choices did ---- */
const NEWS = { 18: (s) => { const Q = G.people, c = G.chose.train, away = 'The town hall burned down in the fighting.';
  return Q.out >= Q.all ? ['All 400 are out of Hof', `Two trains left the main station under fire. The nurse Katrin Wendt was the last to board. ${away}`]
    : G.flags.half ? ['Half a train leaves Hof', `Soviet troops reached the platform while people were still boarding. ${Q.out} got away. ${away}`]
    : c === 0 && Q.out ? ['Hospital train leaves Hof', `All sixty patients are safe. 260 people who gave up their places are still in the city. ${away}`]
    : c === 1 && Q.out ? ['330 leave Hof on the last train', `Sixty patients stayed behind. The nurse Katrin Wendt refused to leave them. ${away}`]
    : c === 2 && Q.out ? ['The second train never came', `330 people got out of Hof. Sixty patients and their nurse, Katrin Wendt, waited for a train that turned back. ${away}`]
    : ['No train leaves Hof', `Four hundred people waited at the main station. Nobody came for them. ${away}`]; } };
const DID = { 18: () => { const f = G.fired, c = G.chose, boone = G.units.find((u) => u.name === 'Boone'), kept = G.tasks.some((t) => t.id.startsWith('kept') && t.state === 'done');
  return [G.blown.includes('-7,0') ? 'You blew St. Michael’s bridge.' : G.flags.lost ? 'They took St. Michael’s bridge before you blew it.' : 'You left St. Michael’s bridge standing.',
    !boone ? '' : f.has('map') || f.has('maplate') ? `Boone brought the officer’s map home${boone.alive ? '' : ', and fell later'}.` : !boone.alive ? 'Boone’s scouts did not come back.' : 'Boone is alive, but his map came too late.',
    c.map === 0 ? 'Your guns burned the rocket launchers.' : G.flags.road ? 'Your guns broke up the second wave.' : '', kept ? 'You held the town hall until the orders changed.' : 'You lost the town hall early.'].filter(Boolean); } };
function newsHtml(s) { const n = NEWS[G.mission.id]; if (!n || !G.people) return ''; const [h, t] = n(s); return `<div class="news"><small>The next morning</small><b>${h}</b>${t}</div><ul class="did">${DID[G.mission.id]().map((x) => `<li>${x}</li>`).join('')}</ul>`; }
