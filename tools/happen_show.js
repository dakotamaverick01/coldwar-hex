/* ============================================================
   THINGS THAT HAPPEN, ON SCREEN (31 Dec 2026): the question sheet, bridges that are gone, the train and the people who wait for it, the report afterwards.
   The rules are in tools/events.js (ask, blow, train, out). Everything here is drawn again from G, so a saved battle needs nothing extra.
   ============================================================ */
const FACES = { 'Lieutenant Akhmetov': ['akhmetov_sure', 'akhmetov_doubt'], 'Major Rennie': ['rennie_calm', 'rennie_hard'], Rennie: ['rennie_calm', 'rennie_hard'], Katrin: ['katrin_work', 'katrin_afraid'], 'Katrin Wendt': ['katrin_work', 'katrin_afraid'], 'General Sorokin': ['sorokin_sure', 'sorokin_doubt'], 'Colonel Wendt': ['wendt_firm', 'wendt_grief'], Wendt: ['wendt_firm', 'wendt_grief'], 'Captain Whitlow': ['whitlow_calm', 'whitlow_hard'] }, faceOf = (who, worry) => FACES[who] && `./neon/portraits/${FACES[who][worry ? 1 : 0]}.webp`;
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
function brokenAutobahn(b) {      // the long arch bridge: three spans are gone, cut off at uneven edges, rubble in the river
  const src = b.mesh.geometry, A = ['position', 'normal', 'color'].map((n) => src.attributes[n].array), out = [[], [], []], L = b.len, n = src.attributes.position.count, a0 = L * 0.36, a1 = L * 0.72;
  const get = (i) => A.flatMap((a) => Array.from(a.slice(i * 3, i * 3 + 3))), put = (v) => { for (let k = 0; k < 3; k++) out[k].push(v[k * 3], v[k * 3 + 1], v[k * 3 + 2]); };
  for (const s of [-1, 1]) { const cut = (v) => (s < 0 ? a0 - v[0] : v[0] - a1) + 0.3 * Math.sin(v[2] * 5 + v[1] * 2 + s);
    for (let i = 0; i < n; i += 3) { let poly = [get(i), get(i + 1), get(i + 2)]; const D = poly.map(cut); if (D.every((d) => d <= 0)) continue;
      if (D.some((d) => d < 0)) { const q = []; for (let k = 0; k < 3; k++) { const p = poly[k], c = poly[(k + 1) % 3], da = D[k], dc = D[(k + 1) % 3]; if (da > 0) q.push(p); if (da > 0 !== dc > 0) { const t = da / (da - dc); q.push(p.map((x, j) => x + (c[j] - x) * t)); } } poly = q; }
      for (let k = 1; k + 1 < poly.length; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) put(v); } }
  const add = (g, hex, x, y, z, rx, ry, rz) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); g.computeVertexNormals(); const p = g.attributes.position.array, m = g.attributes.normal.array, c = lin(hex); for (let i = 0; i < p.length; i += 3) put([p[i], p[i + 1], p[i + 2], m[i], m[i + 1], m[i + 2], c.r, c.g, c.b]); };
  const Rn = (i) => { const v = Math.sin(i * 127.1 + L) * 43758.5; return v - Math.floor(v); }, low = (x) => { const px = b.a[0] + b.ux * x, pz = b.a[1] + b.uz * x; return Math.max(height(px, pz), waterY(px, pz)); };
  for (const s of [-1, 1]) for (const [e, tip] of [[a0 + 1.1, -0.75], [a1 - 1.1, 0.75]]) add(new THREE.BoxGeometry(3, 0.16, b.width * 0.42), 0x77756e, e, mix(b.ya, b.yb, e / L) - 1.15, s * b.width * 0.26, 0, 0, tip);      // slabs of the roadway hang down
  for (let i = 0; i < 90; i++) { const x = a0 + Rn(i) * (a1 - a0), k = 0.14 + Rn(i + 40) * 0.42; add(i % 3 ? new THREE.DodecahedronGeometry(k) : new THREE.BoxGeometry(k * 2.4, k * 0.9, k * 1.5), i % 4 ? 0x9a9284 : 0x77756e, x, low(x) + k * 0.35, (Rn(i + 80) - 0.5) * b.width * 1.9, Rn(i) * 3, Rn(i + 5) * 3, Rn(i + 9)); }
  const q = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => q.setAttribute(k, new THREE.Float32BufferAttribute(out[i], 3))); const m = new THREE.Mesh(q, b.mesh.material); m.castShadow = m.receiveShadow = true; m.position.copy(b.mesh.position); m.rotation.copy(b.mesh.rotation); scene.add(m); return m;
}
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
function pontoon(r, c) {      // a Soviet PMP pontoon bridge over the river in that hex: flat steel floats side by side, with a ramp on each bank
  const o = spotOf(r, c), wet = (z) => waterY(o.x, z) > height(o.x, z) + 0.02, mid = Array.from({ length: 41 }, (_, i) => o.z + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25).find((z) => wet(z) && z > o.z - 4.5) || o.z; let z0 = mid, z1 = mid; for (let i = 0; i < 40 && wet(z0); i++) z0 -= 0.25; for (let i = 0; i < 40 && wet(z1); i++) z1 += 0.25; z0 -= 0.8; z1 += 0.8;
  const W = 1.5, L = z1 - z0, y = waterY(o.x, mid) + 0.16, P = [[], [], []], add = (g, hex, x, y, z, rx = 0) => { g = g.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(1, 1, 1))); const k = lin(hex); P[0].push(...g.attributes.position.array); P[1].push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) P[2].push(k.r, k.g, k.b); };
  const n = Math.max(3, Math.round(L / 1.15)), d = L / n; for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * d; add(new THREE.BoxGeometry(W * 1.35, 0.3, d * 0.94), 0x3d4430, o.x, y - 0.14, z); add(new THREE.BoxGeometry(W * 0.98, 0.05, d * 0.985), 0x59604a, o.x, y + 0.02, z); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.09, 0.09, d * 0.9), 0x2c3124, o.x + s * W * 0.5, y + 0.06, z); add(new THREE.BoxGeometry(0.3, 0.02, d * 0.8), 0x4b523c, o.x + s * W * 0.22, y + 0.055, z); } }
  for (const s of [-1, 1]) { const e = (s < 0 ? z0 : z1) + s * 1.1, up = height(o.x, e) + 0.04 - y; add(new THREE.BoxGeometry(W * 0.95, 0.08, Math.hypot(1.2, up) + 0.1), 0x59604a, o.x, y + 0.02 + up / 2, e - s * 0.6, -s * Math.atan2(up, 1.2)); }
  const q = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => q.setAttribute(k, new THREE.Float32BufferAttribute(P[i], 3))); const m = new THREE.Mesh(q, happenMat); m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false;
  return { kind: 'pontoon', a: [o.x, z0], b: [o.x, z1], ux: 0, uz: 1, x: o.x, z: mid, len: L, width: W, ya: y + 0.05, yb: y + 0.05, mesh: m, out: true };
}
const bridgeKey = (b) => { const h = HX.pointToHex(b.x, b.z); return HXK(h.r, h.c); };
function showBridges() {      // every bridge as it is now: whole or gone
  const gone = new Set(G && G.blown || []), spans = new Set(G && G.spans || []); let n = 0; for (const k of spans) if (!BRIDGES.some((b) => b.kind === 'pontoon' && bridgeKey(b) === k)) BRIDGES.push(pontoon(...k.split(',').map(Number)));
  for (const b of BRIDGES) { const out = b.kind === 'pontoon' ? !spans.has(bridgeKey(b)) : gone.has(bridgeKey(b)); if (!b.mesh || !!b.out === out) continue; b.out = out; n++; if (out && !b.ruin && b.kind !== 'pontoon') b.ruin = b.kind === 'autobahn' ? brokenAutobahn(b) : brokenBridge(b); b.mesh.visible = !out; if (b.ruin) b.ruin.visible = out;
    const far = Math.max(6, b.len / 2 + 3); for (let z = b.z - far; z <= b.z + far; z += WC) for (let x = b.x - far; x <= b.x + far; x += WC) wayCost[wIdx(x, z)] = 0;
    const t = TERR.get(bridgeKey(b)); if (t) { if (out && t.line) { t.line0 = t.line; t.line = null; } else if (!out && t.line0) { t.line = t.line0; t.line0 = null; } } }
  return n;
}
async function showBlow(e) {
  const bs = BRIDGES.filter((b) => e.at.some(([r, c]) => bridgeKey(b) === HXK(r, c))); if (!bs.length) return;
  const b = bs[0], seen = (b) => { const h = HX.pointToHex(b.x, b.z); return h; }; seen(b);
  camGoal = null; flyTo({ tx: b.x, tz: b.z, dist: b.kind === 'autobahn' ? 50 : 21, yaw: b.kind === 'autobahn' ? 0.7 : 1.62, pitchOff: b.kind === 'autobahn' ? 0.22 : 0.03 }, 1.3); await wait(1700);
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
/* ---- a cliff on the road (Salang): lumps of rock on the hexes that are closed, one mesh ---- */
let rockfall = null;
function fallMake(hexes) {
  const P = [], N = [], C = [], Rn = (i) => { const v = Math.sin(i * 91.7 + 3) * 43758.5; return v - Math.floor(v); }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  hexes.forEach(([r, c], j) => { const o = spotOf(r, c); for (let i = 0; i < 46; i++) { const n = j * 100 + i, a = Rn(n) * 6.3, d = Math.sqrt(Rn(n + 31)) * 5.6, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, k = (i < 5 ? 1.0 + Rn(n + 7) * 0.9 : 0.25 + Rn(n + 7) * 0.6);
    let g = new THREE.DodecahedronGeometry(1, 0); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m4.compose(new THREE.Vector3(x, standY(x, z) + k * 0.3, z), q.setFromEuler(e.set(Rn(n + 1) * 6, Rn(n + 2) * 6, Rn(n + 3) * 6)), new THREE.Vector3(k * 1.25, k * 0.85, k))); g.computeVertexNormals();
    const col = lin([0x7d6b50, 0x685a44, 0x8a7657, 0x5c4f3c][i % 4]), p = g.attributes.position.array; P.push(...p); N.push(...g.attributes.normal.array); for (let v = 0; v < p.length; v += 3) C.push(col.r, col.g, col.b); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, happenMat); m.castShadow = m.receiveShadow = true; return m;
}
function fallNow() { if (rockfall) { scene.remove(rockfall); rockfall.geometry.dispose(); rockfall = null; } if (G && G.fallen) scene.add(rockfall = fallMake(G.fallen.hexes)); }
async function showFall(e) {
  const c = spotOf(e.at[0][0], e.at[0][1]), top = spotOf(15, 9), dust = (x, y, z, s) => puff(x, y, z, { color: Math.random() < 0.6 ? 0xb9a98c : 0x9c8e76, size: s, life: 4 + Math.random() * 4, grow: 1.2, rise: 0.45, op: 0.8, drift: 0.5, must: true });
  camGoal = null; flyTo({ tx: c.x, tz: c.z - 3, dist: 74, yaw: cam.yaw, pitchOff: 0 }, 1.2); await wait(1500);
  for (let i = 0; i < 4; i++) { const f = i / 3, x = mix(top.x, c.x, 0.15 + f * 0.3) + (Math.random() - 0.5) * 6, z = mix(top.z, c.z, 0.15 + f * 0.3) + (Math.random() - 0.5) * 9, p = new THREE.Vector3(x, standY(x, z) + 0.4, z); NFX.setScale(1.5); NFX.impact(p, 'kill'); NFX.setScale(1); onImpact(p, { killed: true, hit: false }, null, false); SND.boom('kill', x, z); await wait(190); }
  fallNow(); const t0 = performance.now(), D = AUTO ? 500 : 1300;
  for (;;) { const f = Math.min(1, (performance.now() - t0) / D); rockfall.position.set((top.x - c.x) * 0.45 * (1 - f), 9 * (1 - f * f), (top.z - c.z) * 0.45 * (1 - f)); if (Math.random() < 0.8) dust(mix(top.x, c.x, f) + (Math.random() - 0.5) * 9, standY(c.x, c.z) + 5 * (1 - f) + 1, mix(top.z, c.z, f) + (Math.random() - 0.5) * 9, 2.6); if (f >= 1) break; await new Promise((ok) => requestAnimationFrame(ok)); }
  SND.boom('kill', c.x, c.z); for (const [r, k] of e.at) { const p = spotOf(r, k); for (let i = 0; i < 7; i++) dust(p.x + (Math.random() - 0.5) * 9, standY(p.x, p.z) + 0.6 + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 9, 2.4 + Math.random() * 2.6); }
  for (const u of e.hit) { const v = vis.get(u.id); if (v) { for (const m of [...v.mem]) loseVehicle(v, m); makeWreck(v); } } await wait(2200);
}
/* ---- a fire in the middle of town ---- */
let blaze = [];
/* open ground that burns (the heath, 31 Dec): flames on every hex, dark smoke, and the ground stays black for the rest of the battle. Drawn from G.burnt */
const BURN = { W: 200, H: 220, tex: null, key: null };
function burnMask() {      // where the ground is black, for the ground and the grass
  if (!HEATH) return; const l = G && G.burnt || [], key = l.join(' '); if (key === BURN.key) return; BURN.key = key;
  if (!BURN.tex) { BURN.tex = new THREE.DataTexture(new Uint8Array(BURN.W * BURN.H), BURN.W, BURN.H, THREE.RedFormat); BURN.tex.minFilter = BURN.tex.magFilter = THREE.LinearFilter; U.uBurn.value = BURN.tex; }
  const d = BURN.tex.image.data; d.fill(0); for (const k of l) { const [r, c] = k.split(',').map(Number), p = HX.hexCenter(r, c), i0 = (p.x + 200) / 2, j0 = (p.z + 220) / 2; for (let j = Math.max(0, Math.floor(j0 - 5)); j <= Math.min(BURN.H - 1, j0 + 5); j++) for (let i = Math.max(0, Math.floor(i0 - 5)); i <= Math.min(BURN.W - 1, i0 + 5); i++) { const v = Math.max(0, Math.min(1, 1.45 - Math.hypot(i + 0.5 - i0, j + 0.5 - j0) / 4.4)) * 255, q = j * BURN.W + i; if (v > d[q]) d[q] = v; } } BURN.tex.needsUpdate = true;
}
const fieldFire = () => (G && G.burnt || []).filter((k) => G.smoke.has(k)).map((k) => { const [r, c] = k.split(',').map(Number); return { r, c }; });
function flames(h) { const n = 1; for (let i = 0; i < n; i++) { const p = HX.hexCenter(h.r, h.c), a = hash2(h.r * 31 + h.c, i + 5) * 6.28, x = p.x + Math.cos(a) * 2.6 * (i + 0.6), z = p.z + Math.sin(a) * 2.6 * (i + 0.6), e = { kind: 'wreck', fire: NFX.burn({ x, y: standY(x, z) + 0.15, z }), until: 1e9 }; emitters.push(e); blaze.push(e); } }
async function showFieldFire(e) {      // it runs from one end of the heather to the other
  const l = e.hexes.slice().sort((a, b) => a.c - b.c || a.r - b.r); if (!l.length) return; const m = spotOf(l[l.length >> 1].r, l[l.length >> 1].c); camGoal = null; flyTo({ tx: m.x, tz: m.z + 6, dist: 118, yaw: cam.yaw, pitchOff: 0 }, 1.1); await wait(1100);
  const all = G.burnt, smoke = new Map(G.smoke), mine = new Set(l.map((h) => HXK(h.r, h.c))); let n = 0; const old = all.filter((k) => !mine.has(k)); G.burnt = old.slice(); for (const k of mine) G.smoke.delete(k);
  const cols = [...new Set(l.map((h) => h.c))]; for (const c of cols) { for (const h of l) if (h.c === c) { const k = HXK(h.r, h.c); G.burnt.push(k); G.smoke.set(k, smoke.get(k)); if (n++ % 3 === 0) flames(h); } burnMask(); refreshSmokeVis(); await wait(AUTO ? 60 : 170); }
  G.burnt = all; G.smoke.clear(); for (const [k, v] of smoke) G.smoke.set(k, v); burnMask(); refreshSmokeVis(); refreshFog();
}
function setBlaze(hexes, quiet) {
  for (const h of hexes) { const c = spotOf(h.r, h.c); let n = 0;
    const near = TOWN_LOTS.map((l) => [Math.hypot(l.x - c.x, l.z - c.z), l]).filter((q) => q[0] < 5.2).sort((a, b) => a[0] - b[0]);
    for (const [, l] of near) { if (n >= 3) break; n++; if (!quiet) hitTown(l.x, l.z, 1.2, true); const e = { kind: 'wreck', fire: NFX.burn({ x: l.x, y: l.y + 1.1, z: l.z }), until: 1e9 }; emitters.push(e); blaze.push(e); } }
}
const blazeSpot = (name) => { const o = [...(G.mission.objectives || []), ...G.objectives, ...G.tasks].find((o) => o.name === name); return o && o.hexes ? o.hexes.map((h) => (Array.isArray(h) ? { r: h[0], c: h[1] } : h)) : []; };      // the hexes of the place that burns
function blazeNow() { const f = (G.mission.events || []).find((e) => (e.do || []).some((a) => typeof a.burn === 'string')), at = f && G.fired && G.fired.get(f.id); return at && G.turn < at + 4 ? f.do.find((a) => a.burn).burn : null; }
const inBlaze = (e) => G && G.mission && (G.burnt || []).length && (() => { const h = HX.pointToHex(e.x, e.z); return G.burnt.includes(HXK(h.r, h.c)); })() || G && G.mission && blazeNow() && blazeSpot(blazeNow()).some(({ r, c }) => { const p = HX.hexCenter(r, c); return Math.hypot(p.x - e.x, p.z - e.z) < 12; });      // smoke of burning houses is dark
function tickBlaze() { if (blaze.length && (!G || !G.mission || !blazeNow() && !fieldFire().length)) { for (const e of blaze) e.until = 0; blaze = []; } }

/* ---- the train, and the people on the platform ---- */
const TRAIN = { L: 0, pts: null, cars: [], s: 0, stop: 0, v: 0, to: null, crowd: null };
function trainWay() {      // the open track south of the platform roofs, then out to the south-east: pieces of the map's own railway joined up
  const id = G.mission.map; if (TRAIN.pts && TRAIN.id === id) return TRAIN.pts; TRAIN.id = id; const r = MAPJ.rail, W = RAILWAY[id], raw = (W ? W.way.flatMap(([i, back]) => (back ? r[i].slice().reverse() : r[i])) : [...r[8], ...r[2], ...r[3].slice(1)]).map((p) => [p[0], p[1]]), P = [raw[0]];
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
  TRAIN.s = s; for (const c of TRAIN.cars) { const a = trainAt(s + c.d - c.half), b = trainAt(s + c.d + c.half), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ya = standY(a[0], a[1]), yb = standY(b[0], b[1]); c.m.position.set(x, (ya + yb) / 2 + 0.05, z); c.m.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(yb - ya, 2 * c.half)); c.m.visible = s + c.d < TRAIN.L - 1 && s + c.d > 2; }
}
const TSTOP = 33;      // where its front end stops, along that track
const trainFar = () => TRAIN.L - 0.5;
function stationView(secs, up = 0) { const mid = trainAt(TSTOP + 4.4), yaw = MAPJ.turned ? 0.75 + Math.PI : 0.75; camGoal = null; flyTo({ tx: mid[0] + up * Math.cos(yaw), tz: mid[1] + up * Math.sin(yaw), dist: 6.4 + up * 0.35, yaw, pitchOff: 0.1 }, secs); }      // up: leave room below for the question
async function trainRun(to) {      // 'in': it rolls in and stops; 'out': it leaves
  trainWay(); trainShow(true); const from = TSTOP + (to === 'in' ? 58 : 0), end = TSTOP + (to === 'in' ? 0 : 66), secs = to === 'in' ? 6.2 : 6.5; trainPlace(from);
  stationView(1.2); S.quiet = 2;      // no unit signs over the people
  await new Promise((ok) => { TRAIN.run = { t: 0, from, end, secs, in: to === 'in', ok }; }); S.quiet = false; if (to !== 'in') trainShow(false);
}
/* people, stretchers and beds: Neon's pieces (neon/station.js), merged into one mesh a group, so they cost three draw calls */
const STN = {};
function crowdGeo(list) {      // list: [x, z, yaw (which way they face), piece, variant]
  const v = [[], [], []], k = 2.2 / MPU;
  for (const [x, z, yaw, kind, vr] of list) { const g = STN[kind + vr] ||= NEON_STATION.buildStationGeo(THREE, kind, vr), y0 = standY(x, z) + 0.02, cs = Math.cos(yaw + Math.PI / 2), sn = Math.sin(yaw + Math.PI / 2), p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
    for (let j = 0; j < p.length; j += 3) { v[0].push(x + (p[j] * cs + p[j + 2] * sn) * k, y0 + p[j + 1] * k, z + (-p[j] * sn + p[j + 2] * cs) * k); v[1].push(n[j] * cs + n[j + 2] * sn, n[j + 1], -n[j] * sn + n[j + 2] * cs); v[2].push(c[j], c[j + 1], c[j + 2]); } }
  const g = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(v[i], 3))); const m = new THREE.Mesh(g, happenMat); m.castShadow = m.receiveShadow = true; return m;
}
const WAITING = ['man_stand', 'woman_stand', 'man_suitcase', 'woman_suitcase', 'man_old', 'teenager', 'mother_child', 'father_shoulders', 'sit_suitcase', 'couple_hug', 'man_lookout', 'child_stand', 'woman_suitcase', 'man_suitcase'];      // not used: woman_old and pram (faulty)
const LYING = [['stretcher_carried', 'bed_wheeled'], ['bed_wheeled', 'stretcher_nurse'], ['stretcher_carried', 'bed_wheeled'], ['stretcher_nurse', 'stretcher_carried'], ['bed_wheeled', 'wheelchair_pushed'], ['stretcher_carried', 'bed_wheeled']];
function crowdMake() {      // one group: the patients in front, everybody else right behind them, so all of it fits on a phone
  const R0 = (i) => { const q = Math.sin(i * 78.233 + 4.1) * 43758.5; return q - Math.floor(q); }, spot = (s, o) => { const a = trainAt(s), b = trainAt(s + 0.3), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return [a[0] + uz * o, a[1] - ux * o, -Math.atan2(uz, ux)]; };      // o > 0: the side of the station building
  const beds = [], some = [], rest = [];
  LYING.forEach((q, k) => q.forEach((kind, row) => { const [x, z, y] = spot(TSTOP + 4.5 + k * 0.82, -0.48 - row * 0.68); beds.push([x, z, y + (R0(k * 2 + row) - 0.5) * 0.25, kind, (k + row) % 4]); }));
  ['nurse_katrin', 'nurse_stand', 'doctor', 'nurse_walk', 'nurse_stand'].forEach((kind, k) => { const [x, z, y] = spot(TSTOP + 4.9 + k * 0.82, -0.82); beds.push([x, z, y + 1.4 - k * 0.5, kind, k % 4]); });
  for (let k = 0; k < 118; k++) { const [x, z, y] = spot(TSTOP + R0(k) * 4, -0.4 - R0(k + 200) * 1.2); if (railDist(x, z) < 0.22) continue; (k % 4 === 0 ? some : rest).push([x, z, y - 1.57 + (R0(k + 400) - 0.5) * 1.8, WAITING[Math.floor(R0(k + 600) * WAITING.length)], Math.floor(R0(k + 800) * 4)]); }
  TRAIN.crowd = { beds: crowdGeo(beds), some: crowdGeo(some), rest: crowdGeo(rest) };
}
function crowdShow() {      // who is still on the platform
  const Q = G && G.people; if (!Q) { if (TRAIN.crowd) for (const m of Object.values(TRAIN.crowd)) scene.remove(m); return; }
  if (!TRAIN.crowd) crowdMake(); const c = G.chose.train, left = { beds: !Q.katrin, some: !Q.out, rest: !Q.out || c === 0 }; if (G.flags.half) { left.some = c === 0 ? true : false; left.beds = true; left.rest = true; }
  for (const [k, m] of Object.entries(TRAIN.crowd)) if (left[k]) scene.add(m); else scene.remove(m);
}
function startHappenings() {      // called by startGame, before the platoons are drawn: this battle's bridges, train and people
  for (const e of blaze) e.until = 0; blaze = []; TRAIN.run = null; trainShow(false); askSheet.n = 0; const a = document.getElementById('gAsk'); if (a) a.remove(); S.asking = S.quiet = false; nowSeen = ''; document.body.classList.remove('asking');
  showBridges(); openWall((G.gaps || []).map((k) => k.split(',').map(Number)), true); fallNow(); crowdShow(); if (G.rail === 'stop') { trainWay(); trainShow(true); trainPlace(railStop()); } if (G.people && G.people.train === 'in') { trainWay(); trainShow(true); trainPlace(TSTOP); }
  burnMask(); fieldFire().forEach((h, i) => { if (i % 3 === 0) flames(h); }); heathShapes(false);
  const b = G.mission.type !== 'naval' && G.fired && blazeNow(); if (b) setBlaze(blazeSpot(b), true);
}
function happenTick(dt) {
  const q = TRAIN.run; if (q) { q.t += dt * Math.min(3, spd()); const f = Math.min(1, q.t / q.secs), e = q.even ? f : q.in ? 1 - (1 - f) ** 2.2 : f ** 2.2; trainPlace(q.from + (q.end - q.from) * e);
    for (const c of TRAIN.cars) if (c.loco && c.m.visible && Math.random() < dt * 9) puff(c.m.position.x, c.m.position.y + 0.5, c.m.position.z, { color: 0x55524c, size: 0.5, life: 2.2, grow: 0.9, rise: 0.8, op: 0.45, drift: 0.4 });
    if (f >= 1) { TRAIN.run = null; q.ok(); } }
  tickBlaze();
}
/* a sign may name a kind of enemy instead of a hex: it then stands on the nearest one you know of */
const knownOf = (cls, at) => [...R.spotted('US')].filter((u) => u.alive && u.ty.cls === cls).sort((a, b) => HX.hexDistance(a, { r: at[0], c: at[1] }) - HX.hexDistance(b, { r: at[0], c: at[1] }))[0] || null;
/* every sign of a card is in the picture, above the card: if one is not, the camera steps back */
function showSigns(q) {
  if (typeof q.at !== 'object') return; for (const t of spotTags) if (t.kind === 'hello') t.pin = true;      // what still does not fit stands at the edge, with an arrow
  const pts = spotTags.filter((t) => t.kind === 'hello').map((t) => ({ x: t.p.x, z: t.p.z })).concat((q.signs || []).flatMap(([t, r, c]) => { const o = G.objectives.find((o) => o.hexes.some((h) => h.r === r && h.c === c)); if (!o) return []; const p = o.hexes.map((h) => spotOf(h.r, h.c)); return [{ x: p.reduce((a, x) => a + x.x, 0) / p.length, z: p.reduce((a, x) => a + x.z, 0) / p.length }]; }));
  if (!pts.length || pts.every((p) => inFree(p.x, p.z))) return; flyTo(fitView(pts, q.dist || 112, { yaw: 1.62, pitchOff: 0.05 }), 0.8);
}
/* before turn 1: the job, the danger and the first move, each seen where it is. The last picture stays, so the first tap is already in view */
async function hello(M) {
  S.busy = true; hud(); await wait(400);
  for (const [i, q] of M.hello.entries()) { S.quiet = q.at === 'train' ? 2 : typeof q.at === 'string' ? 0 : 1;      // 2: no signs in the picture yet, 1: no green trail yet
    S.road = !!q.road; const u = typeof q.at === 'string' && G.units.find((x) => x.name === q.at); refreshHighlights();
    if (u) lookHero(1.4, 7); else if (q.at === 'rail') { railView(1.6); for (const [t, s, side, up] of q.signs || []) { const p = trainAt(railStop() + s); spotTag('hello', 0, t, [{ r: 0, c: 0 }], '#ffe08a'); spotTags[spotTags.length - 1].p.set(p[0], standY(p[0], p[1]) + up, p[1] + side); } } else if (q.at === 'train') { trainWay(); stationView(1.6, 2.4); for (const [t, s, side, up] of q.signs) { const p = trainAt(TSTOP + s); spotTag('hello', 0, t, [{ r: 0, c: 0 }], '#ffe08a'); spotTags[spotTags.length - 1].p.set(p[0], standY(p[0], p[1]) + up, p[1] + side); } }
    else { const p = spotOf(q.at[0], q.at[1]); camGoal = null; flyTo({ tx: p.x - 4, tz: p.z + (q.dist || 112) / 8, dist: q.dist || 112, yaw: 1.62, pitchOff: 0.05 }, 1.6); for (let [t, r, c, red] of q.signs) { if (typeof r === 'string') { const e = knownOf(r, q.at); if (!e) continue; r = e.r; c = e.c; } if (G.objectives.some((o) => o.hexes.some((h) => h.r === r && h.c === c))) continue; spotTag('hello', 0, t, [{ r, c }], '#ffe08a'); if (red) spotTags[spotTags.length - 1].el.style.setProperty('background', RED() ? '#2f6fb5' : '#c9402c', 'important'); } }
    await wait(1500); const ask = askSheet(`${i + 1} of ${M.hello.length} · ${q.from}`, q); await wait(60); showSigns(q); await ask; dropTags((t) => t.kind === 'hello');
  }
  S.road = S.quiet = S.busy = false; refreshHighlights(); hud();
}

