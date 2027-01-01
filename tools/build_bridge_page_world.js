
/* ============================================================
   1b. THE LAND, built from a map file: data/maps/<id>.json + heights (_h.bin) + woods (_f.bin).
       The page builds whichever map the mission names; the files come from tools/mapmaker/make_map.py.
       1 world unit = 12.5 m. -z is the enemy side, +z is yours. Every height and distance the game asks for comes from here.
   ============================================================ */
const MAP_OF = //@@MAP_OF@@;
const MAP_ID = (() => { const q = new URLSearchParams(location.search); let last = null; try { last = localStorage.getItem('af-battle-m'); } catch (e) {} return q.get('map') || MAP_OF[q.get('m') || last] || 'saale'; })();
const [MAPJ, HB, FB] = await Promise.all([fetch(`./data/maps/${MAP_ID}.json`).then((r) => r.json()),
  fetch(`./data/maps/${MAP_ID}_h.bin`).then((r) => r.arrayBuffer()).then((b) => new Uint16Array(b)), fetch(`./data/maps/${MAP_ID}_f.bin`).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))]);
const WINTER = !!MAPJ.winter, FJORD = !!MAPJ.fjord, NORWAY = MAPJ.nation === 'NO', AFGHAN = MAPJ.nation === 'AF', ARID = !!MAPJ.arid, HEATH = !!MAPJ.heath;      // a snowy map (tools/visual/winter.py), a fjord with mountains around it, Norwegian houses (tools/world_norway.js)
const DISTM = FJORD ? new Uint16Array(await fetch(`./data/maps/${MAP_ID}_d.bin`).then((r) => r.arrayBuffer())) : null;
if (FJORD) U.uFarV.value.set(1500, 570, 690);
const GN = MAPJ.size, GS = MAPJ.spacing, GR = MAPJ.half, MPU = MAPJ.mpu, VEX = MAPJ.vex;     // VEX: hills are stretched so they read from a tabletop camera
const BOARD = { hx: (MAPJ.board || [160, 177])[0], hz: (MAPJ.board || [160, 177])[1], hexW: 10 };   // 41 rows x 31-32 hexes (see tools/hex.js), hex = 10 units = 125 m
const gridV = (i, j) => HB[Math.max(0, Math.min(GN - 1, j)) * GN + Math.max(0, Math.min(GN - 1, i))] * 0.1 + MAPJ.base_m;
const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
function rawM(x, z) {                  // metres above sea level, smooth (Catmull-Rom) between the 25 m samples
  const fx = (x + GR) / GS, fz = (z + GR) / GS;
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const col = [];
  for (let dj = -1; dj <= 2; dj++) col.push(cr(gridV(i - 1, j + dj), gridV(i, j + dj), gridV(i + 1, j + dj), gridV(i + 2, j + dj), tx));
  return cr(col[0], col[1], col[2], col[3], tz);
}
const Yraw = (x, z) => (rawM(x, z) - MAPJ.ref_m) / MPU * VEX;

/* Distance to the nearest of a set of lines, and the height carried by its points. A 1-unit grid remembers the nearest
   point for every cell, so each question only looks at the two pieces of line beside that point. */
