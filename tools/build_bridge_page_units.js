/* ============================================================
   16. GAME LAYER: mission menu, three missions, units, fog of war, the four commands (+ smoke for mortars),
   undo, the enemy turn, battle effects, battle camera, unit states, "what can it see" view, end screen.
   Rules live in tools/game_rules.js (inlined above as makeRules / MISSIONS / setupMission); this file draws them.
   Hex maths comes from tools/hex.js (inlined by the assemble script as HX.*).
   Test hooks: ?m=1..3 &d=easy|normal|hard skip the menu, ?auto=1 lets the computer play your side too,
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
  for (const l of MAPJ.main) along(l, (x, z) => mark(roadHex, x, z));
  for (const l of MAPJ.autobahn) along(l, (x, z) => mark(autoHex, x, z));
  for (const l of MAPJ.rail) along(l, (x, z) => mark(railHex, x, z));
  for (const l of MAPJ.streams) along(l, (x, z) => mark(streamHex, x, z));
  for (const b of BRIDGES) { along([b.a, b.b], (x, z) => { if (b.kind === 'autobahn' || riverDist(x, z) < 2.4) bridgeHex.set(at(x, z), b); }); }
  if (MAPJ.wall) for (const l of [MAPJ.border, MAPJ.wall]) along(l, (x, z) => mark(fenceHex, x, z));      // only where the fence is something you fight over
  for (const l of RUNWAY) along(l, (x, z) => mark(runHex, x, z));
  for (const f of MAPJ.fords) mark(fordHex, f.x, f.z);
  for (const l of lots) { const k = at(l.x, l.z); townHex.set(k, (townHex.get(k) || 0) + (REAL ? (l.L * l.B) / 100 : 9)); }      // built-up when houses cover enough of the hex
  const ring = [[0, 0]]; for (let k = 0; k < 6; k++) ring.push([Math.cos(k * 1.0472) * 3.6, Math.sin(k * 1.0472) * 3.6]);
  for (const h of hexes) {
    const key = HXK(h.r, h.c), b = bridgeHex.get(key);
    let f = 0; for (const [dx, dz] of ring) f += forestAmount(h.x + dx, h.z + dz);
    f /= ring.length;
    const t = { r: h.r, c: h.c, x: h.x, z: h.z, px: h.x, pz: h.z, forest: f, river: riverHex.has(key) || !!(PONDS.length && ring.filter(([dx, dz]) => pondAt(h.x + dx, h.z + dz)).length > 2), bridge: !!b, road: roadHex.has(key) || autoHex.has(key) || runHex.has(key), village: (townHex.get(key) || 0) >= 6 };
    if (b && b.kind === 'autobahn') { const [s] = alongBridge(b, h.x, h.z), q = Math.max(0.6, Math.min(b.len - 0.6, s)); t.px = b.a[0] + b.ux * q; t.pz = b.a[1] + b.uz * q; t.dir = Math.atan2(b.uz, b.ux); }      // on a long bridge a unit stands on the deck, not in the middle of the hex
    t.y = standY(t.px, t.pz);
    if (runHex.has(key)) t.auto = t.run = 1; if (fenceHex.has(key)) t.fence = 1;
    if (autoHex.has(key)) t.auto = 1; if (railHex.has(key)) t.rail = 1; if (streamHex.has(key)) t.stream = 1; if (REAL && f > 0.09 && f <= 0.22) t.hedge = 1; if (MARSH.length && marshAt(h.x, h.z)) t.marsh = 1;
    t.woods = f > 0.22 && !t.village; if (REAL && t.village) { const n = TOWNS.map((q) => [Math.hypot(q.x - h.x, q.z - h.z), q.name]).sort((p, q) => p[0] - q[0])[0]; if (n[0] < 24) t.town = n[1]; }
    t.kind = t.bridge ? 'bridge' : t.river ? (fordHex.has(key) ? 'ford' : 'river') : t.village ? 'village' : t.road ? 'road' : t.marsh ? 'marsh' : t.woods ? 'woods' : 'open';
    TERR.set(key, t);
  }
  for (const [r, c, x, z] of MAPJ.yards || []) { const t = TERR.get(HXK(r, c)); if (t && !t.bridge) { t.px = x; t.pz = z; t.yard = 1; t.y = standY(x, z); } }      // in a town a platoon stands in the open yard, not in the houses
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
  : t.kind === 'bridge' ? 'Bridge: no cover. ' : t.hedge ? 'Hedgerow: light cover, blocks some views. ' : t.rail ? 'Railway bank: light cover. ' : t.run ? 'Runway: fast, no cover. ' : t.auto ? 'Autobahn: fast, no cover. ' : t.stream && !t.road ? 'Stream: slow to cross. ' : '';
const spotOf = (r, c) => { const t = terrAt(r, c); return t ? { x: t.px, z: t.pz } : HX.hexCenter(r, c); };      // where a unit in this hex stands

const AUTO = params.has('auto'), SPEED = params.has('speed') ? Math.max(0.25, parseFloat(params.get('speed'))) : 1;
let cinema = params.get('cine') !== '0';
try { if (localStorage.getItem('af-cine') === '0' && !params.has('cine')) cinema = false; } catch (e) {}
let R = null, G = null;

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
function buildModel(type, side, i = 0) {    // -> { hull, turret|null, rotor?, tail? }
  const key = type === 'team' ? type + side + i % 3 : type + side;
  if (!MODEL_CACHE.has(key)) MODEL_CACHE.set(key, type === 'team' ? { hull: NEWV.team(side, i), turret: null, hi: null } : NEWV.air(type) || NEWV.model(type) || NEON_VEH.buildModelGeo(THREE, Kit, type, side, PAL));   // Neon's vehicle set (neon/vehicles.js); the old buildModelGeo stays as a fallback
  const c = MODEL_CACHE.get(key);
  const hull = new THREE.Mesh(c.hull, UMV); hull.castShadow = hull.receiveShadow = true;
  let turret = null;
  if (c.turret) { turret = new THREE.Mesh(c.turret, UMV); turret.castShadow = turret.receiveShadow = true; turret.position.set(c.tX, c.tY, 0); }
  let rotor = null, tail = null;
  if (c.rotor) {                             // main rotor: blades plus a faint spinning disc
    rotor = new THREE.Mesh(c.rotor, UMV); rotor.castShadow = true; rotor.position.set(c.rX, c.rY, 0);
    rotor.userData.disc = NEON_AIR.buildRotorDisc(THREE, type === 'mi24' ? 2.35 : 1.9); rotor.add(rotor.userData.disc);
    tail = new THREE.Mesh(c.tail, UMV); tail.position.set(c.lX, c.lY, c.lZ);
  }
  return { hull, turret, rotor, tail };
}
function buildModelGeo(type, side) {
  const p = PAL[side], H = new Kit(), Tt = new Kit();
  let tX = 0, tY = 1;
  const roadWheels = (n, r, x0, x1, y, z, col = p.wheel) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); H.wheel(r, col, x, y, z); H.wheel(r, col, x, y, -z); } };
  const tracks = (len, y, z, h = 0.26, w = 0.36) => { H.box(len, h, w, p.track, 0, y, z); H.box(len, h, w, p.track, 0, y, -z); };
  if (type === 'm1') {
    tracks(3.2, 0.3, 0.62); roadWheels(7, 0.17, -1.25, 1.25, 0.24, 0.72);
    H.box(2.9, 0.36, 1.12, p.hull, -0.05, 0.56, 0); H.box(0.7, 0.2, 1.12, p.hull, 1.5, 0.58, 0, 0, 0, -0.55);       // hull + glacis
    H.box(3.0, 0.32, 0.07, p.hull, 0, 0.44, 0.82); H.box(3.0, 0.32, 0.07, p.hull, 0, 0.44, -0.82);                 // side skirts
    H.box(0.5, 0.12, 1.0, p.dark, -1.2, 0.78, 0);                                                                     // engine deck grille
    tX = 0.05; tY = 0.92;
    Tt.box(1.5, 0.34, 1.16, p.hull, 0, 0, 0); Tt.box(0.55, 0.3, 1.16, p.hull, 0.86, -0.02, 0, 0, 0, -0.35);         // flat angular turret
    Tt.box(0.55, 0.22, 1.1, p.dark, -0.98, 0.02, 0);                                                                  // bustle rack
    Tt.barrel(0.075, 2.05, p.steel, 1.05, 0.0, 0); Tt.cyl(0.1, 0.1, 0.5, p.steel, 1.55, 0.0, 0, 0, 0, Math.PI / 2, 8);  // 105 mm gun + sleeve
    Tt.cyl(0.16, 0.18, 0.16, p.dark, -0.2, 0.24, 0.32); Tt.barrel(0.025, 0.4, p.steel, -0.15, 0.36, 0.32);         // cupola + MG
    Tt.box(0.24, 0.14, 0.2, p.dark, 0.25, 0.24, -0.34);                                                               // gunner's sight
  } else if (type === 'm60') {
    tracks(3.1, 0.3, 0.62); roadWheels(6, 0.2, -1.2, 1.2, 0.27, 0.72);
    for (let i = 0; i < 3; i++) { H.wheel(0.07, p.wheel, -0.9 + i * 0.9, 0.5, 0.72); H.wheel(0.07, p.wheel, -0.9 + i * 0.9, 0.5, -0.72); }
    H.box(2.8, 0.38, 1.08, p.hull, 0, 0.58, 0); H.cyl(0.54, 0.54, 0.38, p.hull, 1.35, 0.58, 0, 0, 0, 0, 12);       // rounded cast nose
    H.box(3.0, 0.05, 1.5, p.light, 0, 0.64, 0);                                                                       // fenders
    tX = 0.1; tY = 0.98;
    Tt.cyl(0.62, 0.68, 0.42, p.hull, 0, 0, 0, 0, 0, 0, 10); Tt.box(0.7, 0.34, 0.9, p.hull, 0.5, -0.02, 0, 0, 0, -0.25);  // tall cast turret, pointed front
    Tt.barrel(0.075, 1.95, p.steel, 0.85, 0.02, 0); Tt.box(0.26, 0.24, 0.3, p.dark, 0.72, 0.3, 0);                  // gun + xenon searchlight
    Tt.cyl(0.26, 0.28, 0.24, p.dark, -0.15, 0.32, 0.25); Tt.barrel(0.03, 0.42, p.steel, 0.0, 0.36, 0.25);           // big commander's cupola
    Tt.box(0.4, 0.16, 0.9, p.dark, -0.72, 0.0, 0);                                                                     // bustle
  } else if (type === 't72' || type === 't64') {
    tracks(3.0, 0.28, 0.6);
    if (type === 't72') roadWheels(6, 0.23, -1.15, 1.15, 0.28, 0.7);
    else { roadWheels(6, 0.15, -1.15, 1.15, 0.22, 0.7); for (let i = 0; i < 4; i++) { H.wheel(0.06, p.wheel, -1.0 + i * 0.66, 0.46, 0.72); H.wheel(0.06, p.wheel, -1.0 + i * 0.66, 0.46, -0.72); } }
    H.box(2.7, 0.3, 1.1, p.hull, -0.05, 0.5, 0); H.box(0.7, 0.18, 1.1, p.hull, 1.45, 0.5, 0, 0, 0, -0.5);
    H.box(0.08, 0.1, 1.0, p.dark, 1.62, 0.66, 0, 0, 0, -0.6);                                                          // splash guard
    if (type === 't72') { H.box(2.4, 0.22, 0.05, p.dark, 0.1, 0.42, 0.8); H.box(2.4, 0.22, 0.05, p.dark, 0.1, 0.42, -0.8); }   // rubber skirts
    else for (let i = 0; i < 4; i++) { H.box(0.45, 0.24, 0.05, p.dark, 0.9 - i * 0.55, 0.45, 0.8, 0.25, 0, 0); H.box(0.45, 0.24, 0.05, p.dark, 0.9 - i * 0.55, 0.45, -0.8, -0.25, 0, 0); }  // gill armor
    H.cyl(0.17, 0.17, 0.62, p.dark, -1.5, 0.68, 0.3, Math.PI / 2, 0, 0); H.cyl(0.17, 0.17, 0.62, p.dark, -1.5, 0.68, -0.3, Math.PI / 2, 0, 0);   // fuel drums
    tX = 0.1; tY = 0.66;
    Tt.dome(0.66, 0.55, 0.95, p.hull, 0, 0, 0);                                                                         // low round turret
    Tt.barrel(0.07, 2.3, p.steel, 0.5, 0.12, 0); Tt.cyl(0.1, 0.1, 0.3, p.steel, 1.5, 0.12, 0, 0, 0, Math.PI / 2, 8);   // 125 mm gun + fume extractor
    Tt.box(0.22, 0.2, 0.18, p.dark, 0.45, 0.32, type === 't72' ? -0.32 : 0.32);                                          // IR searchlight
    Tt.cyl(0.14, 0.15, 0.12, p.dark, -0.05, 0.36, 0.2); Tt.barrel(0.025, 0.45, p.steel, 0.0, 0.44, 0.2);              // cupola + AA MG
    Tt.cyl(0.05, 0.05, 0.9, p.dark, -0.55, 0.22, 0.0, 0, 0, Math.PI / 2, 6);                                           // snorkel tube on the back
  } else if (type === 'bradley') {
    tracks(2.9, 0.32, 0.6); roadWheels(6, 0.18, -1.1, 1.1, 0.26, 0.7);
    H.box(2.7, 0.62, 1.16, p.hull, -0.05, 0.74, 0); H.box(0.6, 0.38, 1.16, p.hull, 1.3, 0.7, 0, 0, 0, -0.75);
    H.box(2.7, 0.3, 0.06, p.light, 0, 0.5, 0.82); H.box(2.7, 0.3, 0.06, p.light, 0, 0.5, -0.82);                   // skirts
    H.box(0.08, 0.5, 0.9, p.dark, -1.42, 0.7, 0);                                                                     // rear ramp
    tX = 0.15; tY = 1.12;
    Tt.box(0.95, 0.3, 0.86, p.hull, 0, 0, 0.05); Tt.box(0.3, 0.26, 0.86, p.hull, 0.58, -0.02, 0.05, 0, 0, -0.5);
    Tt.barrel(0.05, 1.25, p.steel, 0.6, 0.02, 0.05);                                                                   // 25 mm Bushmaster
    Tt.box(0.62, 0.24, 0.26, p.dark, 0.0, 0.08, -0.56);                                                               // TOW box on the left
    Tt.box(0.16, 0.16, 0.16, p.dark, 0.1, 0.22, 0.3);
  } else if (type === 'itv' || type === 'm113' || type === 'm106' || type === 'm577') {
    tracks(2.8, 0.3, 0.6); roadWheels(5, 0.18, -1.0, 1.0, 0.24, 0.7);
    H.box(2.5, 0.72, 1.14, p.hull, -0.08, 0.78, 0); H.box(0.62, 0.6, 1.14, p.hull, 1.22, 0.7, 0, 0, 0, -0.55);
    H.box(0.06, 0.6, 0.8, p.dark, -1.34, 0.78, 0);                                                                    // ramp
    if (type === 'itv') {
      tX = 0.2; tY = 1.2;
      Tt.cyl(0.32, 0.34, 0.18, p.dark, 0, 0, 0); Tt.box(0.18, 0.5, 0.18, p.dark, 0, 0.32, 0);                       // mast
      Tt.box(0.7, 0.3, 0.86, p.hull, 0.08, 0.62, 0); Tt.box(0.9, 0.17, 0.17, p.steel, 0.2, 0.72, 0.32); Tt.box(0.9, 0.17, 0.17, p.steel, 0.2, 0.72, -0.32);   // hammerhead + tubes
    } else if (type === 'm113') {
      tX = 0.1; tY = 1.2;
      Tt.cyl(0.2, 0.22, 0.14, p.dark, 0, 0, 0); Tt.box(0.12, 0.2, 0.3, p.dark, 0.18, 0.12, 0); Tt.barrel(0.035, 0.6, p.steel, 0.2, 0.14, 0);   // .50 cal
    } else if (type === 'm106') {
      H.box(0.9, 0.06, 0.9, p.dark, -0.5, 1.16, 0);                                                                   // open roof hatch
      tX = -0.5; tY = 1.05;
      Tt.cyl(0.09, 0.1, 1.1, p.steel, 0.15, 0.45, 0, 0, 0, -0.5, 8);                                                  // 107 mm mortar tube, tilted up
      Tt.cyl(0.12, 0.12, 0.08, p.dark, 0, 0, 0);
    } else {
      H.box(1.5, 0.5, 1.14, p.hull, -0.5, 1.38, 0); H.box(0.04, 0.9, 0.04, p.steel, -1.1, 2.05, 0.4); H.box(0.04, 0.9, 0.04, p.steel, -1.05, 2.05, -0.42);   // raised office + antennas
      H.box(0.6, 0.3, 0.6, p.dark, -1.55, 0.95, 0);                                                                    // tent bundle
    }
  } else if (type === 'bmp') {
    tracks(2.8, 0.26, 0.58); roadWheels(6, 0.19, -1.1, 1.1, 0.24, 0.68);
    H.box(2.4, 0.42, 1.12, p.hull, -0.25, 0.56, 0);
    H.box(1.0, 0.16, 1.12, p.hull, 1.2, 0.54, 0, 0, 0, -0.42);                                                       // long ribbed nose
    for (let i = 0; i < 4; i++) H.box(0.04, 0.02, 1.05, p.dark, 0.85 + i * 0.22, 0.62 - i * 0.09, 0, 0, 0, -0.42);
    for (let i = 0; i < 4; i++) H.cyl(0.08, 0.08, 0.05, p.dark, -0.9 + i * 0.35, 0.8, 0.3);                           // roof hatches
    tX = 0.15; tY = 0.82;
    Tt.cyl(0.32, 0.4, 0.24, p.hull, 0, 0, 0, 0, 0, 0, 10); Tt.barrel(0.06, 1.05, p.steel, 0.3, 0.04, 0);            // 73 mm gun
    Tt.box(0.42, 0.06, 0.06, p.steel, 0.4, 0.22, 0); Tt.cyl(0.05, 0.05, 0.3, p.dark, 0.55, 0.28, 0, 0, 0, Math.PI / 2, 6);   // missile rail + missile
  } else if (type === 'brdm' || type === 'brdmat') {
    H.box(2.2, 0.46, 1.0, p.hull, -0.1, 0.66, 0); H.box(0.6, 0.3, 1.0, p.hull, 1.2, 0.58, 0, 0, 0, -0.5);         // boat hull
    for (const x of [0.75, -0.75]) { H.wheel(0.3, p.wheel, x, 0.3, 0.52, 0.22); H.wheel(0.3, p.wheel, x, 0.3, -0.52, 0.22); }
    H.box(0.3, 0.24, 0.16, p.dark, -1.15, 0.75, 0);                                                                   // water-jet hood
    if (type === 'brdm') { tX = 0.1; tY = 0.96; Tt.cyl(0.22, 0.28, 0.32, p.hull, 0, 0, 0, 0, 0, 0, 8); Tt.barrel(0.04, 0.75, p.steel, 0.2, 0.05, 0); }
    else { tX = -0.1; tY = 0.98; for (let k = -2; k <= 2; k++) { Tt.box(0.8, 0.04, 0.06, p.steel, 0, 0.0, k * 0.17); Tt.cyl(0.06, 0.06, 0.6, p.dark, 0.05, 0.08, k * 0.17, 0, 0, Math.PI / 2, 6); } }
  } else if (type === 'm35' || type === 'ural') {     // 6x6 supply trucks (stand-ins until the new vehicle set is approved)
    const us = type === 'm35', canvas = us ? 0x6b6a4c : 0x55603a;
    for (const x of [1.05, -0.35, -0.95]) { H.wheel(0.27, p.wheel, x, 0.27, 0.62, 0.22); H.wheel(0.27, p.wheel, x, 0.27, -0.62, 0.22); }
    H.box(2.9, 0.16, 0.9, p.dark, -0.05, 0.5, 0);                                                                     // chassis
    H.box(0.75, 0.42, 1.1, p.hull, 1.12, 0.76, 0); H.box(0.62, 0.36, 1.12, p.hull, us ? 0.55 : 0.6, 1.08, 0);       // bonnet + cab
    H.box(0.05, 0.22, 0.9, 0x2a3036, us ? 0.88 : 0.93, 1.12, 0);                                                     // windscreen
    H.box(1.75, 0.12, 1.3, p.hull, -0.62, 0.66, 0); H.box(1.75, 0.62, 1.28, canvas, -0.62, 1.03, 0);                // bed + canvas tilt
    for (const x of [-1.3, -0.62, 0.06]) H.box(0.05, 0.66, 1.3, p.dark, x, 1.05, 0);                                  // tilt hoops
  } else if (type === 'gun') {
    tracks(2.9, 0.26, 0.6); roadWheels(7, 0.15, -1.2, 1.2, 0.2, 0.7);
    H.box(2.7, 0.42, 1.18, p.hull, 0, 0.56, 0); H.box(0.5, 0.3, 1.18, p.hull, 1.42, 0.52, 0, 0, 0, -0.6);
    tX = -0.45; tY = 0.98;
    Tt.box(1.25, 0.44, 1.05, p.hull, 0, 0, 0); Tt.box(0.3, 0.4, 1.05, p.hull, 0.72, -0.02, 0, 0, 0, -0.35);
    Tt.barrel(0.08, 1.9, p.steel, 0.75, 0.0, 0); Tt.box(0.22, 0.16, 0.22, p.dark, 2.65, 0.0, 0);                      // 122 mm + muzzle brake
  }
  const hull = H.mesh().geometry, turret = Tt.geos.length ? Tt.mesh().geometry : null;
  return { hull, turret, tX, tY };
}
// dug-in earth berm, shared geometry
const bermGeo = (() => { const g = new THREE.TorusGeometry(1.75, 0.42, 5, 18); g.rotateX(Math.PI / 2); g.scale(1.25, 0.55, 0.95); return g; })();
const bermMat = patch(new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: 1 }));

/* ---- badges: short name, side colour, health pips and status marks ---- */
function drawBadge(cv, u) {                  // NATO map symbol (Neon, neon/nato.js) + short name; the SVG loads async
  const ms = u.alive ? R.morState(u) : 'steady';
  const svg = NEON_NATO.natoSymbol(u.type, u.side, { health: u.hp, healthMax: u.ty.n, morale: ms, ammo: u.ty.truck ? Math.ceil(u.loads / 2) : u.ammo, ammoMax: u.ty.truck ? 6 : Math.max(1, u.ty.ammo), width: 146, height: 112, icon: NEON_NATO_AIR.airIcon(u.type) });
  const img = new Image(), token = (cv._tok = (cv._tok || 0) + 1);
  img.onload = () => {
    if (token !== cv._tok) return;
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    x.globalAlpha = u.alive ? 1 : 0.45; x.drawImage(img, 0, 0, 146, 112);
    x.fillStyle = 'rgba(15,20,24,0.88)'; x.beginPath(); x.roundRect(146, 22, 106, 68, 12); x.fill();
    x.fillStyle = !u.alive ? '#999' : u.side === 'US' ? '#bfe0ff' : '#ffc0b0'; x.font = '800 30px -apple-system, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(u.ty.short, 199, 46);
    const st = (u.dug ? 'DUG' : '') + (ms === 'broken' ? ' ⚑' : '');
    if (st) { x.font = '800 20px -apple-system, system-ui, sans-serif'; x.fillStyle = ms === 'broken' ? '#ff9b90' : '#d8e6c8'; x.fillText(st.trim(), 199, 74); }
    x.globalAlpha = 1;
    const v = vis.get(u.id); if (v) v.tex.needsUpdate = true;
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const SQUAD_CACHE = new Map();
/* a squad of Neon's soldiers (neon/infantry_hi.js) in a loose line in front of the carriers */
function squadGeo(side, pose) {
  const P = pose === 'dug' ? [['rifle', 'prone'], ['mg', 'prone'], ['rifle', 'prone'], ['at', 'kneel'], ['leader', 'kneel'], ['rifle', 'prone'], ['mg', 'prone'], ['rifle', 'prone']]
    : [['rifle', 'kneel'], ['mg', 'prone'], ['rifle', 'stand'], ['at', 'kneel'], ['leader', 'stand'], ['rifle', 'run'], ['mg', 'kneel'], ['rifle', 'kneel']];
  const gs = P.map(([role, ps], i) => { const g = NEON_INF_HI.buildSoldierGeo(THREE, side, role, ps, i * 7 + 3), n = g.index ? g.toNonIndexed() : g; n.rotateY((hash2(i, 5) - 0.5) * 0.7); n.translate(3.3 + (hash2(i, 9) - 0.5) * 1.5 - (role === 'leader' ? 0.9 : 0), 0, (i - 3.5) * 0.92 + (hash2(i, 3) - 0.5) * 0.4); return n; });
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const F = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of gs) { F.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
  out.setAttribute('aCamo', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count), 1)); return out;
}
const vis = new Map();                       // unit id -> what is drawn
const V = (u) => vis.get(u.id);
/* PLATOONS: every unit is 1-4 vehicles. v.mem = the running ones, each with its own place, so losses burn where they stopped.
   Standing: a loose wedge. Driving: one behind the other along the path, so they stay on roads and bridges. */