/* ---- "Do this now": one line that always says the next thing to do. A tap on it shows where ---- */
const gNow = mk('button', 'gNow'); gNow.addEventListener('click', () => { if (tutOn()) { if (!S.busy) tutLook(); return; } const n = S.busy ? null : nowStep(); if (n && n.at) { if (n.hero) lookHero(0.9, 0); else if (n.out) lookOut(0.9); else if (S.sel && S.sel.side === 'US' && shotAt(S.sel)) lookShot(S.sel, 0.9); else { const p = spotOf(n.at[0], n.at[1]); camGoal = null; flyTo({ tx: p.x, tz: p.z + 4, dist: 75, yaw: cam.yaw }, 0.9); } } });
const heroOf = () => (G && G.mission && NOW[G.mission.id] && R.leader && !([30, 32, 33].includes(G.mission.id) && (G.turn > 2 || (R.leader() || {}).hp < 2)) ? R.leader() || null : null);      // the platoon of the story that is still on its way: `to` in M.extra (tools/game_rules.js)
let leadKey = '', lead = null;
function heroWay() {      // -> { path, stop, turns }: his way home, and how far he gets this turn
  const u = heroOf(); if (!u) return null; const key = [u.r, u.c, u.moved, G.turn, G.blown.length, G.units.filter((x) => x.alive).length].join(); if (key === leadKey) return lead; leadKey = key;
  const w = R.wayOut(u, R.leadTo(u)); if (!w) return lead = null;
  const rc = u.moved ? null : R.reach(u).best; let stop = null; if (rc) for (const h of w.path) if (rc.has(h.r + ',' + h.c)) stop = h;
  return lead = { path: w.path, turns: w.turns, stop };
}
function lookHero(secs, up) { const u = heroOf(), w = heroWay(); if (!u) return; const p = spotOf(u.r, u.c), e = w && w.path.length < 9 ? w.path[w.path.length - 1] : w && w.stop || u, q = spotOf(e.r, e.c); camGoal = null; flyTo({ tx: (p.x + q.x) / 2, tz: (p.z + q.z) / 2 + 3 + up, dist: Math.max(84, Math.hypot(p.x - q.x, p.z - q.z) * 3.1), yaw: 1.62, pitchOff: 0.08 }, secs); }
function lookOut(secs) { const u = S.sel, o = outStop(u); if (!o) return; const p = spotOf(u.r, u.c), q = spotOf(o.r, o.c), d = Math.max(100, Math.hypot(p.x - q.x, p.z - q.z) * 4.4); camGoal = null; flyTo({ tx: (p.x + q.x) / 2, tz: (p.z + q.z) / 2 + d * 0.05, dist: d, yaw: 1.62, pitchOff: 0.08 }, secs); }      // the platoon and the hex where it can stop, above the card
function nowHexes() {
  if (S.road) return [...TERR.values()].filter((t) => t.road).map((t) => ({ r: t.r, c: t.c, col: [0.85, 0.22, 0.12, 0.3], flat: 1 }));      // the enemy's road, in the opening cards      // Boone's way home and where he can stop this turn
  const w = !AUTO && !S.quiet && G && !(G.mission.id === 18 && G.turn > 7) && S.phase === 'player' && heroWay(), u = w && heroOf(); if (!w || (S.sel && S.sel !== u)) return outHexes();
  const G1 = [0.25, 0.9, 0.35], out = S.sel === u ? [] : w.path.slice(1).map((h) => ({ r: h.r, c: h.c, col: [...G1, 0.16], flat: 1 }));
  if (w.stop) out.push({ r: w.stop.r, c: w.stop.c, col: [...G1, 0.95] }); if (!u.moved && S.sel !== u) out.push({ r: u.r, c: u.c, col: [1, 0.8, 0.1, 1], ring: true }, { r: u.r, c: u.c, col: [1, 0.8, 0.1, 0.45] });
  return out;
}
/* what the platoon you have selected can do about it: fire, or leave the turn to the next one */
function shotLine(goal) {
  const u = S.sel && S.sel.side === 'US' ? S.sel : null; if (u && S.aim) return 'Tap Fire.'; if (u && shotAt(u)) return `Tap a ${RED() ? 'blue' : 'red'} enemy to fire.`;
  const n = shotsLeft().length, no = u ? (u.fired ? '' : 'No shot here. ') : goal + ' ';
  return n ? `${no}${n} can fire: tap Next.` : `${no}Tap End turn when ready.`;
}
/* overwatch, told once ever (not again after the tutorial or a lesson card), before it first happens: after the first move, or at the first End turn */
async function tellWatch() {
  if (AUTO || !G.mission.hello || G.flags.told || G.turn > 1) return; G.flags.told = true; if (learned().over) return; learn('over', 1); const was = S.busy; S.busy = true; hud();
  await askSheet('Good to know', { title: 'Overwatch', text: 'A platoon that hasn’t fired shoots by itself when an enemy drives into view. Theirs do too, so moving in sight is risky.', options: [{ label: 'OK' }] }); S.busy = was; hud();
}
const nowStop = (u) => { const o = outStop(u); if (o && u !== heroOf()) return o.r + ',' + o.c; const w = !AUTO && u === heroOf() && heroWay(); return w && w.stop ? w.stop.r + ',' + w.stop.c : ''; };
/* Everybody drives (Escape): the hex on the trail where the selected platoon can stop this turn */
let outKey = '', outTo = null;
function outStop(u) {
  if (!G || !tutLeave() || !NOW[G.mission.id] || AUTO || !u || u.side !== 'US' || u.ty.air || u.moved || u.done || S.phase !== 'player') return null; const k = [u.id, u.r, u.c, G.turn, G.blown.length, G.units.filter((x) => x.alive && !x.offboard).map((x) => x.r + '.' + x.c)].join(); if (k === outKey) return outTo; outKey = k; outTo = null;
  const w = R.wayOut(u), best = w && R.reach(u).best; if (w) for (const h of w.path.slice(1)) if (best.has(h.r + ',' + h.c) && !R.unitAt(h.r, h.c)) outTo = h; return outTo;
}
function outHexes() { const h = outStop(S.sel); return h ? [{ r: h.r, c: h.c, col: [0.25, 0.9, 0.35, 0.95] }] : []; }
const ownerOf = (name) => (G.objectives.find((o) => o.name === name) || {}).owner, spotFor = (name) => { const o = G.objectives.find((o) => o.name === name) || G.tasks.find((t) => t.name === name); return o && [o.hexes[0].r, o.hexes[0].c]; };
const holdLine = (name, words) => (ownerOf(name) !== 'US' ? { at: spotFor(name), t: `Take back ${words}.` } : { at: spotFor(name), t: shotLine(`Hold ${words}.`) });
/* the same for an attack: fire first, then go on */
function goLine(goal) {
  const u = S.sel && S.sel.side === 'US' ? S.sel : null; if (u && S.aim) return 'Tap Fire.'; if (u && shotAt(u)) return `Tap a ${RED() ? 'blue' : 'red'} enemy to fire.`;
  const n = shotsLeft().length, m = R.alive('US').filter((x) => !x.moved && !x.done && !x.ty.air && !x.ty.truck && !x.ty.hq && !(x.pin > G.turn)).length;
  return n ? `${goal} ${n} can fire: tap Next.` : m ? `${goal} ${m} can still move: tap Next.` : `${goal} Tap End turn.`;
}
const inTask = (id) => { const t = G.tasks.find((x) => x.id === id && x.state === 'open'); return t && !R.alive('US').some((u) => !u.ty.air && t.hexes.some((h) => h.r === u.r && h.c === u.c)) ? t : null; };      // an open side objective nobody of yours stands on
const oursIs = (name) => ownerOf(name) === 'US';
/* what to do now, battle by battle. A battle without an entry has no box */
const NOW = {
  31: () => {
    const T = G.turn, b = unitOf('Baker'), out = b && b.alive && !R.isHome(b), n = shotsLeft().length;
    if (T === 1) return out && !b.moved ? { hero: 1, at: [b.r, b.c], t: S.sel === b ? S.target ? 'Tap the green hex again to go.' : 'Tap the green hex.' : 'Tap Baker’s scouts.' } : { t: shotLine('The others are dug in.') };
    if (T === 2) return b && b.alive && !b.moved && b.r < -5 ? { at: [b.r, b.c], t: S.sel === b ? 'Bring Baker back behind your tanks.' : 'Bring Baker’s scouts back.' } : { t: shotLine('Get ready. The fog lifts next turn.') };
    if (T < 6) return (G.barrages || []).some((q) => q.by === 'SU') && !n ? { t: 'Move out of the red area.' } : { at: spotFor('Tank crossing'), t: shotLine('Stop them in front of the crossing.') };
    if (!oursIs('Bockheber woods')) return { at: spotFor('Bockheber woods'), t: 'Take Bockheber woods back with infantry.' };
    if (T < 10 && !R.alive('US').some((u) => u.ty.inf && G.objectives.find((o) => o.name === 'Bockheber woods').hexes.some((h) => h.r === u.r && h.c === u.c))) return { at: spotFor('Bockheber woods'), t: shotLine('Send infantry back to Bockheber woods.') };
    if (!oursIs('Tank crossing')) return { at: spotFor('Tank crossing'), t: shotLine('Hold Bockheber woods.') };
    return { t: shotLine(T < 10 ? 'Hold on. The Dutch are on their way.' : 'Hold with the Dutch until the end.') };
  },
  2: () => { const t = inTask('ford'), u = S.sel && S.sel.side === 'US' ? S.sel : null;
    const at = knownOf('at', [6, -3]); if (t && at && G.turn < 3) return { at: [at.r, at.c], t: goLine('Fire at the missiles.') }; if (t && !(u && shotAt(u))) return { at: spotFor('West wood'), t: `Bonus: reach the west wood by turn ${t.by} for ${t.get}.` };
    if (!oursIs('Village')) return { at: spotFor('Village'), t: goLine('Get infantry into the village.') };
    if (!oursIs('Bridge')) return { at: spotFor('Bridge'), t: goLine('Get infantry onto the bridge.') };
    return { at: spotFor('Bridge'), t: shotLine('Hold the bridge and the village.') }; },
  30: () => {
    const T = G.turn, f = G.flags, line = (name, words) => ({ at: spotFor(name), t: shotLine(words) });
    if (!f.safe && !f.down) return line('Bridge', T < 3 ? 'Bring infantry down to the river.' : `Put infantry on the bridge before turn ${f.pushed ? 5 : 6}.`);
    if (f.down && ownerOf('Sparnberg ford') !== 'US') return line('Sparnberg ford', 'Take the ford at Sparnberg.');
    if (f.safe && ownerOf('Bridge') !== 'US') return line('Bridge', 'Take back the bridge.');
    const o = G.objectives.find((x) => x.owner !== 'US'); return o ? line(o.name, `Take ${o.name === 'Road to Hof' ? 'the road to Hof' : o.name}.`) : { t: shotLine('Everything is yours. Hold it.') };
  },
  7: () => (G.turn === 1 ? { t: 'The others are dug in. Tap End turn.' } : ownerOf('Bridge') !== 'US' || !G.fired.has('ford') ? holdLine('Bridge', 'the bridge') : holdLine('West ford', 'the west ford')),
  8: () => {
    if (G.turn === 1) return { t: 'Let the convoy come. Tap End turn.' }; const t = G.tasks.find((x) => x.id === 'tower' && x.state === 'open'), in1 = t && R.alive('US').some((u) => !u.ty.air && t.hexes.some((h) => h.r === u.r && h.c === u.c));
    if (t && !in1) return { at: spotFor('Tower'), t: S.sel && shotAt(S.sel) ? shotLine('') : `Move a platoon to the tower by turn ${t.by - 1}. Anna is there.` };
    const e = [...seenUS].find((u) => u.name === 'Listening truck'); if (e) return { at: [e.r, e.c], t: S.sel && shotAt(S.sel) ? shotLine('') : 'Destroy the listening truck.' };
    return { t: shotLine(in1 ? 'Stay at the tower.' : 'Hit the trucks.') };
  },
  17: () => {
    const f = G.fired, u = S.sel && S.sel.side === 'US' ? S.sel : null, stop = outStop(u), left = R.alive('US').filter((x) => !x.ty.air && !x.moved && !x.done && !(x.pin > G.turn)).length;
    if (stop) return { out: 1, at: [stop.r, stop.c], t: S.target ? 'Tap it again to go.' : 'Tap the green hex.' };
    const why = f.has('down') ? 'The bridge is gone. Use a ford.' : f.has('warn') ? `Cross the bridge by turn 6.` : 'Drive south.';
    return { t: left ? `${why} ${left} can still move: tap Next.` : `${why} Tap End turn.` };
  },
  29: () => {
    const T = G.turn, t = G.tasks.find((x) => x.id === 'school' && x.state === 'open'), u = S.sel && S.sel.side === 'US' ? S.sel : null, in1 = t && R.alive('US').some((x) => !x.ty.air && t.hexes.some((h) => h.r === x.r && h.c === x.c));
    if (t && !in1) return { at: [t.hexes[1].r, t.hexes[1].c], t: u && shotAt(u) ? shotLine('') : `Move a platoon into Yusuf’s village by turn ${t.by}.` };
    const p = T < 8 && [...seenUS].find((x) => x.alive && x.type === 'VDV' && R.alive('US').some((o) => !o.ty.air && HX.hexDistance(o, x) <= 4 && R.T(x.r, x.c).y > R.T(o.r, o.c).y)); if (p) return { at: [p.r, p.c], t: shotLine('Shoot the paratroopers above you.') };
    const l = [...seenUS].filter((x) => x.ty.fuel), e = l.reduce((a, x) => (!a || x.r > a.r ? x : a), null); if (e) return { at: [e.r, e.c], t: shotLine('Burn the fuel trucks.') };
    return { t: shotLine(T === 1 ? 'Stay high and let them come.' : G.flags.cliff ? 'Hunt the fuel trucks.' : 'Wait for the fuel trucks.') };
  },
  18: () => {
    const T = G.turn, f = G.fired, st = G.objectives.find((o) => o.name === G.people.name), hall = G.objectives.find((o) => o.name === 'Town hall'), at = (o) => [o.hexes[0].r, o.hexes[0].c];
    if (T === 1) return { t: 'The others are dug in. Tap End turn.' };
    if (!f.has('orders')) return hall && hall.owner !== 'US' ? { at: at(hall), t: 'Take back the town hall.' } : { at: hall && at(hall), t: shotLine('Hold the town hall.') };
    if (!st) return null; const foe = [...seenUS].some((u) => st.hexes.some((h) => h.r === u.r && h.c === u.c)), ours = st.owner === 'US' && !foe, left = G.maxTurn - T + 1;
    if (G.flags.train) return { at: at(st), t: !ours ? 'Clear the station this turn, or the train leaves.' : left < 2 ? shotLine('Hold the station one more turn.') : shotLine(`Hold the station ${left} more turns.`) };
    if (T >= 10) return { at: at(st), t: 'Clear the station. The train waits until turn 11.' };
    if (!ours) return { at: at(st), t: 'Clear the station. The train comes on turn 10.' };
    return { at: at(st), t: T >= 8 ? 'Guard the station. Infantry is swimming over.' : `Move back to the station. The train comes in ${10 - T} turns.` };
  },
};
function nowStep() {      // -> { t: what to do, at: where }
  if (!G || !G.mission || !NOW[G.mission.id] || !G.flags || S.phase !== 'player') return null; const T = G.turn, b = heroOf(), w = b && heroWay();
  const hit = (G.barrages || []).filter((q) => q.by === 'SU').flatMap((q) => q.hexes), red = R.alive('US').find((u) => !u.moved && !u.done && !(u.pin > T) && !u.ty.air && hit.some((h) => h.r === u.r && h.c === u.c));
  if (b && !b.moved && !b.done && w && w.stop && !(b.pin > T) && !(G.mission.id === 18 && T > 7)) {
    const at = [b.r, b.c], who = (b.name || `the ${b.ty.short || b.ty.name}`).replace(/^The/, 'the');
    return { hero: 1, at, t: S.sel !== b ? G.mission.id === 18 && G.blown.includes('-7,0') ? 'Drive Boone south to the next bridge. Tap him.' : `Tap ${who}.` : S.target ? 'Tap it again to go.' : 'Tap the green hex.' };
  }
  if (red) return { t: 'Shells will hit the red area. Move out.', at: [red.r, red.c] };
  const tower = G.tasks.some((t) => t.id === 'tower' && t.state === 'open' && !R.alive('US').some((u) => !u.ty.air && t.hexes.some((h) => h.r === u.r && h.c === u.c)));      // Anna comes before the planes
  const jet = T > 1 && !S.sel && !tower && G.strikes.US.length && G.struck.US !== T && [...seenUS].find((e) => strikeKinds().some((k) => R.strikeOdds('US', e, k))); if (jet && !tutLeave()) return { t: jet.ty.ship ? 'Missile boat ready. Tap Missile boat, then a ship.' : `Air strike ready. Tap ${gAir.textContent.replace(/ ×.*/, '')}, then an enemy.`, at: [jet.r, jet.c] };
  return NOW[G.mission.id]();
}
let nowSeen = '';
function nowHud() {      // called at the end of hud()
  gTutSkip.style.display = 'none'; if (tutOn()) { tutBox(); return; } const n = AUTO || S.asking || S.busy || S.air ? null : nowStep(); gNow.style.display = n ? 'block' : 'none'; document.body.classList.toggle('nowOn', !!n); if (!n) return;
  const k = n.hero ? [G.mission.id, G.turn, G.blown.length, S.sel === heroOf(), heroOf().r, heroOf().c].join() : ''; if (k && k !== nowSeen) lookHero(0.9, 0); const k2 = n.out ? [S.sel.id, G.turn].join('.') : ''; if (k2 && k2 !== nowSeen) lookOut(0.9); nowSeen = k || k2;      // his next step is always in view
  gNow.innerHTML = `<small>Now</small> ${n.t}${n.at && (n.hero || n.out || !S.sel || shotAt(S.sel)) ? ' <u>Show me</u>' : ''}`; gNow.style.top = Math.round(Math.max(gObj.getBoundingClientRect().bottom, gAir.getBoundingClientRect().bottom, gQuay.getBoundingClientRect().bottom) + 5) + 'px';
  const pb = document.getElementById('gPause').getBoundingClientRect(); gNow.style.left = pb.height && parseFloat(gNow.style.top) < pb.bottom ? pb.right + 6 + 'px' : '';      // beside the pause button, not on it
}
/* the platoon the story is about carries its name on the map until it is safe */
function followTags() { for (const t of spotTags) if (t.kind === 'who') { const u = t.id, v = vis.get(u.id); if (!u.alive || R.isHome(u) || !v) { dropTags((q) => q === t); return; } t.p.set(v.x, standY(v.x, v.z) + 1, v.z + 2.4); } }