function nearLines(lines, step = 1) {
  const X = [], Z = [], Y = [], end = [];
  for (const l of lines) for (let i = 0; i < l.length; i++) {
    const a = l[i], b = l[i + 1]; if (!b) { X.push(a[0]); Z.push(a[1]); Y.push(a[2] || 0); end.push(1); break; }
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n; X.push(mix(a[0], b[0], t)); Z.push(mix(a[1], b[1], t)); Y.push(mix(a[2] || 0, b[2] || 0, t)); end.push(0); }
  }
  if (!X.length) return { dist: () => 99, y: () => -99, at: () => null, X, Z, Y, end };
  const H0 = 250, W = 501, g = new Int32Array(W * W).fill(-1), q = (i, j) => { const k = g[j * W + i]; return k; };
  for (let k = 0; k < X.length; k++) { const i = Math.round(X[k] + H0), j = Math.round(Z[k] + H0); if (i >= 0 && j >= 0 && i < W && j < W) g[j * W + i] = k; }
  const tryN = (i, j, a, b) => { if (a < 0 || b < 0 || a >= W || b >= W) return; const k = q(a, b); if (k < 0) return; const c = q(i, j), x = i - H0, z = j - H0;
    if (c < 0 || (X[k] - x) ** 2 + (Z[k] - z) ** 2 < (X[c] - x) ** 2 + (Z[c] - z) ** 2) g[j * W + i] = k; };
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < W; j++) { for (let i = 0; i < W; i++) { tryN(i, j, i - 1, j); tryN(i, j, i, j - 1); tryN(i, j, i - 1, j - 1); tryN(i, j, i + 1, j - 1); } for (let i = W - 1; i >= 0; i--) tryN(i, j, i + 1, j); }
    for (let j = W - 1; j >= 0; j--) { for (let i = W - 1; i >= 0; i--) { tryN(i, j, i + 1, j); tryN(i, j, i, j + 1); tryN(i, j, i + 1, j + 1); tryN(i, j, i - 1, j + 1); } for (let i = 0; i < W; i++) tryN(i, j, i - 1, j); }
  }
  let rd = 0, ry = 0, rk = 0, rt = 0;
  const seg = (k, x, z) => { if (k < 0 || k >= X.length - 1 || end[k]) return; const dx = X[k + 1] - X[k], dz = Z[k + 1] - Z[k], t = Math.max(0, Math.min(1, ((x - X[k]) * dx + (z - Z[k]) * dz) / (dx * dx + dz * dz || 1e-6)));
    const d = Math.hypot(x - X[k] - dx * t, z - Z[k] - dz * t); if (d < rd) { rd = d; ry = Y[k] + (Y[k + 1] - Y[k]) * t; rk = k; rt = t; } };
  const ask = (x, z) => { const k = q(Math.max(0, Math.min(W - 1, Math.round(x + H0))), Math.max(0, Math.min(W - 1, Math.round(z + H0)))); rd = Math.hypot(x - X[k], z - Z[k]); ry = Y[k]; rk = k; rt = 0; for (let o = -2; o < 2; o++) seg(k + o, x, z); };
  return { dist: (x, z) => { ask(x, z); return rd; }, y: (x, z) => { ask(x, z); return ry; }, both: (x, z, o) => { ask(x, z); o.d = rd; o.y = ry; return o; }, X, Z, Y, end };
}
const RIVERS = MAPJ.rivers, RHALF = RIVERS.length ? RIVERS[0].half : 1, W0 = RHALF - 1;      // W0: how much wider than a 2-unit river
const nRiv = nearLines(RIVERS.map((r) => r.pts)), nStr = nearLines(MAPJ.streams), nAuto = nearLines(MAPJ.autobahn), nRail = nearLines(MAPJ.rail), nBord = nearLines(MAPJ.border.length ? [MAPJ.border] : []), RUNWAY = MAPJ.runway || [], nRun = nearLines(RUNWAY);
const SEA = MAPJ.sea !== undefined, SEAY = 0, SANDB = SEA ? new Uint8Array(await fetch(`./data/maps/${MAP_ID}_s.bin`).then((r) => r.arrayBuffer())) : null;
const sandAt = (x, z) => { if (!SEA) return 0; const a = Math.max(0, Math.min(418, x + 209.5)), b = Math.max(0, Math.min(458, z + 229.5)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = (p, r) => SANDB[(j + r) * 420 + i + p] / 255; return mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v); };
const HEATHB = HEATH ? new Uint8Array(await fetch(`./data/maps/${MAP_ID}_e.bin`).then((r) => r.arrayBuffer())) : null;      // open heath, one value per 1-unit cell (tools/world_heath.js)
const heathAt = (x, z) => { if (!HEATH) return 0; const a = Math.max(0, Math.min(418, x + 209.5)), b = Math.max(0, Math.min(458, z + 229.5)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = (p, r) => HEATHB[(j + r) * 420 + i + p] / 255; return Math.min(1, mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v) * 1.4); };
const riverDist = (x, z) => SEA ? (Yraw(Math.max(-GR + 1, Math.min(GR - 1, x)), Math.max(-GR + 1, Math.min(GR - 1, z))) < 0 ? 0 : 99) : Math.max(0, nRiv.dist(x, z) - W0), streamDist = nStr.dist, autoDist = nAuto.dist, railDist = nRail.dist, borderDist = nBord.dist;     // riverDist is measured as if every river were 2 units wide
const airfield = (x, z, pad = 0) => RUNWAY.length && (nRun.dist(x, z) < 6.5 + pad || (MAPJ.apron || []).some((P) => inPoly(P, x, z)) || nTaxi.dist(x, z) < 2.5 + pad);      // mown grass and asphalt: no crops, bales or fences
const nShelf = MAPJ.shelf ? nearLines(MAPJ.shelf) : null;      // mountain roads: the road's own height, cut into the slope (tools/mapmaker/make_mountain_map.py)
const nTaxi = nearLines(MAPJ.taxi || []);
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const PONDS = MAPJ.ponds.map((P) => { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2; return { P, cx, cz, r: Math.max(...P.map((p) => Math.hypot(p[0] - cx, p[1] - cz))), y: Math.min(...P.map((p) => Yraw(p[0], p[1]))) - 0.05 }; });
const pondAt = (x, z, pad = 0) => PONDS.find((p) => Math.hypot(x - p.cx, z - p.cz) < p.r + pad && (inPoly(p.P, x, z) || pad && p.P.some((q) => Math.hypot(q[0] - x, q[1] - z) < pad)));
const pondEdge = (x, z) => {          // distance to the nearest pond's shore (negative on the water) and that pond, or nothing further than 3 out
  let best = 9, at = null; for (const p of PONDS) { if (Math.hypot(x - p.cx, z - p.cz) > p.r + 3) continue; let d = 9; for (let i = 0, j = p.P.length - 1; i < p.P.length; j = i++) { const [ax, az] = p.P[j], ux = p.P[i][0] - ax, uz = p.P[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(ax + ux * t - x, az + uz * t - z)); } if (inPoly(p.P, x, z)) d = -d; if (d < best) { best = d; at = p; } }
  return at && best < 3 ? [best, at] : null;
};
const MARSH = MAPJ.marsh || [], marshAt = (x, z) => MARSH.some((P) => inPoly(P, x, z));
const waterY = (x, z) => SEA ? SEAY : (RIVERS.length ? nRiv.y(x, z) - 0.2 : -99);       // level of the nearest river, wherever you ask
const waterAt = (x, z) => { const p = PONDS.length && pondAt(x, z); return p ? p.y : riverDist(x, z) < 1.8 ? waterY(x, z) : -99; };     // water surface right here, or nothing

