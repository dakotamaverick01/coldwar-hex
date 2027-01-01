/* ============================================================
   16. GAME LAYER: mission menu, three missions, units, fog of war, the four commands (+ smoke for mortars),
   undo, the enemy turn, battle effects, battle camera, unit states, "what can it see" view, end screen.
   Rules live in tools/game_rules.js (inlined above as makeRules / MISSIONS / setupMission); this file draws them.
   Hex maths comes from tools/hex.js (inlined by the assemble script as HX.*).
   Test hooks: ?m=1..17 &d=easy|normal|hard skip the menu, ?auto=1 lets the computer play your side too,
   ?speed=4 speeds up every animation, ?cine=0 turns the battle camera off.
   ============================================================ */
const HXK = HX.hexKey;

/* ---- terrain class per hex, worked out live from the same data the picture is drawn from ---- */
const TERR = new Map();
{
  const hexes = HX.boardHexes();
  const riverHex = new Set(), roadHex = new Set(), autoHex = new Set(), railHex = new Set(), streamHex = new Set(), townHex = new Map(), fenceHex = new Set(), runHex = new Set(), fordHex = new Set(), bridgeHex = new Map();
  const at = (x, z) => { const h = HX.pointToHex(x, z); return HXK(h.r, h.c); }, mark = (set, x, z) => set.add(at(x, z));
  const along = (l, f, st = 0.4) => { for (let i = 0; i + 1 < l.length; i++) { const L = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]), n = Math.max(1, Math.ceil(L / st)); for (let k = 0; k <= n; k++) f(mix(l[i][0], l[i + 1][0], k / n), mix(l[i][1], l[i + 1][1], k / n)); } };
  for (const r of RIVERS) along(r.pts, (x, z) => mark(riverHex, x, z));
  for (const l of MAPJ.flow || []) along(l, (x, z) => mark(riverHex, x, z));      // rivers of the Norway maps (tools/mapmaker/make_arctic_map.py)
  for (const l of MAPJ.main) along(l, (x, z) => mark(roadHex, x, z));
  for (const l of MAPJ.autobahn) along(l, (x, z) => mark(autoHex, x, z));
  for (const l of MAPJ.rail) along(l, (x, z) => mark(railHex, x, z));
  for (const l of MAPJ.streams) along(l, (x, z) => mark(streamHex, x, z));
  for (const b of BRIDGES) { along([b.a, b.b], (x, z) => { if (b.kind === 'autobahn' || riverDist(x, z) < 2.4) bridgeHex.set(at(x, z), b); }); }
  if (MAPJ.wall) for (const l of [MAPJ.border, MAPJ.wall]) along(l, (x, z) => mark(fenceHex, x, z));      // only where the fence is something you fight over
  for (const l of RUNWAY) along(l, (x, z) => mark(runHex, x, z));
  for (const f of MAPJ.fords) mark(fordHex, f.x, f.z);
  for (const l of lots) { const k = at(l.mx, l.mz); townHex.set(k, (townHex.get(k) || 0) + (REAL ? l.area : 9)); }      // built-up when houses cover enough of the hex
  const ring = [[0, 0]]; for (let k = 0; k < 6; k++) ring.push([Math.cos(k * 1.0472) * 3.6, Math.sin(k * 1.0472) * 3.6]);
  for (const h of hexes) {
    const key = HXK(h.r, h.c), b = bridgeHex.get(key);
    let f = 0; for (const [dx, dz] of ring) f += forestAmount(h.x + dx, h.z + dz);
    f /= ring.length;
    const t = { r: h.r, c: h.c, x: h.x, z: h.z, px: h.x, pz: h.z, forest: f, river: riverHex.has(key) || (SEA && ring.filter(([dx, dz]) => height(h.x + dx, h.z + dz) < 0.02).length > 3) || !!(PONDS.length && ring.filter(([dx, dz]) => pondAt(h.x + dx, h.z + dz)).length > 2), bridge: !!b, road: roadHex.has(key) || autoHex.has(key) || runHex.has(key), village: (townHex.get(key) || 0) >= 6 };
    if (b && b.kind === 'autobahn') { const [s] = alongBridge(b, h.x, h.z), q = Math.max(0.6, Math.min(b.len - 0.6, s)); t.px = b.a[0] + b.ux * q; t.pz = b.a[1] + b.uz * q; t.dir = Math.atan2(b.uz, b.ux); }      // on a long bridge a unit stands on the deck, not in the middle of the hex
    t.y = standY(t.px, t.pz);
    if (runHex.has(key)) t.auto = t.run = 1; if (fenceHex.has(key)) t.fence = 1;
    if (autoHex.has(key)) t.auto = 1; if (railHex.has(key)) t.rail = 1; if (streamHex.has(key)) t.stream = 1; if (REAL && f > 0.09 && f <= 0.22) t.hedge = 1; if (MARSH.length && marshAt(h.x, h.z)) t.marsh = 1;
    if (SEA) { if (t.river) t.sea = 1; else if (sandAt(h.x, h.z) > 0.3) t.beach = 1; }
    t.woods = f > 0.22 && !t.village; if (REAL && t.village) { const n = TOWNS.map((q) => [Math.hypot(q.x - h.x, q.z - h.z), q.name]).sort((p, q) => p[0] - q[0])[0]; if (n[0] < 24) t.town = n[1]; }
    t.kind = t.bridge ? 'bridge' : t.river ? (fordHex.has(key) ? 'ford' : 'river') : t.village ? 'village' : t.road ? 'road' : t.marsh ? 'marsh' : t.woods ? 'woods' : 'open';
    TERR.set(key, t);
  }
  for (const [r, c, x, z] of MAPJ.yards || []) { const t = TERR.get(HXK(r, c)); if (t && !t.bridge) { t.px = x; t.pz = z; t.yard = 1; t.y = standY(x, z); } }      // in a town a platoon stands in the open yard, not in the houses
  if (nShelf) for (const t of TERR.values()) if (t.road) {      // a road cut into a mountainside: the platoon stands on the road, not on the slope beside it
    let b = null; for (const l of MAPJ.shelf) for (const p of l) { const d = Math.hypot(p[0] - t.x, p[1] - t.z); if (d < 6 && (!b || d < b[0])) b = [d, p]; } if (b) { [t.px, t.pz] = b[1]; t.y = standY(t.px, t.pz); t.yard = 1; }
  }
  for (const k of MAPJ.rocks || []) { const t = TERR.get(Array.isArray(k) ? HXK(k[0], k[1]) : k); if (t && t.kind === 'open') t.rock = 1; }
  for (const t of TERR.values()) if (!t.bridge && !t.river && lotGap(t.px, t.pz) < 0.9) {      // the middle of the hex is inside a house: stand in the most open spot of the hex instead
    let b = null, bs = -1e9; for (let dz = -4.2; dz <= 4.2; dz += 0.6) for (let dx = -4.2; dx <= 4.2; dx += 0.6) { if (HXIN(dx, dz) > 3.6) continue; const x = t.x + dx, z = t.z + dz, g = lotGap(x, z); if (g < 0.5 || riverDist(x, z) < 2.8 || PONDS.length && pondAt(x, z, 1)) continue; const s = Math.min(g, 1.8) * 2 - Math.hypot(x - t.px, z - t.pz) * 0.25; if (s > bs) { bs = s; b = [x, z]; } }
    if (b) { [t.px, t.pz] = b; t.y = standY(...b); }
  }
  for (const t of TERR.values()) { const b = t.bridge && t.dir === undefined && bridgeHex.get(HXK(t.r, t.c)); if (!b) continue; t.line = bridgeLine(b); t.at = nearOnLine(t.line, t.x, t.z); }      // on a short bridge a platoon stands on the road that crosses it
  { const on = [...TERR.values()].filter((t) => t.line); for (const t of on) for (const o of on) if (o !== t && o.line === t.line && o.at >= t.at) { const k = Math.ceil((46 - (o.at - t.at)) / 2); if (k > 0) { t.at -= k; o.at += k; } }      // two platoons on one bridge: room for both columns
    for (const t of on) { t.at = Math.max(17, Math.min(t.line.length - 18, t.at)); [t.px, t.pz] = t.line[t.at]; t.y = standY(t.px, t.pz); } }
  for (const b of BRIDGES) if (b.kind === 'autobahn') {      // share the deck out evenly, so platoons on neighboring hexes don't stand in each other
    const on = [...TERR.values()].filter((t) => t.dir !== undefined && bridgeHex.get(HXK(t.r, t.c)) === b).map((t) => [alongBridge(b, t.px, t.pz)[0], t]).sort((p, q) => p[0] - q[0]);
    on.forEach(([, t], i) => { const q = (i + 0.5) * b.len / on.length; t.px = b.a[0] + b.ux * q; t.pz = b.a[1] + b.uz * q; t.y = standY(t.px, t.pz); });
  }
  { // which bank a hex is on: everything you can reach from your own edge without crossing the river is yours
    const south = Math.max(...hexes.map((h) => h.r)), q = hexes.filter((h) => h.r >= south - 1).map((h) => TERR.get(HXK(h.r, h.c))).filter((t) => t.kind !== 'river' && !t.fence); for (const t of q) t.bank = 'US';
    while (q.length) { const t = q.pop(); for (const n of HX.neighbors(t.r, t.c)) { const m = TERR.get(HXK(n.r, n.c)); if (m && !m.bank && !m.river && !m.bridge && !m.fence) { m.bank = 'US'; q.push(m); } } }
  }
}
const terrAt = (r, c) => TERR.get(HXK(r, c));
/* one line about the ground, shown when you pick a hex to drive to */
const GROUND = (t) => !t ? '' : t.fence ? 'Border fence: takes the whole move. ' : t.kind === 'ford' ? 'Ford: takes the whole move, easier to hit. ' : t.kind === 'marsh' ? 'Marsh: takes the whole move. ' : t.kind === 'woods' ? 'Woods: good cover. ' : t.kind === 'village' ? 'Village: good cover. '
  : t.kind === 'bridge' ? 'Bridge: no cover. ' : t.fall ? 'Rockfall: nothing on wheels or tracks gets past. ' : t.rock ? 'Rocks: light cover, hard to spot. ' : t.hedge ? 'Hedgerow: light cover, blocks some views. ' : t.rail ? 'Railway bank: light cover. ' : t.run ? 'Runway: fast, no cover. ' : t.auto ? 'Autobahn: fast, no cover. ' : t.stream && !t.road ? 'Stream: slow to cross. ' : '';
const spotOf = (r, c) => { const t = terrAt(r, c); return t ? { x: t.px, z: t.pz } : HX.hexCenter(r, c); };      // where a unit in this hex stands

const AUTO = params.has('auto'), SPEED = params.has('speed') ? Math.max(0.25, parseFloat(params.get('speed'))) : 1;
let cinema = params.get('cine') !== '0';
try { if (localStorage.getItem('af-cine') === '0' && !params.has('cine')) cinema = false; } catch (e) {}
let R = null, G = null;
/* You command the Soviets (nation 'SU' on the mission): in the code you are still 'US' and the computer is 'SU'; on the screen the vehicles, colors and words change places */
const RED = () => !!(G && G.mission && G.mission.nation === 'SU'), FOE = () => (RED() ? 'American' : 'Soviet');
const armyOf = (side) => (RED() ? (side === 'US' ? 'SU' : 'US') : side);      // whose vehicles and voices

/* ============================================================
   MODELS: code-made, about 4x real size so they read from the tabletop camera, facing +x.
   Each vehicle is two meshes (hull, turret) with colours baked into the vertices: few draw calls on the phone.
   ============================================================ */
const UMV = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }));
const UMW = patch(new THREE.MeshStandardMaterial({ color: 0x1d1b18, roughness: 1 }));
const PAL = {
  US: { hull: 0x5a613f, dark: 0x3d422b, track: 0x24261d, steel: 0x30322a, light: 0x6d7250, wheel: 0x2c2e24 },
  SU: { hull: 0x5e6a39, dark: 0x46502a, track: 0x24261d, steel: 0x30322a, light: 0x707c48, wheel: 0x2c2e24 },
};
class Kit {
  constructor() { this.geos = []; }
  add(geo, col, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    const c = new THREE.Color(col), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    this.geos.push(g); return this;
  }
  box(l, h, w, col, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(l, h, w), col, x, y, z, rx, ry, rz); }
  cyl(r1, r2, len, col, x, y, z, rx, ry, rz, seg = 10) { return this.add(new THREE.CylinderGeometry(r1, r2, len, seg), col, x, y, z, rx, ry, rz); }
  barrel(r, len, col, x, y, z) { return this.cyl(r, r, len, col, x + len / 2, y, z, 0, 0, Math.PI / 2, 8); }
  wheel(r, col, x, y, z, w = 0.16) { return this.cyl(r, r, w, col, x, y, z, Math.PI / 2, 0, 0, 10); }
  dome(r, sy, sz, col, x, y, z) { const g = new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, sy, sz); return this.add(g, col, x, y, z); }
  mesh() {
    let n = 0; for (const g of this.geos) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const g of this.geos) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Mesh(geo, UMV); m.castShadow = true; m.receiveShadow = true; return m;
  }
}
const MODEL_CACHE = new Map();
const lookOf = (u) => (u.ty.look ? u.ty.look.toUpperCase() : armyOf(u.side));      // whose clothes the soldiers wear (tools/vehicles/soldier.js)
const CREW = {      // men with a weapon that stands on the ground, and the mules
  DSHK: (i) => [['dshk', 'kneel', 0.35, 0, 0, 1], ['rifle', 'kneel', -0.35, 0.05, 0, i * 5 + 2], ['rifle', 'kneel', -0.1, 0.55, 0.3, i * 5 + 3]],
  MORT: (i) => [['mortar', 'kneel', 0.3, 0, 0, 1], ['rifle', 'kneel', -0.25, -0.3, 0.6, i * 5 + 2], ['leader', 'stand', -0.55, 0.45, 0.2, i * 5 + 3]],
  STNG: (i) => [['stinger', 'stand', 0.4, -0.3, 0, i * 5 + 1], ['rifle', 'kneel', -0.35, 0.5, 0.4, i * 5 + 4]],
  MULE: (i) => [['mule', 'stand', 0.5, -0.45, 0, 1], ['mule2', 'stand', -0.45, 0.35, 0.1, 2], ['rifle', 'stand', 1.05, 0.1, 0, i * 5 + 3]],
  MILAN: (i) => [['milan', 'prone', 0.3, 0, 0, i * 5 + 1], ['rifle', 'prone', 0.1, 0.62, 0.1, i * 5 + 4]],
  SFHQ: (i) => [['leader', 'kneel', 0.3, -0.35, 0, i * 5 + 1], ['rifle', 'stand', -0.35, 0.4, 0.3, i * 5 + 4]],
};
function buildModel(type, side, i = 0) {    // -> { hull, turret|null, rotor?, tail? }
  if (CREW[type]) { const k = type + i % 3; if (!MODEL_CACHE.has(k)) MODEL_CACHE.set(k, SOLDIER.make(side, CREW[type](i % 3))); return { hull: Object.assign(new THREE.Mesh(MODEL_CACHE.get(k).hull, UMV), { castShadow: true, receiveShadow: true }), turret: null, rotor: null, tail: null }; }
  const key = type === 'team' ? type + side + i % 3 : type + side;
  if (!MODEL_CACHE.has(key)) MODEL_CACHE.set(key, type === 'team' ? SOLDIER.make(side, [['at', 'kneel', 0.5, -0.45, 0, i * 5 + 1], ['rifle', i % 3 % 2 ? 'prone' : 'kneel', -0.35, 0.6, 0, i * 5 + 4]]) : VEH.model(type, side));      // tools/vehicles/ makes every vehicle and aircraft
  const c = MODEL_CACHE.get(key);
  const hull = new THREE.Mesh(c.hull, UMV); hull.castShadow = hull.receiveShadow = true;
  let turret = null;
  if (c.turret) { turret = new THREE.Mesh(c.turret, UMV); turret.castShadow = turret.receiveShadow = true; turret.position.set(c.tX, c.tY, 0); }
  let rotor = null, tail = null;
  if (c.rotor) {                             // main rotor: blades plus a faint spinning disc
    rotor = new THREE.Mesh(c.rotor, UMV); rotor.castShadow = true; rotor.position.set(c.rX, c.rY, 0);
    rotor.userData.disc = VEH_AIR.disc(c.disc); rotor.add(rotor.userData.disc);
    tail = new THREE.Mesh(c.tail, UMV); tail.position.set(c.lX, c.lY, c.lZ);
  }
  return { hull, turret, rotor, tail };
}
// dug-in earth berm, shared geometry
const bermGeo = (() => { const g = new THREE.TorusGeometry(1.75, 0.42, 5, 18); g.rotateX(Math.PI / 2); g.scale(1.25, 0.55, 0.95); return g; })();
const bermMat = patch(new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: 1 }));

//@@SIGNS@@
const SQUAD_CACHE = new Map();
/* a squad (tools/vehicles/soldier.js) in a loose line in front of the carriers, with a gap in the middle for the leading one */
function squadGeo(side, pose) {
  const P = pose === 'dug' ? [['rifle', 'prone'], ['mg', 'prone'], ['rifle', 'prone'], ['at', 'kneel'], ['leader', 'kneel'], ['rifle', 'prone'], ['mg', 'prone'], ['rifle', 'prone']]
    : [['rifle', 'kneel'], ['mg', 'prone'], ['rifle', 'stand'], ['at', 'kneel'], ['leader', 'kneel'], ['rifle', 'run'], ['mg', 'prone'], ['rifle', 'kneel']];
  return SOLDIER.make(side, P.map(([role, ps], i) => [role, ps, 3.65 + (hash2(i, 9) - 0.5) * 1.5 - (role === 'leader' ? 0.5 : 0), (i - 3.5) * 0.9 + (i < 4 ? -0.75 : 0.75) + (hash2(i, 3) - 0.5) * 0.36, (hash2(i, 5) - 0.5) * 0.7, i * 7 + 3]));
}
const vis = new Map();                       // unit id -> what is drawn
/* the rules decide a hit at once, the picture shows it when the round lands: until then the target is held as it was (the owner, 24 Dec: "already a sinking wreck") */
const holdHit = (v, on = true) => { if (v) v.held = on; }, upYet = (v) => v.u.alive || !!v.held;
const V = (u) => vis.get(u.id);
/* PLATOONS: every unit is 1-4 vehicles. v.mem = the running ones, each with its own place, so losses burn where they stopped.
   Standing: a loose wedge. Driving: one behind the other along the path, so they stay on roads and bridges. */
