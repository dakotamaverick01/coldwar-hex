/* ============================================================
   THE PAPER MAP: pinch out past the widest battle view and the land turns into the briefing sheet, with the platoons on it. Pinch in and you are back.
   Trial (stage 3 of the work plan), put into a test copy by tools/paper/paper_map.py. Not in the live game.
   The sheets of tools/briefing/topo.py use the same units as the battle (1 unit = 12.5 m, 0,0 in the middle), so sheet, platoons, pencil and taps line up by themselves.
   PM.p = 0 battle, 1 map, from the camera distance alone: 240 is the widest battle view, 320 is all map. At 1 the battle is not drawn at all.
   Pencil: what drove and fired is always noted down, so the last enemy turn can be read on the map even if it was played in the battle view.
   ============================================================ */
PM.ok = () => !!G && !naval() && !G.tut && S.phase !== 'place' && S.phase !== 'menu';
PM.sheet = `./assets/briefing/sheets/${MAPJ.sheetName || MAP_OF[params.get('m')] || 'saale'}`;
const PB = '#14409a', PR = '#b0190f', PK = '#23201c';
{
const scn = new THREE.Scene(), tl = new THREE.TextureLoader(), uPx = { value: 1 }, uA = { value: 0 }, uRes = { value: new THREE.Vector2() }, uC = { value: new THREE.Vector2() };
const tex = (u, rep) => { const t = tl.load(u, () => { renderer.initTexture(t); PM.ready = (PM.ready || 0) + 1; }); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const NOISE = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;
/* the land soaks through: the sheet comes up in patches from the middle of the picture outward */
const COME = `uniform float uA; uniform vec2 uRes; uniform vec2 uC; varying vec3 vW;
float come(){ vec2 q = (gl_FragCoord.xy / uRes - 0.5) * vec2(0.8, 1.0); float n = n1(vW.xz * 0.045) * 0.55 + n1(vW.xz * 0.16) * 0.3 + n1(vW.xz * 0.6) * 0.15; float e = 0.55 * n + 0.75 * length(q); return smoothstep(e - 0.07, e + 0.07, uA * 1.3 - 0.1); }
vec3 lamp(vec3 c){ vec2 q = gl_FragCoord.xy / uRes - vec2(0.5, 0.56); return c * (1.03 - 0.62 * dot(q, q)) * mix(vec3(1.0), vec3(1.0, 0.975, 0.93), 0.8); }`;
const VERT = `varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, ...o });
// the table under the sheet
{ const g = new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, mat({ uniforms: { uA, uRes, uC, t: { value: tex('./assets/briefing/table.webp', true) } }, vertexShader: VERT,
  fragmentShader: `uniform sampler2D t; ${NOISE} ${COME} void main(){ vec3 c = pow(texture2D(t, vW.xz / 430.0).rgb, vec3(0.72)) * 1.35; vec2 d = max(abs(vW.xz - vec2(5.0, 7.0)) - vec2(208.0, 228.0), 0.0); c *= 1.0 - 0.6 * exp(-length(d) / 9.0); gl_FragColor = vec4(lamp(c), come()); }` })); m.renderOrder = 0; m.frustumCulled = false; scn.add(m); }
// the sheet, lying on the same hills as the battle while it comes up
{ const NX = 105, NZ = 115, g = new THREE.PlaneGeometry(420, 460, NX, NZ).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, Math.max(0, standY(P.getX(i), P.getZ(i))));
  const m = new THREE.Mesh(g, mat({ uniforms: { uA, uRes, uC, t: { value: tex(PM.sheet + '.webp') } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D t; varying vec2 vUv; ${NOISE} ${COME} void main(){ vec3 c = texture2D(t, vUv).rgb; c *= 0.975 + 0.05 * n1(vW.xz * 3.1) * n1(vW.xz * vec2(0.7, 5.0)) + 0.02; gl_FragColor = vec4(lamp(c), come()); }` })); m.renderOrder = 1; m.frustumCulled = false; scn.add(m); }
// the lit hexes, as flat tints: white shows on grass but not on paper, so it becomes blue pencil
const hl = new THREE.Mesh(hlMesh.geometry, mat({ uniforms: { uA }, side: THREE.DoubleSide, vertexShader: 'attribute vec4 color; varying vec4 vC; void main(){ vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uA; varying vec4 vC; void main(){ float lo = min(vC.r, min(vC.g, vC.b)); vec3 c = lo > 0.55 ? vec3(0.08, 0.25, 0.6) : vC.rgb * 0.85; gl_FragColor = vec4(c, vC.a * (lo > 0.55 ? 0.55 : 0.7) * uA); }' })); hl.renderOrder = 2; hl.frustumCulled = false; scn.add(hl);