/* bridges: a straight deck from a to b. deckAt tells whether a point is on one, and how high it is. */
/* the long bridge at Bardufoss came as two decks with a gap between them (the owner, 1 Jan): one crossing, one deck */
if (MAPJ.id === 'bardufoss') for (let i = 0; i + 1 < MAPJ.bridges.length; i++) { const p = MAPJ.bridges[i], q = MAPJ.bridges[i + 1]; if (Math.hypot(q.a[0] - p.b[0], q.a[1] - p.b[1]) < 4) { p.b = q.b; MAPJ.bridges.splice(i + 1, 1); } }
const BRIDGES = MAPJ.bridges.map((b) => ({ ...b, len: Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), ux: (b.b[0] - b.a[0]) / Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), uz: (b.b[1] - b.a[1]) / Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), x: (b.a[0] + b.b[0]) / 2, z: (b.a[1] + b.b[1]) / 2 }));
const alongBridge = (b, x, z) => { const dx = x - b.a[0], dz = z - b.a[1]; return [dx * b.ux + dz * b.uz, -dx * b.uz + dz * b.ux]; };
const nearBridge = (x, z, r) => BRIDGES.some((b) => { const [s, o] = alongBridge(b, x, z); return s > -r && s < b.len + r && Math.abs(o) < r; });
const BX = BRIDGES.length ? BRIDGES[0].x : 0, BZ = BRIDGES.length ? BRIDGES[0].z : 0;          // the main bridge
const _g = { d: 0, y: 0 };
function heightBase(x, z) {
  let h = Yraw(x, z);
  if (MAPJ.streams.length) { const d = nStr.dist(x, z); if (d < 1.5) h -= 0.4 * (1 - smooth(0.25, 1.5, d)) * smooth(0.6, 1.3, roadDistAt(x, z)); }
  if (RIVERS.length) {
    const d = riverDist(x, z);
    if (d < 4) { const wy = waterY(x, z), bank = wy - 0.18 + 0.75 * smooth(0.5, 1.7, d) + 0.45 * smooth(1.7, 6, d); h = mix(h, bank, 1 - smooth(1.4, 4.0, d)); }      // a gentle bank that meets the real ground further out
  }
  for (const q of MAPJ.fords) { const d = Math.hypot(q.x - x, q.z - z); if (d < 9) h = mix(h, Math.min(h, waterY(x, z) + 0.35 + d * 0.14), 1 - smooth(4, 9, d)); }      // the banks are worn down where vehicles go in
  if (MAPJ.autobahn.length) { nAuto.both(x, z, _g); if (_g.d < 4.5) { let w = 1 - smooth(1.5, 4.5, _g.d); for (const b of BRIDGES) if (b.kind === 'autobahn') { const [s, o] = alongBridge(b, x, z); if (Math.abs(o) < 7) w *= Math.max(1 - smooth(0, 0.8, s), smooth(b.len - 0.8, b.len, s)); if (s > 0 && s < b.len) h = mix(h, Math.min(h, mix(_g.y - 0.9, _g.y, w)), 1 - smooth(1.6, 4.2, Math.abs(o))); } h = mix(h, _g.y, w); } }      // the hillside stays below the deck, or grass covers the road where it meets the bridge
  if (MAPJ.rail.length) { nRail.both(x, z, _g); if (_g.d < 1.7) h = mix(h, _g.y + 0.25, 1 - smooth(0.45, 1.7, _g.d)); }
  if (nShelf) { nShelf.both(x, z, _g); if (_g.d < 3.4) h = mix(h, _g.y, 1 - smooth(0.7, 3.4, _g.d)); }
  if (RUNWAY.length) { nRun.both(x, z, _g); if (_g.d < 7) h = mix(h, _g.y, 1 - smooth(2.4, 7, _g.d)); }
  if (PONDS.length) { const e = pondEdge(x, z); if (e) h = mix(h, e[1].y - 0.06 - 0.24 * smooth(0, 1.2, -e[0]) + 0.3 * smooth(0, 1.6, e[0]), 1 - smooth(0.8, 3, e[0])); }      // a low bank all around: the water never stands above the ground beside it
  return h;
}
const RX0 = -200, RZ0 = -220, RW_U = 400, RH_U = 440, RRES = 3;     // texture covers 400 x 440 units at 3 texels per unit
const RTW = RW_U * RRES, RTH = RH_U * RRES;
const roadMain = new Float32Array(RTW * RTH).fill(1), roadSide = new Float32Array(RTW * RTH).fill(1);
function spline(pts, step = 0.4) {
  const out = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]), n = Math.max(2, Math.ceil(seg / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([cr(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0], t), cr(P(i - 1)[1], P(i)[1], P(i + 1)[1], P(i + 2)[1], t)]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function paint(arr, line) {
  for (let s = 0; s < line.length - 1; s++) {
    const [ax, az] = line[s], [bx, bz] = line[s + 1];
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - 1.1 - RX0) * RRES)), i1 = Math.min(RTW - 1, Math.ceil((Math.max(ax, bx) + 1.1 - RX0) * RRES));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - 1.1 - RZ0) * RRES)), j1 = Math.min(RTH - 1, Math.ceil((Math.max(az, bz) + 1.1 - RZ0) * RRES));
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-6;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = RX0 + (i + 0.5) / RRES, pz = RZ0 + (j + 0.5) / RRES;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
      const d = Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
      const k = j * RTW + i; if (d < arr[k]) arr[k] = d;
    }
  }
}