const MEM_S = 0.62, MEM_GAP = 2.9;
const YARD = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[1.5, 0], [-1.4, -1], [-1.4, 1]], 4: [[1.5, -1], [1.5, 1], [-1.5, -1], [-1.5, 1]] };      // closed up, for a yard between houses
const FORM = { 1: [[0, 0]], 2: [[1.0, -2.1], [-1.0, 2.1]], 3: [[2.0, 0], [-1.3, -2.9], [-1.3, 2.9]], 4: [[2.3, -1.4], [0.9, 1.6], [-1.3, -3.5], [-2.4, 3.6]] };
/* one vehicle of a platoon: number i of its hull and turret, not yet placed */
function makeMem(u, i) {
  const m = buildModel(u.ty.foot ? 'team' : u.ty.body, u.side, i), g = new THREE.Group(), k = u.ty.foot ? 0.95 : 1.3 * (u.ty.n === 1 ? 0.8 : u.ty.air ? 0.8 : MEM_S); g.rotation.order = 'YXZ'; g.scale.setScalar(k);
  g.add(m.hull); for (const o of [m.turret, m.rotor, m.tail]) if (o) g.add(o);
  return { i, g, hull: m.hull, turret: m.turret, rotor: m.rotor, tail: m.tail, ox: 0, oz: 0, yaw: 0, kick: 0, jx: (Math.random() - 0.5) * 0.7, jz: (Math.random() - 0.5) * 0.7 };
}
function makeVis(u) {
  const su = u.side === 'SU';
  const group = new THREE.Group(), body = new THREE.Group(), mem = [];
  group.add(body);
  for (let i = 0; i < u.hp; i++) { const m = makeMem(u, i); body.add(m.g); mem.push(m); }
  const berm = new THREE.Mesh(new THREE.BufferGeometry(), bermMat); berm.receiveShadow = true; berm.visible = false; berm.matrixAutoUpdate = false; scene.add(berm);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.renderOrder = 20; group.add(sp);
  scene.add(group);
  const c = spotOf(u.r, u.c);
  const v = { u, group, body, mem, hasTurret: !!(mem[0] && mem[0].turret), berm, sp, cv, tex, key: '', x: c.x, z: c.z, yaw: u.face, fYaw: u.face, tYaw: 0, tYawGoal: 0, path: null, wreck: false, shake: 0, air: !!u.ty.air, fly: standY(c.x, c.z) + 4.4, tilt: 0, bank: 0 };
  vis.set(u.id, v); return v;
}
/* where vehicle i of n stands when the platoon has stopped, as an offset from the middle of the hex */
function slotAt(v, i, n) {
  const t = terrAt(v.u.r, v.u.c);
  if (t && t.dir !== undefined) { const rows = Math.ceil(n / 2), sg = Math.cos(v.fYaw - t.dir) < 0 ? -1 : 1, q = ((rows - 1) / 2 - (i >> 1)) * 2.4 * sg, e = n > 1 ? (i % 2 - 0.5) * 1.05 : 0; return [Math.cos(t.dir) * q - Math.sin(t.dir) * e, Math.sin(t.dir) * q + Math.cos(t.dir) * e]; }      // on the autobahn bridge: two abreast
  if (t && (t.kind === 'bridge' || t.kind === 'river')) return [0, ((n - 1) / 2 - i) * 2.3 * (Math.sin(v.fYaw) < 0 ? -1 : 1)];      // on the bridge: nose to tail
  const m = v.mem[i], f = t && t.yard ? YARD[n][i] : FORM[n][i], c = Math.cos(v.fYaw), s = Math.sin(v.fYaw);
  if (t && t.yard) return [f[0] * c - f[1] * s, f[0] * s + f[1] * c];
  let x = f[0] * c - f[1] * s + m.jx, z = f[0] * s + f[1] * c + m.jz;
  for (let k = 0; k < 4 && (nearLot(v.x + x, v.z + z, 0.35) || riverDist(v.x + x, v.z + z) < 2.6); k++) { x *= 0.7; z *= 0.7; }              // not inside a house, not in the river
  return [x, z];
}
function pathAt(P, d) {                       // point and direction d units along the drive (negative = still behind the start)
  const pts = P.pts; let k = 0;
  if (d <= 0) { const a = pts[0], b = pts[1] || a, L = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [a.x + (b.x - a.x) / L * d, a.z + (b.z - a.z) / L * d, Math.atan2(b.z - a.z, b.x - a.x)]; }
  for (; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6; if (d <= L) return [a.x + (b.x - a.x) * d / L, a.z + (b.z - a.z) * d / L, Math.atan2(b.z - a.z, b.x - a.x)]; d -= L; }
  const a = pts[Math.max(0, pts.length - 2)], b = pts[pts.length - 1]; return [b.x, b.z, Math.atan2(b.z - a.z, b.x - a.x)];
}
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
const memY = (v, m) => v.air ? v.fly : standY(v.x + m.ox, v.z + m.oz);
function placeVis(v) {
  if (v.air) { placeAir(v); return; }
  const y = standY(v.x, v.z), t = terrAt(v.u.r, v.u.c), swim = t && t.kind === 'river' && !v.path, dug = v.u.dug && !v.path && v.u.alive, P = v.path, n = v.mem.length;
  const gy = swim ? waterY(v.x, v.z) - 0.25 : y;
  v.group.position.set(v.x, gy, v.z);
  for (let i = 0; i < n; i++) {
    const m = v.mem[i]; let ox, oz, yaw = v.yaw;
    if (P) {
      const [px, pz, py] = pathAt(P, P.gone - i * MEM_GAP), a = smooth(0, 7, P.gone), b = smooth(0, 8, P.total - P.gone), e = P.last ? 1 - b : 0;     // peel off into column, close up into formation at the end
      const s1 = [px - v.x, pz - v.z], s0 = P.from[i] || s1, se = P.last ? slotAt(v, i, n) : s1;
      ox = s0[0] + P.pts[0].x - v.x; oz = s0[1] + P.pts[0].z - v.z;
      ox += (s1[0] - ox) * a; oz += (s1[1] - oz) * a; ox += (se[0] - ox) * e; oz += (se[1] - oz) * e;
      yaw = turnTo(m.yaw, turnTo(py, v.fYaw, e * 0.4), 0.25);
    } else { [ox, oz] = v.halt ? [m.ox, m.oz] : slotAt(v, i, n); if (t && t.dir !== undefined && !v.halt) yaw = Math.cos(v.yaw - t.dir) < 0 ? t.dir + Math.PI : t.dir; }
    m.ox = ox; m.oz = oz; m.yaw = yaw;
    const wx = v.x + ox, wz = v.z + oz, c = Math.cos(yaw) * 0.9, s = Math.sin(yaw) * 0.9;
    const h = swim ? gy : standY(wx, wz), pit = swim ? 0 : Math.atan2(standY(wx + c, wz + s) - standY(wx - c, wz - s), 1.8), rol = swim ? 0 : Math.atan2(standY(wx + s, wz - c) - standY(wx - s, wz + c), 1.8);
    m.g.position.set(ox - Math.cos(yaw) * m.kick * 0.35, h - gy - (dug ? 0.16 : 0), oz - Math.sin(yaw) * m.kick * 0.35);
    m.g.rotation.set(rol, -yaw, pit + m.kick * 0.07, 'YXZ');
  }
  v.berm.visible = dug && v.group.visible;
  if (dug) digBerms(v);
  if (v.u.ty.inf) {                                  // Neon's infantry (neon/infantry.js): out in front when the unit stands, mounted while it drives
    const pose = dug ? 'dug' : 'fire', key = v.u.side + pose;
    if (!SQUAD_CACHE.has(key)) SQUAD_CACHE.set(key, squadGeo(v.u.side, pose));
    if (!v.squad) { v.squad = new THREE.Mesh(SQUAD_CACHE.get(key), UMV); v.squad.castShadow = true; v.squad.scale.setScalar(0.95); v.body.add(v.squad); }
    v.squad.geometry = SQUAD_CACHE.get(key); v.squad.rotation.y = -v.yaw;
    v.squad.visible = v.u.alive && !v.path && !swim && !(t && t.kind === 'bridge');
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
  const i = v.mem.indexOf(m); if (i < 0) return; v.mem.splice(i, 1);
  if (v.u.ty.foot) { v.halt = true; v.body.remove(m.g); return; }      // men on foot: nothing burns
  if (v.air) {                                    // a helicopter spins down and burns where it hits the ground
    scene.attach(m.g); m.g.visible = true; m.rotor.userData.disc.visible = false;
    if (quiet) { m.g.position.y = standY(m.g.position.x, m.g.position.z) + 0.1; burnOut(v, m, true); }
    else crashes.push({ v, m, vy: 1.2, vx: Math.cos(v.yaw) * 2.2, vz: Math.sin(v.yaw) * 2.2, spin: Math.random() < 0.5 ? 5 : -5 });
    return;
  }
  v.halt = true;                                  // the others hold their places until the platoon next drives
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
/* where vehicles burned out, for the save (tools/save_page.js) */
const fallen = [];
function charMem(m) {
  m.hull.geometry = m.hull.userData.lod ? m.hull.userData.lod.hull : m.hull.geometry; if (m.turret && m.hull.userData.lod) m.turret.geometry = m.hull.userData.lod.turret;
  if (m.rotor) { m.rotor.material = UMW; m.tail.material = UMW; m.rotor.rotation.set(0.12, m.rotor.rotation.y, 0.1); m.rotor.userData.disc.visible = false; }
  m.hull.material = UMW; if (m.turret) { m.turret.material = UMW; m.turret.rotation.z = 0.12; m.turret.rotation.y += 0.5; m.turret.position.y -= 0.05; }
}
function burnOut(v, m, quiet) {
  charMem(m); m.g.rotation.z += 0.05; m.g.rotation.x += 0.04; fallen.push({ id: v.u.id, i: m.i, p: m.g.position.toArray(), q: m.g.rotation.toArray().slice(0, 3) });
  if (!quiet) tossTurret(v, m);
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
  const u = v.u, k = [u.hp, u.dug, u.alive && R.morState(u), u.ammo <= 1, u.loads, u.alive].join();
  if (k !== v.key) { v.key = k; drawBadge(v.cv, u); v.tex.needsUpdate = true; placeVis(v); }
}

/* ---- fog of war: you see only what your units see. Wrecks you saw stay on the map. ---- */
let seenUS = new Set();
const everSeen = new Set();
function refreshFog() {
  R.remember('US');
  seenUS = S.phase === 'place' ? new Set() : R.spotted('US');
  for (const v of vis.values()) {
    const u = v.u;
    if (u.offboard) { v.group.visible = v.berm.visible = false; continue; }
    const show = u.side === 'US' || seenUS.has(u) || (!u.alive && everSeen.has(u.id)) || !!v.forceShow;
    if (show && u.alive) everSeen.add(u.id);
    v.group.visible = show; v.berm.visible = show && u.dug && u.alive && !v.path;
    if (!u.alive && !v.wreck && show) makeWreck(v);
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
  v.wreck = true; v.berm.visible = false; v.sp.visible = false; if (v.squad) v.squad.visible = false;
  while (v.mem.length) loseVehicle(v, v.mem[0], quiet);
}
const smokeVis = new Map();                  // hex key -> emitter
function refreshSmokeVis() {
  for (const [k, e] of smokeVis) if (!G.smoke.has(k)) { e.dead = true; smokeVis.delete(k); }
  for (const k of G.smoke.keys()) if (!smokeVis.has(k)) {
    const [r, c] = k.split(',').map(Number), p = HX.hexCenter(r, c);
    const e = { kind: 'smoke', x: p.x, z: p.z, acc: Math.random(), dead: false };
    smokeVis.set(k, e); emitters.push(e);
    for (let i = 0; i < 3; i++) puff(p.x + (Math.random() - 0.5) * 7, standY(p.x, p.z) + 1.5, p.z + (Math.random() - 0.5) * 7, { color: 0xe8e8e2, size: 5, life: 7, grow: 1.2, rise: 0.4, op: 0.85, drift: 0.6, must: true });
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
      while (e.acc > 0.7) { e.acc -= 0.7; puff(e.x + (Math.random() - 0.5) * 8, standY(e.x, e.z) + 1.2 + Math.random() * 2, e.z + (Math.random() - 0.5) * 8, { color: 0xe6e6df, size: 5, life: 7, grow: 1.3, rise: 0.3, op: 0.8, drift: 0.7 }); }
    }
  }
  { const k = Math.max(0, Math.min(1, (62 - cam.dist) / 20)); NFX.focus(cam.tx, standY(cam.tx, cam.tz) + 1.2, cam.tz, k); }
  hlMat.opacity += ((S.busy || S.phase === 'enemy' ? Math.max(0, Math.min(1, (cam.dist - 45) / 30)) : 1) - hlMat.opacity) * Math.min(1, dt * 6);      // marked areas fade out in close battle views
  NFX.update(dt);
  const taken = [], top0 = floats.length ? Math.max(104, gObj.getBoundingClientRect().bottom) : 0; if (floats.length && +gBanner.style.opacity > 0) { const b = gBanner.getBoundingClientRect(); taken.push({ x: (b.left + b.right) / 2, w: b.width, top: b.top, y: b.bottom, ban: 1 }); }      // texts never cover each other or the banner
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt * Math.min(2, spd());
    const p = f.p.clone(); p.y += f.t * 2.2; p.project(camera);
    f.w = f.w || f.el.offsetWidth + 8; f.h = f.h || f.el.offsetHeight + 5;
    const x = Math.max(f.w / 2 + 6, Math.min(innerWidth - f.w / 2 - 6, (p.x * 0.5 + 0.5) * innerWidth)), y0 = Math.max(top0 + f.h, Math.min(innerHeight - 84, (-p.y * 0.5 + 0.5) * innerHeight)); let y = y0;
    for (let n = 0; n < 6; n++) { const o = taken.find((q) => Math.abs(q.x - x) < (q.w + f.w) / 2 && y > q.top && y - f.h < q.y); if (!o) break; y = o.y + f.h; }      // the newest text keeps its place, older ones move down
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
    const SUB = h.ring ? 9 : 3;      // a ring is only its outer edge, so it needs more points to lie on the ground without gaps
    const corner = (k) => [ctr.x + Math.cos(Math.PI / 6 + k * Math.PI / 3) * RAD, ctr.z + Math.sin(Math.PI / 6 + k * Math.PI / 3) * RAD];
    for (let k = 0; k < 6; k++) {
      const a = corner(k), b = corner((k + 1) % 6), o = [ctr.x, ctr.z], b0 = pos.length / 3;
      for (let i = 0; i <= SUB; i++) for (let j = 0; j <= SUB - i; j++) {
        const u1 = i / SUB, v1 = j / SUB, w1 = 1 - u1 - v1;
        const x = o[0] * w1 + a[0] * u1 + b[0] * v1, z = o[1] * w1 + a[1] * u1 + b[1] * v1;
        pos.push(x, Math.max(standY(x, z), waterAt(x, z)) + 0.12, z);
        const edge = u1 + v1;
        const al = h.ring ? h.col[3] * Math.pow(edge, 9) : h.flat ? h.col[3] : h.col[3] * (0.55 + 0.45 * edge);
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
  for (const o of G.objectives) for (const h of o.hexes) list.push({ r: h.r, c: h.c, col: OBJCOL[o.owner], ring: true });
  list.push(...eventHexes());
  const u = S.sel;
  if (S.air) for (const e of seenUS) if (R.strikeOdds('US', e)) list.push({ r: e.r, c: e.c, col: S.airAim === e ? [1, 0.25, 0.15, 0.9] : [1, 0.55, 0.1, 0.6] });
  if (S.phase === 'place') { if (u) list.push(...coverView(u), { r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.75] }); setHighlights(list); return; }
  if (G.mission.type === 'breakout' && S.phase === 'player' && !S.target && !(u && (u.ty.air || u.side !== 'US'))) list.push(...wayHexes(u));
  if (u && S.phase === 'player') {
    if (S.mode === 'move' && S.reach) {
      const lof = lineOfFire(u);
      for (const [k] of S.reach.best) { const [r, c] = k.split(',').map(Number); const f = lof.get(k); list.push({ r, c, col: f === 'now' ? [1, 0.36, 0.06, 0.62] : f === 'later' ? [1, 0.86, 0.3, 0.55] : [0.97, 0.97, 0.93, 0.5] }); }
      const t = S.target;
      if (t) for (const e of shotsFrom(u, t).map((x) => x.e)) list.push({ r: e.r, c: e.c, col: [1, 0.2, 0.15, 0.95], ring: true });
      if (t) for (const p of t.path.slice(1)) list.push({ r: p.r, c: p.c, col: p === t.path[t.path.length - 1] ? [0.25, 0.9, 0.35, 0.9] : [0.9, 0.9, 0.9, 0.6] });
    }
    if (S.mode === 'attack' && S.fire === 'smoke' && R.canSmoke(u)) { if (S.smokeAim) for (const h of HX.hexesWithin(S.smokeAim.r, S.smokeAim.c, 1)) list.push({ r: h.r, c: h.c, col: [0.95, 0.95, 0.95, 0.55] }); }
    else if (R.canAttack(u)) for (const e of seenUS) { const o = R.odds(u, e); if (o) list.push({ r: e.r, c: e.c, col: S.aim && S.aim.t === e ? [1, 0.25, 0.15, 0.9] : [1, 0.3, 0.2, 0.55] }); }
    if (u.ty.truck || u.ty.hq) for (const h of HX.hexRing(u.r, u.c, u.ty.truck ? R.SUP_RANGE : R.CMD_RANGE)) if (terrAt(h.r, h.c)) list.push({ r: h.r, c: h.c, col: u.ty.truck ? [1, 0.8, 0.25, 0.75] : [0.55, 0.4, 1, 0.6], flat: true });   // edge of supply / command reach
    list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.7] });
  }
  setHighlights(list);
}

