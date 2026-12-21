/* ============================================================
   16. GAME LAYER (Stage 1): Mission 1 "Hold the Saale crossing".
   Rules live in tools/game_rules.js (inlined above as makeRules / MISSION_1 / setupMission); this file draws them:
   unit models, fog of war, hex highlights, the four commands, the enemy turn, effects and the end screen.
   Hex maths comes from tools/hex.js (inlined by the assemble script as HX.*).
   Test hooks: ?auto=1 lets the computer play your side too, ?speed=4 speeds up every animation.
   ============================================================ */
const HXK = HX.hexKey;

/* ---- terrain class per hex, worked out live from the same data the picture is drawn from ---- */
const TERR = new Map();
{
  const hexes = HX.boardHexes();
  const riverHex = new Set(), roadHex = new Set(), bridgeHex = new Set();
  const mark = (set, x, z) => { const h = HX.pointToHex(x, z); set.add(HXK(h.r, h.c)); };
  for (let x = RIV[0][0]; x <= RIV[RIV.length - 1][0]; x += 0.4) mark(riverHex, x, riverZ(x));
  for (const line of [roadA, roadB]) for (const [x, z] of line) mark(roadHex, x, z);
  for (const [x, z] of roadA) if (riverDist(x, z) < 2.4) mark(bridgeHex, x, z);
  const villageHex = new Set();
  for (const l of lots) mark(villageHex, l.x, l.z);
  const ring = [[0, 0]]; for (let k = 0; k < 6; k++) ring.push([Math.cos(k * 1.0472) * 3.6, Math.sin(k * 1.0472) * 3.6]);
  for (const h of hexes) {
    const key = HXK(h.r, h.c);
    let f = 0; for (const [dx, dz] of ring) f += forestAmount(h.x + dx, h.z + dz);
    f /= ring.length;
    const t = { r: h.r, c: h.c, x: h.x, z: h.z, y: height(h.x, h.z), forest: f, river: riverHex.has(key), bridge: bridgeHex.has(key), road: roadHex.has(key), village: villageHex.has(key) };
    t.woods = f > 0.22 && !t.village;
    t.kind = t.river && !t.bridge ? 'river' : t.bridge ? 'bridge' : t.village ? 'village' : t.road ? 'road' : t.woods ? 'woods' : 'open';
    TERR.set(key, t);
  }
}
const terrAt = (r, c) => TERR.get(HXK(r, c));

/* ---- rules + mission ---- */
const R = makeRules(HX, TERR);
setupMission(R, MISSION_1, HX);
const G = R.G;
const AUTO = params.has('auto'), SPEED = params.has('speed') ? Math.max(0.25, parseFloat(params.get('speed'))) : 1;