for (const l of MAPJ.main) paint(roadMain, l); for (const l of MAPJ.side) paint(roadSide, l);
const roadDistAt = (x, z) => {
  const i = Math.floor((x - RX0) * RRES), j = Math.floor((z - RZ0) * RRES);
  if (i < 0 || j < 0 || i >= RTW || j >= RTH) return 9;
  const d = Math.min(roadMain[j * RTW + i], roadSide[j * RTW + i]); return MAPJ.autobahn.length ? Math.min(d, Math.max(0, nAuto.dist(x, z) - 1.2)) : d;
};
/* villages: TOWNS lists them; VIL is the first, which some of the set dressing gathers around */
const TOWNS = MAPJ.towns.map((t) => ({ r: 6, ...t, y: 0 })); if (!TOWNS.length) TOWNS.push({ name: '', x: 999, z: 999, r: 1, y: 0 });
for (const t of TOWNS) t.y = heightBase(t.x, t.z);
const VIL = TOWNS[0], FLAT = TOWNS.filter((t) => t.flat);
const townN = (x, z) => { let m = 9; for (const t of FLAT) m = Math.min(m, Math.hypot(x - t.x, z - t.z) / t.r); return m; };     // 0 in the middle of a laid-out village, 1 at its edge
function height(x, z) {
  let h = heightBase(x, z);
  for (const t of FLAT) h = mix(h, t.y, 1 - smooth(t.r * 0.55, t.r * 1.15, Math.hypot(x - t.x, z - t.z)));
  return h;
}
for (const b of BRIDGES) { b.ya = height(b.a[0], b.a[1]); b.yb = height(b.b[0], b.b[1]); if (b.kind === 'stone' || b.kind === 'fjord') { b.ya = b.yb = Math.max(waterY(b.x, b.z) + (MAPJ.id === 'bardufoss' ? 0.52 : 1.0), b.ya + 0.12, b.yb + 0.12); }
  if (b.kind === 'fjord') b.ramps = [-1, 1].map((e) => { const end = e < 0 ? b.a : b.b, at = (d) => height(end[0] + b.ux * e * d, end[1] + b.uz * e * d); for (let d = 0.6; d < 7; d += 0.2) if (b.ya - at(d) <= d * 0.145) return { L: d, y: at(d) }; return null; }); }      // earth ramps up to the deck, drawn in tools/world_bridges.js