const MEM_S = 0.62, MEM_GAP = 3.2;
const FORM = { 1: [[0, 0]], 2: [[1.0, -2.1], [-1.0, 2.1]], 3: [[2.0, 0], [-1.3, -2.9], [-1.3, 2.9]], 4: [[2.3, -1.4], [0.9, 1.6], [-1.3, -3.5], [-2.4, 3.6]] };
/* one vehicle of a platoon: number i of its hull and turret, not yet placed */
function makeMem(u, i) {
  const m = buildModel(CREW[u.type] ? u.type : u.ty.foot ? 'team' : u.ty.body, u.ty.foot ? lookOf(u) : armyOf(u.side), i), g = new THREE.Group(), k = u.ty.foot ? 0.95 : 1.3 * (u.ty.n === 1 ? 0.8 : u.ty.air ? 0.8 : MEM_S); g.rotation.order = 'YXZ'; g.scale.setScalar(k);
  g.add(m.hull); for (const o of [m.turret, m.rotor, m.tail]) if (o) g.add(o);
  return { i, g, hull: m.hull, turret: m.turret, rotor: m.rotor, tail: m.tail, ox: 0, oz: 0, yaw: 0, kick: 0, jx: (Math.random() - 0.5) * 0.7, jz: (Math.random() - 0.5) * 0.7 };
}
function makeVis(u) {
  const group = new THREE.Group(), body = new THREE.Group(), mem = [];
  group.add(body);
  if (!u.ty.ship) for (let i = 0; i < u.hp; i++) { const m = makeMem(u, i); body.add(m.g); mem.push(m); }
  const berm = new THREE.Mesh(new THREE.BufferGeometry(), bermMat); berm.receiveShadow = true; berm.visible = false; berm.matrixAutoUpdate = false; scene.add(berm);
  const cv = signCanvas();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, color: new THREE.Color(1.12, 1.12, 1.12) }));
  sp.renderOrder = 20; group.add(sp);
  scene.add(group);
  const c = spotOf(u.r, u.c);
  const v = { u, group, body, mem, hasTurret: !!(mem[0] && mem[0].turret), berm, sp, cv, tex, key: '', x: c.x, z: c.z, yaw: u.face, fYaw: u.face, tYaw: 0, tYawGoal: 0, path: null, wreck: false, shake: 0, air: !!u.ty.air, fly: standY(c.x, c.z) + 4.4, tilt: 0, bank: 0 };
  vis.set(u.id, v); if (u.ty.ship) { makeShip(v); if (!u.offboard) { const p = shipSpot(u); v.x = p.x; v.z = p.z; } } return v;
}
/* on a bridge or swimming: fixed places in the direction of the deck */
function deckSlot(v, t, i, n) {
  if (t.dir !== undefined) { const rows = Math.ceil(n / 2), sg = Math.cos(v.fYaw - t.dir) < 0 ? -1 : 1, q = ((rows - 1) / 2 - (i >> 1)) * 2.55 * sg, e = n > 1 ? (i % 2 - 0.5) * 1.1 : 0; return [Math.cos(t.dir) * q - Math.sin(t.dir) * e, Math.sin(t.dir) * q + Math.cos(t.dir) * e]; }      // on the autobahn bridge: two abreast
  const a = ((n - 1) / 2 - i) * (t.line ? 2.75 : 3.1); if (!t.line) return [0, a * (Math.sin(v.fYaw) < 0 ? -1 : 1)];      // swimming: nose to tail
  const q = t.line[Math.max(0, Math.min(t.line.length - 1, t.at + Math.round(a / 0.25) * (Math.cos(v.fYaw - lineYaw(t.line, t.at)) < 0 ? -1 : 1)))]; return [q[0] - t.px, q[1] - t.pz];      // on a short bridge: nose to tail along its road
}
//@@GROUND_MOVES@@
//@@SHIPS@@
/* where vehicle i of n stands when the platoon has stopped, as an offset from the middle of the hex (places: tools/ground_moves.js) */
function slotAt(v, i, n) { const t = terrAt(v.u.r, v.u.c); return !t ? FORM[n][i] : onStilts(t) ? deckSlot(v, t, i, n) : standOf(v, t, v.fYaw)[i]; }
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/* helicopters: v.fly = height above the sea they are at now; gameTick eases it over the ground and up when they pop up to shoot */
function placeAir(v) {
  const gy = standY(v.x, v.z), n = v.mem.length, c = Math.cos(v.yaw), s = Math.sin(v.yaw), tm = U.uTime.value;
  v.group.position.set(v.x, gy, v.z); v.berm.visible = false;
  for (let i = 0; i < n; i++) {
    const m = v.mem[i], f = n > 1 ? [i ? -2.2 : 1.6, i ? 2.7 : -2.3] : [0, 0]; m.ox = f[0] * c - f[1] * s; m.oz = f[0] * s + f[1] * c; m.yaw = v.yaw;
    m.g.position.set(m.ox, v.fly - gy + Math.sin(tm * 1.3 + i * 2 + v.u.id) * 0.12, m.oz);
    m.g.rotation.set(v.bank + Math.sin(tm * 0.9 + i) * 0.02, -v.yaw, -v.tilt, 'YXZ');
  }
}
/* where a vehicle's gun is, and where a round has to land to hit it */
const memY = (v, m) => v.air ? v.fly : v.ship ? v.ship.s.up : standY(v.x + m.ox, v.z + m.oz);
const floatY = (x, z) => (SEA ? Math.max(standY(x, z), SEAY - 0.34) : standY(x, z));      // carriers float in the sea, they do not drive on its bed
function placeVis(v) {
  if (v.air) { placeAir(v); return; } if (v.ship) { placeShip(v); return; } swimWakes(v);
  const y = standY(v.x, v.z), t = terrAt(v.u.r, v.u.c), swim = t && t.kind === 'river' && !v.path, dug = v.u.dug && !v.path && upYet(v), P = v.path, n = v.mem.length;
  const gy = swim ? waterY(v.x, v.z) - (SEA ? 0.34 : 0.25) : y;
  v.group.position.set(v.x, gy, v.z);
  for (let i = 0; i < n; i++) {
    const m = v.mem[i]; let ox, oz, yaw = v.yaw;
    if (P || v.halt) { ox = m.ox; oz = m.oz; } else { [ox, oz] = slotAt(v, i, n); m.ox = ox; m.oz = oz; }      // under way: walkDrive has placed it
    if (P || v.easing) yaw = m.yaw; else yaw = parkYaw(v, t, m, i);
    m.ox = ox; m.oz = oz; m.yaw = yaw;
    const wx = v.x + ox, wz = v.z + oz, c = Math.cos(yaw) * 0.9, s = Math.sin(yaw) * 0.9;
    const h = swim ? gy : floatY(wx, wz), pit = swim ? 0 : Math.atan2(floatY(wx + c, wz + s) - floatY(wx - c, wz - s), 1.8), rol = swim ? 0 : Math.atan2(floatY(wx + s, wz - c) - floatY(wx - s, wz + c), 1.8);
    m.g.position.set(ox - Math.cos(yaw) * m.kick * 0.35, h - gy - (dug ? 0.16 : 0) + (m.hop || 0), oz - Math.sin(yaw) * m.kick * 0.35);
    if (v.u.ty.foot && AFGHAN) { m.g.rotation.set(0, -yaw, 0, 'YXZ'); m.hull.matrixAutoUpdate = false; m.hull.matrix.set(1, 0, 0, 0, Math.tan(pit), 1, -Math.tan(rol), 0, 0, 0, 1, 0, 0, 0, 0, 1); }      // on a steep slope men stand upright, the group follows the ground
    else m.g.rotation.set(rol + (m.lean || 0), -yaw, pit + m.kick * 0.07 + (m.nod || 0), 'YXZ');
  }
  crushTrees(v, !P);
  v.berm.visible = dug && v.group.visible;
  if (dug) digBerms(v);
  if (v.u.ty.inf) {                                  // the infantry: out in front when the unit stands, mounted while it drives
    const pose = dug ? 'dug' : 'fire', key = lookOf(v.u) + pose;
    if (!SQUAD_CACHE.has(key)) SQUAD_CACHE.set(key, squadGeo(lookOf(v.u), pose));
    if (!v.squad) { v.squad = new THREE.Mesh(SQUAD_CACHE.get(key).hull, UMV); v.squad.castShadow = true; v.squad.scale.setScalar(0.95); v.body.add(v.squad); }
    { const own = !v.path && upYet(v) && v.group.visible && !swim && placeSquad(v, t, dug), c = own ? v.ownSquad : SQUAD_CACHE.get(key); if (v.near) c.mkHi(); v.squadC = c; v.squad.geometry = v.near ? c.hi.hull : c.hull; v.squad.rotation.y = -(own ? v.ownYaw : v.yaw); }
    v.squad.visible = upYet(v) && !v.path && !swim && !(t && t.kind === 'bridge');
  }
}
/* one bank of earth per dug-in vehicle, joined into a single shape */
function digBerms(v) {
  const key = v.mem.map((m) => m.ox.toFixed(1) + m.oz.toFixed(1) + m.yaw.toFixed(1)).join() + v.x + v.z; if (v.bermKey === key) return; v.bermKey = key;
  const S0 = 0.86, src = bermGeo.attributes, N = src.position.count, P = new Float32Array(v.mem.length * N * 3), C = new Float32Array(v.mem.length * N * 3), idx = [], ix = bermGeo.index.array;
  v.mem.forEach((m, q) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw);
    for (let i = 0; i < N; i++) { const x = src.position.getX(i) * S0, z = src.position.getZ(i) * S0, wx = v.x + m.ox + x * c - z * s, wz = v.z + m.oz + x * s + z * c, o = (q * N + i) * 3;
      P[o] = wx; P[o + 1] = standY(wx, wz) + 0.03 + src.position.getY(i) * S0; P[o + 2] = wz; C[o] = src.color.getX(i); C[o + 1] = src.color.getY(i); C[o + 2] = src.color.getZ(i); }
    for (const k of ix) idx.push(q * N + k); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();
  v.berm.geometry.dispose(); v.berm.geometry = g;
}
/* one vehicle is knocked out: it leaves the platoon and burns where it stands */
function loseVehicle(v, m, quiet) {
  if (v.ship) { shipHurt(v, m, quiet); return; }
  const i = v.mem.indexOf(m); if (i < 0) return; v.mem.splice(i, 1); loseStand(v, i);
  if (v.u.ty.foot) { v.body.remove(m.g); return; }      // men on foot: nothing burns
  if (v.air) {                                    // a helicopter spins down and burns where it hits the ground
    scene.attach(m.g); m.g.visible = true; m.rotor.userData.disc.visible = false;
    if (quiet) { m.g.position.y = standY(m.g.position.x, m.g.position.z) + 0.1; burnOut(v, m, true); }
    else crashes.push({ v, m, vy: 1.2, vx: Math.cos(v.yaw) * 2.2, vz: Math.sin(v.yaw) * 2.2, spin: Math.random() < 0.5 ? 5 : -5 });
    return;
  }
  if (onStilts(terrAt(v.u.r, v.u.c))) v.halt = true;                                  // the others hold their places until the platoon next drives
  scene.attach(m.g); m.g.visible = true; burnOut(v, m, quiet);
}
const crashes = [];
function tickCrashes(dt) {
  for (let i = crashes.length - 1; i >= 0; i--) {
    const k = crashes[i], p = k.m.g.position; k.vy -= 7 * dt; p.x += k.vx * dt; p.z += k.vz * dt; p.y += k.vy * dt; k.m.g.rotation.y += k.spin * dt; k.m.g.rotation.z += 0.35 * dt; k.m.rotor.rotation.y += 9 * dt;
    if (Math.random() < dt * 26) puff(p.x, p.y + 0.6, p.z, { color: 0x2b2926, size: 1.3, life: 1.8, grow: 1.8, rise: 0.6, op: 0.75 });
    const gy = Math.max(standY(p.x, p.z), waterAt(p.x, p.z)); if (p.y > gy + 0.15) continue;
    p.y = gy + 0.1; crashes.splice(i, 1); NFX.setScale(0.6); NFX.impact({ x: p.x, y: gy + 0.4, z: p.z }, 'kill'); NFX.setScale(1); onImpact({ x: p.x, y: gy, z: p.z }, { killed: true, hit: true }, k.v, false); SND.boom('kill', p.x, p.z);
    burnOut(k.v, k.m, true);
  }
}
/* A vehicle that is hit on top of an older wreck rolls to the nearest clear spot before it stops, so wrecks stand beside each other instead of
   inside each other. None is taken away: the field should show what the battle cost (the owner, 24 Dec). */
const rolling = [];
function rollClear(v, m) {
  const p = m.g.position, clash = (x, z, r) => fallen.some((f) => Math.hypot(f.p[0] - x, f.p[2] - z) < r) || [...vis.values()].some((w) => !w.air && !w.ship && upYet(w) && w.group.visible && w.mem.some((q) => q !== m && Math.hypot(w.x + q.ox - x, w.z + q.oz - z) < r));
  if (v.air || !clash(p.x, p.z, 2.3)) return; const yaw = -m.g.rotation.y; let b = null, bs = 1e9;
  for (const r of [0.8, 1.6, 2.4, 3.2, 4]) for (let k = 0; k < 16; k++) { const a = yaw + k * Math.PI / 8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (r > bs || onDeck(x, z) !== onDeck(p.x, p.z) || riverDist(x, z) < 2.4 && riverDist(p.x, p.z) >= 2.4 || lotGap(x, z) < 0.7 || treeN[wIdx(x, z)] > 1 || Math.abs(standY(x, z) - standY(p.x, p.z)) > 1.2 || clash(x, z, 2.3)) continue; const s = r + Math.min(k, 16 - k) % 8 * 0.12; if (s < bs) { bs = s; b = [x, z]; } }
  if (!b) return; rolling.push({ g: m.g, x0: p.x, z0: p.z, x: b[0], z: b[1], dy: p.y - standY(p.x, p.z), t: 0 }); p.set(b[0], b[1] === undefined ? p.y : standY(b[0], b[1]) + p.y - standY(p.x, p.z), b[1]);
}
function tickRolling(dt) { for (let i = rolling.length - 1; i >= 0; i--) { const o = rolling[i]; o.t = Math.min(1, o.t + dt * 1.4); const k = 1 - (1 - o.t) * (1 - o.t), x = o.x0 + (o.x - o.x0) * k, z = o.z0 + (o.z - o.z0) * k; o.g.position.set(x, standY(x, z) + o.dy, z); if (o.t >= 1) rolling.splice(i, 1); } }
/* after the flames, one thin column of smoke stands over every hex with wrecks in it, thicker where more of them lie, for the rest of the battle.
   Only the eight nearest to where you look are drawn, so it costs the same late in a battle as early. */
let pyres = [], pyreN = -1, pyreT = 0;
function tickPyres(dt) {
  if (fallen.length !== pyreN) { pyreN = fallen.length; const M = new Map(); for (const f of fallen) { const h = HX.pointToHex(f.p[0], f.p[2]), k = HXK(h.r, h.c), o = M.get(k); if (o) { o.n++; if (o.n % 3 === 0) o.at.push(f.p); } else M.set(k, { n: 1, at: [f.p], acc: Math.random() }); } pyres = [...M.values()]; }
  if (!pyres.length || FXS.cine) return; if ((pyreT -= dt) < 0) { pyreT = 1; for (const o of pyres) o.d = Math.hypot(o.at[0][0] - cam.tx, o.at[0][2] - cam.tz); pyres.sort((a, b) => a.d - b.d); }
  const top = Math.min(8, pyres.length); for (let i = 0; i < top; i++) { const o = pyres[i]; o.acc += dt / (o.n > 3 ? 0.6 : 0.9); if (o.acc < 1) continue; o.acc = 0; const p = o.at[Math.floor(Math.random() * o.at.length)], q = Math.min(1, o.n / 5); puff(p[0], p[1] + 0.8, p[2], { color: 0x2f2d2a, size: 0.7 + 0.4 * q, life: 6 + 2 * q, grow: 2.6 + q, rise: 1.5, op: 0.34 + 0.16 * q, drift: 0.2 }); }
}
/* where vehicles burned out, for the save (tools/save_page.js) */
const fallen = [];
/* Burnt-out vehicles. Trucks and the Bv 206 burn down to other shapes (neon/wrecks.js: bare hoops, melted cabs), with a quarter of the triangles.
   Tanks and carriers keep their own far model, only burnt: beside it Neon's shapes are too coarse up close (no wheels, flat turrets). Scrap lies beside three wrecks in four.
   All of it follows from the unit and the vehicle's number, so a saved battle gets the same wrecks back. */
const WRECK_OF = { m35: 'truck_us_wreck', ural: 'truck_su_wreck', fuel: 'truck_su_wreck', zu23: 'truck_su_wreck', bv206: 'bv206_wreck' };
const SCRAP = [null, ['track_strip', 2.6, -0.6, 0.3], ['road_wheels', -2.5, 1.7, 0.8], ['hull_plate', 2.7, 1.5, 0.5]], WRECK_GEO = new Map();
const wreckBit = (name, s) => NEON_WRECKS.buildWreckGeo(THREE, name).rotateY(Math.PI / 2).scale(s, s, s);      // metres, facing +z -> map units, facing +x
function joinGeo(list) { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = list.map((g) => (g.index ? g.toNonIndexed() : g).attributes[k].array), F = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let n = 0; for (const a of A) { F.set(a, n); n += a.length; } o.setAttribute(k, new THREE.BufferAttribute(F, 3)); } o.computeBoundingSphere(); return o; }
function charMem(m, u, blown) {               // blown: the turret has been thrown off (T-72, T-64, T-80)
  const c = m.hull.userData.lod;
  if (c && c.s && !u.ty.air && !u.ty.foot) {
    const w = WRECK_OF[u.ty.body], n = Math.floor(hash2(u.id * 7 + m.i, 41) * 997), q = SCRAP[n % 4], wheels = u.ty.body === 'm35' || u.ty.body === 'ural' || u.ty.body === 'bm21' || u.ty.body.startsWith('brdm') || u.ty.body === 'btr', bit = q && !(wheels && n % 4 < 3), key = u.ty.body + u.side + (bit ? n % 4 : 0) + !!blown;
    if (!WRECK_GEO.has(key)) {
      const L = [w ? wreckBit(w, c.s) : c.hull];
      if (bit) L.push(wreckBit(q[0], c.s).rotateY(q[3]).translate(q[2] * c.s, 0, -q[1] * c.s));
      if (blown) L.push(wreckBit('turret_ring', c.s).translate(c.tX, c.tY - 0.01, 0));
      WRECK_GEO.set(key, L.length > 1 ? joinGeo(L) : L[0]);
    }
    m.hull.geometry = WRECK_GEO.get(key); m.hull.material = UMW; m.hull.position.y = -0.03; delete m.hull.userData.lod;
    if (!m.turret) return; if (w) { m.g.remove(m.turret); m.turret = null; return; }
    m.turret.geometry = c.turret; m.turret.material = UMW; if (blown) return;
    m.turret.rotation.z = -0.045; m.turret.rotation.y += n % 2 ? 0.5 : -0.7; m.turret.position.y -= 0.03; return;      // the gun hangs down
  }
  m.hull.geometry = c ? c.hull : m.hull.geometry; if (m.turret && c) m.turret.geometry = c.turret;
  if (m.rotor) { m.rotor.material = UMW; m.tail.material = UMW; m.rotor.rotation.set(0.12, m.rotor.rotation.y, 0.1); m.rotor.userData.disc.visible = false; }
  m.hull.material = UMW; if (m.turret) { m.turret.material = UMW; m.turret.rotation.z = 0.12; m.turret.rotation.y += 0.5; m.turret.position.y -= 0.05; }
}
function burnOut(v, m, quiet) {
  if (SEA) { const p = m.g.position; if (height(p.x, p.z) < SEAY - 0.35) { if (quiet) { scene.remove(m.g); return; } charMem(m, v.u); sinking.push({ g: m.g, t: 0, y: p.y, fire: NFX.burn({ x: p.x, y: p.y + 0.6, z: p.z }) }); return; } }      // out at sea nothing burns for long: it goes under
  if (!quiet) rollClear(v, m); const blown = !quiet && turretBlows(v, m); charMem(m, v.u, blown); m.g.rotation.z += 0.05; m.g.rotation.x += 0.04; const f = { id: v.u.id, i: m.i, p: m.g.position.toArray(), q: m.g.rotation.toArray().slice(0, 3) }; fallen.push(f);
  if (blown) tossTurret(m, f);
  const p = m.g.position, live = emitters.filter((e) => e.kind === 'wreck'); if (live.length > 9) live[0].until = 0;      // at most ten fires at once
  emitters.push({ kind: 'wreck', v, fire: NFX.burn({ x: p.x, y: p.y + 0.6, z: p.z }), until: U.uTime.value + 75 });
  wrecks.push({ m, t: U.uTime.value + 9 });
  if (v.berm.visible) { v.bermKey = ''; }
}
/* old wrecks are joined eight at a time, so a long battle costs the phone no more than a short one */
const wrecks = []; let grave = null;
function tickWrecks() {
  const w = wrecks[0]; if (!w || U.uTime.value < w.t) return; wrecks.shift();
  w.m.g.updateWorldMatrix(true, true); const parts = [];
  for (const o of [w.m.hull, w.m.turret, w.m.rotor, w.m.tail]) if (o) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(o.matrixWorld); parts.push(g); }
  if (!grave || grave.n >= 8) { grave = { n: 0, mesh: new THREE.Mesh(new THREE.BufferGeometry(), UMW) }; grave.mesh.castShadow = grave.mesh.receiveShadow = true; scene.add(grave.mesh); }
  if (grave.n) parts.unshift(grave.mesh.geometry);
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const A = parts.map((g) => g.attributes[k].array), L = A.reduce((s, a) => s + a.length, 0), F = new Float32Array(L); let o = 0; for (const a of A) { F.set(a, o); o += a.length; } out.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
  for (const g of parts) g.dispose(); grave.mesh.geometry = out; out.computeBoundingSphere(); grave.n++; scene.remove(w.m.g);
}
function refreshBadge(v) {
  if (v.held) return;
  const u = v.u, k = [u.hp, u.dug, u.alive && R.morState(u), u.ammo <= 1, u.alive].join();
  if (k !== v.key) { v.key = k; placeVis(v); }      // the sign itself: tools/unit_signs.js
}