/* ---- code-made models (about 4x real size so they read from the tabletop camera), facing +x ---- */
const UM = {
  hull: patch(new THREE.MeshStandardMaterial({ color: 0x59603f, roughness: 0.85 })),
  hullSU: patch(new THREE.MeshStandardMaterial({ color: 0x5f6b3a, roughness: 0.85 })),
  dark: patch(new THREE.MeshStandardMaterial({ color: 0x3b4029, roughness: 0.9 })),
  track: patch(new THREE.MeshStandardMaterial({ color: 0x23251c, roughness: 1 })),
  steel: patch(new THREE.MeshStandardMaterial({ color: 0x2f3128, roughness: 0.6, metalness: 0.2 })),
  wreck: patch(new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 1 })),
};
function part(group, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; }
function buildBody(type, su) {
  const g = new THREE.Group(), H = su ? UM.hullSU : UM.hull;
  const B = (w, h, l, mat, x, y, z) => part(g, new THREE.BoxGeometry(l, h, w), mat, x, y, z);   // length along x
  const gun = (r, len, x, y, z) => { const m = part(g, new THREE.CylinderGeometry(r, r, len, 8), UM.steel, x, y, z); m.rotation.z = Math.PI / 2; return m; };
  const wheel = (x, z) => { const m = part(g, new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10), UM.track, x, 0.3, z); m.rotation.x = Math.PI / 2; };
  if (type === 'tank') {
    B(1.0, 0.34, 2.9, H, 0, 0.5, 0);
    B(0.34, 0.28, 3.1, UM.track, 0, 0.32, 0.62); B(0.34, 0.28, 3.1, UM.track, 0, 0.32, -0.62);
    if (su) { const t = part(g, new THREE.SphereGeometry(0.62, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), H, 0.1, 0.66, 0); t.scale.set(1, 0.55, 1); }   // round Soviet turret
    else B(0.96, 0.34, 1.2, H, 0.2, 0.84, 0);
    gun(0.1, 2.0, 1.7, su ? 0.86 : 0.9, 0);
    B(0.3, 0.14, 0.4, UM.dark, -0.2, su ? 1.0 : 1.08, 0.2);
  } else if (type === 'bradley') {
    B(1.0, 0.5, 2.6, H, 0, 0.62, 0);
    B(0.3, 0.3, 2.8, UM.track, 0, 0.36, 0.6); B(0.3, 0.3, 2.8, UM.track, 0, 0.36, -0.6);
    B(0.8, 0.3, 1.0, UM.dark, 0.1, 1.04, 0); gun(0.06, 1.3, 1.0, 1.08, 0);
    B(0.26, 0.2, 0.5, UM.dark, 0.1, 1.28, -0.38);
  } else if (type === 'itv') {
    B(1.0, 0.5, 2.5, H, 0, 0.62, 0);
    B(0.3, 0.3, 2.7, UM.track, 0, 0.36, 0.6); B(0.3, 0.3, 2.7, UM.track, 0, 0.36, -0.6);
    B(0.7, 0.55, 0.8, UM.dark, 0.1, 1.15, 0);
    B(0.2, 0.2, 0.9, UM.steel, 0.1, 1.6, 0.42); B(0.2, 0.2, 0.9, UM.steel, 0.1, 1.6, -0.42);
  } else if (type === 'bmp') {
    B(1.0, 0.36, 2.7, H, -0.1, 0.5, 0);
    const nose = B(1.0, 0.2, 0.9, H, 1.35, 0.48, 0); nose.rotation.z = -0.35;
    B(0.3, 0.26, 2.8, UM.track, 0, 0.3, 0.6); B(0.3, 0.26, 2.8, UM.track, 0, 0.3, -0.6);
    const t = part(g, new THREE.CylinderGeometry(0.34, 0.42, 0.26, 10), H, 0.3, 0.82, 0); gun(0.06, 1.1, 0.95, 0.86, 0);
  } else if (type === 'brdm' || type === 'brdmat') {
    B(0.95, 0.45, 2.3, H, 0, 0.62, 0);
    const nose = B(0.95, 0.25, 0.6, H, 1.25, 0.55, 0); nose.rotation.z = -0.4;
    wheel(0.75, 0.52); wheel(0.75, -0.52); wheel(-0.75, 0.52); wheel(-0.75, -0.52);
    if (type === 'brdm') { part(g, new THREE.CylinderGeometry(0.22, 0.26, 0.3, 8), H, 0.1, 1.0, 0); gun(0.04, 0.7, 0.5, 1.02, 0); }
    else for (let k = -2; k <= 2; k++) B(0.08, 0.08, 0.7, UM.steel, -0.1, 1.0, k * 0.16);
  } else if (type === 'gun') {
    B(1.05, 0.45, 2.7, H, 0, 0.55, 0);
    B(0.3, 0.26, 2.8, UM.track, 0, 0.3, 0.6); B(0.3, 0.26, 2.8, UM.track, 0, 0.3, -0.6);
    B(0.95, 0.42, 1.2, H, -0.4, 0.98, 0); gun(0.09, 1.8, 0.9, 1.0, 0);
  } else if (type === 'm577') {
    B(1.05, 0.7, 2.6, H, 0, 0.7, 0);
    B(0.3, 0.3, 2.7, UM.track, 0, 0.32, 0.62); B(0.3, 0.3, 2.7, UM.track, 0, 0.32, -0.62);
    B(1.05, 0.45, 1.6, H, -0.45, 1.28, 0); B(0.04, 0.6, 0.04, UM.steel, -1.0, 1.8, 0.4);
  } else {                                                       // m113
    B(1.05, 0.7, 2.6, H, 0, 0.7, 0);
    B(0.3, 0.3, 2.7, UM.track, 0, 0.32, 0.62); B(0.3, 0.3, 2.7, UM.track, 0, 0.32, -0.62);
    B(0.5, 0.2, 0.6, UM.dark, -0.3, 1.18, 0.0); gun(0.05, 0.6, 0.4, 1.3, 0);
  }
  return g;
}

/* ---- badges: short name, side colour, health pips and status marks ---- */
function drawBadge(cv, u) {
  const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
  const us = u.side === 'US', fill = !u.alive ? '#777' : us ? '#8fc2ff' : '#ff8f7f';
  x.fillStyle = 'rgba(15,20,24,0.9)'; x.beginPath(); x.roundRect(4, 4, 184, 104, 16); x.fill();
  x.fillStyle = fill; x.beginPath(); x.roundRect(10, 10, 172, 62, 12); x.fill();
  x.fillStyle = '#10161a'; x.font = '800 38px -apple-system, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(u.ty.short, 96, 43);
  for (let i = 0; i < R.HP; i++) { x.fillStyle = i < u.hp ? (us ? '#bfe0ff' : '#ffc0b0') : '#3a3f44'; x.fillRect(18 + i * 30, 80, 24, 18); }
  x.font = '800 22px -apple-system, system-ui, sans-serif'; x.textAlign = 'right';
  const st = (u.dug ? 'DUG ' : '') + (u.supp >= 1 ? '!' : '');
  x.fillStyle = u.supp >= 1 ? '#ffd166' : '#d8e6c8'; x.fillText(st, 180, 90);
}
const vis = new Map();                       // unit id -> what is drawn
for (const u of G.units) {
  const su = u.side === 'SU';
  const group = new THREE.Group(), body = buildBody(u.ty.body, su); group.add(body);
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 112;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.renderOrder = 20; group.add(sp); group.scale.setScalar(1.3);
  scene.add(group);
  const c = HX.hexCenter(u.r, u.c);
  vis.set(u.id, { u, group, body, sp, cv, tex, key: '', x: c.x, z: c.z, yaw: su ? Math.PI / 2 : -Math.PI / 2, path: null, wreck: false });
}
const V = (u) => vis.get(u.id);
function placeVis(v) {
  const y = height(v.x, v.z), f = 1.3;
  const hf = height(v.x + Math.cos(v.yaw) * f, v.z + Math.sin(v.yaw) * f), hb = height(v.x - Math.cos(v.yaw) * f, v.z - Math.sin(v.yaw) * f);
  const t = terrAt(v.u.r, v.u.c), swim = t && t.kind === 'river' && !v.path;
  v.group.position.set(v.x, swim ? waterY(v.x, v.z) - 0.35 : y - (v.u.dug && !v.path ? 0.35 : 0), v.z);
  v.group.rotation.order = 'YXZ'; v.group.rotation.set(0, -v.yaw, Math.atan2(hf - hb, 2 * f), 'YXZ');
}
function refreshBadge(v) {
  const u = v.u, k = [u.hp, u.dug, u.supp >= 1, u.alive].join();
  if (k !== v.key) { v.key = k; drawBadge(v.cv, u); v.tex.needsUpdate = true; }
}