/* ---- HUD ---- */
const hudCss = document.createElement('style');
hudCss.textContent = `
#title, #note, .tag, #hint { display:none !important; }
.plan h3 { margin:14px 0 6px; font-size:16px; } .plan ul { list-style:none; margin:0; padding:0; } .plan li { font-size:14px; line-height:1.4; padding:7px 0; border-top:1px solid rgba(128,128,110,.35); } .plan li b { display:block; font-size:12px; opacity:.75; }
#gModal .mapName { margin:12px 0 6px; font-weight:700; }
#gModal .credit { margin:12px 0 0; font-size:10px; line-height:1.35; opacity:.65; }
#gTurn { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 10px); background:var(--panel); border:1px solid var(--panel-edge); border-radius:12px; padding:7px 12px; font-weight:700; font-size:14px; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); pointer-events:none; }
#gTurn small { display:block; font-weight:500; font-size:11px; color:var(--ink-dim); }
#gObj { position:fixed; right:12px; top:calc(env(safe-area-inset-top,0px) + 10px); display:flex; flex-direction:column; gap:4px; pointer-events:none; align-items:flex-end; }
#gObj div { background:var(--panel); border:1px solid var(--panel-edge); border-radius:10px; padding:4px 9px; font-size:12px; font-weight:600; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
#gObj i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:6px; }
#stats { top:calc(env(safe-area-inset-top,0px) + 58px) !important; left:12px; right:auto !important; text-align:left !important; opacity:.6; }
#gEnd { position:fixed; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 18px; border-radius:24px; border:0; background:var(--accent); color:var(--accent-ink); font:700 15px/1 inherit; font-family:inherit; }
#gEnd:disabled { opacity:.45; }
#gUndo, #gCine, #gSnd, #gFast { position:fixed; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 16px; border-radius:24px; border:1px solid var(--panel-edge); background:var(--panel); color:var(--ink); font:700 14px/1 inherit; font-family:inherit; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
#gCine { left:12px; } #gUndo { left:50%; transform:translateX(-50%); display:none; } #gFast { left:12px; display:none; }
#gFast.on, #gCine.on, #gSnd.on { background:var(--accent); color:var(--accent-ink); }
#gBanner { z-index:3; position:fixed; left:50%; top:36%; transform:translate(-50%,-50%); background:rgba(16,20,22,.8); border:1px solid var(--panel-edge); border-radius:14px; padding:12px 22px; font-weight:800; font-size:20px; pointer-events:none; opacity:0; transition:opacity .4s; text-align:center; max-width:80vw; }
#gTurn, #gObj, #gEnd, #gNext, #gFast, #gUndo, #gCine, #gSnd, #gAir { z-index:2; }
#gBanner small { display:block; font-weight:500; font-size:12px; color:var(--ink-dim); margin-top:3px; }
#gModal { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(8,10,12,.55); padding:16px; z-index:50; }
#gModal .box { width:100%; max-width:430px; max-height:92vh; overflow:auto; background:rgba(20,24,26,.95); border:1px solid var(--panel-edge); border-radius:18px; padding:16px 16px 14px; }
#gModal h2 { margin:0 0 6px; font-size:20px; } #gModal p { margin:6px 0; font-size:14px; color:var(--ink-dim); }
#gModal table { width:100%; font-size:14px; margin:8px 0; border-collapse:collapse; } #gModal td { padding:3px 0; } #gModal td:last-child { text-align:right; font-weight:700; }
#gModal .go { width:100%; min-height:50px; margin-top:10px; border-radius:14px; border:0; background:var(--accent); color:var(--accent-ink); font:800 16px/1 inherit; font-family:inherit; }
#gModal .alt { background:rgba(255,255,255,.1); color:var(--ink); }
#gModal .mis { display:block; width:100%; text-align:left; margin:8px 0 0; padding:10px 12px; border-radius:14px; border:1px solid var(--panel-edge); background:rgba(255,255,255,.05); color:var(--ink); font-family:inherit; }
#gModal .mis b { font-size:15px; } #gModal .mis span { float:right; font-size:11px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:var(--accent); }
#gModal .mis small { display:block; color:var(--ink-dim); font-size:12px; margin-top:4px; line-height:1.35; }
#gModal .mis.on { border-color:var(--accent); background:rgba(233,194,122,.12); }
#gModal .seg { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-top:10px; }
#gModal .seg button { min-height:42px; border-radius:12px; border:1px solid var(--panel-edge); background:rgba(255,255,255,.06); color:var(--ink); font:700 14px/1 inherit; font-family:inherit; }
#gModal .seg button.on { background:var(--accent); color:var(--accent-ink); }
.views { display:none !important; }
.objTag { z-index:1; position:fixed; left:0; top:0; pointer-events:none; font:800 11px/1 -apple-system,system-ui,sans-serif; letter-spacing:.05em; text-transform:uppercase; padding:5px 8px; border-radius:8px; color:#0e1a26; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,.5); }
`;
document.head.appendChild(hudCss);
const neonCss = document.createElement('style'); neonCss.textContent = NEON_HUD_CSS + `
#gNext { position:fixed; left:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:48px; padding:0 16px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; }
#gCine { left:12px !important; right:auto !important; bottom:auto !important; top:calc(env(safe-area-inset-top,0px) + 66px) !important; min-height:34px !important; font-size:12px !important; padding:0 12px !important; }
#gSnd { left:112px !important; right:auto !important; bottom:auto !important; top:calc(env(safe-area-inset-top,0px) + 66px) !important; min-height:34px !important; font-size:12px !important; padding:0 12px !important; }
#gFast { left:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); }
#stats { top:calc(env(safe-area-inset-top,0px) + 158px) !important; }
#gAir { position:fixed; left:12px; top:calc(env(safe-area-inset-top,0px) + 106px); min-height:44px; padding:0 14px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; } #gAir.on { background:#b84a1f; color:#fff; } #gAir:disabled { opacity:.55; }
#gCard { z-index:5; position:fixed; left:12px; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 68px); max-width:480px; margin:auto; background:var(--af-paper); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:6px; padding:0 8px; box-shadow:var(--af-shadow); display:none; font:13px/1.35 -apple-system,system-ui,sans-serif; }
#gCard .hd { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; column-gap:8px; width:100%; min-height:48px; padding:5px 2px; border:0; background:none; color:inherit; font:inherit; text-align:left; }
#gCard .nm { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--af-ink-dim); font-size:12px; } #gCard .nm b { font-size:15px; font-weight:800; color:var(--af-ink); margin-right:6px; }
#gCard .st { display:flex; flex-wrap:wrap; align-items:center; gap:3px 4px; font-weight:600; } #gCard .st > span:not(.ch) { margin-right:5px; } #gCard .st .low { color:var(--af-bad); font-weight:800; }
#gCard .ch { font-size:11px; font-weight:800; line-height:1.3; padding:1px 5px; border-radius:3px; background:var(--af-khaki); color:var(--af-ink); } #gCard .ch.r { background:#f0cbc0; color:#7d2214; } #gCard .ch.y { background:#f3dfad; color:#6e4804; } #gCard .ch.g { background:#cfe6cf; color:#194d22; }
#gCard .i { width:24px; height:24px; border-radius:50%; border:1.5px solid var(--af-ink-dim); color:var(--af-ink-dim); display:grid; place-items:center; font:italic 700 14px/1 Georgia,serif; } #gCard.open .i { background:var(--af-olive); border-color:var(--af-olive); color:#fff; }
#gCard .l3 { padding:5px 2px 6px; border-top:1px solid var(--af-khaki); font-weight:600; } #gCard .l3:empty, #gCard .inf { display:none; } #gCard .warm { color:#a8480f; } #gCard .bad { color:var(--af-bad); }
#gCard.open .inf { display:block; padding:5px 2px 7px; border-top:1px solid var(--af-khaki); color:var(--af-ink-dim); } #gCard .inf div + div { margin-top:3px; } #gCard .inf b { color:var(--af-ink); }
#gCard .cmds { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:6px; padding:0 0 8px; } #gCard .cmds button { min-height:44px; padding:0; border-radius:5px; border:1.5px solid var(--af-edge); background:var(--af-paper-hi); color:var(--af-ink); font:700 14px/1 -apple-system,system-ui,sans-serif; }
#gCard .cmds button.on { background:var(--af-olive); color:var(--af-paper-hi); border-color:var(--af-olive-dk); } #gCard .cmds button.go { background:var(--af-accent); color:#fff; border-color:var(--af-olive-dk); } #gCard .cmds button:disabled { opacity:.38; }
#gPlace { position:fixed; left:10px; right:10px; bottom:calc(env(safe-area-inset-bottom,0px) + 10px); max-width:560px; margin:auto; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; padding:10px 12px; display:none; z-index:5; font:15px/1.35 -apple-system,system-ui,sans-serif; }
#gPlace b { font-size:16px; } #gPlace p { margin:3px 0 9px; min-height:40px; font-size:14px; } #gPlace .row { display:grid; grid-template-columns:1fr 1fr 1.5fr; gap:7px; }
#gPlace button { min-height:48px; border-radius:3px; border:2px solid var(--af-olive-dk); background:#e6dcc0; color:var(--af-ink); font:800 14px/1.1 -apple-system,system-ui,sans-serif; } #gPlace button.st { background:#b84a1f; color:#fff; font-size:16px; }`; document.head.appendChild(neonCss);   // Neon's 1985 field-map look (neon/hud.css)
const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
const gTurn = mk('div', 'gTurn'), gObj = mk('div', 'gObj'), gCard = mk('div', 'gCard'), gEnd = mk('button', 'gEnd', 'End turn'), gBanner = mk('div', 'gBanner'),
  gFast = mk('button', 'gFast', 'Fast ▸▸'), gUndo = mk('button', 'gUndo', '↶ Undo'), gNext = mk('button', 'gNext', 'Next ▸'), gCine = mk('button', 'gCine', 'Battle cam'), gSnd = mk('button', 'gSnd', 'Sound'), gAir = mk('button', 'gAir'), gPlace = mk('div', 'gPlace');