/* ---- afterwards: what the papers say, and what your choices did ---- */
const unitOf = (name) => G.units.find((u) => u.name === name);
const NEWS = {
  31: (s) => { const r = unitOf('Rennie'), h = G.chose.heath === 0 ? 'The heath at Wulfsberg is black from end to end.' : '', who = !r ? '' : r.left ? 'Major Rennie walked out, and came back with new tanks.' : r.alive ? 'Major Rennie is still in the same tank.' : 'Major Rennie did not come back.';
    return [s.grade > 0 && !s.draw ? 'The heath holds. The Dutch are here' : s.draw ? 'Bitter fighting on Lüneburg Heath' : 'Soviet tanks break through on the heath', `${who} ${h}`]; },
  2: (s) => { const k = unitOf('Katrin'), safe = k && k.alive && R.isHome(k), br = oursIs('Bridge') ? 'The ambulances from Hof can use the road again.' : 'The road north of Hof stays closed.';
    return [safe ? `Nurse brings ${k.hp * 6} patients out of the fighting` : oursIs('Bridge') ? 'Saale crossing is ours again' : 'Attack on the Saale crossing fails', `${safe ? 'Katrin Wendt spent the night with them in a cellar.' : k && !k.alive ? 'Katrin Wendt was hurt when her ambulances were hit. Her patients are dead.' : 'Katrin Wendt and her patients are still in the village.'} ${br}`]; },
  30: (s) => { const b = G.flags.down ? 'The bridge at Rudolphstein lies in the river.' : ownerOf('Bridge') === 'US' ? 'Soviet tanks hold the bridge at Rudolphstein.' : 'The Americans still hold the bridge at Rudolphstein.', p = G.flags.waited ? 'A Soviet officer let three buses of refugees cross before he attacked.' : G.flags.pushed ? 'Soviet tanks pushed three buses of refugees off the road. The world has seen the pictures.' : '';
    return [s.grade > 1 && !s.draw ? 'Soviet tanks across the Saale' : s.grade > 0 ? 'Fighting at the Saale' : 'Soviet attack stopped at the Saale', `${b} ${p}`]; },
  7: (s) => { const b = unitOf('The buses'), n = b && b.escaped ? b.hp * 40 + (G.flags.walkers ? 40 : 0) : 0, br = ownerOf('Bridge') === 'US' ? 'The bridge at Rudolphstein held.' : 'Soviet tanks took the bridge at Rudolphstein.';
    return n ? [`${n} refugees reach Bavaria`, `Marta Vogel brought the last buses over the Saale under fire. ${br}`] : ['The last buses never came', `Marta Vogel and 120 refugees did not reach Bavaria. ${br}`]; },
  8: (s) => { const t = unitOf('Listening truck'), got = t && !t.alive, a = G.fired.has('saved') ? 'The controller Anna Reiter guided the guns to the end and is safe.' : G.fired.has('taken') ? 'The controller Anna Reiter was captured in the burning tower.' : G.flags.annaout ? 'The controller Anna Reiter got out in time.' : '';
    return [s.grade > 0 && !s.draw ? 'Soviet convoy smashed at Hof airfield' : 'Convoy breaks through at Hof airfield', `${got ? 'Their listening truck is a wreck beside the road.' : 'Their listening truck got through.'} ${a}`]; },
  17: (s) => { const a = unitOf('The ambulances'), r = unitOf('Ruiz'); return [s.grade > 0 ? `${s.out} platoons get back over the Saale` : 'Trapped north of the Saale', `${a && a.escaped ? `Medic Hale brought ${a.hp * 8} wounded out.` : 'The ambulances with the wounded did not get out.'} ${G.flags.ruiz ? r.escaped ? 'Sergeant Ruiz held the bridge, then came home.' : 'Sergeant Ruiz held the bridge and did not come back.' : ''}`]; },
  18: (s) => { const Q = G.people, c = G.chose.train, away = 'The town hall burned down in the fighting.';
  return Q.out >= Q.all ? ['All 400 are out of Hof', `Two trains left the main station under fire. The nurse Katrin Wendt was the last to board. ${away}`]
    : G.flags.half ? ['Half a train leaves Hof', `Soviet troops reached the platform while people were still boarding. ${Q.out} got away. ${away}`]
    : c === 0 && Q.out ? ['Hospital train leaves Hof', `All sixty patients are safe. 260 people who gave up their places are still in the city. ${away}`]
    : c === 1 && Q.out ? ['330 leave Hof on the last train', `Sixty patients stayed behind. The nurse Katrin Wendt refused to leave them. ${away}`]
    : c === 2 && Q.out ? ['The second train never came', `330 people got out of Hof. Sixty patients and their nurse, Katrin Wendt, waited for a train that turned back. ${away}`]
    : ['No train leaves Hof', `Four hundred people waited at the main station. Nobody came for them. ${away}`]; },
  29: () => { const F = R.fuel(), n = F.burned, v = G.flags.saved ? 'Sixty villagers got out over the ridge.' : G.chose.village === undefined ? '' : 'A village beside the road was burned down.';
    return n >= 6 ? ['The Salang road burns', `The Soviet divisions in Kabul have no fuel. They will not reach the war in Europe. ${v}`] : n >= 4 ? ['Attack on the Salang road', `${n} of 8 fuel columns were lost on the road to Kabul. Fewer Soviet troops can leave for Europe. ${v}`] : ['Fuel convoy gets through', `${n ? `Only ${n} of 8 fuel columns were lost. ` : ''}Kabul has fuel again. The first Soviet division leaves for Europe. ${v}`]; } };