/* ---- fog of war: you see only what your units see. Wrecks you saw stay on the map. ---- */
let seenUS = new Set();
const everSeen = new Set();
function refreshFog() {
  R.remember('US'); refreshMines();
  seenUS = S.phase === 'place' ? new Set() : R.spotted('US');
  for (const v of vis.values()) {
    const u = v.u;
    if (u.offboard || v.below) { v.group.visible = v.berm.visible = false; continue; }      // below: still in the hold of a ship (tools/ship_show.js)
    const show = u.side === 'US' || seenUS.has(u) || (!u.alive && everSeen.has(u.id)) || !!v.forceShow || !!v.held && v.group.visible;
    if (show && u.alive) everSeen.add(u.id);
    v.group.visible = show; v.berm.visible = show && u.dug && upYet(v) && !v.path;
    if (!u.alive && !v.wreck && !v.held && show) makeWreck(v);
  }
}

/* ============================================================
   EFFECTS: glows, tracers, missiles with smoke trails, falling shells, dust, fires, smoke screens, floating text
   ============================================================ */
const emitters = [];
const puff = (x, y, z, o) => NFX.puff(x, y, z, o);
const NFX = NEON_FX.createFx({ THREE, scene, camera, height, look: { glsl: GLSL_FOG, uniforms: U } });   // battle effects (neon/fx.js): flashes, tracers, impacts, wreck fires, dust
const glow = (p, size, col = 0xffb860, life = 0.22) => puff(p.x, p.y, p.z, { color: col, add: true, size, life, grow: 0.4, rise: 0, op: 1, must: true });
function shot(a, b, kind, side) {             // -> promise that resolves when the round arrives. kind: tank | autocannon | missile | mortar | howitzer
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const life = kind === 'missile' ? Math.max(cinema ? 1.1 : 0.6, len / 70) : (kind === 'mortar' || kind === 'howitzer') ? (cinema ? 1.0 : 0.45) : (cinema ? Math.max(0.6, len / 110) : Math.max(0.16, len / 280));
  return NFX.tracer(a, b, kind, side, life / spd());
}
const fxKind = (ty, tgt) => tgt && tgt.air ? (ty.cls === 'aa' ? 'autocannon' : ty === R.TYPES.BMP2 ? 'autocannon' : 'missile') : ty.air && tgt && tgt.arm < 1 ? 'autocannon' : ty.indirect ? (ty.body === 'gun' ? 'howitzer' : 'mortar') : ty.missile ? 'missile' : ty.cls === 'tank' ? 'tank' : 'autocannon';
function makeWreck(v, quiet) {               // the whole platoon is gone
  if (v.ship) { sinkShip(v, quiet); return; }
  v.wreck = true; v.berm.visible = false; v.sp.visible = false; if (v.squad) v.squad.visible = false;
  while (v.mem.length) loseVehicle(v, v.mem[0], quiet);
}
const smokeVis = new Map();                  // hex key -> emitter
function refreshSmokeVis() {
  for (const [k, e] of smokeVis) if (!G.smoke.has(k)) { e.dead = true; smokeVis.delete(k); }
  for (const k of G.smoke.keys()) if (!smokeVis.has(k)) {
    const [r, c] = k.split(',').map(Number), p = HX.hexCenter(r, c);
    const e = { kind: 'smoke', x: p.x, z: p.z, acc: Math.random(), dead: false }; e.dark = inBlaze(e); e.field = !!(G.burnt && G.burnt.includes(k));
    smokeVis.set(k, e); emitters.push(e);
    for (let i = 0; i < 3; i++) puff(p.x + (Math.random() - 0.5) * 7, standY(p.x, p.z) + 1.5, p.z + (Math.random() - 0.5) * 7, { color: e.dark ? 0x4a4641 : 0xe8e8e2, size: 5, life: 7, grow: 1.2, rise: 0.4, op: 0.85, drift: 0.6, must: true });
  }
}
const floats = [];
const floatCss = document.createElement('style');
floatCss.textContent = `.flt{position:fixed;left:0;top:0;pointer-events:none;font:800 16px/1 -apple-system,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);white-space:nowrap}
.flt.miss{color:#d8dde2}.flt.hit{color:#ffd166}.flt.kill{color:#ff6b5b;font-size:18px}.flt.amb{color:#9fe0a0;font-size:13px}`;
document.head.appendChild(floatCss);
function floatText(x, y, z, text, cls) {
  const el = document.createElement('div'); el.className = 'flt ' + (cls || ''); el.textContent = text; document.body.appendChild(el);
  floats.push({ el, p: new THREE.Vector3(x, y, z), t: 0 });
}
function tickFx(dt) {
  const tm = U.uTime.value;
  for (let i = emitters.length - 1; i >= 0; i--) {
    const e = emitters[i];
    if (e.kind === 'wreck') {
      if (tm > e.until) { e.fire.stop(); emitters.splice(i, 1); }
    } else if (e.kind === 'smoke') {
      if (e.dead) { emitters.splice(i, 1); continue; }
      e.acc += dt;
      if (e.field) { while (e.acc > 1.5) { e.acc -= 1.5; puff(e.x + (Math.random() - 0.5) * 8, standY(e.x, e.z) + 0.8 + Math.random() * 1.5, e.z + (Math.random() - 0.5) * 8, { color: [0x6e6a64, 0x8b867e, 0x55514b][Math.floor(Math.random() * 3)], size: 6.5, life: 6.5, grow: 1.1, rise: 0.8, op: 0.8, drift: 0.9, must: true }); } continue; }      // burning heather: low, wide, gray
      while (e.acc > 0.7) { e.acc -= 0.7; puff(e.x + (Math.random() - 0.5) * 8, standY(e.x, e.z) + 1.2 + Math.random() * 2, e.z + (Math.random() - 0.5) * 8, e.dark ? { color: [0x3a3733, 0x55514b, 0x6b665e][Math.floor(Math.random() * 3)], size: 4.6, life: 7, grow: 1.3, rise: 0.9, op: 0.72, drift: 0.9 } : { color: 0xe6e6df, size: 5, life: 7, grow: 1.3, rise: 0.3, op: 0.8, drift: 0.7 }); }
    }
  }
  { const k = Math.max(0, Math.min(1, (105 - cam.dist) / 35)); NFX.focus(cam.tx, standY(cam.tx, cam.tz) + 1.2, cam.tz, k); }
  hlMat.opacity += ((S.busy || S.phase === 'enemy' ? Math.max(0, Math.min(1, (cam.dist - 45) / 30)) : 1) - hlMat.opacity) * Math.min(1, dt * 6);      // marked areas fade out in close battle views
  NFX.update(dt);
  const taken = [], top0 = floats.length ? Math.max(104, gObj.getBoundingClientRect().bottom) : 0; if (floats.length && +gBanner.style.opacity > 0) { const b = gBanner.getBoundingClientRect(); taken.push({ x: (b.left + b.right) / 2, w: b.width, top: b.top, y: b.bottom, ban: 1 }); }      // texts never cover each other, the banner, the place signs or the buttons at the top
  if (floats.length) for (const e of [gTurn, gPause, gAir, gQuay]) { const b = e.getBoundingClientRect(); if (b.width) taken.push({ x: (b.left + b.right) / 2, w: b.width + 8, top: b.top - 4, y: b.bottom + 4, ban: 1 }); }
  if (floats.length && !FXS.cine) for (const t of objTags) if (t.el.style.display === 'block' && t.el.style.opacity !== '0') { const b = t.el.getBoundingClientRect(); taken.push({ x: (b.left + b.right) / 2, w: b.width, top: b.top - 2, y: b.bottom, ban: 1 }); }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt * Math.min(2, spd());
    const p = f.p.clone(); p.y += f.t * 2.2; p.project(camera);
    f.w = f.w || f.el.offsetWidth + 8; f.h = f.h || f.el.offsetHeight + 5;
    const x = Math.max(f.w / 2 + 6, Math.min(innerWidth - f.w / 2 - 6, (p.x * 0.5 + 0.5) * innerWidth)), y0 = Math.max(top0 + f.h, Math.min(innerHeight - 84, (-p.y * 0.5 + 0.5) * innerHeight)); let y = y0;
    for (let n = 0; n < 10; n++) { const o = taken.find((q) => Math.abs(q.x - x) < (q.w + f.w) / 2 && y > q.top && y - f.h < q.y); if (!o) break; y = o.y + f.h; }      // the newest text keeps its place, older ones move down
    f.dy = f.dy === undefined ? y - y0 : f.dy + (y - y0 - f.dy) * Math.min(1, dt * 12); taken.push({ x, w: f.w, top: y - f.h, y });
    f.el.style.transform = `translate(${x}px, ${y0 + f.dy}px) translate(-50%, -100%)`;      // never cut off at the edge
    f.el.style.opacity = String(Math.min(1, 2.2 - f.t));
    if (f.t > 2.2 || p.z > 1) { f.el.remove(); floats.splice(i, 1); }
  }
}

/* ---- hex highlights draped on the ground ---- */
const hlMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, toneMapped: false });
const hlMesh = new THREE.Mesh(new THREE.BufferGeometry(), hlMat); hlMesh.frustumCulled = false; hlMesh.renderOrder = 5; scene.add(hlMesh);
function setHighlights(list) {      // list of {r, c, col:[r,g,b,a], ring?, flat?}
  const pos = [], colr = [], RAD = 5.1, idx = [];
  for (const h of list) {
    const ctr = HX.hexCenter(h.r, h.c);
    const SUB = h.ring ? 9 : h.line ? 6 : 3;      // a ring is only its outer edge, so it needs more points to lie on the ground without gaps
    const corner = (k) => [ctr.x + Math.cos(Math.PI / 6 + k * Math.PI / 3) * RAD, ctr.z + Math.sin(Math.PI / 6 + k * Math.PI / 3) * RAD];
    for (let k = 0; k < 6; k++) {
      const a = corner(k), b = corner((k + 1) % 6), o = [ctr.x, ctr.z], b0 = pos.length / 3;
      for (let i = 0; i <= SUB; i++) for (let j = 0; j <= SUB - i; j++) {
        const u1 = i / SUB, v1 = j / SUB, w1 = 1 - u1 - v1;
        const x = o[0] * w1 + a[0] * u1 + b[0] * v1, z = o[1] * w1 + a[1] * u1 + b[1] * v1;
        pos.push(x, Math.max(standY(x, z), waterAt(x, z)) + 0.12, z);
        const edge = u1 + v1;
        const al = h.line ? h.col[3] * (edge > (WINTER ? 0.8 : 0.99) ? 1 : h.line) : h.ring ? h.col[3] * Math.pow(edge, 9) : h.flat ? h.col[3] : h.col[3] * (0.55 + 0.45 * edge);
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
const S = { sel: null, mode: 'move', fire: 'he', reach: null, target: null, aim: null, smokeAim: null, busy: false, phase: 'menu', undo: null, look: null };
const OBJCOL = { US: [0.35, 0.65, 1.0, 0.9], SU: [1.0, 0.35, 0.3, 0.9] };
/* move preview (the owner, 21 Dec): which reachable hexes give a line of fire on an enemy you know about, and what you'd see from the picked hex */
function inLine(u, h, e) {
  const d = R.dist(h, e);
  return !!R.weapon(u, e, d, h.r !== u.r || h.c !== u.c) && (u.ty.indirect || d <= 1 || R.losU(u, h, e));
}
let lofCache = null;
/* the owner, 21 Dec: orange must mean "move here and you can still shoot this turn". Missile carriers can't fire after moving,
   and nobody fires from a river crossing, so those hexes show yellow ("a shot from here next turn") instead. */
const fireAfterMove = (u, h) => !u.ty.still && u.ammo > 0 && !u.fired && R.morState(u) !== 'broken' && (u.ty.air || R.T(h.r, h.c).kind !== 'river');
function lineOfFire(u) {
  const key = [u.id, u.r, u.c, u.ammo, G.turn, [...seenUS].map((e) => e.id + ':' + e.r + ',' + e.c).join()].join('|');
  if (lofCache && lofCache.key === key) return lofCache.map;
  const map = new Map(), known = [...seenUS].filter((e) => e.alive);
  if (!u.ty.indirect && (u.ty.at || u.ty.sa)) for (const [k] of S.reach.best) {
    const [r, c] = k.split(',').map(Number), h = { r, c };
    if (known.some((e) => inLine(u, h, e))) map.set(k, fireAfterMove(u, h) && known.some((e) => R.odds(u, e, h)) ? 'now' : 'later');
  }
  lofCache = { key, map }; return map;
}
function shotsFrom(u, h) {                    // known enemies in line of fire from hex h, with the odds you'd get after the move
  return [...seenUS].filter((e) => e.alive && inLine(u, h, e)).map((e) => ({ e, o: fireAfterMove(u, h) ? R.odds(u, e, h) : null }));
}
function refreshHighlights() {
  const list = [];
  if (S.look) { setHighlights(S.look); return; }
  if (!G) { setHighlights(list); return; }
  if (naval()) { setHighlights(navHexes()); return; }
  for (const o of G.objectives) for (const h of o.hexes) list.push({ r: h.r, c: h.c, col: OBJCOL[o.owner], ring: true });
  list.push(...mineHexes(), ...eventHexes(), ...beachHexes());
  if (teamOn()) { list.push(...teamHexes()); setHighlights(list); return; }
  const u = S.sel;
  if (S.air && S.mineAim) for (const h of R.mineOk('US', S.mineAim)?.hexes || []) list.push({ r: h.r, c: h.c, col: [1, 0.55, 0.1, 0.6] });
  if (S.air) for (const e of seenUS) if (R.strikeOdds('US', e, S.strike)) list.push({ r: e.r, c: e.c, col: S.airAim === e ? [1, 0.25, 0.15, 0.9] : [1, 0.55, 0.1, 0.6] });
  if (S.phase === 'place') { if (u) list.push(...coverView(u), { r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.75] }); setHighlights(list); return; }
  if (tutLeave() && S.phase === 'player' && !S.target && !(u && (u.ty.air || u.side !== 'US'))) list.push(...wayHexes(u));
  if (u && S.phase === 'player') {
    if (S.mode === 'move' && S.reach && (!tutOn() || AUTO || tutStop())) {
      const lof = lineOfFire(u);
      const go = nowStop(u) || tutStop(); for (const [k] of S.reach.best) { if (k === go) continue; const [r, c] = k.split(',').map(Number); const f = lof.get(k); list.push({ r, c, col: f === 'now' ? [1, 0.36, 0.06, 0.62] : f === 'later' ? (WINTER ? [0.86, 0.58, 0, 0.75] : [1, 0.86, 0.3, 0.6]) : WINTER ? [0.01, 0.08, 0.3, 0.85] : [0.98, 0.98, 0.93, 0.8], line: f === 'now' ? 0.62 : f === 'later' ? 0.55 : WINTER ? 0.17 : 0.2 }); }      // a clear edge and a thin fill: dark blue on snow, where white was invisible
      const t = S.target;
      if (t) for (const e of shotsFrom(u, t).map((x) => x.e)) list.push({ r: e.r, c: e.c, col: [1, 0.2, 0.15, 0.95], ring: true });
      if (t) for (const p of t.path.slice(1)) list.push({ r: p.r, c: p.c, col: p === t.path[t.path.length - 1] ? [0.25, 0.9, 0.35, 0.9] : WINTER ? [0.02, 0.13, 0.36, 0.45] : [0.9, 0.9, 0.9, 0.6] });
    }
    if (S.mode === 'attack' && S.fire === 'smoke' && R.canSmoke(u)) { if (S.smokeAim) for (const h of HX.hexesWithin(S.smokeAim.r, S.smokeAim.c, 1)) list.push({ r: h.r, c: h.c, col: [0.95, 0.95, 0.95, 0.55] }); }
    else if (R.canAttack(u)) for (const e of seenUS) { const o = R.odds(u, e); if (o) list.push({ r: e.r, c: e.c, col: S.aim && S.aim.t === e ? [1, 0.25, 0.15, 0.9] : [1, 0.3, 0.2, 0.55] }); }
    if (u.ty.truck || u.ty.hq) for (const h of HX.hexRing(u.r, u.c, u.ty.truck ? R.SUP_RANGE : R.CMD_RANGE)) if (terrAt(h.r, h.c)) list.push({ r: h.r, c: h.c, col: u.ty.truck ? [1, 0.8, 0.25, 0.75] : [0.55, 0.4, 1, 0.6], flat: true });   // edge of supply / command reach
    if (u.side === 'US' && (u.ty.eng || u.ty.charge)) { const cl = R.clearable(u), ms = cl ? null : R.mineSpot(u, S.target); if (cl) list.push({ ...cl, col: [0.25, 0.9, 0.35, 0.8] }); else if (ms) list.push({ r: ms.r, c: ms.c, col: [0.3, 0.62, 1, 0.55] }); }      // what Rest clears, where Dig in lays mines
    list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.7] });
  }
  setHighlights(list);
}