tags.length = 0;
gCard.innerHTML = `<button class="hd" aria-expanded="false"><span><span class="nm"></span><span class="st"></span></span><span class="i" aria-label="Details">i</span></button><div class="inf"></div><div class="l3"></div>
<div class="cmds"><button data-c="move">Move</button><button data-c="attack">Attack</button><button data-c="smoke">Smoke</button><button data-c="dig">Dig in</button><button data-c="rest">Rest</button></div>`;
const cHd = gCard.querySelector('.hd'), cNm = gCard.querySelector('.nm'), cSt = gCard.querySelector('.st'), cInf = gCard.querySelector('.inf'), cL3 = gCard.querySelector('.l3'), cCmds = gCard.querySelector('.cmds'), cBtn = {};
gCard.querySelectorAll('.cmds button').forEach((b) => { cBtn[b.dataset.c] = b; b.addEventListener('click', (e) => { e.stopPropagation(); command(b.dataset.c); }); });
cHd.addEventListener('click', () => { S.info = !S.info; hud(); });
let fast = false;
gFast.addEventListener('click', () => { fast = !fast; gFast.classList.toggle('on', fast); });
gCine.classList.toggle('on', cinema); gSnd.classList.toggle('on', SND.on);
gSnd.addEventListener('click', () => gSnd.classList.toggle('on', SND.toggle()));
gCine.addEventListener('click', () => { cinema = !cinema; gCine.classList.toggle('on', cinema); try { localStorage.setItem('af-cine', cinema ? '1' : '0'); } catch (e) {} });
gUndo.addEventListener('click', () => doUndo());
/* Next unit (the owner, 21 Dec): jump to the next of your units that can still act */
gNext.addEventListener('click', () => {
  if (S.phase !== 'player' || S.busy) return;
  const ready = R.alive('US').filter((u) => !u.done);
  if (!ready.length) { banner('All units done'); return; }
  const i = S.sel ? ready.indexOf(S.sel) : -1, u = ready[(i + 1) % ready.length];
  const v = V(u); flyTo({ tx: v.x, tz: v.z + 8, dist: Math.min(cam.dist, 90) }, 0.6); select(u);
});
/* pace of the Soviet turn: with 40 platoons on the map only the big moments get the battle camera (the first three fights, then
   up to three more that could really hurt); drives and small fights play quicker on the map */