const deckAt = (x, z) => { for (const b of BRIDGES) { if (b.out) continue; const [s, o] = alongBridge(b, x, z); if (s >= -0.2 && s <= b.len + 0.2 && Math.abs(o) < b.width / 2 + 0.6) return mix(b.ya, b.yb, Math.max(0, Math.min(1, s / b.len))); if (b.ramps && Math.abs(o) < b.width / 2 + 0.3) { const q = s < 0 ? b.ramps[0] : b.ramps[1], d = s < 0 ? -s : s - b.len; if (q && d > 0 && d < q.L) return mix(b.ya, q.y, d / q.L); } } return -99; };
const standY = (x, z) => Math.max(height(x, z), BRIDGES.length ? deckAt(x, z) : -99);          // where a vehicle's tracks are: the ground, or the bridge deck
const slopeAt = (x, z) => { const e = 0.8; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); };
const roadA = MAPJ.main.length ? spline(MAPJ.main[0]) : [[0, 0], [1, 0]];         // the longest road: poles, sign and carts go along it
const [farmX, farmZ] = MAPJ.farm || [VIL.x, VIL.z];

const LOTC = new Map(); for (const l of MAPJ.lots) { const k = Math.floor(l[0] / 3) * 1000 + Math.floor(l[1] / 3); LOTC.set(k, (LOTC.get(k) || 0) + (l[8] === 'cityrow' ? l[3] / 14 : l[8] ? 3 : 1)); }
const CITY = MAPJ.lots.some((l) => l[8]);      // a city map: closed rows and landmarks from neon/hof.js, named in the map file
const cityAt = (x, z) => { let m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m += builtUp(x + a * 3, z + b * 3); for (const l of MAPJ.lots) if (l[8] === 'hbf') { const dx = x - l[0], dz = z - l[1], c = Math.cos(l[2]), s = Math.sin(l[2]), a = Math.abs(dx * c - dz * s), b = -(dx * s + dz * c); if (a < 15 && b > -2 && b < 14.5) return smooth(15, 12, a) * smooth(14.5, 13, b); }      /* the station's tracks lie on gravel */ return smooth(1.6, 6.5, m / 9); };      // 0 = green, 1 = paved from wall to wall
const builtUp = (x, z) => { let n = 0; const i = Math.floor(x / 3), j = Math.floor(z / 3); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += LOTC.get((i + a) * 1000 + j + b) || 0; return n; };      // houses within about 50 m
const roadTex = (() => {      // distances to: main road, track (within 1 unit), autobahn, railway (within 2 units)
  const data = new Uint8Array(RTW * RTH * 4).fill(255);
  for (let k = 0; k < RTW * RTH; k++) { const sd = roadSide[k], st = MAPJ.yards && sd < 0.9 && builtUp(RX0 + (k % RTW + 0.5) / RRES, RZ0 + (Math.floor(k / RTW) + 0.5) / RRES) >= 5 ? Math.min(1, sd + 0.09) : 1; data[k * 4] = Math.round(Math.min(roadMain[k], st) * 255); data[k * 4 + 1] = Math.round(sd * 255); }      // side streets between houses are asphalt too, a little narrower
  for (const [n, ch] of [[nAuto, 2], [nRail, 3]]) if (n.X.length) for (let j = 0; j < RTH; j++) for (let i = 0; i < RTW; i++) { const x = RX0 + (i + 0.5) / RRES, z = RZ0 + (j + 0.5) / RRES; if (ch === 2 && BRIDGES.some((b) => { if (b.kind !== 'autobahn') return false; const [s, o] = alongBridge(b, x, z); return s > 0.6 && s < b.len - 0.6 && Math.abs(o) < 6; })) continue; data[(j * RTW + i) * 4 + ch] = Math.round(Math.min(1, n.dist(x, z) / 2) * 255); }
  const t = new THREE.DataTexture(data, RTW, RTH);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
})();
U.uRoadTex.value = roadTex;