const DID = {
  31: () => { const c = G.chose, r = unitOf('Rennie'), b = unitOf('Baker'); return [c.shapes === 0 ? 'You fired at Major Rennie in the fog. One crew died.' : c.shapes === 1 ? 'You held your fire, and Rennie came home whole.' : c.shapes === 2 ? 'You showed a green flare, and their guns saw it too.' : '', c.heath === 0 ? 'You burned the heath.' : c.heath === 1 ? 'You left the heath standing.' : '', G.flags.wulf ? 'You held Wulfsberg until the orders changed.' : 'You lost Wulfsberg early.', c.stuck === 0 ? 'You left Rennie’s tanks behind and saved the crews.' : c.stuck === 1 ? `Rennie stayed with his tanks${r && r.alive ? '.' : ' and was lost.'}` : '', b ? b.alive ? 'Corporal Baker is alive.' : 'Corporal Baker was killed.' : ''].filter(Boolean); },
  2: () => { const k = unitOf('Katrin'); return [G.chose.cellar === 1 ? 'You shelled the village. Six patients died in the cellar.' : G.chose.cellar === 0 ? 'You held your fire for the people in the cellar.' : '', !k ? 'You never reached Katrin.' : k.alive && R.isHome(k) ? 'You brought Katrin’s ambulances out.' : k.alive ? 'Katrin was still in danger at the end.' : 'You lost Katrin’s ambulances.', oursIs('Bridge') ? 'You held the bridge.' : 'You did not hold the bridge.'].filter(Boolean); },
  30: () => { const c = G.chose, a = unitOf('Akhmetov'); return [c.bus === 0 ? 'You let the refugees over the bridge first.' : c.bus === 1 ? 'You pushed the refugee buses aside.' : '', G.flags.safe ? 'You took the bridge before they could blow it up.' : G.flags.down ? 'They blew up the bridge.' : '', c.second === 0 ? 'The second wave took the autobahn.' : c.second === 1 ? 'The second wave went to the Sparnberg ford.' : '', !a ? '' : a.alive ? 'Lieutenant Akhmetov is alive.' : 'Lieutenant Akhmetov was killed.'].filter(Boolean); },
  7: () => { const c = G.chose, b = unitOf('The buses'); return [!b ? '' : b.escaped ? `${b.hp} of 3 buses got over the bridge.` : 'The buses were lost.', c.walk === 0 ? 'You waited for the forty on foot.' : c.walk === 1 ? 'You left forty people on the road.' : '', c.leo === 0 ? 'You sent the Leopards to the bridge.' : c.leo === 1 ? 'You sent the Leopards to Rudolphstein.' : '', G.fired.has('ford') ? ownerOf('West ford') === 'US' ? 'You held the west ford.' : 'You lost the west ford.' : ''].filter(Boolean); },
  8: () => { const t = unitOf('Listening truck'); return [G.flags.annaout ? 'You sent Anna away before they came.' : G.chose.anna === 1 ? 'You asked Anna to stay.' : '', G.fired.has('saved') ? 'You reached the tower in time.' : G.fired.has('taken') ? 'Nobody reached the tower in time.' : '', !t ? '' : t.alive ? 'The listening truck got through.' : 'You destroyed the listening truck.'].filter(Boolean); },
  17: () => { const a = unitOf('The ambulances'), f = G.fired; return [a ? a.escaped ? `${a.hp} of 3 ambulances got out.` : 'The ambulances were lost.' : '', G.chose.ruiz === 0 ? 'Ruiz stayed to cover you.' : G.chose.ruiz === 1 ? 'You told Ruiz to drive.' : '', f.has('down') ? 'The autobahn bridge fell on turn 7.' : ''].filter(Boolean); },
  18: () => { const f = G.fired, c = G.chose, boone = G.units.find((u) => u.name === 'Boone'), kept = G.tasks.some((t) => t.id.startsWith('kept') && t.state === 'done');
  return [G.blown.includes('-7,0') ? 'You blew St. Michael’s bridge.' : G.flags.lost ? 'They took St. Michael’s bridge before you blew it.' : 'You left St. Michael’s bridge standing.',
    !boone ? '' : f.has('map') || f.has('maplate') ? `Boone brought the officer’s map home${boone.alive ? '' : ', and fell later'}.` : !boone.alive ? 'Boone’s scouts did not come back.' : 'Boone is alive, but his map came too late.',
    c.map === 0 ? 'Your guns burned the rocket launchers.' : G.flags.road ? 'Your guns broke up the second wave.' : '', kept ? 'You held the town hall until the orders changed.' : 'You lost the town hall early.'].filter(Boolean); },
  29: () => { const y = unitOf('Yusuf'); return [G.flags.cliff ? G.flags.half ? 'You brought the cliff down early. Half of the fuel never came.' : 'You waited, then shut all of the fuel in.' : 'The cliff never came down.', G.flags.saved ? 'You got sixty people out of Yusuf’s village.' : G.chose.village === 0 ? 'You came too late for Yusuf’s village.' : G.chose.village === 1 ? 'You put the fuel first.' : '', !y ? '' : y.left ? 'Yusuf went to his village alone.' : y.alive ? 'Yusuf is alive.' : 'Yusuf was killed.'].filter(Boolean); } };
function newsHtml(s) { const n = NEWS[G.mission.id]; if (!n || !G.flags) return ''; const [h, t] = n(s); return `<div class="news"><small>The next morning</small><b>${h}</b>${t}</div><ul class="did">${DID[G.mission.id]().map((x) => `<li>${x}</li>`).join('')}</ul>`; }