let cineLeft = 0, extraLeft = 0, quick = false;
const spd = () => SPEED * (fast ? 3 : 1) * (S.phase === 'enemy' && (quick || !FXS.cine) ? 1.7 : 1);
function clock() { const m = 6 * 60 + (G.turn - 1) * 3, hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0'); return `${hh}:${mm}`; }
function hud() {
  const playing = S.phase === 'player' || S.phase === 'enemy' || S.phase === 'over';
  for (const el of [gTurn, gObj, gEnd]) el.style.display = playing ? '' : 'none';
  gCine.style.display = gSnd.style.display = S.phase === 'player' && !S.sel && !S.undo ? 'block' : 'none';
  hudPlace();
  if (!G) { gCard.style.display = gAir.style.display = 'none'; gUndo.style.display = 'none'; return; }
  gTurn.innerHTML = `Turn ${Math.min(G.turn, G.maxTurn)}/${G.maxTurn}<small>${clock()}${S.phase === 'enemy' ? ' · Soviet turn' : ''}</small>`;
  if (G.mission.type === 'destroy') {
    const s = R.score(), tot = G.units.filter((u) => u.side === 'SU').length;
    gObj.innerHTML = `<div>Destroyed ${s.kills}/${tot}</div><div>Escaped ${G.escaped}</div>`;
  } else if (G.mission.type === 'breakout') {
    const us = G.units.filter((u) => u.side === 'US' && !u.ty.air && !u.late);
    gObj.innerHTML = `<div>Out ${us.filter((u) => u.escaped).length} · need ${outNeed()}</div><div>Lost ${us.filter((u) => !u.alive).length}</div>`;
  } else gObj.innerHTML = G.objectives.map((o) => `<div><i style="background:${o.owner === 'US' ? '#5fa6ff' : '#ff5a4d'}"></i>${o.name} · ${o.pts}</div>`).join('');
  gObj.innerHTML += taskHud();
  gEnd.disabled = S.phase !== 'player' || S.busy;
  gUndo.style.display = S.undo && S.phase === 'player' && !S.busy ? 'block' : 'none';
  const nReady = G ? R.alive('US').filter((x) => !x.done).length : 0;
  gNext.style.display = S.phase === 'player' ? 'block' : 'none'; gNext.textContent = nReady ? `Next ▸ ${nReady}` : 'All done';
  const u = S.sel, planes = G.strikes.US.length, flew = G.struck.US === G.turn;
  gAir.style.display = S.phase === 'player' && planes ? 'block' : 'none'; gAir.classList.toggle('on', !!S.air); gAir.disabled = S.busy || flew; gAir.textContent = flew ? 'A-10 next turn' : S.air ? 'Cancel A-10' : `A-10${planes > 1 ? ' ×' + planes : ''}`;
  if (S.air && S.phase === 'player') { hudStrike(); return; }
  if (!u || S.phase !== 'player') { gCard.style.display = 'none'; return; }
  const cls = R.CLASSES[u.ty.cls], mine = u.side === 'US', ms = R.morState(u), foes = [...seenUS], lost = u.ty.n - u.hp;
  const noun = u.ty.cls === 'tank' ? 'Tanks' : u.ty.truck ? 'Trucks' : u.ty.air ? 'Helos' : u.ty.foot ? 'Teams' : 'Vehicles', num = (t, low) => `<span${low ? ' class="low"' : ''}>${t}</span>`;
  // only what is out of the ordinary gets a chip; its meaning is one tap away in the details
  const chips = [], chip = (c, t, why) => chips.push({ c, t, why });
  if (ms === 'shaken') chip('y', 'Shaken', 'less accurate, half move'); else if (ms === 'broken') chip('r', 'Broken', 'falls back, cannot attack');
  if (u.ty.ammo && !R.supplyFor(u)) chip('r', 'No supply', `no truck within ${R.SUP_RANGE} hexes`);
  if (!u.ty.hq && !R.inCommand(u)) chip('r', 'No HQ', `none within ${R.CMD_RANGE} hexes, so no accuracy or morale bonus`);
  if (u.dug) chip('g', 'Dug in', 'harder to see and hit until it moves');
  if (u.ty.inf && !u.dug && !R.dismounted(u)) chip('y', 'Mounted', 'dismounts next turn');
  if (mine && u.done) chip('', 'Done');
  cNm.innerHTML = `<b>${u.ty.label}</b>${u.call || cls.name}`;
  cSt.innerHTML = (u.ty.n > 1 ? num(`${noun} ${u.hp}/${u.ty.n}`, lost * 2 >= u.ty.n) : '') + (u.ty.truck ? num(`Loads ${u.loads}`, !u.loads) : u.ty.ammo ? num(`Ammo ${u.ammo}/${u.ty.ammo}`, u.ammo < 2) : '') + (u.ty.smoke ? num(`Smoke ${u.smokeLeft}`) : '') + chips.map((x) => `<span class="ch ${x.c}">${x.t}</span>`).join('');
  const watch = !mine || u.ty.truck || u.ty.indirect || u.ty.hq ? '' : R.onWatch(u) ? 'On overwatch: fires at enemies that drive into view.' : u.fired ? 'Fired this turn: no overwatch.' : '';
  setCard([[u.vet !== undefined ? CAMPAIGN.RANK[u.vet] : '', u.unit].filter(Boolean).join(' · '), `<b>Strong:</b> ${u.ty.good || cls.good}`, mine ? `<b>Weak:</b> ${u.ty.weak || cls.weak}` : '', ...chips.filter((x) => x.why).map((x) => `<b>${x.t}:</b> ${x.why}.`), watch, S.aim ? `<b>Odds:</b> ${S.aim.o.why.join(', ')}.` : '']);
  const can = { move: !u.done && !u.moved, attack: R.canAttack(u) && foes.some((e) => R.odds(u, e)), smoke: R.canSmoke(u), dig: R.canDig(u), rest: R.canRest(u) };
  const has = { move: true, attack: !u.ty.truck, smoke: !!u.ty.smoke, dig: true, rest: true }, lit = S.mode === 'attack' && S.fire === 'smoke' ? 'smoke' : S.mode;
  cCmds.style.display = mine && Object.values(can).some(Boolean) ? '' : 'none';
  for (const [c, b] of Object.entries(cBtn)) { b.style.display = has[c] ? '' : 'none'; b.disabled = !can[c]; b.classList.toggle('on', lit === c && can[c]); b.classList.remove('go'); }
  const confirm = (c, t) => { cBtn[c].textContent = t; cBtn[c].classList.add('go'); };
  cBtn.move.textContent = 'Move'; cBtn.attack.textContent = 'Attack'; cBtn.smoke.textContent = 'Smoke';
  let l3 = '';
  if (!mine) l3 = `Weak: ${u.ty.weak || cls.weak}`;
  else if (lit === 'smoke' && can.smoke) { l3 = S.smokeAim ? 'Blocks sight until the end of next turn.' : 'Pick a hex.'; if (S.smokeAim) confirm('smoke', 'Fire'); }
  else if (S.aim) {
    const o = S.aim.o, t = S.aim.t, bk = R.wouldReturn(u, t);
    l3 = `<b>${t.ty.short}</b> · ${o.n > 1 ? `${o.n} shots at ` : ''}${Math.round(o.p * 100)}%${o.side !== 'front' ? ` · <span class="warm">${o.side} armor</span>` : ''} · ${o.hi ? `kills ${span(o.lo, o.hi)} of ${t.hp}` : o.ev < 0.25 ? 'armor too thick' : 'kill unlikely'}<br>${bk ? `<span class="bad">Return fire: ${bk.hi ? `you lose ${span(bk.lo, bk.hi)}` : 'low risk'}</span>` : 'No return fire'}`;
    confirm('attack', 'Fire');
  } else if (S.target) {
    const sh = shotsFrom(u, S.target), best = sh.filter((x) => x.o).sort((a, b) => b.o.ev - a.o.ev);
    l3 = GROUND(R.T(S.target.r, S.target.c)) + (best.length ? `Shots: ${best.slice(0, 3).map((x) => `${x.e.ty.short} ${Math.round(x.o.p * 100)}%${x.o.side !== 'front' ? ` (${x.o.side})` : ''}`).join(', ')}` : sh.length ? `${sh.length} in sight, ${u.ty.still ? 'can fire next turn' : 'no shot this turn'}` : 'No enemy in sight from there');
    confirm('move', 'Go');
  }
  if (mine && !l3) l3 = wayText(u);
  cL3.innerHTML = l3;
}
const span = (lo, hi) => (lo === hi ? `${lo}` : `${lo} to ${hi}`);
function setCard(info) { gCard.style.display = 'block'; gCard.classList.toggle('open', !!S.info); cHd.setAttribute('aria-expanded', !!S.info); cInf.innerHTML = info.filter(Boolean).map((x) => `<div>${x}</div>`).join(''); }
function banner(t, sub, ms = 1400) {
  gBanner.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); gBanner.style.opacity = 1;
  clearTimeout(banner.to); banner.to = setTimeout(() => (gBanner.style.opacity = 0), ms / Math.min(2, spd()));
}