/* ---- the grease pencil: ribbons whose width is given in points of the screen, so a line is as thick from far as from near ---- */
const marks = new THREE.Group(), log = new THREE.Group(); scn.add(marks, log);
/* parts = [{ p: [[x, z]...] in the land, or at: [x, z] with o: [[dx, dy]...] in screen points }] drawn one after the other; w = width in points */
function pencil(parts, color, w, o = {}) {
  const A = [], O = [], L = [], I = [], W = [], idx = []; let len = 0, n = 0;
  for (const s of parts) { const q = s.o || s.p, N = q.length, k = s.w || w;
    for (let i = 0; i < N; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, x = s.o ? s.at[0] : q[i][0], z = s.o ? s.at[1] : q[i][1], y = Math.max(0, standY(x, z)); if (i) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) * (s.o ? 0.6 : 1);
      const pr = k * 0.95 * (0.9 + 0.2 * Math.sin(len * 0.35 + n)) * (i === 0 || i === N - 1 ? 0.7 : 1);
      for (const d of [1, -1]) { A.push(x, y, z); O.push((s.o ? q[i][0] : 0) + nx * d * pr, (s.o ? q[i][1] : 0) + nz * d * pr); L.push(len); I.push(d); W.push(k); } if (i) { const b0 = n * 2; idx.push(b0 - 2, b0 - 1, b0, b0, b0 - 1, b0 + 1); } n++; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('off', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('len', new THREE.Float32BufferAttribute(L, 1)); g.setAttribute('side', new THREE.Float32BufferAttribute(I, 1)); g.setIndex(idx);
  const c = new THREE.Color(); c.set(color); c.convertLinearToSRGB();
  const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, uniforms: { uPx, uA, c: { value: c }, to: { value: o.now ? 1e9 : 0 }, a: { value: o.a || 0.95 }, dash: { value: o.dash || 0 } },
    vertexShader: 'attribute vec2 off; attribute float len, side; uniform float uPx; varying float vL, vS; varying vec2 vP; void main(){ vec3 p = position + vec3(off.x, 0.0, off.y) * uPx; vL = len; vS = side; vP = p.xz / uPx; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform vec3 c; uniform float uA, to, a, dash; varying float vL, vS; varying vec2 vP; ${NOISE} void main(){ if (vL > to) discard; if (dash > 0.0 && mod(vL, dash) > dash * 0.58) discard; float g = n1(vP * 1.15), e = abs(vS) + (n1(vP * 0.7 + 9.0) - 0.5) * 0.28; float k = (1.0 - smoothstep(0.38, 0.56, e)) * (0.66 + 0.34 * smoothstep(0.18, 0.5, g)), rim = (1.0 - smoothstep(0.7, 1.0, e)) * 0.7; gl_FragColor = vec4(mix(vec3(0.955, 0.925, 0.85), c, k), max(k, rim) * a * uA); }` }));
  m.renderOrder = 3; m.frustumCulled = false; m.userData = { len, t: 0, dur: o.dur || 0.5, a: o.a || 0.95 }; return m;
}
const head = (x, z, a, s = 11) => [{ at: [x, z], o: [[Math.cos(a + 2.5) * s, Math.sin(a + 2.5) * s], [0, 0]] }, { at: [x, z], o: [[0, 0], [Math.cos(a - 2.5) * s, Math.sin(a - 2.5) * s]] }];
const X = (x, z, s) => [{ at: [x, z], o: [[-s, -s], [s, s * 0.9]] }, { at: [x, z], o: [[s, -s * 1.1], [-s * 0.9, s]] }];
const colorOf = (side) => ((side === 'US') !== RED() ? PB : PR);
const drop = (g, m) => { g.remove(m); m.geometry.dispose(); m.material.dispose(); };
const curve = (pts) => (pts.length < 3 ? [0, 0.25, 0.5, 0.75, 1].map((t) => [mix(pts[0][0], pts[pts.length - 1][0], t), mix(pts[0][1], pts[pts.length - 1][1], t)]) : GREASE.smooth(pts, 8));
/* a staff officer draws the way, not every bend of it */
const plain = (p, tol) => { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let k = 0, m = 0; for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } } return m > tol ? [...plain(p.slice(0, k + 1), tol).slice(0, -1), ...plain(p.slice(k), tol)] : [a, b]; };
PM.wipe = (side) => { for (const m of [...log.children]) if (!side || m.userData.by === side) drop(log, m); };
PM.undo = (u) => { const L = log.children.filter((m) => m.userData.u === u); if (L.length) drop(log, L[L.length - 1]); };
/* a platoon drives: an arrow that grows with it */
PM.move = (u, path, last) => {
  if (!PM.ok() || path.length < 2) return; const from = log.children.filter((m) => m.userData.u === u).pop(), a = spotOf(path[0].r, path[0].c);
  let pts = path.map((h) => spotOf(h.r, h.c)).map((p) => [p.x, p.z]); if (from && Math.hypot(from.userData.end[0] - a.x, from.userData.end[1] - a.z) < 1) { pts = from.userData.pts.concat(pts.slice(1)); }
  const q = curve(plain(pts, 7)), e = q[q.length - 1], b = q[q.length - 3], m = pencil([{ p: q }, ...head(e[0], e[1], Math.atan2(e[1] - b[1], e[0] - b[0]))], colorOf(u.side), 4.2);
  const was = from && pts.length > path.length ? from.userData.shaft : 0; if (was) drop(log, from);
  let shaft = 0; for (let i = 1; i < q.length; i++) shaft += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); Object.assign(m.userData, { u, v: V(u), by: u.side, end: e, pts, shaft, was, drive: true, wait: 0 }); m.material.uniforms.to.value = was; log.add(m);
};
/* a platoon fires: a thin dashed line and a burst; a cross where a platoon died */
PM.shot = (a, b, res) => {
  if (!PM.ok()) return; const known = a.u.side === 'US' || a.group.visible, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, parts = known ? [{ p: [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [a.x + ux * d * t, a.z + uz * d * t]) }] : [];
  if (known) { const m = pencil(parts, colorOf(a.u.side), 2.4, { dash: 7, dur: 0.35 }); Object.assign(m.userData, { by: a.u.side, fade: 0.3, hold: 1.2 }); log.add(m); }
  const s = res && res.dmg ? 13 : 8, star = Array.from({ length: 7 }, (_, i) => { const t = i * 0.9 + 0.3; return { at: [b.x, b.z], o: [[Math.cos(t) * s * 0.9, Math.sin(t) * s * 0.9], [Math.cos(t) * s * 1.9, Math.sin(t) * s * 1.9]] }; }), m = pencil(star, '#c4480c', 3, { dur: 0.25 }); Object.assign(m.userData, { by: a.u.side, wait: known ? 0.35 : 0, fade: 0, hold: 1.5 }); log.add(m);
};
/* a broad arrow for what the radio gave away: only a place that the intercept names */
PM.heard = (e) => {
  if (!PM.ok() || !e.heard || !(e.r || e.c) || !/retake|shifting/.test(e.heard)) return; const p = spotOf(e.r, e.c), F = [...seenUS].filter((u) => u.alive).map((u) => [V(u).x, V(u).z]).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z)).slice(0, 4); if (!F.length) return;
  const x = F.reduce((s, q) => s + q[0], 0) / F.length, z = F.reduce((s, q) => s + q[1], 0) / F.length; if (Math.hypot(x - p.x, z - p.z) < 25) return; const q = curve([[x, z], [(x + p.x) / 2 + (p.z - z) * 0.12, (z + p.z) / 2 - (p.x - x) * 0.12], [p.x, p.z]]), b = q[q.length - 3], m = pencil([{ p: q }, ...head(p.x, p.z, Math.atan2(p.z - b[1], p.x - b[0]), 22)], PR, 8, { dash: 15, dur: 1.2, a: 0.6 }); Object.assign(m.userData, { by: 'SU', big: true }); log.add(m);
};
/* rings round the objectives, crosses for the platoons that are gone: drawn again only when something changed */
let markKey = ''; { const f = new FontFace('Covered By Your Grace', 'url(./assets/fonts/CoveredByYourGrace.woff2)'); f.load().then(() => { document.fonts.add(f); markKey = ''; }).catch(() => 0); }
function label(text, color) { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '64px "Covered By Your Grace","Bradley Hand",cursive'; g.font = F; const w = Math.ceil(g.measureText(text).width) + 20; c.width = w; c.height = 84; g.font = F; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(244,239,224,.85)'; g.lineWidth = 12; g.strokeText(text, 10, 44); g.fillStyle = color; g.fillText(text, 10, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = 4; s.userData = { w, h: 84 }; return s; }
function redraw() {
  const dead = G.units.filter((u) => !u.alive && !u.escaped && !u.late && (u.side === 'US' || everSeen.has(u.id)) && !V(u)?.held), key = G.objectives.map((o) => o.owner).join() + '|' + dead.map((u) => u.id).join(); if (key === markKey) return; markKey = key;
  for (const m of [...marks.children]) { marks.remove(m); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } else { m.geometry.dispose(); m.material.dispose(); } }
  for (const o of G.objectives) { const H = o.hexes.map((h) => HX.hexCenter(h.r, h.c)), x = H.reduce((s, h) => s + h.x, 0) / H.length, z = H.reduce((s, h) => s + h.z, 0) / H.length, rx = Math.max(...H.map((h) => Math.abs(h.x - x))) + 9, rz = Math.max(...H.map((h) => Math.abs(h.z - z))) + 8, col = colorOf(o.owner);
    marks.add(pencil([{ p: Array.from({ length: 60 }, (_, i) => { const a = -2.1 + i / 59 * 6.9, g = 1 + i * 0.0015; return [x + Math.cos(a) * rx * g, z + Math.sin(a) * rz * g]; }) }], col, 4.6, { now: 1 }));
    if (TOWNS.some((t) => t.name === o.name)) continue;      // the sheet already prints that name
    const s = label(o.name, col); s.position.set(x, Math.max(0, standY(x, z + rz)), z + rz); s.center.set(0.5, 1.05); marks.add(s); }
  for (const u of dead) { const v = V(u); if (v) marks.add(pencil(X(v.x, v.z, 8), colorOf(u.side), 3.6, { now: 1 })); }
}
/* ---- platoon signs: the same counters as in the battle ---- */
const signs = new Map();
function syncSigns() {
  for (const v of vis.values()) { let s = signs.get(v); const on = !!v.rect && v.sp.material.visible; if (!s) { if (!on) continue; s = new THREE.Sprite(v.sp.material); s.frustumCulled = false; signs.set(v, s); scn.add(s); } s.visible = on; if (!on) continue; s.center.copy(v.sp.center); s.scale.copy(v.sp.scale); s.position.copy(v.group.position); s.position.y += v.sp.position.y; s.renderOrder = v.sp.renderOrder; }
  for (const [v, s] of signs) if (!vis.has(v.u.id) || vis.get(v.u.id) !== v) { scn.remove(s); signs.delete(v); }
}
/* ---- every frame, after the camera has moved ---- */
let quietT = 0, last = 0, selWas = null;
const unitsPerPx = () => 2 * cam.dist * cur.distMul * Math.tan(cur.fov * Math.PI / 360) / innerHeight;
PM.max = () => (PM.ok() ? Math.max(360, (innerWidth < innerHeight ? 344 / (innerWidth / innerHeight) : 470) / (2 * Math.tan(cur.fov * Math.PI / 360) * cur.distMul)) : DMAX);
PM.small = () => mix(1, mix(0.86, 0.66, smooth(330, 760, cam.dist)), PM.a);      // signs a little smaller on the map
PM.hold = () => PM.ok() && !FXS.cine && PM.p >= 1;      // the map is open: nothing but a film may take you down
PM.step = (dt) => {
  const d = cam.dist, hand = pointers.size > 0; if (hand && Math.abs(d - last) > 0.2) PM.dir = Math.sign(d - last); last = d; quietT = hand ? 0 : quietT + dt;
  if (PM.p > 0 && PM.p < 1 && !hand && !camAnim && quietT > 0.03) cam.dist = PM.dir < 0 ? Math.max(236, d - dt * 260) : Math.min(326, d + dt * 260);      // let go halfway: it finishes by itself
  PM.p = PM.ok() ? Math.max(0, Math.min(1, (cam.dist - 240) / 80)) : 0; PM.a = smooth(0.12, 1, PM.p); PM.turn90 = smooth(0, 0.9, PM.p);
  document.body.classList.toggle('pmOn', PM.a > 0.5);
  if (PM.p >= 1) { const k = unitsPerPx(), hx = Math.max(8, 200 - innerWidth / 2 * k), hz = Math.max(30, 218 - innerHeight / 2 * k); cam.tx = Math.max(-hx, Math.min(hx, cam.tx)); cam.tz = Math.max(-hz, Math.min(hz, cam.tz)); }
  const q = S.sel; if (q !== selWas) { selWas = q; if (q && PM.hold() && S.phase === 'player' && !S.busy && cam.dist > 470 && !camAnim) flyTo({ tx: V(q).x, tz: V(q).z + 12, dist: 430 }, 0.6); }      // picked from far away: come close enough to aim at a hex
};
PM.cam = (pitch) => mix(pitch, 1.52, PM.turn90);
PM.yaw = () => { const d = Math.atan2(Math.sin(Math.PI / 2 - cam.yaw), Math.cos(Math.PI / 2 - cam.yaw)); return cam.yaw + d * PM.turn90; };      // north is always up on the map
/* two fingers: what lies between them stays between them */
PM.pinch = (a, b, zoom) => {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (cam.dist > 200 && PM.ok() && lastPinch.mx !== undefined) { const g = groundAtY(mx, my, groundY), w = groundAtY(lastPinch.mx, lastPinch.my, groundY); if (g && w) { cam.tx += (g.x - cam.tx) * (1 - zoom) + w.x - g.x; cam.tz += (g.z - cam.tz) * (1 - zoom) + w.z - g.z; } }
};
/* the view that shows all of pts on the open map */
PM.fit = (pts, far) => { const b = freeBox(), x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), z0 = Math.min(...pts.map((p) => p.z)), z1 = Math.max(...pts.map((p) => p.z)), T = 2 * cur.distMul * Math.tan(cur.fov * Math.PI / 360) / innerHeight, need = Math.max((x1 - x0 + 24) / (b.r - b.l), (z1 - z0 + 24) / (b.b - b.t)) / T;
  const dist = Math.max(330, Math.min(PM.max(), far ? need : Math.max(cam.dist, need))), k = dist * T; return { tx: (x0 + x1) / 2 - ((b.l + b.r) / 2 - innerWidth / 2) * k, tz: (z0 + z1) / 2 - ((b.t + b.b) / 2 - innerHeight / 2) * k, dist, yaw: cam.yaw, pitchOff: cam.pitchOff }; };