/* ---- fog of war: you see only what your units see. Wrecks you saw stay on the map. ---- */
let seenUS = new Set();
const everSeen = new Set();
function refreshFog() {
  R.remember('US');
  seenUS = R.spotted('US');
  for (const v of vis.values()) {
    const u = v.u;
    if (u.offboard) { v.group.visible = false; continue; }
    const show = u.side === 'US' || seenUS.has(u) || (!u.alive && everSeen.has(u.id)) || v.forceShow;
    if (show && u.alive) everSeen.add(u.id);
    v.group.visible = show;
    if (!u.alive && !v.wreck && show) makeWreck(v);
  }
}

/* ---- effects: tracers, flashes, smoke puffs, burning wrecks, floating text ---- */
const puffTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); return t;
})();
const fxList = [], emitters = [];
function puff(x, y, z, o) {
  const m = new THREE.SpriteMaterial({ map: puffTex, color: o.color || 0x9a958c, transparent: true, depthWrite: false, opacity: o.op ?? 0.8, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(o.size || 2); s.renderOrder = 8; scene.add(s);
  fxList.push({ s, t: 0, life: o.life || 2, grow: o.grow ?? 1.5, rise: o.rise ?? 1.2, op: o.op ?? 0.8, size: o.size || 2, drift: o.drift || 0 });
}
function tracer(a, b, col, done) {
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, Math.min(6, len * 0.3)), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
  m.position.copy(a); m.lookAt(b); scene.add(m);
  fxList.push({ tracer: m, a: a.clone(), b: b.clone(), t: 0, life: Math.max(0.18, len / 260) / SPEED, done });
}
function makeWreck(v) {
  v.wreck = true;
  v.body.traverse((m) => { if (m.isMesh) m.material = UM.wreck; });
  v.body.rotation.z = 0.06; v.body.rotation.x = 0.05;
  v.sp.visible = false;
  emitters.push({ v, acc: 0, until: U.uTime.value + 90 });
}
const floats = [];
const floatCss = document.createElement('style');
floatCss.textContent = `.flt{position:fixed;left:0;top:0;pointer-events:none;font:800 16px/1 -apple-system,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);white-space:nowrap}
.flt.miss{color:#d8dde2}.flt.hit{color:#ffd166}.flt.kill{color:#ff6b5b;font-size:18px}`;
document.head.appendChild(floatCss);
function floatText(x, y, z, text, cls) {
  const el = document.createElement('div'); el.className = 'flt ' + (cls || ''); el.textContent = text; document.body.appendChild(el);
  floats.push({ el, p: new THREE.Vector3(x, y, z), t: 0 });
}
function tickFx(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.t += dt;
    if (f.tracer) {
      const k = Math.min(1, f.t / f.life); f.tracer.position.lerpVectors(f.a, f.b, k);
      if (k >= 1) { scene.remove(f.tracer); f.tracer.geometry.dispose(); fxList.splice(i, 1); if (f.done) f.done(); }
      continue;
    }
    const k = f.t / f.life;
    if (k >= 1) { scene.remove(f.s); f.s.material.dispose(); fxList.splice(i, 1); continue; }
    f.s.position.y += f.rise * dt; f.s.position.x += f.drift * dt;
    f.s.scale.setScalar(f.size * (1 + f.grow * k));
    f.s.material.opacity = f.op * (1 - k) * Math.min(1, k * 8 + 0.3);
  }
  for (const e of emitters) {
    if (U.uTime.value > e.until || !e.v.group.visible) continue;
    e.acc += dt;
    while (e.acc > 0.45) { e.acc -= 0.45; const p = e.v.group.position; puff(p.x + (Math.random() - 0.5), p.y + 1.6, p.z + (Math.random() - 0.5), { color: 0x2b2926, size: 1.6, grow: 2.5, rise: 2.2, life: 4, op: 0.55, drift: 0.6 }); }
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    const p = f.p.clone(); p.y += f.t * 2.2; p.project(camera);
    f.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
    f.el.style.opacity = String(Math.min(1, 2.2 - f.t));
    if (f.t > 2.2 || p.z > 1) { f.el.remove(); floats.splice(i, 1); }
  }
}