/* ---- objective labels on the map ---- */
let objTags = [];
function makeObjTags() {
  objTags = G.objectives.map(objTagOf);
  for (const f of MAPJ.fords) {      // fords matter as much as bridges, so they get a sign too
    const el = document.createElement('div'); el.className = 'objTag'; el.textContent = 'Ford'; el.style.background = '#d8e6ea'; el.style.color = '#1d1a12'; document.body.appendChild(el);
    objTags.push({ o: { owner: null }, el, p: new THREE.Vector3(f.x, waterY(f.x, f.z) + 1, f.z), key: null });
  }
}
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
  const top = gObj.getBoundingClientRect().bottom + 22, low = (gCard.style.display !== 'none' ? gCard.getBoundingClientRect().top : gEnd.getBoundingClientRect().top) - 40, side = 58;
  const off = (S.phase === 'player' || S.phase === 'enemy') && !S.look && !FXS.cine && (back < 0 || x < 0 || x > W || y < top || y > low);
  if (!off) { if (t.arrow) { t.arrow = false; t.el.textContent = t.o.name; } if (S.phase === 'player' || S.phase === 'enemy' || S.phase === 'place') return false; t.el.style.display = 'none'; return true; }
  const cx = W / 2, cy = (top + low) / 2; let dx = x - cx, dy = y - cy; const k = Math.min((W / 2 - side) / Math.max(1e-3, Math.abs(dx)), (low - top) / 2 / Math.max(1e-3, Math.abs(dy)), 1);
  if (!t.arrow) { t.arrow = true; t.el.innerHTML = `${t.o.name} <svg width="12" height="12" viewBox="0 0 12 12" style="display:inline-block;vertical-align:-2px;margin-left:3px"><path d="M6 11.5V2M2 6L6 1.5L10 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`; }
  t.el.lastChild.style.transform = `rotate(${Math.round(Math.atan2(dx, -dy) * 57.3)}deg)`; t.el.style.display = 'block';
  t.el.style.transform = `translate(${cx + dx * k}px, ${cy + dy * k}px) translate(-50%, -50%)`; return true;
}
function tickObjTags() {
  for (const t of objTags) {
    const k = t.o.owner; if (k !== t.key) { t.key = k; t.el.textContent = `${t.o.name} · ${k === 'US' ? 'yours' : 'Soviet'}`; t.el.style.background = k === 'US' ? '#9fcbff' : '#ff9a8c'; }
    const p = t.p.clone().project(camera);
    if (t.pin && pinTag(t, p)) continue;
    if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05 || S.look) { t.el.style.display = 'none'; continue; }
    t.el.style.display = 'block';
    t.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, 40%)`;
  }
}

/* ---- the commands ---- */
function select(u) {
  S.sel = u; S.info = false; S.target = null; S.aim = null; S.smokeAim = null; S.fire = 'he';
  const fresh = u && u.side === 'US' && !u.moved && !u.done;
  S.mode = fresh ? 'move' : 'attack';
  S.reach = fresh ? R.reach(u) : null;
  refreshHighlights(); hud();
}
function command(c) {
  if (S.busy || S.phase !== 'player') return;
  if (S.air) { if (c === 'attack' && S.airAim) strikeAt(S.airAim); return; }
  const u = S.sel; if (!u) return;
  if (c === 'move' && S.target) { const t = S.target; playerMove(u, t, t.path); return; }      // the lit button confirms, like a second tap on the map
  if (c === 'attack' && S.aim) { fireAt(u, S.aim.t); return; }
  if (c === 'smoke' && S.smokeAim) { smokeAt(u, S.smokeAim); return; }
  S.target = S.smokeAim = null;
  if (c === 'move') { S.mode = 'move'; S.reach = R.reach(u); S.aim = null; }
  else if (c === 'attack' || c === 'smoke') { S.mode = 'attack'; S.fire = c === 'smoke' ? 'smoke' : 'he'; S.aim = null; }
  else if (c === 'dig') { if (R.digIn(u)) { S.undo = null; banner('Dug in'); refreshBadge(V(u)); dust(V(u)); select(null); saveBattle(); return; } }
  else if (c === 'rest') { if (R.rest(u)) { S.undo = null; banner('Rested', `Ammo ${u.ammo}/${u.ty.ammo}`); refreshBadge(V(u)); select(null); saveBattle(); return; } }
  refreshHighlights(); hud();
}
async function fireAt(u, t) { S.aim = null; S.target = null; S.undo = null; setHighlights([]); await doFire(u, t); select(null); afterAction(); }
async function smokeAt(u, h) { S.smokeAim = null; S.undo = null; await doSmoke(u, h); select(null); afterAction(); }
async function strikeAt(t) { S.undo = null; setHighlights([]); await doStrike('US', t); select(null); afterAction(); }
function dust(v) { for (let i = 0; i < 6; i++) puff(v.x + (Math.random() - 0.5) * 4, standY(v.x, v.z) + 0.4, v.z + (Math.random() - 0.5) * 4, { color: 0x8a7458, size: 1.8, life: 1.8, grow: 1.5, rise: 0.6, op: 0.6 }); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms / spd()));
function aimTurret(v, x, z) {                // turn the turret (or the whole vehicle when it has none) toward a point
  const face = Math.atan2(z - v.z, x - v.x);
  if (v.air) v.turn = face;
  else if (v.hasTurret) { const rel = face - v.yaw; v.tYawGoal = Math.atan2(Math.sin(rel), Math.cos(rel)); }
  else { v.yaw = face; placeVis(v); }
}
/* battle camera (the owner, 21 Dec: "it just stops between the two units"): first look over the shooter's shoulder toward
   the target, then cut to the target as the round flies, so you see both the shot and the hit */
function battleYaw(a, b) { const y = Math.atan2(a.z - b.z, a.x - b.x); return cam.yaw + Math.atan2(Math.sin(y - cam.yaw), Math.cos(y - cam.yaw)); }
function camOnShooter(a, b, secs = 0.8) {
  if (!cinema) return null;
  const save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, ahead = a.air ? 1 : Math.min(9, d * 0.3);
  flyTo({ lift: a.air ? 5 : b.air ? 1.6 : 0, tx: a.x + ux * ahead, tz: a.z + uz * ahead, dist: 24, yaw: battleYaw(a, b), pitchOff: 0.1 }, secs / Math.min(2, spd()));
  return save;
}
function camOnTarget(a, b, dur) {
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d;
  flyTo({ tx: b.x - ux * 3, tz: b.z - uz * 3, dist: 24, yaw: battleYaw(a, b), pitchOff: 0.14 }, dur);
}
/* one side's volley: every running vehicle fires, each round lands where it lands, and each vehicle knocked out burns on its own */
async function volley(att, tgt, react, cine) {
  const a = V(att), b = V(tgt), sm = Math.min(2, spd());
  const targets = b.mem.slice(), guns = a.mem.slice(), res = R.attack(att, tgt, react); if (!res) return null;
  if (att.ty.area) return rockets(att, tgt, res, targets, guns, cine);
  const kind = res.gm ? 'missile' : fxKind(att.ty, tgt.ty), base = att.ty.indirect ? 260 : kind === 'missile' ? 420 : 210;
  const face = Math.atan2(b.z - a.z, b.x - a.x), lastKill = res.shots.map((s) => s.kill).lastIndexOf(true); let alive = targets.slice(), cutDone = false;
  if (res.ambush && a.group.visible) floatText(a.x, standY(a.x, a.z) + 4, a.z, 'Ambush!', 'amb');
  else if (react && a.group.visible) floatText(a.x, standY(a.x, a.z) + 4, a.z, react === 'return' ? 'Shooting back' : 'Overwatch!', 'amb');
  if (react === 'over' && att.side === 'US') SND.radio('contact');
  const aims = res.shots.map((sh, i) => { const pool = alive.length ? alive : targets, m = sh.kill ? pool[Math.floor(Math.random() * pool.length)] : targets[(i + (sh.hit ? 0 : 1)) % targets.length]; if (sh.kill) alive = alive.filter((q) => q !== m); return m; });
  const star = aims[lastKill >= 0 ? lastKill : Math.max(0, res.shots.findIndex((q) => q.hit))] || { ox: 0, oz: 0 }, look = { x: b.x + star.ox * 0.85, z: b.z + star.oz * 0.85, air: b.air };
  const shots = res.shots.map(async (sh, i) => {
    await wait(i * base + Math.random() * 110);
    const g = guns[i % guns.length], gx = a.x + g.ox, gz = a.z + g.oz, gy = memY(a, g) - (a.air ? 0.5 : 0);
    const m = aims[i];
    const tx = b.x + m.ox, tz = b.z + m.oz, pa = new THREE.Vector3(gx + Math.cos(face) * 2.0, gy + 0.85, gz + Math.sin(face) * 2.0), pb = new THREE.Vector3(tx, b.air ? b.fly + 0.5 : Math.max(standY(tx, tz), waterAt(tx, tz)) + 0.7, tz);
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
    if (cine && !cutDone && i === Math.min(1, res.shots.length - 1)) { cutDone = true; (async () => { await wait(att.ty.indirect ? 450 : 140); camOnTarget(a, look, (att.ty.missile ? 0.9 : 0.5) / sm); })(); }
    await fl;
    const pk = pb.clone(); if (cine && sh.kill) { const o = Math.hypot(camera.position.x - pb.x, camera.position.z - pb.z) || 1; pk.x += (camera.position.x - pb.x) / o * 1.4; pk.z += (camera.position.z - pb.z) / o * 1.4; }   // the fireball wraps the near side instead of slicing through the hull
    NFX.setScale(sh.kill ? 0.58 : 0.6); if (!b.air || sh.hit) NFX.impact(pk, sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss'); else puff(pb.x, pb.y, pb.z, { color: 0x3a3835, size: 1.1, life: 1.6, grow: 1.4, rise: 0.2, op: 0.7 });
    if (!b.air) onImpact(pb, { killed: sh.kill, hit: sh.hit }, b, cine && i === lastKill);
    SND.boom(sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss', pb.x, pb.z);
    if (sh.hit && !sh.kill) b.shake = 0.35;
    if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); }
  });
  await Promise.all(shots); NFX.setScale(1);
  if (res.killed) makeWreck(b);
  const n0 = targets.length, word = res.killed ? (tgt.ty.n > 1 ? 'Platoon destroyed' : 'Destroyed') : res.dmg ? `${res.dmg} of ${n0} ${b.air ? 'shot down' : 'knocked out'}` : res.hit ? (b.air ? 'Damaged, still flying' : tgt.ty.arm < 1 ? 'Hit, no kill' : 'Hit, armor held') : n0 && res.shots.length > 1 ? 'All missed' : 'Missed';
  if (b.group.visible || tgt.side === 'US') floatText(look.x, standY(look.x, look.z) + 3.4, look.z, word + (res.dmg && res.side !== 'front' ? ` (${res.side} hit)` : ''), res.killed ? 'kill' : res.hit ? 'hit' : 'miss');
  refreshBadge(a); refreshBadge(b);
  if (res.dmg && tgt.side === 'US') SND.radio(res.killed ? 'lostAll' : 'lost'); else if (res.killed && att.side === 'US') SND.radio('kill');
  if (res.killed && tgt.ty.hq) banner(tgt.side === 'US' ? 'HQ lost' : 'Soviet HQ destroyed', tgt.side === 'US' ? 'Your units lose morale' : 'Their units lose morale', 1800);
  return res;
}
/* vehicles lost to something that hits several units at once (rockets, bombs) */
function takeOut(v, n, killed) { for (let i = 0; i < n; i++) if (v.mem.length) loseVehicle(v, v.mem[Math.floor(Math.random() * v.mem.length)]); if (killed) makeWreck(v); everSeen.add(v.u.id); refreshBadge(v); }
/* BM-21: a ripple of rockets climbs away, then the whole area around the target goes up */
async function rockets(att, tgt, res, targets, guns, cine) {
  const a = V(att), b = V(tgt), face = Math.atan2(b.z - a.z, b.x - a.x), N = 6 * guns.length, sm = Math.min(2, spd());
  SND.gun('rocket', a.x, a.z); SND.gun('missile', a.x, a.z);
  for (let i = 0; i < N; i++) {
    const g = guns[i % guns.length], pa = new THREE.Vector3(a.x + g.ox, standY(a.x + g.ox, a.z + g.oz) + 1.6, a.z + g.oz), pb = new THREE.Vector3(pa.x + Math.cos(face) * 62, pa.y + 40, pa.z + Math.sin(face) * 62);
    if (a.group.visible) { NFX.setScale(0.32); if (i % 3 === 0) NFX.muzzle(pa, { x: Math.cos(face) * 0.8, y: 0.6, z: Math.sin(face) * 0.8 }, 'missile'); NFX.setScale(0.6); for (let q = 1; q < 9; q++) puff(pa.x + (pb.x - pa.x) * q / 20, pa.y + (pb.y - pa.y) * q / 20, pa.z + (pb.z - pa.z) * q / 20, { color: 0xe4e0d6, size: 0.45 + q * 0.06, life: 1.6, grow: 1.6, rise: 0.15, op: 0.5 }); shot(pa, pb, 'missile', att.side); if (i % 4 === 3) SND.gun('missile', a.x, a.z, 0.7); }
    await wait(95);
  }
  await wait(350); if (cine) camOnTarget(a, { x: b.x, z: b.z }, 0.5 / sm); await wait(650);
  let left = res.dmg; const splash = res.splash.map((s) => ({ v: V(s.tgt), s, n: s.dmg }));
  for (let i = 0; i < N + 4; i++) {
    const on = i % 2 === 0 && targets.length, m = on ? targets[(i / 2) % targets.length] : null, q = Math.random() * 6.28, d = 3 + Math.random() * 9;
    const x = on ? b.x + m.ox + (Math.random() - 0.5) * 1.5 : b.x + Math.cos(q) * d, z = on ? b.z + m.oz + (Math.random() - 0.5) * 1.5 : b.z + Math.sin(q) * d, p = new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.3, z);
    const kill = on && left > 0 && b.mem.includes(m); if (kill) left--;
    NFX.setScale(0.6); NFX.impact(p, kill ? 'kill' : 'miss'); onImpact(p, { killed: kill, hit: false }, b, cine && kill && !left); SND.boom(kill ? 'kill' : 'miss', x, z); if (kill) loseVehicle(b, m); else b.shake = 0.3;
    await wait(70 + Math.random() * 60);
  }
  NFX.setScale(1); takeOut(b, left, res.killed);
  for (const s of splash) { takeOut(s.v, s.n, s.s.killed); if (s.n && (s.v.group.visible || s.s.tgt.side === 'US')) floatText(s.v.x, standY(s.v.x, s.v.z) + 3.4, s.v.z, `${s.n} lost to rockets`, 'hit'); }
  floatText(b.x, standY(b.x, b.z) + 3.4, b.z, res.killed ? 'Platoon destroyed' : res.dmg ? `${res.dmg} of ${targets.length} knocked out` : 'Rockets missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss');
  refreshBadge(a); refreshBadge(b); if ((res.dmg || splash.some((s) => s.n)) && tgt.side === 'US') SND.radio('lost'); return res;
}
/* an air strike: the jet comes in low over the camera, fires along the target and pulls away; guns near the target shoot back */
let jet = null;
function flyJet(type, side, from, tgt, broken) {
  const c = NEWV.air(type), g = new THREE.Group(); g.rotation.order = 'YXZ'; g.scale.setScalar(1.5); const h = new THREE.Mesh(c.hull, UMV); h.castShadow = true; g.add(h); scene.add(g);
  const dx = tgt.x - from.x, dz = tgt.z - from.z, L = Math.hypot(dx, dz); jet = { g, x: from.x, z: from.z, ux: dx / L, uz: dz / L, d: 0, L, gy: standY(tgt.x, tgt.z), v: 52, broken, bank: 0 }; return jet;
}
function tickJet(dt) {
  if (!jet) return; const j = jet, g = j.g; j.d += j.v * dt * Math.min(2, spd()); const k = j.d - (j.L - 16), away = Math.max(0, j.broken ? j.d - (j.L - 14) : k);
  const y = j.gy + 9 + Math.pow(Math.max(0, -k) / 10, 1.4) * 0.75 + Math.pow(away / 10, 1.6) * 1.1, side = j.broken ? Math.pow(away / 10, 2) * 0.9 : 0;
  const nx = j.x + j.ux * j.d - j.uz * side, nz = j.z + j.uz * j.d + j.ux * side, py = g.position.y || y, mv = Math.hypot(nx - g.position.x, nz - g.position.z) || 1;
  if (j.on) { const pitch = Math.atan2(y - py, mv); j.pitch += (pitch - j.pitch) * Math.min(1, dt * 6); j.yaw = Math.atan2(nz - g.position.z, nx - g.position.x); } else { j.on = true; j.pitch = -0.2; j.yaw = Math.atan2(j.uz, j.ux); }
  j.bank += ((away > 0 ? (j.broken ? 1.1 : 0.55) : 0) - j.bank) * Math.min(1, dt * 3);
  g.position.set(nx, y, nz); g.rotation.set(j.bank, -j.yaw, j.pitch, 'YXZ');
  if (j.broken && away > 0 && away < 60 && Math.random() < dt * 14) puff(nx, y - 0.5, nz, { color: 0xfff0c0, add: true, size: 1.6, life: 1.4, grow: 0.2, rise: -5, op: 1, must: true });      // flares
  if (j.d > j.L + 190) { scene.remove(g); jet = null; }
}
async function doStrike(side, tgt) {
  if (!R.strikeOdds(side, tgt)) return null;
  const b = V(tgt); S.busy = true; S.air = false; S.airAim = null; b.forceShow = true; refreshFog();
  const res = R.strike(side, tgt); hud();
  const y = R.STRIKES[res.strike], from = { x: b.x + (Math.random() < 0.5 ? -1 : 1) * 30, z: b.z + (side === 'US' ? 104 : -104) }, targets = b.mem.slice(), sm = Math.min(2, spd());
  banner(side === 'US' ? 'A-10 inbound' : 'Su-25 inbound', '', 1500);
  let save = null;
  if (cinema) {                                 // stand back and to one side of the run, high enough to have the jet and the target in one picture
    save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz }; camGoal = null; FXS.cine = true; FXS.focus = b;
    const back = battleYaw(from, b); flyTo({ tx: b.x, tz: b.z, dist: 36, lift: 4.5, pitchOff: -0.12, yaw: clearYaw(b.x, b.z, 36, back, [0.42, -0.42, 0.6, -0.6]) }, 0.8 / sm);
  } else glideTo(b.x, b.z);
  if (save) b.sp.visible = false;
  await wait(700); SND.gun('jet', b.x, b.z);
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
    if (res.killed) makeWreck(b); everSeen.add(tgt.id);
    floatText(b.x, standY(b.x, b.z) + 3.6, b.z, res.killed ? 'Platoon destroyed' : res.dmg ? `${res.dmg} of ${targets.length} knocked out` : 'Missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss');
    if (res.dmg) SND.radio(side === 'US' ? 'kill' : 'lost'); await wait(res.dmg ? 2000 : 1300);
  }
  b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog();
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
  if (save) { a.sp.visible = false; await wait(900); }                // the shooter's own badge would fill the over-the-shoulder view
  aimTurret(a, b.x, b.z);
  await wait(380);
  const res = await volley(att, tgt, react, !!save);
  if (res && !react && R.canReturn(tgt, att)) {
    await wait(save ? (res.dmg ? 1500 : 700) : 300);
    if (save) { FXS.dofGoal = 0; b.sp.visible = false; camOnShooter(b, a, 0.55); }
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
  const v = V(u); let from = 0, n = 0, end = path.length - 1;
  const leg = async (i, last) => { if (show) { v.forceShow = true; v.group.visible = true; if (S.phase === 'enemy' || AUTO) glideTo(v.x, v.z); await animateMove(u, path.slice(from, i + 1), last); v.forceShow = false; } else { const e = spotOf(path[i].r, path[i].c); v.x = e.x; v.z = e.z; v.fYaw = v.yaw = u.face; v.halt = false; } from = i; };
  for (let i = 1; i <= end; i++) {
    const occ = R.unitAt(path[i].r, path[i].c); if (occ && occ !== u) continue;
    R.stepTo(u, path, i);
    const ws = n < 3 ? R.watchers(u) : []; if (!ws.length) continue;
    show = true; await leg(i, false); v.halt = true; placeVis(v); refreshFog();
    for (const w of ws) { if (!u.alive || n >= 3 || G.over) break; n++; await doFire(w, u, 'over'); }
    S.busy = true;
    if (!u.alive || R.morState(u) === 'broken') { end = i; break; }
  }
  if (!u.alive) return end;
  if (from < end) await leg(end, true);
  const h = path[end]; R.moveUnit(u, h.r, h.c); if (end < path.length - 1) { u.done = true; if (u.side === 'US') banner(`${u.call} halted`, 'Hit by overwatch fire', 2000); }
  v.overwatched = n; return end;
}
async function doSmoke(u, h) {
  S.busy = true; hud();
  const v = V(u), c = spotOf(h.r, h.c); aimTurret(v, c.x, c.z);
  const hexes = R.fireSmoke(u, h); if (!hexes) { S.busy = false; return; }
  const mp = v.group.position.clone(); mp.y += 2;
  if (v.group.visible) NFX.muzzle(mp, { x: 0, y: 1, z: 0 }, 'mortar');
  const pb = new THREE.Vector3(c.x, standY(c.x, c.z) + 0.5, c.z);
  if (u.side === 'US') SND.radio('smoke');
  await wait(400); SND.gun(fxKind(u.ty), v.x, v.z); await shot(mp, pb, 'mortar', u.side);
  NFX.smokeScreen(pb, 7);
  glow(pb, 3, 0xfff2d0, 0.25);
  refreshSmokeVis(); refreshFog(); refreshBadge(v);
  if (u.side === 'US') floatText(c.x, standY(c.x, c.z) + 5, c.z, 'Smoke', 'miss');
  await wait(500);
  S.busy = false;
}
/* driving through a town: from yard to yard around the houses, along the streets where there are any (cheapest way over a small grid) */
const STREETS = new Map();
function streetWay(a, b) {
  const key = [a.x, a.z, b.x, b.z].join(); if (STREETS.has(key)) return STREETS.get(key);
  const st = 0.7, x0 = Math.min(a.x, b.x) - 5, z0 = Math.min(a.z, b.z) - 5, W = Math.ceil((Math.abs(a.x - b.x) + 10) / st) + 1, H = Math.ceil((Math.abs(a.z - b.z) + 10) / st) + 1, N = W * H;
  const at = (p) => Math.round((p.z - z0) / st) * W + Math.round((p.x - x0) / st), s = at(a), e = at(b), cost = new Float32Array(N), best = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  for (let k = 0; k < N; k++) { const x = x0 + (k % W) * st, z = z0 + Math.floor(k / W) * st; cost[k] = (riverDist(x, z) < 2 && deckAt(x, z) < -50) ? 60 : nearLot(x, z, 0.25) ? 30 : nearLot(x, z, 0.8) ? 3 : roadDistAt(x, z) < 0.5 ? 0.7 : 1; }
  best[s] = 0; const open = [s];
  while (open.length) {
    let m = 0; for (let i = 1; i < open.length; i++) if (best[open[i]] < best[open[m]]) m = i;
    const k = open[m]; open[m] = open[open.length - 1]; open.pop(); if (done[k]) continue; done[k] = 1; if (k === e) break;
    const i = k % W, j = Math.floor(k / W);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj || i + di < 0 || j + dj < 0 || i + di >= W || j + dj >= H) continue; const n = k + dj * W + di, d = best[k] + (cost[k] + cost[n]) / 2 * (di && dj ? 1.414 : 1); if (d < best[n]) { best[n] = d; prev[n] = k; open.push(n); } }
  }
  let way = []; for (let k = e; k >= 0; k = prev[k]) way.unshift({ x: x0 + (k % W) * st, z: z0 + Math.floor(k / W) * st });
  way[0] = a; way[way.length - 1] = b;
  for (let r = 0; r < 3; r++) way = way.map((p, i) => (i && i < way.length - 1 ? { x: (way[i - 1].x + 2 * p.x + way[i + 1].x) / 4, z: (way[i - 1].z + 2 * p.z + way[i + 1].z) / 4 } : p));      // round the corners
  way = way.filter((p, i) => i === way.length - 1 || i % 2 === 0); STREETS.set(key, way); return way;
}
function animateMove(u, path, last = true) {
  return new Promise((done) => {
    const v = V(u), pts = (v.air && path.length > 2 ? [path[0], path[path.length - 1]] : path).map((p) => spotOf(p.r, p.c)); v.tYawGoal = 0;
    if (!v.air && MAPJ.yards) for (let i = path.length - 1; i > 0; i--) { const a = terrAt(path[i - 1].r, path[i - 1].c), b = terrAt(path[i].r, path[i].c); if (a && b && (a.yard || b.yard)) pts.splice(i, 0, ...streetWay(pts[i - 1], pts[i]).slice(1, -1)); }
     v.halt = false; v.turn = null;
    let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    if (pts.length < 2 || total < 0.01) { done(); return; }
    v.fYaw = Math.atan2(pts[pts.length - 1].z - pts[pts.length - 2].z, pts[pts.length - 1].x - pts[pts.length - 2].x);
    v.path = { pts, i: 0, seg: 0, gone: 0, total, last, from: v.mem.map((m) => [m.ox, m.oz]), done };
    SND.drive(v);
  });
}
/* undo: take back your last move, as long as it showed you no new enemy and the unit has not fired */
function doUndo() {
  const s = S.undo; if (!s || S.busy || S.phase !== 'player') return;
  const u = s.u; if (u.fired) { S.undo = null; hud(); return; }
  Object.assign(u, s.snap);
  const v = V(u); v.x = s.x; v.z = s.z; v.yaw = s.yaw; v.fYaw = s.fYaw; v.halt = false; placeVis(v); refreshBadge(v);
  S.undo = null; refreshFog(); select(u); saveBattle();
}

/* ---- taps, and press-and-hold for the "what can it see" view ---- */
let tapStart = null, tapBad = false, holdTimer = null;
const _v = new THREE.Vector3();
function unitAtScreen(sx, sy, any) {
  let hit = null, bd = 34;
  for (const v of vis.values()) {
    if (!v.group.visible || !v.u.alive || (!any && v.u.side !== 'US')) continue;
    _v.set(v.x, v.air ? v.fly + 0.4 : standY(v.x, v.z) + 1.2, v.z).project(camera);
    if (_v.z > 1) continue;
    const d = Math.hypot((_v.x * 0.5 + 0.5) * innerWidth - sx, (-_v.y * 0.5 + 0.5) * innerHeight - sy);
    if (d < bd) { bd = d; hit = v.u; }
  }
  return hit;
}
function lookView(u) {                       // shade the ground this unit cannot see (within its sight range)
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
canvas.addEventListener('pointermove', (e) => { if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 10) clearTimeout(holdTimer); });
addEventListener('pointerup', (e) => {
  clearTimeout(holdTimer);
  if (S.look) { S.look = null; refreshHighlights(); tapStart = null; return; }
  if (e.target !== canvas) return;
  if (!tapStart || tapBad) { tapStart = null; return; }
  const ok = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 10 && performance.now() - tapStart.t < 450;
  tapStart = null; if (ok) onTap(e.clientX, e.clientY);
});
async function playerMove(u, h, path) {
  S.busy = true; S.target = null; setHighlights([]); hud();
  const v = V(u), before = new Set([...seenUS].map((e) => e.id));
  const snap = { u, x: v.x, z: v.z, yaw: v.yaw, snap: { r: u.r, c: u.c, moved: u.moved, dug: u.dug, done: u.done, face: u.face } , fYaw: v.fYaw };
  if (Math.random() < 0.5) SND.radio('move');
  const end = await drive(u, path, true); if (u.alive) placeVis(v); refreshBadge(v); refreshFog();   // moving leaves the foxholes behind (the owner, 21 Dec)
  const revealed = [...seenUS].some((e) => !before.has(e.id));
  const hitBy = v.overwatched || !u.alive; v.overwatched = 0;
  S.undo = revealed || hitBy || u.escaped ? null : snap; if (u.escaped) floatText(v.x, standY(v.x, v.z) + 5, v.z, 'Out', 'amb');
  if (hitBy) { /* the firefight itself told the story */ }
  else if (revealed) banner('Enemy spotted', 'This move stands');
  else if (!u.ty.inf && !u.ty.air) { const o = G.objectives.find((o) => o.owner !== 'US' && o.hexes.some((x) => x.r === h.r && x.c === h.c)); if (o) banner(`${o.name}: not taken`, 'Only infantry (INF, M2) can capture', 2200); }
  S.busy = false; S.reach = null;
  select(u.done || !u.alive || u.offboard ? null : u); if (S.sel) S.mode = 'attack';
  afterAction();
}
async function onTap(sx, sy) {
  if (S.phase === 'place') { placeTap(sx, sy); return; }
  if (S.busy || S.phase !== 'player') return;
  const hit = unitAtScreen(sx, sy, true);
  const u = S.sel;
  if (S.air) {                                 // picking a target for the A-10
    if (hit && hit.side === 'SU' && R.strikeOdds('US', hit)) { if (S.airAim === hit) { await strikeAt(hit); return; } S.airAim = hit; }
    else { S.air = false; S.airAim = null; }
    refreshHighlights(); hud(); return;
  }
  // mortar smoke: pick a hex, tap again to fire
  if (u && u.side === 'US' && S.mode === 'attack' && S.fire === 'smoke' && R.canSmoke(u)) {
    const p = pickGround(sx, sy);
    if (p) {
      const h = HX.pointToHex(p.x, p.z);
      if (R.smokeTargetsOk(u, h)) {
        if (S.smokeAim && S.smokeAim.r === h.r && S.smokeAim.c === h.c) { await smokeAt(u, h); return; }
        S.smokeAim = h; refreshHighlights(); hud(); return;
      }
    }
  }
  if (hit && hit.side === 'SU' && u && u.side === 'US') {
    const o = R.canAttack(u) ? R.odds(u, hit) : null;
    if (o) {
      if (S.aim && S.aim.t === hit) { await fireAt(u, hit); return; }
      S.aim = { t: hit, o }; S.target = null; S.mode = 'attack'; S.fire = 'he'; refreshHighlights(); hud(); return;
    }
  }
  if (hit) { select(hit === S.sel ? null : hit); return; }
  const p = pickGround(sx, sy); if (!p) { select(null); return; }
  const h = HX.pointToHex(p.x, p.z), k = HXK(h.r, h.c);
  if (u && u.side === 'US' && S.mode === 'move' && S.reach && S.reach.best.has(k)) {
    const t = S.target;
    if (t && t.r === h.r && t.c === h.c) { await playerMove(u, h, t.path); return; }
    S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null;
    refreshHighlights(); hud(); return;
  }
  select(null);
}
gAir.addEventListener('click', () => {
  if (S.phase !== 'player' || S.busy) return; S.airAim = null;
  if (S.air) { S.air = false; refreshHighlights(); hud(); return; }
  if (![...seenUS].some((e) => R.strikeOdds('US', e))) { banner('No target in sight'); return; }
  select(null); S.air = true; refreshHighlights(); hud();
});
function hudStrike() {
  const t = S.airAim, o = t && R.strikeOdds('US', t);
  cNm.innerHTML = '<b>A-10 strike</b>one pass'; cSt.innerHTML = o ? '' : 'Pick an orange enemy';
  setCard(['Cannot hit helicopters. Anti-aircraft guns near the target can drive it off.', o && o.why.length ? `<b>Odds:</b> ${o.why.join(', ')}.` : '']);
  cCmds.style.display = o ? '' : 'none'; for (const [c, b] of Object.entries(cBtn)) b.style.display = c === 'attack' ? '' : 'none';
  cBtn.attack.disabled = false; cBtn.attack.textContent = 'Strike'; cBtn.attack.classList.remove('on'); cBtn.attack.classList.add('go');
  cL3.innerHTML = o ? `<b>${t.ty.short}</b> · ${o.hi ? `kills ${span(o.lo, o.hi)} of ${t.hp}` : 'poor target'}<br>${o.flak > 0.02 ? `<span class="bad">${Math.round(o.flak * 100)}% chance ${[...new Set(o.flakBy.map((e) => e.ty.short))].join(', ')} drives it off</span>` : 'No anti-aircraft guns seen'}` : '';
}
function afterAction() { refreshHighlights(); hud(); if (G.over) finish(); else saveBattle(); }

/* ---- turns ---- */
gEnd.addEventListener('click', () => { if (S.phase === 'player' && !S.busy) endPlayerTurn(); });
async function endPlayerTurn() {
  S.phase = 'enemy'; cineLeft = 3; extraLeft = 3; S.undo = null; select(null); hud(); gFast.style.display = 'block'; gCine.style.display = 'none';
  const shells = R.endSide();                          // US -> SU: shells announced a turn ago land now
  refreshSmokeVis(); if (shells.length) await playEvents(shells);
  if (G.over) return finish();
  banner('Soviet turn');
  await wait(900);
  await runSide('SU');
  if (G.over) return finish();
  const ev = R.endSide();                              // SU -> US, next turn
  for (const n of G.units) if (!vis.has(n.id)) { makeVis(n); if (!n.offboard) placeVis(V(n)); }        // new supply trucks sent up from the rear
  for (const e of ev) if (e.kind === 'arrive') { const v = V(e.u), p = spotOf(e.u.r, e.u.c); v.x = p.x; v.z = p.z; placeVis(v); if (e.u.side === 'US') banner('New supply trucks', 'South edge', 2000); }
  refreshFog(); refreshSmokeVis();
  if (G.over) return finish();
  gFast.style.display = 'none';
  const arrivals = ev.filter((e) => e.kind === 'arrive' && e.u.side === 'SU').length;
  if (arrivals) SND.radio('wave'); else if (G.turn % 3 === 0) SND.radio('turn');
  banner(`Turn ${G.turn}`, G.mission.type === 'breakout' ? `${outUnits().filter((u) => u.escaped).length} out, need ${outNeed()}` : arrivals ? 'Soviet reinforcements reported' : '', G.mission.type === 'breakout' ? 2200 : 1400);
  if (ev.some((e) => e.kind !== 'arrive' && e.kind !== 'smokeGone')) { await wait(900); await playEvents(ev); }
  await sideStart('US');
  if (G.over) return finish();
  S.phase = 'player'; hud(); refreshHighlights(); saveBattle();
  if (AUTO) { await wait(700); await runSide('US'); endPlayerTurn(); }
}
/* start of a side's turn: show automatic resupply and rallies, then broken units fall back on their own */
async function sideStart(side) {
  const shown = (u) => u.side === 'US' || seenUS.has(u);
  for (const u of G.resupply || []) if (shown(u)) { const v = V(u); floatText(v.x, standY(v.x, v.z) + 4, v.z, '+2 ammo', 'miss'); refreshBadge(v); }
  for (const u of G.rallied || []) if (shown(u)) { const v = V(u); floatText(v.x, standY(v.x, v.z) + 5.5, v.z, 'Rallied', 'amb'); refreshBadge(v); }
  for (const fb of R.fallBacks(side)) {
    const u = fb.u, v = V(u);
    if (shown(u)) {
      if (side === 'US') SND.radio('fallback');
      if (side === 'US') banner(`${u.call || u.ty.short} falls back`, 'Rest it near the HQ', 1600);
      v.forceShow = true; glideTo(v.x, v.z); floatText(v.x, standY(v.x, v.z) + 4, v.z, 'Falling back', 'hit');
      await animateMove(u, fb.path); v.forceShow = false;
    } else { const e = spotOf(fb.r, fb.c); v.x = e.x; v.z = e.z; v.halt = false; }
    R.applyFallBack(fb); placeVis(v); refreshBadge(v); refreshFog();
  }
  for (const v of vis.values()) refreshBadge(v);
}
async function runSide(side) {               // the computer plays one side, one unit at a time, with animation
  if (side === 'SU') await sideStart('SU');
  for (const e of R.command(side)) {         // the Soviet commander thinks (tools/commander.js); your HQ's radio operators catch some of it
    if (typeof FILM !== 'undefined' && FILM.note) FILM.note(e);
    if (e.heard && R.alive('US').some((u) => u.ty.hq)) { SND.radio('wave'); banner('Radio intercept', e.heard, 4200); await wait(2600); }
  }
  R.remember(side); { const st = R.strikePlan(side); if (st) { await doStrike(side, st); hud(); if (G.over) return; } }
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
        const end = await drive(u, a.path, showMe || endSeen); v.overwatched = 0; S.busy = false;
        if (u.alive) placeVis(v); refreshBadge(v); refreshFog();
        if (!u.alive || end < a.path.length - 1) break;
      } else if (a.kind === 'fire') {
        if (!a.t.alive || a.t.offboard) continue;
        await doFire(u, a.t);
      } else if (a.kind === 'smoke') {
        if (side === 'SU') { const c = spotOf(a.r, a.c); glideTo(c.x, c.z); }
        await doSmoke(u, a);
        if (side === 'SU') banner('Soviet smoke', '', 1600);
      } else if (a.kind === 'dig') { R.digIn(u); refreshBadge(v); if (showMe) dust(v); }
      else if (a.kind === 'rest') { R.rest(u); refreshBadge(v); }
      R.remember(side);
    }
    hud(); refreshHighlights();
    if (showMe || seenUS.has(u)) await wait(120);
  }
}
/* after the battle: what the Soviet commander tried, turn by turn */
function enemyPlan() { return G.plan ? G.plan.log.map((e) => [e.turn, e.text]) : []; }
const planHtml = (log) => log && log.length ? `<div class="plan"><h3>Soviet plan</h3><ul>${log.map(([n, x]) => `<li><b>Turn ${n}</b> ${x}</li>`).join('')}</ul></div>` : '';
let camGoal = null;
function glideTo(x, z) { camGoal = { x, z }; }

/* ---- menu, intro and end screens ---- */
function modal(html) {
  const old = document.getElementById('gModal'); if (old) old.remove();
  return mk('div', 'gModal', `<div class="box">${html}</div>`);
}
function menu(note) {      // note: one line at the top, e.g. why a save could not be opened
  S.phase = 'menu'; hud();
  let pickM = 1, pickD = 'normal';
  try { pickM = +(localStorage.getItem('af-m') || 1); pickD = localStorage.getItem('af-d') || 'normal'; } catch (e) {}
  const campNow = campLoad(), campSv = savedBattle('camp'), sv = savedBattle('single'), nameOf = (id) => MISSIONS.find((M) => M.id === id).title;
  const resume = (kind, s, note) => s ? `<button class="mis on" data-resume="${kind}"><span>Turn ${s.turn}/${s.maxTurn}</span><b>Resume battle</b><small>${note}</small></button>` : '';
  const draw = () => {
    const m = modal(`<h2>Autumn Forge · Hof Gap 1985</h2>${note ? `<p><b>${note}</b></p>` : ''}${resume('camp', campSv, campSv && `Campaign: ${nameOf(campSv.m)}`)}${resume('single', sv, sv && `${nameOf(sv.m)}. Starting another single mission replaces it.`)}<button class="mis ${campSv || sv ? '' : 'on '}camp"><span>${campNow ? `Battle ${campNow.at ? CAMPAIGN.BATTLES[campNow.at].n + ' of 5' : 'over'}` : 'New'}</span><b>Campaign</b><small>Five battles, one force. Losses and experience carry over.</small></button><p><b>Single missions</b></p>
      ${MISSIONS.map((M, i) => `${i && M.map === MISSIONS[i - 1].map ? '' : `<p class="mapName">${M.map ? M.where : 'Saale valley'}${M.size ? ` <small>${M.size} map</small>` : ''}</p>`}<button class="mis ${M.id === pickM ? 'on' : ''}" data-m="${M.id}"><span>${M.short}</span><b>${M.id}. ${M.title}</b><small>${M.brief}</small></button>`).join('')}
      <div class="seg">${['easy', 'normal', 'hard'].map((d) => `<button data-d="${d}" class="${d === pickD ? 'on' : ''}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>
      <button class="go">Choose units</button><p class="credit">Map data: © OpenStreetMap contributors (ODbL), Overture Maps Foundation. Woods: © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0). Heights: AWS Terrain Tiles, Copernicus EU-DEM, USGS SRTM.</p>`);
    m.querySelectorAll('[data-resume]').forEach((b) => b.addEventListener('click', () => { m.remove(); resumeBattle(b.dataset.resume); }));
    m.querySelector('.camp').addEventListener('click', () => { m.remove(); campScreen(); });
    m.querySelectorAll('.mis[data-m]').forEach((b) => b.addEventListener('click', () => { pickM = +b.dataset.m; draw(); }));
    m.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { pickD = b.dataset.d; draw(); }));
    m.querySelector('.go').addEventListener('click', () => { try { localStorage.setItem('af-m', pickM); localStorage.setItem('af-d', pickD); } catch (e) {} m.remove(); if ((MAP_OF[pickM] || 'saale') !== MAP_ID) { location.href = location.pathname + `?m=${pickM}&d=${pickD}&pick=1`; return; } forceScreen(pickM, pickD); });
  };
  draw();
}
function finish() {
  if (S.phase === 'over') return;
  S.phase = 'over'; select(null); hud(); gFast.style.display = 'none'; gEnd.disabled = true; gUndo.style.display = 'none';
  R.updateObjectives();
  const s = R.score();
  const why = G.over === 'Time' ? 'Out of time.' : G.over === 'US wiped out' ? 'Your force was destroyed.' : G.over === 'Soviet force destroyed' ? 'The Soviet force was destroyed.' : G.over === 'Soviet column gone' ? 'The column is gone.' : '', usGround = G.units.filter((u) => u.side === 'US' && !u.ty.air && !u.late).length;
  dropSave(campRun ? 'camp' : 'single'); pageUrl(campRun ? { camp: 1, m: G.mission.id } : { m: G.mission.id, menu: 1 });
  if (campRun) { window.__result = { over: G.over, mission: G.mission.id, grade: s.grade }; campFinish(s); return; }
  window.__result = Object.assign({ over: G.over, turn: G.turn, mission: G.mission.id, diff: G.diff }, s);
  const line = G.mission.type === 'destroy' ? `${s.kills} of ${G.units.filter((u) => u.side === 'SU').length} destroyed, ${s.escaped} escaped.` : G.mission.type === 'breakout' ? `${s.out} of ${usGround} units got away.` : `You hold ${s.held} of ${G.objectives.length} objectives.`;
  const m = modal(`<h2>${s.gradeName}</h2><p>${why} ${line}</p>
    <table>${G.objectives.length ? `<tr><td>Objectives</td><td>+${s.objPts}</td></tr>` : ''}${s.taskPts ? `<tr><td>Side objectives</td><td>+${s.taskPts}</td></tr>` : ''}<tr><td>Units destroyed (${s.kills})</td><td>+${s.killPts}</td></tr>
    <tr><td>Units surviving</td><td>+${s.alivePts}</td></tr><tr><td>Units lost (${s.lost})</td><td>−${s.lostPts}</td></tr>
    ${s.escPts ? `<tr><td>Enemy escaped (${s.escaped})</td><td>−${s.escPts}</td></tr>` : ''}
    <tr><td><b>Points</b></td><td>${s.total}</td></tr></table>${planHtml(enemyPlan())}
    <button class="go">Play again</button><button class="go alt">Main menu</button>`);
  const [again, choose] = m.querySelectorAll('.go');
  again.addEventListener('click', () => { location.href = location.pathname + `?m=${G.mission.id}&d=${G.diff}&pick=1`; });
  choose.addEventListener('click', () => { location.href = location.pathname; });
}