/* Woods, one value per 1-unit cell, from the map file. Real maps get their roads, water and yards cut out here. */
const FG_X0 = -210, FG_Z0 = -230, FG_W = 420, FG_H = 460;
const forestGrid = new Float32Array(FG_W * FG_H), REAL = !!MAPJ.centre;
{
  const yard = new Uint8Array(FG_W * FG_H);
  if (REAL) for (const l of MAPJ.lots) { const i0 = Math.floor(l[0] - FG_X0), j0 = Math.floor(l[1] - FG_Z0); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i0 + i >= 0 && j0 + j >= 0 && i0 + i < FG_W && j0 + j < FG_H) yard[(j0 + j) * FG_W + i0 + i] = 1; }
  for (let j = 0; j < FG_H; j++) for (let i = 0; i < FG_W; i++) {
    const k = j * FG_W + i; let f = FB[k] / 255; if (!REAL) { forestGrid[k] = f; continue; }
    f = smooth(0.3, 0.6, f); if (!f) continue; const x = FG_X0 + i + 0.5, z = FG_Z0 + j + 0.5;
    f *= yard[k] ? 0 : smooth(1.6, 2.4, riverDist(x, z)) * smooth(0.5, 1.0, roadDistAt(x, z)) * smooth(0.5, 1.0, nStr.dist(x, z)) * smooth(0.8, 1.6, nRail.dist(x, z)) * (nearBridge(x, z, 2.2) ? 0 : 1);
    forestGrid[k] = f;
  }
}
function forestAmount(x, z) {
  const i = Math.floor(x - FG_X0), j = Math.floor(z - FG_Z0); if (SEA && riverDist(x, z) < 1) return 0;
  if (i < 0 || j < 0 || i >= FG_W || j >= FG_H) return smooth(0.3, 0.5, vnoise(x * 0.05, z * 0.05)) * 0.9;   // far land: mostly wooded
  return forestGrid[j * FG_W + i];
}