/* ---- HUD ---- */
const hudCss = document.createElement('style');
hudCss.textContent = `
#title, #note, .tag, #hint { display:none !important; }
.plan h3 { margin:14px 0 6px; font-size:16px; } .plan ul { list-style:none; margin:0; padding:0; } .plan li { font-size:14px; line-height:1.4; padding:7px 0; border-top:1px solid rgba(128,128,110,.35); } .plan li b { display:block; font-size:12px; opacity:.75; }
#gTurn { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 10px); background:var(--panel); border:1px solid var(--panel-edge); border-radius:12px; padding:7px 12px; font-weight:700; font-size:14px; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); pointer-events:none; }
#gTurn small { display:block; font-weight:500; font-size:11px; color:var(--ink-dim); }
#gObj { position:fixed; right:12px; top:calc(env(safe-area-inset-top,0px) + 10px); display:flex; flex-direction:column; gap:4px; pointer-events:none; align-items:flex-end; }
#gObj div { background:var(--panel); border:1px solid var(--panel-edge); border-radius:10px; padding:4px 9px; font-size:12px; font-weight:600; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
#gObj .win { font-weight:800; }
#gObj i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:6px; }
#stats { top:calc(env(safe-area-inset-top,0px) + 58px) !important; left:12px; right:auto !important; text-align:left !important; opacity:.6; }
#gEnd { position:fixed; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 18px; border-radius:24px; border:0; background:var(--accent); color:var(--accent-ink); font:700 15px/1 inherit; font-family:inherit; }
#gEnd:disabled { opacity:.45; }
#gUndo, #gFast { position:fixed; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 16px; border-radius:24px; border:1px solid var(--panel-edge); background:var(--panel); color:var(--ink); font:700 14px/1 inherit; font-family:inherit; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
#gUndo { left:50%; transform:translateX(-50%); display:none; } #gFast { left:12px; display:none; }
#gFast.on { background:var(--accent); color:var(--accent-ink); }
#gBanner { z-index:3; position:fixed; left:50%; top:36%; transform:translate(-50%,-50%); background:rgba(16,20,22,.8); border:1px solid var(--panel-edge); border-radius:14px; padding:12px 22px; font-weight:800; font-size:20px; pointer-events:none; opacity:0; transition:opacity .4s; text-align:center; max-width:80vw; }
#gTurn, #gObj, #gEnd, #gNext, #gFast, #gUndo, #gPause, #gAir { z-index:2; }
#gBanner small { display:block; font-weight:500; font-size:12px; color:var(--ink-dim); margin-top:3px; }
#gModal { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(8,10,12,.55); padding:16px; z-index:50; }
#gModal .box { width:100%; max-width:430px; max-height:92vh; overflow:auto; background:rgba(20,24,26,.95); border:1px solid var(--panel-edge); border-radius:18px; padding:16px 16px 14px; }
#gModal h2 { margin:0 0 6px; font-size:20px; } #gModal p { margin:6px 0; font-size:14px; color:var(--ink-dim); }
#gModal table { width:100%; font-size:14px; margin:8px 0; border-collapse:collapse; } #gModal td { padding:3px 0; } #gModal td:last-child { text-align:right; font-weight:700; }
#gModal .go { width:100%; min-height:50px; margin-top:10px; border-radius:14px; border:0; background:var(--accent); color:var(--accent-ink); font:800 16px/1 inherit; font-family:inherit; }
#gModal .alt { background:rgba(255,255,255,.1); color:var(--ink); }
.views { display:none !important; }
.objTag { z-index:1; position:fixed; left:0; top:0; pointer-events:none; font:800 11px/1 -apple-system,system-ui,sans-serif; letter-spacing:.05em; text-transform:uppercase; padding:5px 8px; border-radius:8px; color:#0e1a26; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,.5); }
`;
document.head.appendChild(hudCss);
const neonCss = document.createElement('style'); neonCss.textContent = NEON_HUD_CSS + `
#gNext { position:fixed; left:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 16px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; }
#gPause { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 62px); width:44px; height:44px; padding:0; place-items:center; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); display:none; } #gPause:disabled { opacity:.55; }
#gFast { left:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); }
#stats { top:calc(env(safe-area-inset-top,0px) + 158px) !important; }
#gAir { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 112px); min-height:44px; padding:0 14px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; } #gAir.on { background:#b84a1f; color:#fff; } #gAir:disabled { opacity:.55; }
#gCard { z-index:5; position:fixed; left:12px; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 68px); max-width:480px; margin:auto; background:var(--af-paper); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:6px; padding:0 8px; box-shadow:var(--af-shadow); display:none; font:13px/1.35 -apple-system,system-ui,sans-serif; }
#gCard .hd { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; column-gap:8px; width:100%; min-height:48px; padding:5px 2px; border:0; background:none; color:inherit; font:inherit; text-align:left; }
#gCard .nm { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--af-ink-dim); font-size:12px; } #gCard .nm b { font-size:15px; font-weight:800; color:var(--af-ink); margin-right:6px; }
#gCard .st { display:flex; flex-wrap:wrap; align-items:center; gap:3px 4px; font-weight:600; } #gCard .st > span:not(.ch) { margin-right:5px; } #gCard .st .low { color:var(--af-bad); font-weight:800; }
#gCard .ch { font-size:11px; font-weight:800; line-height:1.3; padding:1px 5px; border-radius:3px; background:var(--af-khaki); color:var(--af-ink); } #gCard .ch.r { background:#f0cbc0; color:#7d2214; } #gCard .ch.y { background:#f3dfad; color:#6e4804; } #gCard .ch.g { background:#cfe6cf; color:#194d22; }
#gCard .i { width:24px; height:24px; border-radius:50%; border:1.5px solid var(--af-ink-dim); color:var(--af-ink-dim); display:grid; place-items:center; font:italic 700 14px/1 Georgia,serif; } #gCard.open .i { background:var(--af-olive); border-color:var(--af-olive); color:#fff; }
#gCard .l3 { padding:5px 2px 6px; border-top:1px solid var(--af-khaki); font-weight:600; } #gCard .l3:empty, #gCard .inf { display:none; } #gCard .warm { color:#a8480f; } #gCard .bad { color:var(--af-bad); }
#gCard.open .inf { display:block; padding:5px 2px 7px; border-top:1px solid var(--af-khaki); color:var(--af-ink-dim); } #gCard .inf div + div { margin-top:3px; } #gCard .inf b { color:var(--af-ink); }
.kinds { display:flex; gap:6px; margin:1px 0 6px; } .kinds button { flex:1; min-height:44px; padding:0 4px; border-radius:5px; border:1.5px solid var(--af-edge); background:var(--af-paper-hi); color:var(--af-ink); font:700 13px/1.1 -apple-system,system-ui,sans-serif; } .kinds button.on { background:var(--af-olive); color:var(--af-paper-hi); border-color:var(--af-olive-dk); }
#gCard .cmds { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:6px; padding:0 0 8px; } #gCard .cmds button { min-height:44px; padding:0; border-radius:5px; border:1.5px solid var(--af-edge); background:var(--af-paper-hi); color:var(--af-ink); font:700 14px/1 -apple-system,system-ui,sans-serif; }
#gCard .cmds button.on { background:var(--af-olive); color:var(--af-paper-hi); border-color:var(--af-olive-dk); } #gCard .cmds button.go { background:var(--af-accent); color:#fff; border-color:var(--af-olive-dk); } #gCard .cmds button:disabled { opacity:.38; }
#gPlace { position:fixed; left:10px; right:10px; bottom:calc(env(safe-area-inset-bottom,0px) + 10px); max-width:560px; margin:auto; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; padding:10px 12px; display:none; z-index:5; font:15px/1.35 -apple-system,system-ui,sans-serif; }
#gPlace b { font-size:16px; } #gPlace p { margin:3px 0 9px; min-height:40px; font-size:14px; } #gPlace .row { display:grid; grid-template-columns:1fr 1fr 1.5fr; gap:7px; }
#gPlace button { min-height:48px; border-radius:3px; border:2px solid var(--af-olive-dk); background:#e6dcc0; color:var(--af-ink); font:800 14px/1.1 -apple-system,system-ui,sans-serif; } #gPlace button.st { background:#b84a1f; color:#fff; font-size:16px; }`; document.head.appendChild(neonCss);   // Neon's 1985 field-map look (neon/hud.css)
const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
const gTurn = mk('div', 'gTurn'), gObj = mk('div', 'gObj'), gCard = mk('div', 'gCard'), gEnd = mk('button', 'gEnd', 'End turn'), gBanner = mk('div', 'gBanner'),
  gFast = mk('button', 'gFast', 'Fast ▸▸'), gUndo = mk('button', 'gUndo', '↶ Undo'), gNext = mk('button', 'gNext', 'Next ▸'), gPause = mk('button', 'gPause', '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>'), gAir = mk('button', 'gAir'), gPlace = mk('div', 'gPlace');
tags.length = 0;
gCard.innerHTML = `<button class="hd" aria-expanded="false"><span><span class="nm"></span><span class="st"></span></span><span class="i" aria-label="Details">i</span></button><div class="inf"></div><div class="l3"></div>
<div class="cmds"><button data-c="move">Move</button><button data-c="attack">Attack</button><button data-c="smoke">Smoke</button><button data-c="dig">Dig in</button><button data-c="rest">Rest</button></div>`;
const cHd = gCard.querySelector('.hd'), cNm = gCard.querySelector('.nm'), cSt = gCard.querySelector('.st'), cInf = gCard.querySelector('.inf'), cL3 = gCard.querySelector('.l3'), cCmds = gCard.querySelector('.cmds'), cBtn = {};
gCard.querySelectorAll('.cmds button').forEach((b) => { cBtn[b.dataset.c] = b; b.addEventListener('click', (e) => { e.stopPropagation(); command(b.dataset.c); }); });
let cardAt = 0;      // when a tap on the map last selected something: the same finger can still 'click' the card that has just come up under it
cHd.addEventListener('click', (e) => { if (performance.now() - cardAt < 450) return; const w = e.detail && !e.target.closest('.i') && wordAt(e.clientX, e.clientY); if (w) { wordCard(w); return; } S.info = !S.info; hud(); });
/* Fast: the button speeds up this Soviet turn only and is off again at the next one (the owner, 24 Dec: "hard to turn off"). The switch in the pause menu makes every Soviet turn start fast. */
let fast = false, fastAll = false; try { fastAll = localStorage.getItem('af-fastall') === '1'; } catch (e) {}
function setFast(on) { fast = on; gFast.classList.toggle('on', on); gFast.textContent = on ? 'Fast on ▸▸' : 'Fast ▸▸'; }
function fastButton(on) { gFast.style.display = on ? 'block' : 'none'; setFast(on && fastAll); }      // shown during the Soviet turn
/* what the switches in the pause menu do (tools/menu_screens.js) */
const HOME = false, gameOpt = {
  snd: () => SND.toggle(),
  cine: () => { cinema = !cinema; try { localStorage.setItem('af-cine', cinema ? '1' : '0'); } catch (e) {} },
  fast: () => { fastAll = !fastAll; try { localStorage.setItem('af-fastall', fastAll ? '1' : '0'); } catch (e) {} },
};
gFast.addEventListener('click', () => setFast(!fast));
gPause.addEventListener('click', () => pauseMenu());
gUndo.addEventListener('click', () => doUndo());
/* Next unit (the owner, 21 Dec): jump to the next of your units that can still act */
function canAct(u) {                          // it can still drive somewhere or shoot at something (the owner, 24 Dec); the sea battle too
  if (u.done || u.ty.ship && !u.ty.naval) return false; if (!u.moved && R.reach(u).best.size) return true;
  return R.canAttack(u) && [...seenUS].some((e) => e.alive && R.odds(u, e));
}
let shotKey = '', shotMemo = null;
function shotAt(u) {                         // the best attack worth ordering from where it stands -> that enemy, or null
  const k = [G.turn, ...G.units.map((x) => [x.r, x.c, x.hp, x.ammo, x.fired ? 1 : 0, x.done ? 1 : 0, x.dug ? 1 : 0, seenUS.has(x) ? 1 : 0].join())].join('|'); if (k !== shotKey) { shotKey = k; shotMemo = new Map(); }
  if (!shotMemo.has(u.id)) { let t = null, ev = -1; if (R.canAttack(u)) for (const e of seenUS) { const o = e.alive && R.odds(u, e); if (o && o.p >= 0.15 && o.ev > ev) { ev = o.ev; t = e; } } shotMemo.set(u.id, t); } return shotMemo.get(u.id);
}
/* Next leads with the platoons that have a shot, each once a turn; then it goes round as before */
const offered = { turn: 0, ids: new Set() };
function shotsLeft() { if (naval()) return []; if (offered.turn !== G.turn || offered.G !== G) { offered.turn = G.turn; offered.G = G; offered.ids.clear(); } return R.alive('US').filter((u) => u !== S.sel && !offered.ids.has(u.id) && shotAt(u)); }
function willFire(u, path) {                 // known enemies on overwatch along this way, by the same rule the drive uses
  const o = [u.r, u.c, u.dug, u.face], out = new Set(); path.forEach((h, i) => { if (!i) return; R.stepTo(u, path, i); for (const w of R.watchers(u)) if (seenUS.has(w)) out.add(w); }); [u.r, u.c, u.dug, u.face] = o; return [...out];
}
function lookShot(u, secs) { camGoal = null; flyTo(fitView([V(u), V(shotAt(u))], 90), secs); }      // the platoon and what it can hit, both in view
gNext.addEventListener('click', () => {
  if (S.phase !== 'player' || S.busy) return;
  const ready = nextList(R.alive('US').filter(canAct));
  if (!ready.length) { banner('All units done', 'Nobody left who can move or shoot'); return; }
  const shots = shotsLeft(); if (S.sel) offered.ids.add(S.sel.id); const need = naval() ? [] : nextList(needList(ready).filter((x) => x !== S.sel)), u = shots[0] || need[0] || nextFrom(ready, S.sel); offered.ids.add(u.id);
  select(u); if (shots.length) lookShot(u, 0.6); else { camGoal = null; flyTo(fitView([V(u)], Math.min(cam.dist, naval() ? 200 : 90)), 0.6); }
});
/* pace of the Soviet turn: with 40 platoons on the map only the big moments get the battle camera (the first three fights, then
   up to three more that could really hurt); drives and small fights play quicker on the map */