/* ---- start a mission ---- */
function startGame(mId, diff, placing, force, saved) {      // saved: go on with that battle (tools/save_page.js)
  let M = campRun ? CAMPAIGN.missionOf(campRun) : MISSIONS.find((x) => x.id === mId) || MISSIONS[0];
  clearGame(); gEnd.disabled = false; R = makeRules(HX, TERR); G = R.G;
  setupMission(R, M, HX, diff, Math.random, force); if (saved) { restoreRules(saved); M = G.mission; } else if (campRun) CAMPAIGN.man(campRun, G); S.phase = placing && !AUTO ? 'place' : 'menu';
  for (const u of G.units) makeVis(u);
  for (const v of vis.values()) { placeVis(v); refreshBadge(v); }
  makeObjTags(); startEvents(); if (M.type === 'breakout') { const c = G.exitList.filter((h) => h.r === M.exitRow).sort((a, b) => Math.abs(a.c + 6) - Math.abs(b.c + 6))[0]; const t = objTagOf({ name: 'Way out', hexes: [c], owner: null }); t.key = null; t.pin = true; t.el.textContent = 'Way out'; t.el.style.setProperty('background', '#8fe0a0', 'important'); t.el.style.setProperty('color', '#12240f', 'important'); objTags.push(t); } S.way = null; tourRun = 0; if (saved) restoreScene(saved);
  refreshFog(); refreshHighlights();
  const focus = M.type === 'breakout' ? spotOf(M.start[0] + 4, M.start[1]) : M.type === 'capture' ? spotOf(8, -2) : M.type === 'destroy' ? spotOf(-2, 0) : spotOf(2, 0);
  flyTo({ tx: focus.x, tz: focus.z + 20, dist: 150, yaw: 1.75, pitchOff: 0, ...(saved ? saved.cam : {}) }, saved ? 0.01 : 1.2);
  Object.assign(window.__lt.game, { R, G });
  const go = () => {
    S.phase = 'player'; banner(`Turn ${G.turn}`); hud(); refreshHighlights(); pageUrl({ m: G.mission.id, menu: 1 }); if (!saved) saveBattle();
    if (AUTO) { (async () => { await wait(600); await runSide('US'); endPlayerTurn(); })(); }
  };
  if (S.phase !== 'place') { go(); return; }
  startPlacing(M, go);
}