/* ---- hex highlights draped on the ground ---- */
const hlMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false });
const hlMesh = new THREE.Mesh(new THREE.BufferGeometry(), hlMat); hlMesh.frustumCulled = false; hlMesh.renderOrder = 5; scene.add(hlMesh);
function setHighlights(list) {      // list of {r, c, col:[r,g,b,a], ring?}
  const pos = [], colr = [], RAD = 5.1, SUB = 3, idx = [];
  for (const h of list) {
    const ctr = HX.hexCenter(h.r, h.c);
    const corner = (k) => [ctr.x + Math.cos(Math.PI / 6 + k * Math.PI / 3) * RAD, ctr.z + Math.sin(Math.PI / 6 + k * Math.PI / 3) * RAD];
    for (let k = 0; k < 6; k++) {
      const a = corner(k), b = corner((k + 1) % 6), o = [ctr.x, ctr.z], b0 = pos.length / 3;
      for (let i = 0; i <= SUB; i++) for (let j = 0; j <= SUB - i; j++) {
        const u1 = i / SUB, v1 = j / SUB, w1 = 1 - u1 - v1;
        const x = o[0] * w1 + a[0] * u1 + b[0] * v1, z = o[1] * w1 + a[1] * u1 + b[1] * v1;
        pos.push(x, Math.max(height(x, z), waterY(x, z)) + 0.12, z);
        const edge = u1 + v1;
        const al = h.ring ? h.col[3] * Math.pow(edge, 6) : h.col[3] * (0.55 + 0.45 * edge);
        colr.push(h.col[0], h.col[1], h.col[2], al);
      }
      const id = (i, j) => b0 + (i * (SUB + 1) - (i * (i - 1)) / 2) + j;
      for (let i = 0; i < SUB; i++) for (let j = 0; j < SUB - i; j++) {
        idx.push(id(i, j), id(i + 1, j), id(i, j + 1));
        if (j < SUB - i - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colr), 4));
  g.setIndex(idx);
  hlMesh.geometry.dispose(); hlMesh.geometry = g;
}

/* ---- player state ---- */
const S = { sel: null, mode: 'move', reach: null, target: null, aim: null, busy: false, phase: 'intro' };
const OBJCOL = { US: [0.35, 0.65, 1.0, 0.9], SU: [1.0, 0.35, 0.3, 0.9] };
function refreshHighlights() {
  const list = [];
  for (const o of G.objectives) for (const h of o.hexes) list.push({ r: h.r, c: h.c, col: OBJCOL[o.owner], ring: true });
  const u = S.sel;
  if (u && S.phase === 'player') {
    if (S.mode === 'move' && S.reach) {
      for (const [k] of S.reach.best) { const [r, c] = k.split(',').map(Number); list.push({ r, c, col: [0.2, 0.55, 0.95, 0.42] }); }
      const t = S.target;
      if (t) for (const p of t.path.slice(1)) list.push({ r: p.r, c: p.c, col: p === t.path[t.path.length - 1] ? [0.95, 0.7, 0.1, 0.85] : [0.9, 0.9, 0.9, 0.6] });
    }
    if (R.canAttack(u)) for (const e of seenUS) { const o = R.odds(u, e); if (o) list.push({ r: e.r, c: e.c, col: S.aim && S.aim.t === e ? [1, 0.25, 0.15, 0.9] : [1, 0.3, 0.2, 0.55] }); }
    list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.7] });
  }
  setHighlights(list);
}