let cineLeft = 0, extraLeft = 0, quick = false;
const spd = () => SPEED * (fast ? 3 : 1) * (S.phase === 'enemy' && (quick || !FXS.cine) ? 1.7 : 1);
function clock() { const m = 6 * 60 + (G.turn - 1) * 3, hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0'); return `${hh}:${mm}`; }
function hud() { hudDraw(); tightHud(); teamHud(); nowHud(); lesHud(); repHud(); }
function hudDraw() {
  const playing = S.phase === 'player' || S.phase === 'enemy' || S.phase === 'over';
  for (const el of [gTurn, gObj, gEnd]) el.style.display = playing ? '' : 'none';
  gPause.style.display = S.phase === 'player' ? 'grid' : 'none'; gPause.disabled = S.busy;
  hudPlace();
  if (!G) { gCard.style.display = gAir.style.display = 'none'; gUndo.style.display = 'none'; return; }
  if (naval()) { navHud(); return; }
  gTurn.innerHTML = `Turn ${Math.min(G.turn, G.maxTurn)}/${G.maxTurn}<small>${clock()}${S.phase === 'enemy' ? ` · ${FOE()} turn` : ''}</small>`;
  if (G.mission.fuel) { const F = R.fuel(); gObj.innerHTML = `<div>Fuel burned ${F.burned}, need ${Math.ceil(F.all / 2)}</div><div>Got away ${F.gone}</div>`; }
  else if (G.mission.type === 'destroy') {
    const s = R.score(), tot = G.units.filter((u) => u.side === 'SU').length;
    gObj.innerHTML = `<div>Destroyed ${s.kills}/${tot}</div><div>Escaped ${G.escaped}</div>`;
  } else if (tutLeave()) {
    const us = G.units.filter((u) => u.side === 'US' && !u.ty.air && !u.late);
    gObj.innerHTML = `<div>Out ${us.filter((u) => u.escaped).length} · need ${outNeed()}</div><div>Lost ${us.filter((u) => !u.alive).length}</div>`;
  } else gObj.innerHTML = (G.people && !G.people.guest || !G.objectives.length ? '' : `<div class="win">${winHead()}</div>`) + G.objectives.map((o) => `<div><i style="background:${(o.owner === 'US') !== RED() ? '#5fa6ff' : '#ff5a4d'}"></i>${o.name}</div>`).join('');
  if (G.people && !G.people.guest) gObj.innerHTML = `<div>People out ${G.people.out} of ${G.people.all}</div>` + gObj.innerHTML;
  gObj.innerHTML += taskHud(); updateBeaches();
  gEnd.disabled = S.phase !== 'player' || S.busy;
  gUndo.style.display = S.undo && S.phase === 'player' && !S.busy ? 'block' : 'none';
  const able = S.phase === 'player' && !S.busy ? R.alive('US').filter(canAct) : [], nReady = nextList(naval() ? able : needList(able)).length;
  gNext.style.display = S.phase === 'player' ? 'block' : 'none'; if (!S.busy) gNext.textContent = nReady ? `Next ▸ ${nReady}` : able.length ? 'Next ▸' : 'All done';
  const u = S.sel, planes = G.strikes.US.length, flew = G.struck.US === G.turn;
  gAir.style.display = S.phase === 'player' && planes ? 'block' : 'none'; gAir.classList.toggle('on', !!S.air); gAir.disabled = S.busy || flew; const pk = strikeKinds(), pn = pk.length > 1 ? 'Strikes' : planes ? R.STRIKES[pk[0]].short : ''; gAir.textContent = flew ? 'Strikes next turn'.replace('Strikes', pn) : S.air ? 'Cancel' : `${pn}${planes > 1 ? ' ×' + planes : ''}`;
  if (S.air && S.phase === 'player') { hudStrike(); return; }
  if (!u || S.phase !== 'player') { gCard.style.display = 'none'; return; }
  const cls = R.CLASSES[u.ty.cls], mine = u.side === 'US', ms = R.morState(u), foes = [...seenUS], lost = u.ty.n - u.hp;
  const word = (t) => (WORDS[t] && !G.tut ? ` data-w="${t}"` : '');      // a tap explains it (tools/lessons.js)
  const noun = u.ty.noun ? u.ty.noun : u.ty.ship ? 'Hull' : u.ty.cls === 'tank' ? 'Tanks' : u.ty.truck ? 'Trucks' : u.ty.air ? 'Helos' : u.ty.foot ? 'Teams' : 'Vehicles', num = (t, low, w = '') => `<span${low ? ` class="low"${word(w)}` : ''}>${t}</span>`;
  // only what is out of the ordinary gets a chip; its meaning is one tap away in the details
  const chips = [], chip = (c, t, why) => chips.push({ c, t, why });
  if (ms === 'shaken') chip('y', 'Shaken', 'less accurate, half move'); else if (ms === 'broken') chip('r', 'Broken', 'falls back, cannot attack');
  if (u.ty.ammo && !G.tut && !R.supplyFor(u)) chip(u.ammo < u.ty.ammo ? 'r' : '', u.ammo < u.ty.ammo ? 'No supply' : u.ty.foot && G.mission.nation === 'AF' ? 'No mules near' : 'No truck near', `no ${G.mission.nation === 'AF' ? 'mules' : 'truck'} within ${R.SUP_RANGE} hexes`);
  if (u.wet) chip('g', 'Just landed', 'cannot shoot and has no cover until its next turn');
  if (!u.ty.hq && !u.ty.ship && !u.ty.civ && !G.tut && !R.inCommand(u)) chip('r', 'No HQ', `none within ${R.CMD_RANGE} hexes, so no accuracy or morale bonus`);
  if (zeroed(u)) chip('y', 'Zeroed in', 'it fired from this hex two turns running, so shots at it hit more often until it moves');
  if (u.dug) chip('g', 'Dug in', 'harder to see and hit until it moves or attacks');
  if (mine && u.pin > G.turn) chip('y', 'Stays put', `ordered to stay until turn ${u.pin}`);
  if (u.ty.inf && !u.ty.climb && u.ty.body !== 'team' && !u.dug && !R.dismounted(u)) chip('y', 'Mounted', 'dismounts next turn');
  if (mine && u.done) chip('', 'Done');
  cNm.innerHTML = `<b>${u.ty.label}</b>${u.call || cls.name}`;
  cSt.innerHTML = (u.ty.n > 1 ? num(`${noun} ${u.hp}/${u.ty.n}`, lost * 2 >= u.ty.n, 'Losses') : '') + (u.ty.ammo ? num(`Ammo ${u.ammo}/${u.ty.ammo}`, u.ammo < 2, 'Ammo') : '') + (u.ty.smoke ? num(`Smoke ${u.smokeLeft}`) : '') + (u.ty.eng ? num(`Mines ${u.mines}`, !u.mines) : u.ty.charge && u.mines ? num('1 road mine') : '') + chips.map((x) => `<span class="ch ${x.c}"${word(x.t)}>${x.t}</span>`).join('');
  const watch = !mine || u.ty.truck || u.ty.civ || u.ty.indirect || u.ty.hq ? '' : R.onWatch(u) ? 'On overwatch: fires at enemies that drive into view.' : u.fired ? 'Fired this turn: no overwatch.' : '';
  setCard([[u.vet !== undefined ? CAMPAIGN.RANK[u.vet] : u.loan ? 'On loan' : '', u.unit].filter(Boolean).join(' · '), `<b>Strong:</b> ${u.ty.good || cls.good}`, mine ? `<b>Weak:</b> ${u.ty.weak || cls.weak}` : '', ...chips.filter((x) => x.why).map((x) => `<b>${x.t}:</b> ${x.why}.`), watch, S.aim ? `<b>Odds:</b> ${S.aim.o.why.join(', ')}.` : '']);
  const can = { move: !u.done && !u.moved && !(u.pin > G.turn), attack: R.canAttack(u) && foes.some((e) => R.odds(u, e)), smoke: R.canSmoke(u), dig: R.canDig(u), rest: R.canRest(u) };
  const has = { move: true, attack: !u.ty.truck && !u.ty.civ, smoke: !!u.ty.smoke, dig: !u.ty.civ, rest: true }, lit = S.mode === 'attack' && S.fire === 'smoke' ? 'smoke' : S.mode;
  cCmds.style.display = mine && Object.values(can).some(Boolean) ? '' : 'none';
  for (const [c, b] of Object.entries(cBtn)) { b.style.display = has[c] ? '' : 'none'; b.disabled = !can[c]; b.classList.toggle('on', lit === c && can[c]); b.classList.remove('go'); }
  const confirm = (c, t) => { cBtn[c].textContent = t; cBtn[c].classList.add('go'); };
  cBtn.move.textContent = 'Move'; cBtn.attack.textContent = 'Attack'; cBtn.smoke.textContent = 'Smoke'; cBtn.dig.textContent = u.ty.charge && can.dig && R.mineSpot(u, S.target) ? 'Mine road' : 'Dig in';
  let l3 = '';
  if (u.ty.ship) l3 = shipText(u); else if (!mine) l3 = `Weak: ${u.ty.weak || cls.weak}`;
  if (!mine) { }
  else if (lit === 'smoke' && can.smoke) { l3 = S.smokeAim ? 'Blocks sight until the end of next turn.' : 'Pick a hex.'; if (S.smokeAim) confirm('smoke', 'Fire'); }
  else if (S.aim) {
    const o = S.aim.o, t = S.aim.t, bk = R.wouldReturn(u, t);
    l3 = `<b>${t.ty.short}</b> · ${o.n > 1 ? `${o.n} shots at ` : ''}${Math.round(o.p * 100)}%${o.side !== 'front' ? ` · <span class="warm">${o.side} armor</span>` : ''} · ${o.hi ? t.ty.ship ? `hull damage ${span(o.lo, o.hi)} of ${t.hp}` : `kills ${span(o.lo, o.hi)} of ${t.hp}` : o.ev < 0.25 ? 'kill very unlikely, but it rattles them' : 'kill unlikely'}<br>${bk ? `<span class="bad">Return fire: ${bk.hi ? `you lose ${span(bk.lo, bk.hi)}` : 'low risk'}</span>` : 'No return fire'}`;
    confirm('attack', 'Fire');
  } else if (S.target) {
    const sh = shotsFrom(u, S.target), best = sh.filter((x) => x.o).sort((a, b) => b.o.ev - a.o.ev);
    l3 = GROUND(R.T(S.target.r, S.target.c)) + (best.length ? `Shots: ${best.slice(0, 3).map((x) => `${x.e.ty.short} ${Math.round(x.o.p * 100)}%${x.o.side !== 'front' ? ` (${x.o.side})` : ''}`).join(', ')}` : sh.length ? `${sh.length} in sight, ${u.ty.still ? 'can fire next turn' : 'no shot this turn'}` : G.tut ? '' : 'No enemy in sight from there');
    const wf = u.side === 'US' && !u.ty.air ? willFire(u, S.target.path) : []; if (wf.length) l3 += `<br><span class="bad">${[...new Set(wf.map((w) => w.ty.short))].join(' and ')} can fire as you move</span>`;
    const ms = (u.ty.eng || u.ty.charge) && can.dig && !R.clearable(u) && R.mineSpot(u, S.target); if (ms && ms.r === S.target.r && ms.c === S.target.c) l3 = u.ty.charge ? 'Go walks there. Mine road mines it and stays put.' : 'Go drives there. Dig in lays mines there and stays put.';
    confirm('move', 'Go');
  }
  if (mine && !l3 && u.ty.eng && !u.moved && !u.done) { const cl = R.clearable(u); l3 = cl ? `Rest clears the ${G.mines.get(cl.r + ',' + cl.c).block ? 'roadblock' : 'mines'} (green).` : R.mineSpot(u) ? 'Dig in lays mines on the blue hex. Tap another hex next to them to move it.' : u.mines ? 'No room for mines here.' : ''; }
  if (mine && !l3 && u.ty.charge && can.dig && R.mineSpot(u)) l3 = 'Mine road stops the next two columns on the blue hex and burns trucks.';
  if (mine && !l3) l3 = wayText(u);
  cL3.innerHTML = l3;
}
const span = (lo, hi) => (lo === hi ? `${lo}` : `${lo} to ${hi}`);
function setCard(info) { gCard.style.display = 'block'; gCard.classList.toggle('open', !!S.info); cHd.setAttribute('aria-expanded', !!S.info); cInf.innerHTML = info.filter(Boolean).map((x) => `<div>${x}</div>`).join(''); }
function banner(t, sub, ms = 1400, face) {
  gBanner.classList.toggle('face', !!face); gBanner.innerHTML = (face ? `<i style="background-image:url(${face})"></i>` : '') + t + (sub ? `<small>${sub}</small>` : ''); gBanner.style.opacity = 1;
  clearTimeout(banner.to); banner.to = setTimeout(() => (gBanner.style.opacity = 0), ms / Math.min(2, spd()));
}

/* ---- objective labels on the map ---- */
let objTags = [];
function makeObjTags() {
  objTags = G.objectives.map(objTagOf);
  for (const f of MAPJ.fords) {      // fords matter as much as bridges, so they get a sign too
    const el = document.createElement('div'); el.className = 'objTag'; el.textContent = 'Ford'; el.style.background = '#d8e6ea'; el.style.color = '#1d1a12'; document.body.appendChild(el);
    objTags.push({ o: { owner: null }, el, p: new THREE.Vector3(f.x, waterY(f.x, f.z) + 1, f.z), key: null, ford: spotHex(f.x, f.z) });
  }
  fordTags();
}
function spotHex(x, z) { const h = HX.pointToHex(x, z); return h; }
function fordTags() { for (let i = objTags.length; i--;) { const f = objTags[i].ford; if (f && G.objectives.some((o) => /ford/i.test(o.name) && o.hexes.some((h) => HX.hexDistance(h, f) < 3))) { objTags[i].el.remove(); objTags.splice(i, 1); } } }      // one sign is enough where the ford is a goal
function newObjTag(o) { objTags.push(objTagOf(o)); }
function objTagOf(o) {
    const el = document.createElement('div'); el.className = 'objTag'; document.body.appendChild(el);
    let x = 0, z = 0; for (const h of o.hexes) { const c = spotOf(h.r, h.c); x += c.x; z += c.z; }
    x /= o.hexes.length; z /= o.hexes.length;
    return { o, el, p: new THREE.Vector3(x, standY(x, z) + 1, z), key: '' };
}
/* the way out stays on screen: when it is out of the picture, its sign sits at the edge with an arrow towards it */
function pinTag(t, p) {
  const W = innerWidth, H = innerHeight, back = p.z > 1 ? -1 : 1, x = (p.x * back * 0.5 + 0.5) * W, y = (-p.y * back * 0.5 + 0.5) * H;
  const top = gObj.getBoundingClientRect().bottom + 22, low = (document.getElementById('gAsk') || (gCard.style.display !== 'none' ? gCard : gEnd)).getBoundingClientRect().top - 40, side = 58;
  const off = (S.phase === 'player' || S.phase === 'enemy') && !S.look && !FXS.cine && (back < 0 || x < 0 || x > W || y < top || y > low);
  if (!off) { if (t.arrow) { t.arrow = false; t.el.textContent = t.o.name; } if (S.phase === 'player' || S.phase === 'enemy' || S.phase === 'place') return false; t.el.style.display = 'none'; return true; }
  const cx = W / 2, cy = (top + low) / 2; let dx = x - cx, dy = y - cy; const k = Math.min((W / 2 - side) / Math.max(1e-3, Math.abs(dx)), (low - top) / 2 / Math.max(1e-3, Math.abs(dy)), 1);
  if (!t.arrow) { t.arrow = true; t.el.innerHTML = `${t.o.name} <svg width="12" height="12" viewBox="0 0 12 12" style="display:inline-block;vertical-align:-2px;margin-left:3px"><path d="M6 11.5V2M2 6L6 1.5L10 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`; }
  t.el.lastChild.style.transform = `rotate(${Math.round(Math.atan2(dx, -dy) * 57.3)}deg)`; t.el.style.display = 'block';
  t.el.style.transform = `translate(${cx + dx * k}px, ${cy + dy * k}px) translate(-50%, -50%)`; return true;
}
/* the signs never hide under the panels, cover each other or run off the side of the screen */
let hudBox = null, hudBoxT = 0;
function underHud(x, y, w, h) {              // a sign that would slide under a panel is hidden, not cut in half
  if (!hudBox || --hudBoxT < 0) { hudBoxT = 12; hudBox = [gTurn, gObj, gCard, gNext, gEnd, gPause, gAir, gTutSkip, gLes, gNow].filter((e) => getComputedStyle(e).visibility !== 'hidden').concat(document.getElementById('gAsk') || []).map((e) => e.getBoundingClientRect()).filter((b) => b.width); }
  return hudBox.some((b) => y - h / 2 < b.bottom + 6 && y + h / 2 > b.top - 6 && x + w / 2 > b.left && x - w / 2 < b.right);
}
const TAG_SPOTS = []; for (let x = -110; x <= 110; x += 22) for (let y = -128; y <= 128; y += 16) TAG_SPOTS.push([x, y]); TAG_SPOTS.sort((a, b) => Math.hypot(a[0] * 1.3, a[1]) - Math.hypot(b[0] * 1.3, b[1]));      // nearest first
function tickObjTags() {
  const put = [];
  for (const t of objTags) {
    const k = t.o.owner; if (k !== t.key) { t.key = k; t.el.textContent = `${t.o.name} · ${k === 'US' ? 'yours' : 'Soviet'}`; t.el.style.background = k === 'US' ? '#9fcbff' : '#ff9a8c'; }
    const p = t.p.clone().project(camera);
    if (S.quiet === 2 && t.kind !== 'hello') { t.el.style.display = 'none'; continue; }
    if (t.pin && pinTag(t, p)) continue;
    if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05 || S.look) { t.el.style.display = 'none'; t.dy = undefined; continue; }
    t.el.style.display = 'block'; if (t.wt !== t.el.textContent) { t.wt = t.el.textContent; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
    const w = t.w, h = t.h, x = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, (p.x * 0.5 + 0.5) * innerWidth)), y0 = (-p.y * 0.5 + 0.5) * innerHeight + h * 0.9; let y = y0;
    for (let n = 0; n < 5; n++) { const o = put.find((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 3 && Math.abs(q.y - y) < (q.h + h) / 2 + 2); if (!o) break; y = o.y + (o.h + h) / 2 + 3; }
    const hit = (dx, dy) => { const a = x + dx, b = y + dy; if (a < w / 2 + 6 || a > innerWidth - w / 2 - 6) return true; for (const v of vis.values()) { const s = v.rect; if (s && Math.abs(s.x - a) < (s.w + w) / 2 + 2 && Math.abs(s.y - b) < (s.h + h) / 2 + 2) return true; }
      return put.some((o) => Math.abs(o.x - a) < (o.w + w) / 2 + 3 && Math.abs(o.y - b) < (o.h + h) / 2 + 2); };      // beside the unit signs, not on them; it keeps its spot while that is free
    const at = !hit(0, 0) ? TAG_SPOTS[0] : t.at && !hit(...t.at) ? t.at : TAG_SPOTS.find((k) => !hit(...k)) || TAG_SPOTS[0]; t.at = at; y += at[1];
    t.dx = t.dx === undefined || t.dy === undefined ? at[0] : t.dx + (at[0] - t.dx) * 0.2;
    t.dy = t.dy === undefined ? y - y0 : t.dy + (y - y0 - t.dy) * 0.2;
    const hid = !t.pin && underHud(x + at[0], y, w, h); t.el.style.opacity = hid ? 0 : 1; if (!hid) put.push({ x: x + at[0], y, w, h });
    t.el.style.transform = `translate(${x + t.dx}px, ${y0 + t.dy}px) translate(-50%, -50%)`;
  }
}

/* ---- the commands ---- */
function select(u) {
  S.solo = false; S.plan = null; S.sel = u; S.info = false; S.target = null; S.aim = null; S.smokeAim = null; S.fire = 'he';
  const fresh = u && u.side === 'US' && !u.moved && !u.done;
  S.mode = fresh ? 'move' : 'attack';
  S.reach = fresh ? R.reach(u) : null;
  refreshHighlights(); hud(); if (fresh && S.phase === 'player' && !S.busy && !AUTO) SND.radio('ack', u);
  if (u && S.phase === 'player' && !S.busy && !AUTO && !camAnim && !naval() && !inFree(V(u).x, V(u).z)) { camGoal = null; flyTo(fitView([V(u)], cam.dist), 0.45); }      // the card must not cover the platoon it is about
}
function command(c) {
  if (S.busy || S.phase !== 'player') return;
  if (naval()) { navCommand(c); return; }
  if (teamOn()) { teamCommand(c); return; }
  if (S.air) { if (c === 'attack' && S.airAim) strikeAt(S.airAim); else if (c === 'attack' && S.mineAim) mineAt(S.mineAim); return; }
  const u = S.sel; if (!u) return;
  if (c === 'move' && S.target) { const t = S.target; playerMove(u, t, t.path); return; }      // the lit button confirms, like a second tap on the map
  if (c === 'attack' && S.aim) { fireAt(u, S.aim.t); return; }
  if (c === 'smoke' && S.smokeAim) { smokeAt(u, S.smokeAim); return; }
  const spot = S.target; S.target = S.smokeAim = null;
  if (c === 'move') { S.mode = 'move'; S.reach = R.reach(u); S.aim = null; }
  else if (c === 'attack' || c === 'smoke') { S.mode = 'attack'; S.fire = c === 'smoke' ? 'smoke' : 'he'; S.aim = null; }
  else if (c === 'dig') { const n = u.mines; if (R.digIn(u, spot)) { S.undo = null; refreshMines(); banner(u.mines < n ? u.ty.charge ? 'Road mined' : 'Mines laid' : 'Dug in', u.mines < n && !u.ty.charge ? `${u.mines} left` : ''); SND.radio('dig', u); refreshBadge(V(u)); dust(V(u)); select(null); saveBattle(); return; } }
  else if (c === 'rest') { const cl = R.clearable(u), was = cl && G.mines.get(cl.r + ',' + cl.c); if (R.rest(u)) { S.undo = null; refreshMines(); if (was) banner(was.block ? 'Roadblock cleared' : 'Mines cleared'); else banner('Rested', G.tut ? '' : `Ammo ${u.ammo}/${u.ty.ammo}`); SND.radio('rest', u); refreshBadge(V(u)); select(null); saveBattle(); return; } }
  refreshHighlights(); hud();
}
async function fireAt(u, t) { S.aim = null; S.target = null; S.undo = null; setHighlights([]); await doFire(u, t); if (u.alive && u.ty.ammo && u.ammo < 1) SND.radio('dry', u); select(null); afterAction(); }
async function smokeAt(u, h) { S.smokeAim = null; S.undo = null; await doSmoke(u, h); select(null); afterAction(); }
async function strikeAt(t) { S.undo = null; setHighlights([]); await doStrike('US', t, S.strike); select(null); afterAction(); }
async function mineAt(h) { S.undo = null; setHighlights([]); await doMineShells('US', h); select(null); afterAction(); }
function dust(v) { for (let i = 0; i < 6; i++) puff(v.x + (Math.random() - 0.5) * 4, standY(v.x, v.z) + 0.4, v.z + (Math.random() - 0.5) * 4, { color: 0x8a7458, size: 1.8, life: 1.8, grow: 1.5, rise: 0.6, op: 0.6 }); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms / spd()));
function aimTurret(v, x, z) {                // turn the turret (or the whole vehicle when it has none) toward a point
  const face = Math.atan2(z - v.z, x - v.x);
  if (v.air) v.turn = face;
  else if (v.hasTurret) { const rel = face - v.yaw; v.tYawGoal = Math.atan2(Math.sin(rel), Math.cos(rel)); }
  else if (Math.abs(Math.atan2(Math.sin(face - v.yaw), Math.cos(face - v.yaw))) > 0.02) { v.yaw = face; v.easing = v.quick = true; }      // swings round instead of jumping (easeStand)
}
/* battle camera (the owner, 21 Dec: "it just stops between the two units"): first look over the shooter's shoulder toward
   the target, then cut to the target as the round flies, so you see both the shot and the hit */