PM.fly = (to) => (PM.hold() && !to.film && (to.dist === undefined || to.dist < 320) ? { ...to, dist: cam.dist, yaw: cam.yaw, pitchOff: cam.pitchOff, lift: 0 } : to);
/* the enemy turn on the map: no films, the map stands still and shows everyone you know about */
let cineWas = null;
PM.turnStart = () => { PM.wipe(); PM.quiet = PM.hold(); if (!PM.quiet) return; cineWas = cinema; cinema = false; };
PM.turnEnd = () => { if (PM.quiet) cinema = cineWas; PM.quiet = false; };
PM.look = () => { if (!PM.quiet) return; const L = [...R.alive('US').filter((u) => !u.offboard), ...[...seenUS].filter((u) => u.alive)].map((u) => ({ x: V(u).x, z: V(u).z })); if (L.length) flyTo(PM.fit(L, true), 0.9); };
PM.draw = (dt) => {
  if (PM.a <= 0) return; redraw(); uA.value = PM.a >= 1 ? 1 : PM.a; uPx.value = unitsPerPx() * (0.8 + 0.2 * Math.min(1, 700 / cam.dist)); renderer.getDrawingBufferSize(uRes.value); hl.geometry = hlMesh.geometry; hl.visible = PM.a > 0.6;
  for (const s of marks.children) if (s.isSprite) { const h = 27 * unitsPerPx(); s.scale.set(h * s.userData.w / s.userData.h, h, 1); s.material.opacity = PM.a; }
  syncSigns(); const ac = renderer.autoClear; renderer.autoClear = PM.a >= 1; renderer.setRenderTarget(null); renderer.render(scn, camera); renderer.autoClear = ac;
};
PM.tickLog = (dt) => {      // also while you are in the battle view, so everything is there when you look
  for (const m of [...log.children]) { const d = m.userData, U0 = m.material.uniforms; if (d.wait > 0) { d.wait -= dt * spd(); continue; }
    if (d.drive) { const P = d.v.path; if (!d.done) { const k = P && P.total ? Math.min(1, P.gone / P.total) : d.t > 0.1 ? 1 : 0; d.t += dt; U0.to.value = Math.max(U0.to.value, d.was + (d.shaft - d.was) * k); if (k >= 1) { d.done = true; } } else U0.to.value += dt * 60; continue; }
    d.t += dt * spd(); U0.to.value = d.len * Math.min(1, d.t / d.dur) + (d.t > d.dur ? 99 : 0);
    if (d.fade !== undefined && d.t > d.dur + d.hold) { const k = Math.min(1, (d.t - d.dur - d.hold) / 0.8); U0.a.value = mix(d.a, d.a * d.fade, k); if (k >= 1 && !d.fade) drop(log, m); } }
};
PM.debug = { log, marks, scn, pencil };
}