/* ---- HUD ---- */
const hudCss = document.createElement('style');
hudCss.textContent = `
#title, #note, .tag, #hint { display:none !important; }
#gTurn { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 10px); background:var(--panel); border:1px solid var(--panel-edge); border-radius:12px; padding:7px 12px; font-weight:700; font-size:14px; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); pointer-events:none; }
#gTurn small { display:block; font-weight:500; font-size:11px; color:var(--ink-dim); }
#gObj { position:fixed; right:12px; top:calc(env(safe-area-inset-top,0px) + 10px); display:flex; flex-direction:column; gap:4px; pointer-events:none; }
#gObj div { background:var(--panel); border:1px solid var(--panel-edge); border-radius:10px; padding:4px 9px; font-size:12px; font-weight:600; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
#gObj i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:6px; }
#stats { top:calc(env(safe-area-inset-top,0px) + 58px) !important; left:12px; right:auto !important; text-align:left !important; opacity:.6; }
#gEnd { position:fixed; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 18px; border-radius:24px; border:0; background:var(--accent); color:var(--accent-ink); font:700 15px/1 inherit; font-family:inherit; }
#gEnd:disabled { opacity:.45; }
#gCard { position:fixed; left:12px; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 70px); background:rgba(16,20,22,.78); border:1px solid var(--panel-edge); border-radius:16px; padding:10px 12px 12px; -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px); display:none; }
#gCard .hd { font-size:15px; font-weight:700; } #gCard .hd span { font-weight:500; color:var(--ink-dim); font-size:12px; }
#gCard .l2 { font-size:12px; color:var(--ink-dim); margin-top:3px; min-height:15px; }
#gCard .l3 { font-size:13px; margin-top:6px; color:#ffe2a8; min-height:17px; }
#gCard .cmds { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:8px; }
#gCard .cmds button { min-height:46px; border-radius:12px; border:1px solid var(--panel-edge); background:rgba(255,255,255,.07); color:var(--ink); font:700 14px/1 inherit; font-family:inherit; }
#gCard .cmds button.on { background:var(--accent); color:var(--accent-ink); }
#gCard .cmds button:disabled { opacity:.35; }
#gBanner { position:fixed; left:50%; top:38%; transform:translate(-50%,-50%); background:rgba(16,20,22,.8); border:1px solid var(--panel-edge); border-radius:14px; padding:12px 22px; font-weight:800; font-size:20px; pointer-events:none; opacity:0; transition:opacity .4s; text-align:center; }
#gBanner small { display:block; font-weight:500; font-size:12px; color:var(--ink-dim); margin-top:3px; }
#gFast { position:fixed; left:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 18px; border-radius:24px; border:1px solid var(--panel-edge); background:var(--panel); color:var(--ink); font:700 14px/1 inherit; font-family:inherit; display:none; }
#gFast.on { background:var(--accent); color:var(--accent-ink); }
#gModal { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(8,10,12,.55); padding:20px; }
#gModal .box { max-width:420px; background:rgba(20,24,26,.94); border:1px solid var(--panel-edge); border-radius:18px; padding:18px 18px 16px; }
#gModal h2 { margin:0 0 6px; font-size:20px; } #gModal p { margin:6px 0; font-size:14px; color:var(--ink-dim); }
#gModal table { width:100%; font-size:14px; margin:8px 0; border-collapse:collapse; } #gModal td { padding:3px 0; } #gModal td:last-child { text-align:right; font-weight:700; }
#gModal button { width:100%; min-height:50px; margin-top:10px; border-radius:14px; border:0; background:var(--accent); color:var(--accent-ink); font:800 16px/1 inherit; font-family:inherit; }
.views { display:none !important; }
.objTag { position:fixed; left:0; top:0; pointer-events:none; font:800 11px/1 -apple-system,system-ui,sans-serif; letter-spacing:.05em; text-transform:uppercase; padding:5px 8px; border-radius:8px; color:#0e1a26; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,.5); }
`;
document.head.appendChild(hudCss);
const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
const gTurn = mk('div', 'gTurn'), gObj = mk('div', 'gObj'), gCard = mk('div', 'gCard'), gEnd = mk('button', 'gEnd', 'End turn'), gBanner = mk('div', 'gBanner'), gFast = mk('button', 'gFast', 'Fast ▸▸');
tags.length = 0;
const objTags = G.objectives.map((o) => {
  const el = document.createElement('div'); el.className = 'objTag'; document.body.appendChild(el);
  let x = 0, z = 0; for (const h of o.hexes) { const c = HX.hexCenter(h.r, h.c); x += c.x; z += c.z; }
  x /= o.hexes.length; z /= o.hexes.length;
  return { o, el, p: new THREE.Vector3(x, height(x, z) + 1, z), key: '' };
});
function tickObjTags() {
  for (const t of objTags) {
    const k = t.o.owner; if (k !== t.key) { t.key = k; t.el.textContent = `${t.o.name} · ${k === 'US' ? 'yours' : 'Soviet'}`; t.el.style.background = k === 'US' ? '#9fcbff' : '#ff9a8c'; }
    const p = t.p.clone().project(camera);
    if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) { t.el.style.display = 'none'; continue; }
    t.el.style.display = 'block';
    t.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, 40%)`;
  }
}
gCard.innerHTML = `<div class="hd"></div><div class="l2"></div><div class="l3"></div><div class="cmds"><button data-c="move">Move</button><button data-c="attack">Attack</button><button data-c="dig">Dig in</button><button data-c="rest">Rest</button></div>`;
const cHd = gCard.querySelector('.hd'), cL2 = gCard.querySelector('.l2'), cL3 = gCard.querySelector('.l3'), cBtn = {};
gCard.querySelectorAll('.cmds button').forEach((b) => { cBtn[b.dataset.c] = b; b.addEventListener('click', (e) => { e.stopPropagation(); command(b.dataset.c); }); });
let fast = false;
gFast.addEventListener('click', () => { fast = !fast; gFast.classList.toggle('on', fast); });
const spd = () => SPEED * (fast ? 3 : 1);
function clock() { const m = 6 * 60 + (G.turn - 1) * 3, hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0'); return `${hh}:${mm}`; }
function hud() {
  gTurn.innerHTML = `Turn ${Math.min(G.turn, G.maxTurn)} of ${G.maxTurn}<small>${clock()} · ${S.phase === 'enemy' ? 'Soviet move' : 'Your move'}</small>`;
  gObj.innerHTML = G.objectives.map((o) => `<div><i style="background:${o.owner === 'US' ? '#5fa6ff' : '#ff5a4d'}"></i>${o.name} · ${o.pts}</div>`).join('');
  gEnd.disabled = S.phase !== 'player' || S.busy;
  const u = S.sel;
  if (!u || S.phase !== 'player') { gCard.style.display = 'none'; return; }
  gCard.style.display = 'block';
  const cls = R.CLASSES[u.ty.cls];
  cHd.innerHTML = `${u.call || u.ty.short} · ${u.ty.label} <span>${cls.name}</span>`;
  const status = [`Health ${u.hp}/${R.HP}`, `Ammo ${u.ammo}`, u.dug ? 'Dug in' : null, u.supp >= 1 ? 'Suppressed' : null, u.done ? 'Done this turn' : u.moved ? 'Moved' : null].filter(Boolean).join(' · ');
  cL2.textContent = `${status} · ${cls.good}`;
  const mine = u.side === 'US';
  cBtn.move.disabled = !mine || u.done || u.moved;
  cBtn.attack.disabled = !mine || !R.canAttack(u);
  cBtn.dig.disabled = !mine || !R.canDig(u);
  cBtn.rest.disabled = !mine || !R.canRest(u);
  cBtn.move.classList.toggle('on', S.mode === 'move' && !cBtn.move.disabled);
  cBtn.attack.classList.toggle('on', S.mode === 'attack' && !cBtn.attack.disabled);
  let l3 = '';
  if (!mine) l3 = 'Enemy unit.';
  else if (S.aim) { const o = S.aim.o; l3 = `Hit chance ${Math.round(o.p * 100)}% · ${o.dmg ? o.dmg + ' damage if it hits' : 'only suppresses (too much armour)'} · tap target again to fire<br><span style="color:var(--ink-dim);font-size:11px">${o.why.join(' · ')}</span>`; }
  else if (S.target) l3 = 'Tap the gold hex again to drive there.';
  else if (u.done) l3 = 'This unit has finished its turn.';
  else if (S.mode === 'move' && !u.moved) l3 = 'Tap a blue hex to move' + (R.canAttack(u) ? ', or a red hex to attack.' : '.');
  else if (R.canAttack(u)) l3 = [...seenUS].some((e) => R.odds(u, e)) ? 'Tap a red hex to attack.' : 'No enemy in sight and range.';
  else l3 = '';
  cL3.innerHTML = l3;
}
function banner(t, sub, ms = 1400) {
  gBanner.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); gBanner.style.opacity = 1;
  clearTimeout(banner.to); banner.to = setTimeout(() => (gBanner.style.opacity = 0), ms / spd());
}

/* ---- the four commands ---- */
function select(u) {
  S.sel = u; S.target = null; S.aim = null;
  S.mode = u && u.side === 'US' && !u.moved && !u.done ? 'move' : 'attack';
  S.reach = u && u.side === 'US' && !u.moved && !u.done ? R.reach(u) : null;
  refreshHighlights(); hud();
}
function command(c) {
  const u = S.sel; if (!u || S.busy || S.phase !== 'player') return;
  if (c === 'move') { S.mode = 'move'; S.reach = R.reach(u); S.aim = null; }
  else if (c === 'attack') { S.mode = 'attack'; S.target = null; }
  else if (c === 'dig') { if (R.digIn(u)) { banner('Dug in', `${u.call}: harder to see and hit until it moves`); refreshBadge(V(u)); placeVis(V(u)); nextUnit(u); return; } }
  else if (c === 'rest') { if (R.rest(u)) { banner('Resting', `${u.call}: suppression cleared, ammo ${u.ammo}`); refreshBadge(V(u)); nextUnit(u); return; } }
  refreshHighlights(); hud();
}
function nextUnit(after) {
  const list = R.alive('US').filter((x) => !x.done);
  if (!list.length) { select(null); hud(); return; }
  select(after && !after.done ? after : null); hud();
}
async function doFire(att, tgt) {
  S.busy = true; hud();
  const a = V(att), b = V(tgt);
  a.forceShow = true; b.forceShow = true;
  const face = Math.atan2(b.z - a.z, b.x - a.x); a.yaw = face; placeVis(a);
  const res = R.attack(att, tgt);
  const pa = new THREE.Vector3(a.x + Math.cos(face) * 2.4, height(a.x, a.z) + 1.3, a.z + Math.sin(face) * 2.4);
  const pb = new THREE.Vector3(b.x, Math.max(height(b.x, b.z), waterY(b.x, b.z)) + 1.0, b.z);
  if (!res.hit) { pb.x += (Math.random() - 0.5) * 6; pb.z += (Math.random() - 0.5) * 6; pb.y = height(pb.x, pb.z) + 0.3; }
  if (a.group.visible) { puff(pa.x, pa.y, pa.z, { color: 0xffc070, add: true, size: 1.8, life: 0.25, grow: 0.5, rise: 0, op: 1 }); puff(pa.x, pa.y, pa.z, { color: 0xbdb8ad, size: 1.6, life: 2.5, grow: 2, rise: 0.6, op: 0.6 }); }
  if (att.ty.indirect) await wait(500);
  else await new Promise((res2) => tracer(pa, pb, att.side === 'US' ? 0xffd27a : 0xff8a5a, res2));
  puff(pb.x, pb.y, pb.z, { color: 0xffb060, add: true, size: res.hit ? 3 : 1.8, life: 0.35, grow: 1, rise: 0, op: 1 });
  puff(pb.x, pb.y, pb.z, { color: res.hit ? 0x5a5650 : 0x8b7a62, size: res.hit ? 2.4 : 2, life: 3, grow: 2.2, rise: 0.9, op: 0.75 });
  if (att.ty.indirect) for (let k = 0; k < 3; k++) puff(pb.x + (Math.random() - 0.5) * 6, pb.y, pb.z + (Math.random() - 0.5) * 6, { color: 0x6d6255, size: 2.2, life: 3, grow: 2, rise: 1, op: 0.7 });
  const txt = res.killed ? 'Destroyed' : res.hit ? (res.dmg ? `-${res.dmg}` : 'Suppressed') : 'Miss';
  if (b.group.visible || tgt.side === 'US') floatText(b.x, height(b.x, b.z) + 4, b.z, txt, res.killed ? 'kill' : res.hit ? 'hit' : 'miss');
  refreshBadge(a); refreshBadge(b);
  a.forceShow = false; b.forceShow = false;
  if (res.killed) { everSeen.add(tgt.id); makeWreck(b); }
  refreshFog();
  await wait(350);
  S.busy = false;
  return res;
}
function animateMove(u, path) {
  return new Promise((done) => {
    const v = V(u);
    v.path = { pts: path.map((p) => HX.hexCenter(p.r, p.c)), i: 0, seg: 0, done };
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms / spd()));

/* ---- taps ---- */
let tapStart = null, tapBad = false;
canvas.addEventListener('pointerdown', (e) => { if (pointers.size > 1) tapBad = true; if (pointers.size === 1) { tapBad = false; tapStart = { x: e.clientX, y: e.clientY, t: performance.now() }; } });
canvas.addEventListener('pointerup', (e) => {
  if (!tapStart || tapBad) { tapStart = null; return; }
  const ok = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 10 && performance.now() - tapStart.t < 450;
  tapStart = null; if (ok) onTap(e.clientX, e.clientY);
});
const _v = new THREE.Vector3();
async function onTap(sx, sy) {
  if (S.busy || S.phase !== 'player') return;
  let hit = null, bd = 34;
  for (const v of vis.values()) {
    if (!v.group.visible || !v.u.alive) continue;
    _v.set(v.x, height(v.x, v.z) + 1.2, v.z).project(camera);
    if (_v.z > 1) continue;
    const d = Math.hypot((_v.x * 0.5 + 0.5) * innerWidth - sx, (-_v.y * 0.5 + 0.5) * innerHeight - sy);
    if (d < bd) { bd = d; hit = v.u; }
  }
  const u = S.sel;
  if (hit && hit.side === 'SU' && u && u.side === 'US') {
    const o = R.canAttack(u) ? R.odds(u, hit) : null;
    if (o) {
      if (S.aim && S.aim.t === hit) { S.aim = null; S.target = null; setHighlights([]); await doFire(u, hit); nextUnit(u); afterAction(); return; }
      S.aim = { t: hit, o }; S.target = null; S.mode = 'attack'; refreshHighlights(); hud(); return;
    }
  }
  if (hit) { select(hit === S.sel ? null : hit); return; }
  const p = pickGround(sx, sy); if (!p) { select(null); return; }
  const h = HX.pointToHex(p.x, p.z), k = HXK(h.r, h.c);
  if (u && u.side === 'US' && S.mode === 'move' && S.reach && S.reach.best.has(k)) {
    const t = S.target;
    if (t && t.r === h.r && t.c === h.c) {
      S.busy = true; S.target = null; setHighlights([]); hud();
      await animateMove(u, t.path); R.moveUnit(u, h.r, h.c); refreshFog();
      S.busy = false; S.reach = null; S.mode = 'attack';
      select(u.done ? null : u); afterAction(); return;
    }
    S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null;
    refreshHighlights(); hud(); return;
  }
  select(null);
}
function afterAction() { refreshHighlights(); hud(); if (G.over) finish(); }

/* ---- turns ---- */
gEnd.addEventListener('click', () => { if (S.phase === 'player' && !S.busy) endPlayerTurn(); });
async function endPlayerTurn() {
  S.phase = 'enemy'; select(null); hud(); gFast.style.display = 'block';
  R.endSide();                                         // US -> SU
  if (G.over) return finish();
  banner('Soviet turn', 'Watch what your units can see');
  await wait(900);
  await runSide('SU');
  if (G.over) return finish();
  const ev = R.endSide();                              // SU -> US, next turn
  refreshFog();
  if (G.over) return finish();
  gFast.style.display = 'none';
  const arrived = ev.filter((e) => e.kind === 'arrive' && seenUS.has(e.u)).length;
  banner(`Turn ${G.turn}`, (G.turn >= 5 && ev.some((e) => e.kind === 'arrive') ? 'Radio: more Soviet armour reported coming up the road. ' : '') + 'Your move');
  S.phase = 'player'; hud(); refreshHighlights();
  if (AUTO) { await wait(700); await runSide('US'); endPlayerTurn(); }
}
async function runSide(side) {               // the computer plays one side, one unit at a time, with animation
  for (const u of R.aiUnits(side)) {
    if (!u.alive || G.over) continue;
    R.remember(side);
    const plan = R.planUnit(u);
    const v = V(u);
    let showMe = side === 'US' || seenUS.has(u);
    for (const a of plan) {
      if (!u.alive || G.over) break;
      showMe = side === 'US' || seenUS.has(u);
      if (a.kind === 'move') {
        const endSeen = side === 'US' || R.alive('US').some((m) => R.sees(m, { r: a.r, c: a.c, ty: u.ty, dug: false, firedTurn: 0 }));
        if (showMe || endSeen) { v.forceShow = true; v.group.visible = true; glideTo(v.x, v.z); await animateMove(u, a.path); v.forceShow = false; }
        else { const e = HX.hexCenter(a.r, a.c); v.x = e.x; v.z = e.z; }
        R.moveUnit(u, a.r, a.c); placeVis(v); refreshFog();
      } else if (a.kind === 'fire') {
        if (!a.t.alive) continue;
        if (showMe || a.t.side === 'US') glideTo((v.x + V(a.t).x) / 2, (v.z + V(a.t).z) / 2);
        await doFire(u, a.t);
      } else if (a.kind === 'dig') { R.digIn(u); placeVis(v); refreshBadge(v); }
      else if (a.kind === 'rest') { R.rest(u); refreshBadge(v); }
    }
    hud(); refreshHighlights();
    if (showMe || seenUS.has(u)) await wait(250);
  }
}
let camGoal = null;
function glideTo(x, z) { camGoal = { x, z }; }

/* ---- intro and end screens ---- */
function modal(html, btn, fn) {
  const m = mk('div', 'gModal', `<div class="box">${html}<button>${btn}</button></div>`);
  m.querySelector('button').addEventListener('click', () => { m.remove(); fn(); });
  return m;
}
function finish() {
  if (S.phase === 'over') return;
  S.phase = 'over'; select(null); hud(); gFast.style.display = 'none'; gEnd.disabled = true;
  R.updateObjectives();
  const s = R.score();
  const why = G.over === 'Time' ? 'Time is up.' : G.over === 'US wiped out' ? 'Your force was destroyed.' : G.over === 'Soviet force destroyed' ? 'The Soviet attack was destroyed.' : '';
  window.__result = Object.assign({ over: G.over, turn: G.turn }, s);
  modal(`<h2>${s.gradeName}</h2><p>${why} You hold ${s.held} of ${G.objectives.length} places.</p>
    <table><tr><td>Places held</td><td>+${s.objPts}</td></tr><tr><td>Enemy knocked out (${s.kills})</td><td>+${s.killPts}</td></tr>
    <tr><td>Your units still fighting</td><td>+${s.alivePts}</td></tr><tr><td>Your losses (${s.lost})</td><td>−${s.lostPts}</td></tr>
    <tr><td><b>Points</b></td><td>${s.total}</td></tr></table>`, 'Play again', () => location.reload());
}

/* ---- start ---- */
window.__lt.setGrid(false);
for (const v of vis.values()) { placeVis(v); refreshBadge(v); }
refreshFog(); refreshHighlights();
{ const b = G.objectives[0].hexes[0], c = HX.hexCenter(b.r, b.c); cam.tx = c.x; cam.tz = c.z + 25; cam.dist = 150; }
hud();
function begin() {
  S.phase = 'player'; banner('Turn 1', 'Your move'); hud(); refreshHighlights();
  if (AUTO) { (async () => { await wait(600); await runSide('US'); endPlayerTurn(); })(); }
}
if (AUTO) begin();
else modal(`<h2>${MISSION_1.title}</h2><p>Hof Gap, autumn 1985. ${MISSION_1.brief}</p>
  <p><b>Tap a unit</b>, then pick a command: <b>Move</b> (blue hexes), <b>Attack</b> (red hexes, hit chance shown first), <b>Dig in</b> or <b>Rest</b>. A unit can move and then attack, but missiles cannot fire after moving. You only see enemies your units can see: hills and woods hide them.</p>`, 'Start', begin);

window.__lt.camera = camera; window.__lt.hl = hlMesh;
window.__lt.game = { R, G, S, vis, TERR, refreshFog, select, command, onTap, endPlayerTurn, runSide, terrAt, hex: HX };

/* called every frame from the main loop */
function gameTick(dt) {
  for (const v of vis.values()) {
    const P = v.path; if (!P) continue;
    const speed = (v.u.ty.fast ? 30 : 22) * spd();
    let step = speed * dt;
    while (step > 0 && P.i < P.pts.length - 1) {
      const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, left = L - P.seg;
      const want = Math.atan2(b.z - a.z, b.x - a.x);
      let dy = want - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw += dy * Math.min(1, dt * 9 * spd());
      if (step >= left) { step -= left; P.i++; P.seg = 0; } else { P.seg += step; step = 0; }
    }
    if (P.i >= P.pts.length - 1) { const e = P.pts[P.pts.length - 1]; v.x = e.x; v.z = e.z; }
    else { const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = P.seg / L; v.x = a.x + (b.x - a.x) * k; v.z = a.z + (b.z - a.z) * k; }
    if (Math.random() < dt * 10 * spd() && v.group.visible) puff(v.x - Math.cos(v.yaw) * 2, height(v.x, v.z) + 0.3, v.z - Math.sin(v.yaw) * 2, { color: 0xa89a80, size: 1.4, life: 1.6, grow: 2, rise: 0.4, op: 0.45 });
    if (P.i >= P.pts.length - 1) { v.path = null; placeVis(v); P.done(); }
    else placeVis(v);
    if (camGoal && v.forceShow) camGoal = { x: v.x, z: v.z };
  }
  if (camGoal) {
    const k = Math.min(1, dt * 2.5 * Math.min(2, spd()));
    cam.tx += (camGoal.x - cam.tx) * k; cam.tz += (camGoal.z - cam.tz) * k;
    if (Math.hypot(camGoal.x - cam.tx, camGoal.z - cam.tz) < 0.5) camGoal = null;
  }
  tickFx(dt);
  tickObjTags();
  // badges stay about the same size on screen whether zoomed out or in
  const bw = Math.max(1.5, Math.min(5, cam.dist * 0.034));
  for (const v of vis.values()) {
    v.sp.scale.set(bw, bw * 0.58, 1); v.sp.position.y = 2.0 + bw * 0.5;
    const idle = v.u.side === 'US' && S.phase === 'player' && v.u.done;
    v.sp.material.opacity = idle ? 0.5 : 1;
  }
}