function battleYaw(a, b) { const y = Math.atan2(a.z - b.z, a.x - b.x); return cam.yaw + Math.atan2(Math.sin(y - cam.yaw), Math.cos(y - cam.yaw)); }
function camOnShooter(a, b, secs = 0.8) {
  if (!cinema) return null;
  const save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  if (a.u.ty.indirect && !a.ship) { flyTo(bestView(a, battleYaw(a, b), { offs: [0.75, -0.75, 0.4, -0.4, 1.15, -1.15, 1.7, -1.7, 2.2, -2.2], ahead: [0.6], dist: 15, lift: 1.5, pitch: -0.05 }), secs / Math.min(2, spd())); return save; }
  if (a.air) flyTo(bestView(a, battleYaw(a, b), { offs: [0, 0.2, -0.2, 0.4, -0.4, 0.65, -0.65, 1, -1], ahead: [1], along: [(b.x - a.x) / d, (b.z - a.z) / d], dist: 22, lift: 5 }), secs / Math.min(2, spd()));
  else flyTo(lowView(a, b, [(b.x - a.x) / d, (b.z - a.z) / d]), secs / Math.min(2, spd()));      // low beside the platoon: tools/visual/drive.js
  return save;
}
function camOnTarget(a, b, dur) {
  flyTo(bestView(b, battleYaw(a, b), { offs: b.ship ? [0.5, -0.5, 0.9, -0.9] : [0.5, -0.5, 0.15, 0.9, -0.9, 1.4, -1.4, 2.1, -2.1], ahead: [1.5], dist: b.ship ? 34 : b.air ? 25 : 16, lift: b.air ? 3.2 : b.ship ? 1.5 : 0, pitch: 0.05 }), dur);      // aim a little past the subject, so it sits low in the frame with its smoke above it
}
/* one side's volley: every running vehicle fires, each round lands where it lands, and each vehicle knocked out burns on its own */
async function volley(att, tgt, react, cine) {
  const a = V(att), b = V(tgt), sm = Math.min(2, spd());
  const targets = b.mem.slice(), guns = a.mem.slice(), res = R.attack(att, tgt, react); if (!res) return null; holdHit(b); for (const s of res.splash || []) holdHit(V(s.tgt));
  if (att.ty.area) return rockets(att, tgt, res, targets, guns, cine);
  const kind = res.gm ? 'missile' : fxKind(att.ty, tgt.ty), base = att.ty.indirect ? 260 : kind === 'missile' ? 420 : 210;
  const face = Math.atan2(b.z - a.z, b.x - a.x), lastKill = res.shots.map((s) => s.kill).lastIndexOf(true); let alive = targets.slice(), cutDone = false;
  if (res.ambush && a.group.visible) floatText(a.x, standY(a.x, a.z) + 4, a.z, 'Ambush!', 'amb');
  else if (react && a.group.visible) floatText(a.x, standY(a.x, a.z) + 4, a.z, react === 'return' ? 'Shooting back' : 'Overwatch!', 'amb');
  const heard = (u) => u.side === 'US' || V(u).group.visible, tank = tgt.ty.cls === 'tank', foot = tgt.ty.foot, callKill = foot ? 'foot' : tgt.ty.air ? 'air' : 'kill';      // who can be heard, and what the call is about
  if (react === 'over' && att.side === 'US') SND.radio('contact', att, tank && ['contactTank']);
  else if (heard(att) && att.ty.cls !== 'supply') SND.radio('fire', att, res.gm ? ['missile'] : tank && ['fireTank']);
  const aims = res.shots.map((sh, i) => { const pool = alive.length ? alive : targets, m = sh.kill ? pool[Math.floor(Math.random() * pool.length)] : targets[(i + (sh.hit ? 0 : 1)) % targets.length]; if (sh.kill) alive = alive.filter((q) => q !== m); return m; });
  const star = aims[lastKill >= 0 ? lastKill : Math.max(0, res.shots.findIndex((q) => q.hit))] || { ox: 0, oz: 0 }, look = { x: b.x + star.ox * 0.85, z: b.z + star.oz * 0.85, air: b.air, ship: b.ship, fly: b.fly, of: b };
  const shots = res.shots.map(async (sh, i) => {
    await wait(i * base + Math.random() * 110);
    const g = guns[i % guns.length], gx = a.x + g.ox, gz = a.z + g.oz, gy = memY(a, g) - (a.air ? 0.5 : 0);
    const m = aims[i];
    const tx = b.x + m.ox, tz = b.z + m.oz, pa = new THREE.Vector3(gx + Math.cos(face) * 2.0, gy + 0.85, gz + Math.sin(face) * 2.0), pb = new THREE.Vector3(tx, b.air ? b.fly + 0.5 : Math.max(standY(tx, tz), waterAt(tx, tz)) + (b.ship ? b.ship.s.up : 0.7), tz);
    const mz = g.hull.userData.lod && g.hull.userData.lod.muz; if (mz && !(att.ty.inf && kind === 'missile')) { const k = g.g.scale.x, o = g.hull.userData.lod.tX * k; pa.set(gx + Math.cos(g.yaw) * o + Math.cos(face) * mz[0] * k, gy + mz[1] * k, gz + Math.sin(g.yaw) * o + Math.sin(face) * mz[0] * k); }      // the shot leaves the end of the real barrel
    if (!sh.hit) { pb.x += (Math.random() - 0.5) * 6; pb.z += (Math.random() - 0.5) * 6; pb.y = b.air ? pb.y + 1 + Math.random() * 2.5 : standY(pb.x, pb.z) + 0.2; }
    NFX.setScale(0.6);
    if (a.group.visible) {
      if (att.ty.indirect) NFX.muzzle({ x: gx, y: gy + 1.4, z: gz }, { x: Math.cos(face) * 0.3, y: 1, z: Math.sin(face) * 0.3 }, kind);
      else NFX.muzzle(pa, { x: Math.cos(face), y: 0, z: Math.sin(face) }, kind);
      if ((!att.ty.missile || res.gm) && !att.ty.indirect) { g.kick = 1; }
    }
    SND.gun(att.ty.cls === 'aa' ? 'aa' : kind, gx, gz, att.ty.cls === 'tank' ? 1 : 0.7);
    if (kind === 'autocannon' && (att.ty.cls === 'aa' || att.ty.air || res.aa) && a.group.visible) for (let q = 1; q < 8; q++) (async () => { await wait(q * 60); const e = pb.clone(); e.x += (Math.random() - 0.5) * 2.4; e.y += (Math.random() - 0.3) * 1.6; e.z += (Math.random() - 0.5) * 2.4; shot(pa, e, 'autocannon', att.side); })();
    const fl = shot(pa, pb, kind, att.side);
    if (cine && !cutDone && i === Math.min(1, res.shots.length - 1)) { cutDone = true; (async () => { await wait(att.ty.indirect ? 450 : 140); camOnTarget(a, look, CUT); })(); }
    await fl;
    const pk = pb.clone(); if (cine && sh.kill) { const o = Math.hypot(camera.position.x - pb.x, camera.position.z - pb.z) || 1; pk.x += (camera.position.x - pb.x) / o * 1.4; pk.z += (camera.position.z - pb.z) / o * 1.4; }   // the fireball wraps the near side instead of slicing through the hull
    NFX.setScale(sh.kill ? 0.58 : 0.6); if (!b.air || sh.hit) NFX.impact(pk, sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss'); else puff(pb.x, pb.y, pb.z, { color: 0x3a3835, size: 1.1, life: 1.6, grow: 1.4, rise: 0.2, op: 0.7 });
    if (!b.air) onImpact(pb, { killed: sh.kill, hit: sh.hit }, b, cine && i === lastKill);
    SND.boom(sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss', pb.x, pb.z);
    if (sh.hit && !sh.kill) b.shake = 0.35;
    if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); }
  });
  await Promise.all(shots); NFX.setScale(1); holdHit(b, false);
  if (res.killed) makeWreck(b);
  const n0 = targets.length, word = b.ship ? shipWord(tgt, res) : res.killed ? (tgt.ty.n > 1 ? 'Platoon destroyed' : 'Destroyed') : res.dmg ? `${res.dmg} of ${n0} ${b.air ? 'shot down' : 'knocked out'}` : res.hit ? (b.air ? 'Damaged, still flying' : tgt.ty.arm < 1 ? 'Hit, no kill' : 'Hit, armor held') : n0 && res.shots.length > 1 ? 'All missed' : 'Missed';
  if (b.group.visible || tgt.side === 'US') floatText(look.x, standY(look.x, look.z) + 3.4, look.z, word + (res.dmg && res.side !== 'front' ? ` (${res.side} hit)` : ''), res.killed ? 'kill' : res.hit ? 'hit' : 'miss');
  refreshBadge(a); refreshBadge(b);
  calls(att, tgt, res, callKill, tank);
  if (res.killed && tgt.ty.hq) banner(tgt.side === 'US' ? 'HQ lost' : FOE() + ' HQ destroyed', tgt.side === 'US' ? 'Your units lose morale' : 'Their units lose morale', 1800);
  return res;
}
/* what the radio says about the result: losses first, then a kill or a miss; now and then you hear the enemy instead */
function calls(att, tgt, res, kind = 'kill', tank = false) {
  const them = V(tgt).group.visible || V(tgt).wreck;
  if (res.killed && (tgt.side === 'US' || (them && Math.random() < 0.4))) lastWords(tgt);
  else if (res.dmg && tgt.side === 'US') SND.radio('lost', tgt);
  else if (res.dmg && them && Math.random() < 0.35) SND.radio('lost', tgt);
  else if (res.dmg) SND.radio(kind, att, tank && kind === 'kill' && ['killTank']);
  else if (res.hit && (tgt.side === 'US' || (them && Math.random() < 0.35))) SND.radio('hurt', tgt);
  else if (att.side === 'US' && !res.hit) SND.radio('miss', att);
}
/* a destroyed platoon is heard once more, then the HQ (or battalion, when the HQ itself is gone) */
function lastWords(u) { if (!u.ty.hq) SND.radio('dead', u); if (u.side === 'US') setTimeout(() => SND.radio(u.ty.hq ? 'hqdown' : 'lostAll', u.ty.hq ? 'bn' : undefined), u.ty.hq ? 0 : 3200); }
/* vehicles lost to something that hits several units at once (rockets, bombs) */
function takeOut(v, n, killed) { holdHit(v, false); for (let i = 0; i < n; i++) if (v.mem.length) loseVehicle(v, v.mem[Math.floor(Math.random() * v.mem.length)]); if (killed) makeWreck(v); everSeen.add(v.u.id); refreshBadge(v); }
/* BM-21: a ripple of rockets climbs away, then the whole area around the target goes up */
async function rockets(att, tgt, res, targets, guns, cine) {
  const a = V(att), b = V(tgt), face = Math.atan2(b.z - a.z, b.x - a.x), N = 6 * guns.length, sm = Math.min(2, spd());
  SND.gun('rocket', a.x, a.z); SND.gun('missile', a.x, a.z);
  for (let i = 0; i < N; i++) {
    const g = guns[i % guns.length], pa = new THREE.Vector3(a.x + g.ox, standY(a.x + g.ox, a.z + g.oz) + 1.6, a.z + g.oz), pb = new THREE.Vector3(pa.x + Math.cos(face) * 62, pa.y + 40, pa.z + Math.sin(face) * 62);
    if (a.group.visible) { NFX.setScale(0.32); if (i % 3 === 0) NFX.muzzle(pa, { x: Math.cos(face) * 0.8, y: 0.6, z: Math.sin(face) * 0.8 }, 'missile'); NFX.setScale(0.6); for (let q = 1; q < 9; q++) puff(pa.x + (pb.x - pa.x) * q / 20, pa.y + (pb.y - pa.y) * q / 20, pa.z + (pb.z - pa.z) * q / 20, { color: 0xe4e0d6, size: 0.45 + q * 0.06, life: 1.6, grow: 1.6, rise: 0.15, op: 0.5 }); shot(pa, pb, 'missile', att.side); if (i % 4 === 3) SND.gun('missile', a.x, a.z, 0.7); }
    await wait(95);
  }
  await wait(350); if (cine) camOnTarget(a, { x: b.x, z: b.z }, CUT); await wait(650);
  let left = res.dmg; const splash = res.splash.map((s) => ({ v: V(s.tgt), s, n: s.dmg }));
  for (let i = 0; i < N + 4; i++) {
    const on = i % 2 === 0 && targets.length, m = on ? targets[(i / 2) % targets.length] : null, q = Math.random() * 6.28, d = 3 + Math.random() * 9;
    const x = on ? b.x + m.ox + (Math.random() - 0.5) * 1.5 : b.x + Math.cos(q) * d, z = on ? b.z + m.oz + (Math.random() - 0.5) * 1.5 : b.z + Math.sin(q) * d, p = new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.3, z);
    const kill = on && left > 0 && b.mem.includes(m); if (kill) left--;
    NFX.setScale(0.6); NFX.impact(p, kill ? 'kill' : 'miss'); onImpact(p, { killed: kill, hit: false }, b, cine && kill && !left); SND.boom(kill ? 'kill' : 'miss', x, z); if (kill) loseVehicle(b, m); else b.shake = 0.3;
    await wait(70 + Math.random() * 60);
  }
  NFX.setScale(1); takeOut(b, left, res.killed); holdHit(b, false); refreshBadge(b);
  for (const s of splash) { takeOut(s.v, s.n, s.s.killed); if (s.n && (s.v.group.visible || s.s.tgt.side === 'US')) floatText(s.v.x, standY(s.v.x, s.v.z) + 3.4, s.v.z, `${s.n} lost to rockets`, 'hit'); }
  floatText(b.x, standY(b.x, b.z) + 3.4, b.z, res.killed ? 'Platoon destroyed' : res.dmg ? `${res.dmg} of ${targets.length} knocked out` : 'Rockets missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss');
  refreshBadge(a); refreshBadge(b); if ((res.dmg || splash.some((s) => s.n)) && tgt.side === 'US') calls(att, tgt, res); return res;
}
/* an air strike: the jet comes in low over the camera, fires along the target and pulls away; guns near the target shoot back */
let jet = null;
function flyJet(type, side, from, tgt, broken) {
  const c = VEH.model(type, armyOf(side)), g = new THREE.Group(); c.mkHi(); g.rotation.order = 'YXZ'; g.scale.setScalar(1.5); const h = new THREE.Mesh(c.hi.hull, UMV); h.castShadow = true; g.add(h); scene.add(g);
  const dx = tgt.x - from.x, dz = tgt.z - from.z, L = Math.hypot(dx, dz); jet = { g, x: from.x, z: from.z, ux: dx / L, uz: dz / L, d: 0, L, gy: standY(tgt.x, tgt.z), v: 52, broken, bank: 0 }; return jet;
}
function tickJet(dt) {
  if (!jet) return; const j = jet, g = j.g; j.d += j.v * dt * Math.min(2, spd()); const k = j.d - (j.L - 16), away = Math.max(0, j.broken ? j.d - (j.L - 14) : k);
  const y = j.gy + 9 + Math.pow(Math.max(0, -k) / 10, 1.4) * 0.75 + Math.pow(away / 10, 1.6) * 1.1, side = j.broken ? Math.pow(away / 10, 2) * 0.9 : 0;
  const nx = j.x + j.ux * j.d - j.uz * side, nz = j.z + j.uz * j.d + j.ux * side, py = g.position.y || y, mv = Math.hypot(nx - g.position.x, nz - g.position.z) || 1;
  if (j.on) { const pitch = Math.atan2(y - py, mv); j.pitch += (pitch - j.pitch) * Math.min(1, dt * 6); j.yaw = Math.atan2(nz - g.position.z, nx - g.position.x); } else { j.on = true; j.pitch = -0.2; j.yaw = Math.atan2(j.uz, j.ux); }
  j.bank += ((away > 0 ? (j.broken ? 1.1 : 0.55) : 0) - j.bank) * Math.min(1, dt * 3);
  g.position.set(nx, y, nz); g.rotation.set(j.bank, -j.yaw, j.pitch, 'YXZ');
  if (j.broken && !j.calm && away > 0 && away < 60 && Math.random() < dt * 14) puff(nx, y - 0.5, nz, { color: 0xfff0c0, add: true, size: 1.6, life: 1.4, grow: 0.2, rise: -5, op: 1, must: true });      // flares
  if (j.d > j.L + 190) { scene.remove(g); jet = null; }
}
async function doStrike(side, tgt, id) {
  const o0 = R.strikeOdds(side, tgt, id); if (!o0) return null; if (o0.y.gun) return doSalvo(side, tgt, o0.id); if (o0.y.ship) return doBoatStrike(side, tgt);
  const b = V(tgt); S.busy = true; S.air = false; S.airAim = null; b.forceShow = true; refreshFog();
  const res = R.strike(side, tgt, o0.id); holdHit(b); hud();
  const y = R.STRIKES[res.strike], from = { x: b.x + (Math.random() < 0.5 ? -1 : 1) * 30, z: b.z + (side === 'US' ? 104 : -104) }, targets = b.mem.slice(), sm = Math.min(2, spd());
  banner(`${y.short} inbound`, '', 1500);
  let save = null;
  if (cinema) {                                 // stand back and to one side of the run, high enough to have the jet and the target in one picture
    save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz }; camGoal = null; FXS.cine = true; FXS.focus = b;
    const back = battleYaw(from, b); flyTo({ tx: b.x, tz: b.z, dist: 36, lift: 4.5, pitchOff: -0.12, yaw: clearYaw(b.x, b.z, 36, back, [0.42, -0.42, 0.6, -0.6]) }, 0.8 / sm);
  } else glideTo(b.x, b.z);
  if (save) b.sp.visible = false;
  const flyer = armyOf(side) === 'US' ? 'hog' : 'ru_air'; SND.radio('inbound', flyer); await wait(700); SND.gun('jet', b.x, b.z);
  const j = flyJet(y.body, side, from, { x: b.x, z: b.z }, res.aborted), at = async (d) => { while (jet === j && j.d < d) await new Promise((r) => setTimeout(r, 16)); };
  if (res.flakBy) (async () => {                 // tracers climb toward the jet
    const f = V(res.flakBy); f.forceShow = f.group.visible = true; await at(j.L - 75);
    for (let q = 0; q < 20 && jet === j; q++) { const p = j.g.position, h = f.mem[q % f.mem.length] || { ox: 0, oz: 0 }, o = new THREE.Vector3(f.x + h.ox, standY(f.x, f.z) + 1.4, f.z + h.oz), e = new THREE.Vector3(p.x + j.ux * 16 + (Math.random() - 0.5) * 7, p.y + (Math.random() - 0.5) * 5, p.z + j.uz * 16 + (Math.random() - 0.5) * 7); aimTurret(f, p.x, p.z); if (q % 5 === 0) SND.gun('aa', f.x, f.z); shot(o, e, 'autocannon', res.flakBy.side).then(() => puff(e.x, e.y, e.z, { color: 0x35332f, size: 1.2, life: 1.8, grow: 1.4, rise: 0.1, op: 0.75 })); await wait(75); }
    f.forceShow = false;
  })();
  if (res.aborted) { await at(j.L - 10); await wait(300); floatText(b.x, standY(b.x, b.z) + 5, b.z, `Driven off by ${res.flakBy.ty.label}`, 'miss'); await wait(1300); }
  else {
    await at(j.L - 46); SND.gun('gau', b.x, b.z);
    for (let q = 0; q < 14; q++) (async () => { await wait(q * 45); if (jet !== j) return; const p = j.g.position.clone(); p.x += j.ux * 3; p.z += j.uz * 3; const w = (q / 13 - 0.5) * 11, x = b.x + j.ux * w + (Math.random() - 0.5) * 3, z = b.z + j.uz * w + (Math.random() - 0.5) * 3, e = new THREE.Vector3(x, standY(x, z) + 0.2, z); await shot(p, e, 'autocannon', side); NFX.setScale(0.45); NFX.impact(e, 'miss'); NFX.setScale(1); })();
    await wait(420); let alive = targets.slice(); const last = res.shots.map((s) => s.kill).lastIndexOf(true);
    for (let i = 0; i < res.shots.length; i++) {
      const sh = res.shots[i], m = (sh.kill ? alive : targets)[Math.floor(Math.random() * (sh.kill ? alive : targets).length)] || targets[0]; if (sh.kill) alive = alive.filter((q) => q !== m);
      const x = b.x + m.ox + (sh.hit ? 0 : (Math.random() - 0.5) * 7), z = b.z + m.oz + (sh.hit ? 0 : (Math.random() - 0.5) * 7), p = new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.6, z);
      NFX.setScale(0.62); NFX.impact(p, sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss'); NFX.setScale(1); onImpact(p, { killed: sh.kill, hit: sh.hit }, b, !!save && i === last); SND.boom(sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss', x, z); if (sh.kill) loseVehicle(b, m); await wait(110);
    }
    holdHit(b, false); if (res.killed) makeWreck(b); everSeen.add(tgt.id);
    floatText(b.x, standY(b.x, b.z) + 3.6, b.z, res.killed ? 'Platoon destroyed' : res.dmg ? `${res.dmg} of ${targets.length} knocked out` : 'Missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss');
    if (side === 'US') SND.radio(res.dmg ? 'kill' : 'miss', flyer); else if (res.killed) lastWords(tgt); else if (res.dmg) SND.radio('lost', tgt); await wait(res.dmg ? 2000 : 1300);
  }
  holdHit(b, false); b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog();
  if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; return res;
}
/* a firefight: the attacker's volley, then whoever survives and can see the attacker shoots back */
async function doFire(att, tgt, react) {
  S.busy = true; hud();
  const a = V(att), b = V(tgt), sm = Math.min(2, spd());
  a.forceShow = true; b.forceShow = true; refreshFog();
  const visible = (att.side === 'US' || seenUS.has(att)) || tgt.side === 'US' || seenUS.has(tgt);
  let show = visible;
  if (S.phase === 'enemy' && cinema) { const o = R.odds(att, tgt, null, react); if (cineLeft > 0) cineLeft--; else if (extraLeft > 0 && o && o.ev >= 1.1) extraLeft--; else show = false; quick = !show; if (quick && visible) glideTo(b.x, b.z); }
  const save = show ? camOnShooter(a, b) : null;
  if (save) { a.sp.visible = false; await wait(560); }                // the shooter's own badge would fill the over-the-shoulder view
  aimTurret(a, b.x, b.z);
  await wait(save ? 560 : 380);
  const res = await volley(att, tgt, react, !!save);
  if (res && !react && R.canReturn(tgt, att)) {
    await wait(save ? (res.dmg ? 1500 : 700) : 300);
    if (save) { FXS.dofGoal = 0; b.sp.visible = false; camOnShooter(b, a, CUT); }
    aimTurret(b, a.x, a.z); await wait(save ? 650 : 320);
    const back = await volley(tgt, att, 'return', !!save);
    await wait(save ? (back && back.dmg ? 1700 : 700) : 250);
  } else await wait(save ? (res && res.dmg ? 2000 : 800) : 300);
  FXS.dofGoal = 0;
  a.forceShow = false; b.forceShow = false;
  refreshFog();
  a.sp.visible = !a.wreck; b.sp.visible = !b.wreck;
  FXS.cine = false; if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; quick = false;
  return res;
}
/* drive a path hex by hex: enemies who did not fire in their own turn shoot when they get a good view (overwatch).
   -> the index where the drive really ended */