//@@EVENTS@@
//@@FORCE_SCREEN@@
//@@CAMPAIGN@@
//@@SAVE@@
window.__lt.setGrid(false);
window.__lt.camera = camera; window.__lt.hl = hlMesh;
window.__lt.snd = SND; window.__lt.game = { R, G, S, vis, TERR, MISSIONS, refreshFog, select, command, onTap, endPlayerTurn, runSide, startGame, doUndo, terrAt, hex: HX, lookView, buildModel, refreshHighlights, hud, playerMove, makeVis, forceScreen, placeTap, doStrike, doFire, drive, saveBattle, savedBattle, resumeBattle, everSeen, fallen };
hud();
if (params.has('camp')) { if (params.get('camp') === 'fight') campFight(); else campScreen(); }
else if (params.has('resume')) resumeBattle(params.get('resume') === 'camp' ? 'camp' : 'single');
else if (params.has('menu')) menu();
else if (params.has('m') || AUTO) { const m = +(params.get('m') || 1), d = params.get('d') || 'normal'; if (params.has('pick') && !AUTO) forceScreen(m, d); else startGame(m, d, params.has('place')); }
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
function gameTick(dt) {
  camera.updateMatrixWorld();                  // so labels use this frame's camera, not last frame's
  for (const v of vis.values()) {
    const P = v.path;
    if (P) {
      const speed = (v.air ? 34 : v.u.ty.foot ? 9 : v.u.ty.fast ? 30 : 22) * spd();
      let step = speed * dt;
      while (step > 0 && P.i < P.pts.length - 1) {
        const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, left = L - P.seg;
        const want = Math.atan2(b.z - a.z, b.x - a.x);
        let dy = want - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw += dy * Math.min(1, dt * 9 * spd());
        if (step >= left) { step -= left; P.gone += left; P.i++; P.seg = 0; } else { P.seg += step; P.gone += step; step = 0; }
      }
      if (P.i >= P.pts.length - 1) { const e = P.pts[P.pts.length - 1]; v.x = e.x; v.z = e.z; }
      else { const a = P.pts[P.i], b = P.pts[P.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = P.seg / L; v.x = a.x + (b.x - a.x) * k; v.z = a.z + (b.z - a.z) * k; }
      if (Math.random() < dt * 12 * Math.min(2, spd()) && v.group.visible && !v.air && !v.u.ty.foot) NFX.dust((() => { const m = v.mem[Math.floor(Math.random() * v.mem.length)] || { ox: 0, oz: 0, yaw: v.yaw }, x = v.x + m.ox - Math.cos(m.yaw) * 1.3, z = v.z + m.oz - Math.sin(m.yaw) * 1.3; return { x, y: standY(x, z) + 0.3, z }; })(), { x: Math.cos(v.yaw), y: 0, z: Math.sin(v.yaw) }, roadDistAt(v.x, v.z) < 0.5);
      if (FENCES.length && !v.air && v.group.visible) for (const m of v.mem) { const x = v.x + m.ox, z = v.z + m.oz; if (nBord.dist(x, z) < 0.9 && breachFence(x, z)) for (let k = 0; k < 4; k++) NFX.dust({ x: x + (Math.random() - 0.5) * 1.6, y: height(x, z) + 0.3, z: z + (Math.random() - 0.5) * 1.6 }, { x: 0, y: 0, z: 1 }); }
      if (P.i >= P.pts.length - 1) { v.path = null; if (!P.last) v.halt = true; placeVis(v); P.done(); }
      else placeVis(v);
      if (camGoal && v.forceShow) camGoal = { x: v.x, z: v.z };
    }
    if (v.air) tickAir(v, dt);
    // turret slews toward its goal; shake on firing or being hit; suppressed units smoke a little and jitter
    if (!P && !S.busy && !v.wreck && v.turn == null) {        // a standing platoon turns in place to face the threat
      const d = Math.atan2(Math.sin(v.u.face - v.yaw), Math.cos(v.u.face - v.yaw));
      if (Math.abs(d) > 0.02) { v.yaw += d * Math.min(1, dt * 2.5 * Math.min(2, spd())); if (S.phase !== 'player') v.tYawGoal = 0; if (v.group.visible) placeVis(v); }
    }
    let kick = false; for (const m of v.mem) if (m.kick > 0) { m.kick = Math.max(0, m.kick - dt * 3.2); kick = true; }
    if (kick && !P) placeVis(v);
    if (v.hasTurret && !v.wreck) { const d = Math.atan2(Math.sin(v.tYawGoal - v.tYaw), Math.cos(v.tYawGoal - v.tYaw)); v.tYaw += d * Math.min(1, dt * 6 * Math.min(2, spd())); for (const m of v.mem) if (m.turret) m.turret.rotation.y = -v.tYaw; }
    if (v.shake > 0) { v.shake = Math.max(0, v.shake - dt); v.body.position.x = (Math.random() - 0.5) * v.shake * 0.5; v.body.position.z = (Math.random() - 0.5) * v.shake * 0.5; }
    else if (v.u.alive && R.morState(v.u) !== 'steady' && v.group.visible) {
      v.body.position.x = Math.sin(U.uTime.value * 23 + v.u.id) * 0.03;
      if (Math.random() < dt * 1.2) puff(v.x, (v.air ? v.fly : standY(v.x, v.z)) + 1.2, v.z, { color: 0x8f8a80, size: 1.2, life: 2, grow: 1.6, rise: 0.8, op: 0.45 });
    }
  }
  if (camGoal && !camAnim) {
    const k = Math.min(1, dt * 2.2 * Math.min(2, spd()));
    cam.tx += (camGoal.x - cam.tx) * k; cam.tz += (camGoal.z - cam.tz) * k;
    if (Math.hypot(camGoal.x - cam.tx, camGoal.z - cam.tz) < 0.5) camGoal = null;
  }
  tickFx(dt); tickWrecks(); tickCrashes(dt); tickJet(dt); SND.tick(dt);
  tickObjTags();
  const bw = Math.max(1.5, Math.min(5, cam.dist * 0.034));
  for (const v of vis.values()) {
    v.sp.scale.set(bw * 1.9, bw * 1.9 * 0.4375, 1); v.sp.position.y = (v.air ? v.fly - v.group.position.y + 1.6 : 2.0) + bw * 0.55;
    const idle = v.u.side === 'US' && S.phase === 'player' && v.u.done;
    v.sp.material.opacity = idle ? 0.5 : 1;
  }
}