async function drive(u, path, show) {
  const v = V(u); let from = 0, n = 0, end = path.length - 1; if (show && path.length > 1) SND.radio('move', u);
  const leg = async (i, last) => { if (show) { v.forceShow = true; v.group.visible = true; if (S.phase === 'enemy' || AUTO) glideTo(v.x, v.z); await animateMove(u, path.slice(from, i + 1), last); v.forceShow = false; } else { const e = spotOf(path[i].r, path[i].c); v.x = e.x; v.z = e.z; v.fYaw = v.yaw = u.face; v.halt = false; } from = i; };
  for (let i = 1; i <= end; i++) {
    const occ = R.unitAt(path[i].r, path[i].c); if (occ && occ !== u) continue;
    R.stepTo(u, path, i);
    const boom = R.trip(u);                   // mines or a roadblock: the drive ends here (tools/mine_show.js)
    if (boom) { v.tripped = boom; end = i; if (u.side === 'US' || boom.dmg || seenUS.has(u)) { show = true; holdHit(v); await leg(i, true); placeVis(v); await showTrip(u, boom); holdHit(v, false); refreshFog(); } else refreshMines(); if (!u.alive) return end; }
    const ws = n < 3 ? R.watchers(u) : []; if (!ws.length) continue;
    show = true; await leg(i, i === end); v.halt = i < end; placeVis(v); refreshFog();      // stopped by fire on the way: they stay in column. At the goal everyone takes his place first, else two platoons can end up in each other
    for (const w of ws) { if (!u.alive || n >= 3 || G.over) break; n++; await doFire(w, u, 'over'); }
    S.busy = true;
    if (!u.alive || R.morState(u) === 'broken') { end = i; break; }
  }
  if (!u.alive) return end;
  if (from < end) await leg(end, true);
  const h = path[end]; R.moveUnit(u, h.r, h.c); if (end < path.length - 1) { u.done = true; if (u.side === 'US' && !v.tripped) banner(`${u.call} halted`, 'Hit by overwatch fire', 2000); }
  v.overwatched = n; return end;
}
async function doSmoke(u, h) {
  S.busy = true; hud();
  const v = V(u), c = spotOf(h.r, h.c); aimTurret(v, c.x, c.z);
  const hexes = R.fireSmoke(u, h); if (!hexes) { S.busy = false; return; }
  const mp = v.group.position.clone(); mp.y += 2;
  if (v.group.visible) NFX.muzzle(mp, { x: 0, y: 1, z: 0 }, 'mortar');
  const pb = new THREE.Vector3(c.x, standY(c.x, c.z) + 0.5, c.z);
  if (u.side === 'US') SND.radio('smoke', u);
  await wait(400); SND.gun(fxKind(u.ty), v.x, v.z); await shot(mp, pb, 'mortar', u.side);
  NFX.smokeScreen(pb, 7);
  glow(pb, 3, 0xfff2d0, 0.25);
  refreshSmokeVis(); refreshFog(); refreshBadge(v);
  if (u.side === 'US') floatText(c.x, standY(c.x, c.z) + 5, c.z, 'Smoke', 'miss');
  await wait(500);
  S.busy = false;
}
function animateMove(u, path, last = true) {      // on the ground: tools/ground_moves.js. Helicopters fly straight.
  return new Promise((done) => {
    const v = V(u); v.tYawGoal = 0; v.turn = null;
    if (!v.air) { v.fYaw = u.face; const P = path.length > 1 ? planDrive(v, path, last) : null; if (!P) { if (last) { v.halt = false; } done(); return; } v.halt = false; v.path = { ...P, done }; SND.drive(v); return; }
    const pts = (path.length > 2 ? [path[0], path[path.length - 1]] : path).map((p) => spotOf(p.r, p.c)); v.halt = false;
    let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    if (pts.length < 2 || total < 0.01) { done(); return; }
    v.fYaw = Math.atan2(pts[pts.length - 1].z - pts[pts.length - 2].z, pts[pts.length - 1].x - pts[pts.length - 2].x);
    v.path = { pts, i: 0, seg: 0, gone: 0, total, last, done };
    SND.drive(v);
  });
}
/* undo: take back your last move, as long as it showed you no new enemy and the unit has not fired */
function doUndo() {
  if (S.undo && S.undo.team) { undoTeam(); return; }
  const s = S.undo; if (!s || S.busy || S.phase !== 'player') return;
  const u = s.u; if (u.fired) { S.undo = null; hud(); return; }
  Object.assign(u, s.snap);
  const v = V(u); v.x = s.x; v.z = s.z; v.yaw = s.yaw; v.fYaw = s.fYaw; v.halt = v.easing = false; unfell(v); placeVis(v); refreshBadge(v);
  S.undo = null; refreshFog(); select(u); saveBattle();
}

/* ---- taps, and press-and-hold for the "what can it see" view ---- */
let tapStart = null, tapBad = false, holdTimer = null;
const _v = new THREE.Vector3();
function unitAtScreen(sx, sy, any) {
  let hit = null, bd = 34;
  for (const v of vis.values()) {
    if (!v.group.visible || !v.u.alive || (!any && v.u.side !== 'US')) continue;
    _v.set(v.x, v.air ? v.fly + 0.4 : v.ship ? 2.4 : standY(v.x, v.z) + 1.2, v.z).project(camera);
    if (_v.z > 1) continue;
    const d = Math.hypot((_v.x * 0.5 + 0.5) * innerWidth - sx, (-_v.y * 0.5 + 0.5) * innerHeight - sy);
    if (d < bd) { bd = d; hit = v.u; }
  }
  return hit;
}
/* What did this tap mean? Everything it could mean gets a distance on the screen, and the closest wins: a lit hex, a unit, or the thing
   you already picked, which needs the least aim because the second tap only confirms it (the owner, 24 Dec: "my taps are tapping on the wrong hex").
   hexes = lit hexes [{r,c}], can(u) = a unit this tap may pick, picked = {r,c} or a unit that the next tap confirms.
   -> { hex } or { unit } or { stack: [units] } or null. 1 = the edge of the hex, or a finger's width around a unit. */
function tapMeans(sx, sy, hexes, can, picked) {
  const scr = (x, y, z) => { _v.set(x, y, z).project(camera); return _v.z > 1 ? null : [(_v.x * 0.5 + 0.5) * innerWidth, (-_v.y * 0.5 + 0.5) * innerHeight]; };
  const g = pickGround(sx, sy), gh = g && HX.pointToHex(g.x, g.z), same = (a, b) => !!a && !!b && a.r === b.r && a.c === b.c, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), out = [];
  for (const h of hexes) {
    const p = HX.hexCenter(h.r, h.c), y = Math.max(standY(p.x, p.z), waterAt(p.x, p.z)), o = scr(p.x, y, p.z); if (!o || Math.abs(o[0] - sx) > 160 || Math.abs(o[1] - sy) > 160) continue;
    const a = scr(p.x - s * 5, y, p.z + c * 5), b = scr(p.x + c * 5, y, p.z + s * 5); if (!a || !b) continue; const rx = Math.max(22, Math.hypot(a[0] - o[0], a[1] - o[1])), ry = Math.max(20, Math.hypot(b[0] - o[0], b[1] - o[1]));
    let d = Math.hypot((sx - o[0]) / rx, (sy - o[1]) / ry); if (same(h, gh)) d = Math.min(d, 0.9); else if (d > 1.3) continue;
    out.push({ d: same(h, picked) ? d * 0.6 : d, hex: { r: h.r, c: h.c }, o, y });
  }
  const onSign = [...vis.values()].find((v) => v.rect && v.grp && Math.abs(sx - v.rect.x) < v.rect.w / 2 && Math.abs(sy - v.rect.y) < v.rect.h / 2);
  for (const v of vis.values()) {
    if (!v.group.visible || !v.u.alive || !can(v.u) || (onSign && (v.under || v) === onSign)) continue; const o = scr(v.x, v.air ? v.fly + 0.4 : v.ship ? 2.4 : standY(v.x, v.z) + 1.2, v.z); if (!o) continue;
    let d = Math.hypot(o[0] - sx, o[1] - sy) / 30; if (same(v.u, gh)) d = Math.min(d, 0.8);
    if (v.rect && !v.grp) { const off = Math.max(Math.abs(sx - v.rect.x) / (v.rect.w / 2), Math.abs(sy - v.rect.y) / (v.rect.h / 2)); if (off < 1) d = Math.min(d, v.u === S.sel ? 0.95 : 0.1 + off * 0.8); }      // on its sign: the nearer its middle the surer, so a big sign does not swallow the hex behind it
    if (v.u === picked) d *= 0.55; else if (v.u === S.sel) d *= 1.5; if (d < 1.13) out.push({ d, unit: v.u });
  }
  for (const v of vis.values()) if (v.grp && v.rect) {      // a counter with several platoons: a tap opens it, or confirms the one already picked
    const m = v.grp.map((q) => q.u).filter(can), off = Math.max(Math.abs(sx - v.rect.x) / (v.rect.w / 2), Math.abs(sy - v.rect.y) / (v.rect.h / 2)), pick = m.find((q) => q === picked); if (!m.length || off >= 1) continue;
    out.push(pick ? { d: (0.1 + off * 0.8) * 0.55, unit: pick } : m.length === 1 ? { d: 0.1 + off * 0.8, unit: m[0] } : { d: 0.1 + off * 0.8, stack: m });
  }
  out.sort((a, b) => a.d - b.d);
  for (const q of out) { if (q.unit || q.stack || same(q.hex, gh) || same(q.hex, picked)) return q; const p = pickGround(q.o[0], q.o[1]), m = HX.hexCenter(q.hex.r, q.hex.c); if (p && Math.hypot(p.x - m.x, p.z - m.z) < 6) return q; }      // a hex behind a hill does not count
  return null;
}
const litHexes = () => (S.reach ? [...S.reach.best.keys()].map((k) => { const [r, c] = k.split(',').map(Number); return { r, c }; }) : []);
function lookView(u) {                       // shade the ground this unit cannot see (within its sight range)
  if (naval()) return navLook(u);
  const list = [];
  for (const h of HX.hexesWithin(u.r, u.c, u.ty.sight)) {
    const t = terrAt(h.r, h.c); if (!t) continue;
    const d = R.dist(u, h); if (d === 0) continue;
    const ok = d <= 1 || R.losU(u, u, { ty: {} }, h);
    list.push({ r: h.r, c: h.c, col: ok ? [1, 0.95, 0.6, 0.16] : [0.02, 0.03, 0.06, 0.55], flat: true });
  }
  list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.8] });
  return list;
}
canvas.addEventListener('pointerdown', (e) => {
  if (pointers.size > 1) { tapBad = true; clearTimeout(holdTimer); }
  if (pointers.size === 1) {
    tapBad = false; tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    clearTimeout(holdTimer);
    if (S.phase === 'player' && !S.busy) {
      const u = unitAtScreen(e.clientX, e.clientY, false);
      if (u) holdTimer = setTimeout(() => { if (tapStart && !tapBad) { S.look = lookView(u); tapBad = true; refreshHighlights(); banner(`${u.call}: view`, 'Dark = out of sight', 2600); } }, 480);
    }
  }
});
canvas.addEventListener('pointermove', (e) => { if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 14) clearTimeout(holdTimer); });
addEventListener('pointerup', (e) => {
  clearTimeout(holdTimer);
  if (S.look) { S.look = null; refreshHighlights(); tapStart = null; return; }
  if (e.target !== canvas) return;
  if (!tapStart || tapBad) { tapStart = null; return; }
  const ok = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 14 && performance.now() - tapStart.t < 600;      // a finger rolls a little
  tapStart = null; if (ok) { cardAt = performance.now(); onTap(e.clientX, e.clientY); }
});
async function playerMove(u, h, path) {
  S.busy = true; S.target = null; setHighlights([]); hud();
  const v = V(u), before = new Set([...seenUS].map((e) => e.id));
  const snap = { u, x: v.x, z: v.z, yaw: v.yaw, snap: { r: u.r, c: u.c, moved: u.moved, dug: u.dug, done: u.done, face: u.face, stand: u.stand }, fYaw: v.fYaw }; v.felled = [];
  const end = await drive(u, path, true); if (u.alive) placeVis(v); refreshBadge(v); refreshFog();   // moving leaves the foxholes behind (the owner, 21 Dec)
  const revealed = [...seenUS].some((e) => !before.has(e.id));
  const hitBy = v.overwatched || v.tripped || !u.alive; v.overwatched = 0; v.tripped = null;
  S.undo = revealed || hitBy || u.escaped ? null : snap; if (u.escaped) floatText(v.x, standY(v.x, v.z) + 5, v.z, 'Out', 'amb');
  if (hitBy) { /* the firefight itself told the story */ }
  else if (revealed) { banner('Enemy spotted', 'This move stands'); SND.radio('spot', u); }
  else if (!u.ty.inf && !u.ty.air) { const o = G.objectives.find((o) => o.owner !== 'US' && o.hexes.some((x) => x.r === h.r && x.c === h.c)); if (o) banner(`${o.name}: not taken`, RED() ? 'Only infantry (BMP, BTR) can capture' : 'Only infantry (INF, M2) can capture', 2200); }
  S.busy = false; S.reach = null;
  select(u.done || !u.alive || u.offboard ? null : u); if (S.sel) S.mode = 'attack';
  afterAction();
}
async function pickUnit(hit) {                // a unit was tapped, on the map or in an opened counter
  const u = S.sel, mine = u && u.side === 'US';
  if (hit && hit.side === 'SU' && mine) {
    const o = R.canAttack(u) ? R.odds(u, hit) : null;
    if (o) {
      if (S.aim && S.aim.t === hit) { await fireAt(u, hit); return; }
      S.solo = true; S.plan = null; S.aim = { t: hit, o }; S.target = null; S.mode = 'attack'; S.fire = 'he'; refreshHighlights(); hud(); return;
    }
  }
  select(hit === S.sel ? null : hit);
}
async function onTap(sx, sy) {
  if (S.phase === 'place') { placeTap(sx, sy); return; }
  if (S.busy || S.phase !== 'player') return;
  if (naval()) { navTap(sx, sy); return; }
  if (G.tut && !AUTO) { await tutTap(sx, sy); return; }
  if (closeTray()) return; lesTap();
  const u = S.sel, mine = u && u.side === 'US';
  if (S.air) {                                 // picking a target for the A-10
    if (R.STRIKES[S.strike].lay) {             // mine shells: pick a hex, tap again to fire
      const p = pickGround(sx, sy), again = S.mineAim && tapMeans(sx, sy, [S.mineAim], () => false, S.mineAim), h = again ? S.mineAim : p && HX.pointToHex(p.x, p.z);
      if (!h) return; if (S.mineAim && S.mineAim.r === h.r && S.mineAim.c === h.c) { await mineAt(h); return; }
      if (R.mineOk('US', h)) S.mineAim = { r: h.r, c: h.c }; else { S.mineAim = null; banner('Not there', 'Too close to your own platoon', 1600); }
      refreshHighlights(); hud(); return;
    }
    const q = tapMeans(sx, sy, [], (e) => e.side === 'SU' && !!R.strikeOdds('US', e, S.strike), S.airAim), hit = q && q.unit;
    if (q && q.stack) { openTray(q.stack, (e) => { S.airAim = e; refreshHighlights(); hud(); }); return; }
    if (hit && hit.side === 'SU' && R.strikeOdds('US', hit, S.strike)) { if (S.airAim === hit) { await strikeAt(hit); return; } S.airAim = hit; }
    else { S.air = false; S.airAim = null; }
    refreshHighlights(); hud(); return;
  }
  // mortar smoke: pick a hex, tap again to fire
  if (u && u.side === 'US' && S.mode === 'attack' && S.fire === 'smoke' && R.canSmoke(u)) {
    const p = pickGround(sx, sy), q = S.smokeAim && tapMeans(sx, sy, [S.smokeAim], () => false, S.smokeAim);
    if (p) {
      const h = q ? S.smokeAim : HX.pointToHex(p.x, p.z);
      if (R.smokeTargetsOk(u, h)) {
        if (S.smokeAim && S.smokeAim.r === h.r && S.smokeAim.c === h.c) { await smokeAt(u, h); return; }
        S.smokeAim = h; refreshHighlights(); hud(); return;
      }
    }
  }
  const q = tapMeans(sx, sy, mine && S.mode === 'move' ? litHexes() : [], () => true, S.aim ? S.aim.t : S.target), hit = q && q.unit;
  if (q && q.stack) { openTray(q.stack, pickUnit); return; }
  if (hit) { await pickUnit(hit); return; }
  if (q && q.hex) {
    const h = q.hex, t = S.target;
    if (t && t.r === h.r && t.c === h.c) { if (teamOn() && S.plan) await teamMove(); else await playerMove(u, h, t.path); return; }
    S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null; if (teamOn()) S.plan = planTeam(u, h);
    refreshHighlights(); hud(); return;
  }
  select(null);
}
gAir.addEventListener('click', () => {
  if (S.phase !== 'player' || S.busy) return; S.airAim = S.mineAim = null;
  if (S.air) { S.air = false; refreshHighlights(); hud(); return; }
  const k = strikeKinds(); if (!k.some(strikeUses)) { banner(k.length > 1 ? 'No target for a strike' : strikeWhy(k[0])); return; }
  openStrikes();
  if (R.STRIKES[S.strike].ship) { const s = [...seenUS].filter((e) => R.strikeOdds('US', e, S.strike)).map((e) => V(e)).sort((a, b) => Math.hypot(a.x - cam.tx, a.z - cam.tz) - Math.hypot(b.x - cam.tx, b.z - cam.tz))[0]; glideTo(s.x, s.z + 14); }      // show the ships
});
cL3.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { e.stopPropagation(); pickStrike(b.dataset.k); } });
function hudStrike() {
  const Y = R.STRIKES[S.strike], t = S.airAim, o = t && R.strikeOdds('US', t, S.strike), aim = o || S.mineAim, can = strikeUses(S.strike);
  cNm.innerHTML = Y.ship ? '<b>Missile boat</b>two missiles' : Y.gun ? `<b>${Y.label}</b>one salvo` : `<b>${Y.short} strike</b>one pass`; cSt.innerHTML = aim ? '' : !can ? strikeWhy(S.strike) : Y.lay ? 'Pick a hex' : Y.ship ? 'Pick an orange ship' : 'Pick an orange enemy';
  setCard([Y.ship ? 'Ships only. A hit usually sinks a landing ship.' : Y.gun ? `<b>Strong:</b> ${Y.good}` : 'Cannot hit helicopters. Anti-aircraft guns near the target can drive it off.', Y.gun ? `<b>Weak:</b> ${Y.weak}` : '', o && o.why.length ? `<b>Odds:</b> ${o.why.join(', ')}.` : '']);
  cCmds.style.display = aim ? '' : 'none'; for (const [c, b] of Object.entries(cBtn)) b.style.display = c === 'attack' ? '' : 'none';
  cBtn.attack.disabled = false; cBtn.attack.textContent = Y.gun ? 'Fire' : 'Strike'; cBtn.attack.classList.remove('on'); cBtn.attack.classList.add('go');
  cL3.innerHTML = strikePicks() + (S.mineAim ? 'Mines on the orange hexes. Your own platoons know the way through.' : o ? `<b>${t.ty.short}</b> · ${o.hi ? t.ty.ship ? `hull damage ${span(o.lo, o.hi)} of ${t.hp}` : `kills ${span(o.lo, o.hi)} of ${t.hp}` : 'poor target'}${o.near.length ? ` · ${o.near.length} more in the blast` : ''}<br>${o.flak > 0.02 ? `<span class="bad">${Math.round(o.flak * 100)}% chance ${[...new Set(o.flakBy.map((e) => e.ty.short))].join(', ')} drives it off</span>` : t.ty.ship ? shipText(t) : Y.gun ? '' : 'No anti-aircraft guns seen'}` : '');
}
function afterAction() { refreshHighlights(); hud(); if (G.over) finish(); else { saveBattle(); if (!naval()) { tellWatch(); lesMoved(); } } }

/* ---- turns ---- */
gEnd.addEventListener('click', () => { if (S.phase === 'player' && !S.busy && !endWarn()) endPlayerTurn(); });
async function endPlayerTurn() {
  if (!naval()) await tellWatch();
  if (naval()) return navEndTurn();
  const owned = G.objectives.map((o) => o.owner), home = { tx: cam.tx, tz: cam.tz, dist: cam.dist, yaw: cam.yaw, pitchOff: cam.pitchOff };
  repStart(); S.phase = 'enemy'; S.air = false; S.airAim = null; cineLeft = 3; extraLeft = 3; S.undo = null; select(null); hud(); fastButton(true);
  const shells = R.endSide();                          // US -> SU: shells announced a turn ago land now
  refreshSmokeVis(); if (shells.length) await playEvents(shells);
  if (G.over) return finish();
  banner(FOE() + ' turn');
  await wait(900);
  await runSide('SU');
  if (G.over) return finish();
  const ev = R.endSide();                              // SU -> US, next turn
  for (const n of G.units) if (!vis.has(n.id)) { makeVis(n); if (!n.offboard) placeVis(V(n)); }        // new supply trucks sent up from the rear
  for (const e of ev) if (e.kind === 'arrive') { const v = V(e.u), p = spotOf(e.u.r, e.u.c); v.x = p.x; v.z = p.z; placeVis(v); if (e.u.side === 'US') { banner('New supply trucks', 'South edge', 2000); SND.radio('arrive', 'log1'); } }
  refreshFog(); refreshSmokeVis();
  if (G.over) { if (G.people && ev.some((e) => e.kind === 'radio')) { fastButton(false); await playEvents(ev); await wait(900); } return finish(); }      // the last thing that happened is still shown
  makeTeams(); fastButton(false);
  const arrivals = ev.filter((e) => e.kind === 'arrive' && e.u.side === 'SU').length;
  const flip = G.objectives.find((o, i) => o.owner !== owned[i]);
  if (arrivals && !RED()) MUSIC.soviets(); if (arrivals) SND.radio('wave'); else if (flip) SND.radio(flip.owner === 'US' ? 'taken' : 'gone'); else if (G.turn % 2 === 0) SND.radio('turn', G.turn % 6 === 0 ? 'bn' : undefined);
  banner(`Turn ${G.turn}`, tutLeave() ? `${outUnits().filter((u) => u.escaped).length} out, need ${outNeed()}` : arrivals ? FOE() + ' reinforcements reported' : ((n) => n ? `${n} platoon${n > 1 ? 's' : ''} zeroed in` : '')(R.alive('US').filter(zeroed).length), G.mission.type === 'breakout' ? 2200 : 1400);
  if (ev.some((e) => e.kind !== 'arrive' && e.kind !== 'smokeGone')) { await wait(900); await playEvents(ev); }
  if (G.over) return finish();
  await sideStart('US');
  if (G.over) return finish();
  S.phase = 'player'; hud(); refreshHighlights(); saveBattle(); repShow(); if (G.tut) tutTurn(); else turnView(home); lessonTurn();
  if (AUTO) { await wait(700); await runSide('US'); endPlayerTurn(); }
}
/* your turn opens on your own platoon closest to the enemy, with that enemy in the picture; nobody in sight: where you were looking before */
function turnView(home) {
  const now = AUTO ? null : nowStep(); if (now && now.hero) { lookHero(0.9, 0); return; }      // the platoon you are asked to move comes first
  const foes = [...seenUS].filter((e) => e.alive).map(V); let b = null, bd = 1e9;
  for (const u of R.alive('US')) { if (u.offboard || u.ty.truck || !canAct(u)) continue; const v = V(u); for (const f of foes) { const d = Math.hypot(f.x - v.x, f.z - v.z); if (d < bd) { bd = d; b = [v, f]; } } }
  camGoal = null; if (!b) { flyTo(home, 0.8); return; }
  flyTo(fitView(b, 80, { yaw: home.yaw, pitchOff: Math.max(0, home.pitchOff || 0), max: 150 }), 0.9);
}
/* start of a side's turn: show automatic resupply and rallies, then broken units fall back on their own */
async function sideStart(side) {
  const shown = (u) => u.side === 'US' || seenUS.has(u);
  for (const u of G.resupply || []) if (shown(u)) { const v = V(u); floatText(v.x, standY(v.x, v.z) + 4, v.z, '+2 ammo', 'miss'); refreshBadge(v); }
  for (const u of G.rallied || []) if (shown(u)) { const v = V(u); floatText(v.x, standY(v.x, v.z) + 5.5, v.z, 'Rallied', 'amb'); refreshBadge(v); }
  for (const fb of R.fallBacks(side)) {
    const u = fb.u, v = V(u), show = shown(u); R.applyFallBack(fb);      // first the rules, so the drive knows where the platoon ends up
    if (show) {
      if (side === 'US') SND.radio('fallback', u);
      if (side === 'US') banner(u.ty.civ ? `${u.name} fall back` : `${u.call || u.ty.short} ${/(men|ts|rs)$/i.test(u.call || '') ? 'fall' : 'falls'} back`, u.ty.civ ? 'Rest them, then drive on' : 'Rest them near the HQ', 1600);
      v.forceShow = true; glideTo(v.x, v.z); floatText(v.x, standY(v.x, v.z) + 4, v.z, 'Falling back', 'hit');
      await animateMove(u, fb.path); v.forceShow = false;
    } else { const e = spotOf(fb.r, fb.c); v.x = e.x; v.z = e.z; v.halt = false; }
    placeVis(v); refreshBadge(v); refreshFog();
  }
  for (const v of vis.values()) refreshBadge(v);
}
async function runSide(side) {               // the computer plays one side, one unit at a time, with animation
  if (naval()) return navSide(side);
  if (side === 'SU') { await sideStart('SU'); await playFleet(); } else if (G.landing && R.LAND.blowPlan()) await doBlow();
  for (const e of R.command(side)) {         // the Soviet commander thinks (tools/commander.js); your HQ's radio operators catch some of it
    if (typeof FILM !== 'undefined' && FILM.note) FILM.note(e);
    if (e.heard && R.alive('US').some((u) => u.ty.hq)) { SND.radio('order', RED() ? 'bn' : 'ru_hq', [e.kind]); banner('Radio intercept', e.heard, 4200); await wait(2600); }
  }
  R.remember(side); { const st = R.strikePlan(side), mp = st ? null : R.minePlan(side); if (st) await doStrike(side, st.t, st.id); else if (mp) await doMineShells(side, mp); hud(); if (G.over) return; }
  for (const u of R.aiUnits(side)) {
    if (!u.alive || u.offboard || G.over) continue;
    R.remember(side);
    const plan = R.planUnit(u);
    const v = V(u);
    let showMe = side === 'US' || seenUS.has(u);
    for (const a of plan) {
      if (!u.alive || u.offboard || G.over) break;
      showMe = side === 'US' || seenUS.has(u);
      if (a.kind === 'move') {
        const endSeen = side === 'US' || R.alive('US').some((m) => R.sees(m, { r: a.r, c: a.c, ty: u.ty, dug: false, firedTurn: 0 }));
        const end = await drive(u, a.path, showMe || endSeen); v.overwatched = 0; v.tripped = null; S.busy = false;
        if (u.alive) placeVis(v); refreshBadge(v); refreshFog();
        if (!u.alive || end < a.path.length - 1) break;
      } else if (a.kind === 'fire') {
        if (!a.t.alive || a.t.offboard) continue;
        await doFire(u, a.t);
      } else if (a.kind === 'smoke') {
        if (side === 'SU') { const c = spotOf(a.r, a.c); glideTo(c.x, c.z); }
        await doSmoke(u, a);
        if (side === 'SU') banner(FOE() + ' smoke', '', 1600);
      } else if (a.kind === 'dig') { R.digIn(u); refreshMines(); refreshBadge(v); if (showMe) dust(v); }
      else if (a.kind === 'rest') { R.rest(u); refreshMines(); refreshBadge(v); }
      R.remember(side);
    }
    hud(); refreshHighlights();
    if (showMe || seenUS.has(u)) await wait(120);
  }
}
/* after the battle: what the Soviet commander tried, turn by turn */
function enemyPlan() { return G.plan ? G.plan.log.map((e) => [e.turn, e.text]) : []; }
const planHtml = (log) => log && log.length ? `<div class="plan"><h3>${FOE()} plan</h3><ul>${log.map(([n, x]) => `<li><b>Turn ${n}</b> ${x}</li>`).join('')}</ul></div>` : '';
let camGoal = null;
function glideTo(x, z) { camGoal = { x, z }; }

/* ---- boxes over the map, and the end of a battle ---- */
function modal(html) {
  const old = document.getElementById('gModal'); if (old) old.remove();
  return mk('div', 'gModal', `<div class="box">${html}</div>`);
}
function finish() {
  if (S.phase === 'over') return;
  S.phase = 'over'; select(null); hud(); fastButton(false); gEnd.disabled = true; gUndo.style.display = 'none';
  if (naval()) { navFinish(); return; }
  if (G.tut) { tutFinish(R.score()); return; }
  R.updateObjectives();
  const s = R.score();
  const why = G.over === 'Time' ? 'Out of time.' : G.over === 'US wiped out' ? 'Your force was destroyed.' : G.over === 'Soviet force destroyed' ? `The ${FOE()} force was destroyed.` : G.over === 'Soviet column gone' ? 'The column is gone.' : G.over === 'No train' ? 'Nobody got out.' : '', usGround = G.units.filter((u) => u.side === 'US' && !u.ty.air && !u.late).length;
  dropSave(campRun ? 'camp' : 'single'); pageUrl(campRun ? { camp: 1, m: G.mission.id } : { m: G.mission.id, menu: 1 });
  if (campRun) { if (!s.draw) SND.radio(s.grade > 0 ? 'win' : 'lose'); window.__result = { over: G.over, mission: G.mission.id, grade: s.grade }; campFinish(s); return; }
  window.__result = Object.assign({ over: G.over, turn: G.turn, mission: G.mission.id, diff: G.diff }, s);
  noteBest(G.mission.id, s.draw ? 0.5 : s.grade); if (!s.draw) SND.radio(s.grade > 0 ? 'win' : 'lose');
  const col = G.mission.type === 'destroy' ? [s.escaped, 'units escaped'] : G.mission.type === 'breakout' ? [`${s.out} of ${usGround}`, 'of your units got out'] : [`${s.held} of ${G.objectives.length}`, 'objectives held'];
  if (G.people && !G.people.guest) col.splice(0, 2, G.people.out, `of ${G.people.all} people got out`);
  const rows = [G.people && G.people.out && ['People out', '+' + Math.round(G.people.out / 2)], G.objectives.length && ['Objectives', '+' + s.objPts], s.saved && ['Rescued', '+' + s.saved * 20], s.fuelPts && ['Fuel burned', '+' + s.fuelPts], s.taskPts && [G.tasks.some((t) => t.save) ? 'Extra goals' : 'Bonus', '+' + s.taskPts], [`Units destroyed (${s.kills})`, '+' + s.killPts], ['Units surviving', '+' + s.alivePts], [`Units lost (${s.lost})`, '−' + s.lostPts], s.escPts && [`Enemy escaped (${s.escaped})`, '−' + s.escPts]].filter(Boolean);
  endScreen({ win: s.grade > 0 && !s.draw, draw: s.draw, sub: s.draw ? s.drawWhy : s.grade > 0 ? s.gradeName : why.replace(/\.$/, '') || 'Mission failed', nums: [[vehiclesLost('SU'), 'enemy vehicles destroyed'], [vehiclesLost('US'), 'of yours lost'], col], rows, total: String(s.total).replace('-', '−'), plan: enemyPlan(), news: newsHtml(s) });
}

/* ---- start a mission ---- */
function startGame(mId, diff, placing, force, saved) {      // saved: go on with that battle (tools/save_page.js)
  let M = campRun ? CAMPAIGN.missionOf(campRun) : MISSIONS.find((x) => x.id === mId) || MISSIONS[0];
  if (M.tut) { diff = 'easy'; placing = false; force = null; }
  clearGame(); gEnd.disabled = false; const sea = M.type === 'naval'; R = sea ? makeNaval(HX, TERR) : makeRules(HX, TERR); G = R.G;
  if (sea) R.setup(M, diff); else setupMission(R, M, HX, diff, Math.random, force); if (saved) { restoreRules(saved); M = G.mission; } else if (campRun) CAMPAIGN.man(campRun, G); S.phase = placing && !AUTO ? 'place' : 'menu';
  startHappenings();
  for (const u of G.units) makeVis(u);
  for (const v of vis.values()) { placeVis(v); refreshBadge(v); } makeTeams();
  if (sea) navStart(saved); makeObjTags(); startEvents(); startBeaches(); if (M.type === 'breakout') { const c = G.exitList.filter((h) => h.r === M.exitRow).sort((a, b) => Math.abs(a.c + 6) - Math.abs(b.c + 6))[0]; const t = objTagOf({ name: 'Way out', hexes: [c], owner: null }); t.key = null; t.pin = true; t.el.textContent = 'Way out'; t.el.style.setProperty('background', '#8fe0a0', 'important'); t.el.style.setProperty('color', '#12240f', 'important'); objTags.push(t); } S.way = null; tourRun = 0; if (saved) restoreScene(saved);
  refreshFog(); refreshHighlights();
  const focus = sea ? spotOf(-3, 0) : M.type === 'breakout' ? spotOf(M.start[0] + 4, M.start[1]) : M.type === 'capture' ? spotOf(8, -2) : M.type === 'destroy' ? spotOf(-2, 0) : M.landing ? M.landing.ferry ? spotOf(-2, 3) : spotOf(-5, -1) : spotOf(2, 0);
  flyTo({ tx: focus.x, tz: focus.z + 20, dist: sea ? 360 : 150, yaw: 1.75, pitchOff: 0, ...(saved ? saved.cam : {}) }, saved ? 0.01 : 1.2);
  Object.assign(window.__lt.game, { R, G });
  const go = () => {
    S.phase = 'player'; banner(`Turn ${G.turn}`); hud(); refreshHighlights(); pageUrl(G.tut ? { m: G.mission.id } : { m: G.mission.id, menu: 1 }); if (G.tut) tutTurn(); if (!saved) saveBattle(); if (sea && !saved) navOrders(); const met = M.hello && !saved ? hello(M) : null; Promise.resolve(met).then(lessonTurn);
    if (AUTO) { (async () => { await met; await wait(600); await runSide('US'); endPlayerTurn(); })(); }
  };
  if (S.phase !== 'place') { go(); return; }
  startPlacing(M, go);
}

//@@MINES@@
//@@EVENTS@@
//@@MENU@@
//@@FORCE_SCREEN@@
//@@CAMPAIGN@@
//@@TUTORIAL@@
//@@SAVE@@
//@@NAVAL@@
//@@TEAM@@
//@@LESSONS@@
window.__lt.setGrid(false);
window.__lt.camera = camera; window.__lt.hl = hlMesh;
window.__lt.snd = SND; window.__lt.game = { R, G, S, vis, TERR, MISSIONS, refreshFog, select, command, onTap, endPlayerTurn, runSide, startGame, doUndo, terrAt, hex: HX, lookView, buildModel, refreshHighlights, hud, playerMove, makeVis, placeTap, pauseMenu, doStrike, doFire, playFleet, beachTags, drive, skyTo, playEvents, saveBattle, savedBattle, resumeBattle, everSeen, fallen, lotGap, now: { nowStep, booneWay: heroWay } };
hud();
if (params.has('camp')) { if (params.get('camp') === 'fight') campFight(); else campScreen(); }
else if (params.has('resume')) resumeBattle(params.get('resume') === 'camp' ? 'camp' : 'single');
else if (params.has('m') || AUTO) { const m = +(params.get('m') || 1); startGame(m, params.get('d') || 'normal', params.has('place'), params.has('place') ? savedForce(missionOfId(m)) : null); }      // place = the force chosen on the menu page
else menu();

/* helicopters: hug the ground, climb a little to shoot, lean into the flight, rotors always turning */
function tickAir(v, dt) {
  const k = Math.min(1, dt * 1.8 * Math.min(2, spd())), up = v.u.alive && v.u.firedTurn === G.turn && FXS.cine ? 6.4 : 4.4, P = v.path, ax = v.x + Math.cos(v.yaw) * (P ? 6 : 0), az = v.z + Math.sin(v.yaw) * (P ? 6 : 0);
  v.fly += (Math.max(standY(v.x, v.z), standY(ax, az)) + up - v.fly) * k; v.tilt += ((P ? 0.24 : 0) - v.tilt) * k;
  const y0 = v.yaw;
  if (!P && v.turn != null) { const d = Math.atan2(Math.sin(v.turn - v.yaw), Math.cos(v.turn - v.yaw)); v.yaw += d * Math.min(1, dt * 5 * Math.min(2, spd())); if (Math.abs(d) < 0.02) { v.u.face = v.turn; v.turn = null; } }
  v.bank += (Math.max(-0.4, Math.min(0.4, Math.atan2(Math.sin(v.yaw - y0), Math.cos(v.yaw - y0)) / Math.max(dt, 0.004) * 0.12)) - v.bank) * k;
  for (const m of v.mem) { m.rotor.rotation.y += dt * 23; m.tail.rotation.z += dt * 31; }
  if (!v.wreck && v.group.visible) placeAir(v);
}
/* called every frame from the main loop */
let vehT = 0;
function gameTick(dt) {
  townTick(); happenTick(dt); followTags();
  if (++vehT % 5 === 0) { if (VEH.queue.length) VEH.tick(); else if (vehT % 300 === 0 && G) { for (const s of ['A10', 'F16']) if (G.strikes.US.concat(G.strikes.SU).includes(s)) VEH.model(R.STRIKES[s].body, 'US'); if (G.strikes.SU.concat(G.strikes.US).includes('SU25')) VEH.model('su25', 'SU'); } }      // close-up models are made one by one after the first picture, so loading is short
  camera.updateMatrixWorld();                  // so labels use this frame's camera, not last frame's
  for (const v of vis.values()) {
    const P = v.path;
    if (P) {
      const speed = (v.air ? 34 : v.u.ty.foot ? 9 : Math.max((v.u.ty.fast ? 19 : 15) * (P.town ? 0.8 : 1), P.total / 4.5) * (S.phase === 'enemy' ? 1.3 : 1)) * (v.air && P.town ? 0.72 : 1) * spd(); let there = false;
      if (!v.air) there = walkDrive(v, P, speed * dt, dt);
      else {
        let step = speed * dt;
        while (step > 0 && P.i < P.pts.length - 1) {
          const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, left = L - P.seg;
          const want = Math.atan2(b.z - a.z, b.x - a.x);
          let dy = want - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw += dy * Math.min(1, dt * 9 * spd());
          if (step >= left) { step -= left; P.gone += left; P.i++; P.seg = 0; } else { P.seg += step; P.gone += step; step = 0; }
        }
        if (P.i >= P.pts.length - 1) { const e = P.pts[P.pts.length - 1]; v.x = e.x; v.z = e.z; }
        else { const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = P.seg / L; v.x = a.x + (b.x - a.x) * k; v.z = a.z + (b.z - a.z) * k; }
        there = P.i >= P.pts.length - 1;
      }
      // dust and the movement of the bodies: rideTick (tools/visual/drive.js)
      if (FENCES.length && !v.air && v.group.visible) for (const m of v.mem) { const x = v.x + m.ox, z = v.z + m.oz; if (nBord.dist(x, z) < 0.9 && breachFence(x, z)) for (let k = 0; k < 4; k++) NFX.dust({ x: x + (Math.random() - 0.5) * 1.6, y: height(x, z) + 0.3, z: z + (Math.random() - 0.5) * 1.6 }, { x: 0, y: 0, z: 1 }); }
      if (there) { v.path = null; if (!P.last) v.halt = true; placeVis(v); P.done(); }
      else placeVis(v);
      if (camGoal && v.forceShow) camGoal = { x: v.x, z: v.z };
    }
    if (v.air) tickAir(v, dt);
    // turret slews toward its goal; shake on being hit; suppressed units smoke a little
    if (!P && !S.busy && !v.wreck && v.turn == null) {        // a standing platoon turns in place to face the threat
      const d = Math.atan2(Math.sin(v.u.face - v.yaw), Math.cos(v.u.face - v.yaw));
      if (Math.abs(d) > 0.02) { v.yaw += d * Math.min(1, dt * 2.5 * Math.min(2, spd())); v.easing = !v.air; if (S.phase !== 'player') v.tYawGoal = 0; if (v.group.visible) placeVis(v); }
    }
    easeStand(v, dt); if (!v.air && !v.ship && !v.u.ty.foot) rideTick(v, dt);
    let kick = false; for (const m of v.mem) if (m.kick > 0) { m.kick = Math.max(0, m.kick - dt * 3.2); kick = true; }
    if (kick && !P) placeVis(v);
    if (v.hasTurret && !v.wreck) { const d = Math.atan2(Math.sin(v.tYawGoal - v.tYaw), Math.cos(v.tYawGoal - v.tYaw)); v.tYaw += d * Math.min(1, dt * 6 * Math.min(2, spd())); for (const m of v.mem) if (m.turret) { m.tOff = v.air ? 0 : turnTo(m.tOff || 0, P ? 0 : m.yaw - v.yaw, Math.min(1, dt * 5 * Math.min(2, spd()))); m.turret.rotation.y = m.tOff - v.tYaw; } }      // hulls stand at different angles, the guns point the same way
    if (v.shake > 0) { v.shake = Math.max(0, v.shake - dt); v.body.position.x = (Math.random() - 0.5) * v.shake * 0.5; v.body.position.z = (Math.random() - 0.5) * v.shake * 0.5; if (!v.shake) v.body.position.x = v.body.position.z = 0; }
    else if (v.u.alive && !v.held && R.morState(v.u) !== 'steady' && v.group.visible) {      // no shiver: it began when the shot was decided, before the round had landed (the owner, 1 Jan)
      if (Math.random() < dt * 1.2) puff(v.x, (v.air ? v.fly : standY(v.x, v.z)) + 1.2, v.z, { color: 0x8f8a80, size: 1.2, life: 2, grow: 1.6, rise: 0.8, op: 0.45 });
    }
  }
  if (camGoal && !camAnim) {
    const k = Math.min(1, dt * 2.2 * Math.min(2, spd()));
    cam.tx += (camGoal.x - cam.tx) * k; cam.tz += (camGoal.z - cam.tz) * k;
    if (Math.hypot(camGoal.x - cam.tx, camGoal.z - cam.tz) < 0.5) camGoal = null;
  }
  tickFalling(dt); tickOutlines(); tickFx(dt); tickWrecks(); tickRolling(dt); tickPyres(dt); tickCrashes(dt); tickJet(dt); tickShips(dt); SND.tick(dt);
  tickObjTags();
  tickSigns(dt);
  for (const v of vis.values()) {
    //@@LOD@@
  }
}
