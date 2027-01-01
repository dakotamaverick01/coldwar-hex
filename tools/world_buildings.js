
const GLSL_BUILDING = /* glsl */`{
  vec2 w = vBUv; float t = floor(vBMat.x + 0.5), len = floor(vBMat.y * 200.0 + 0.5) / 200.0 + 0.0013, fl = floor(vBMat.z + 0.5), sb = vBMat.w;      // whole numbers again: tiny errors between corners used to eat holes in the windows
  float fw = max(fwidth(w.x), fwidth(w.y)) + 1e-4;
  float det = 1.0 - smoothstep(0.05, 0.25, fw);        // fine detail fades where it would shimmer
  float det2 = 1.0 - smoothstep(0.2, 0.7, fw);         // windows stay visible further out
  vec3 c = diffuseColor.rgb;
  float nz = lt_noise(w * 2.7 + vWPos.xz * 3.0);
  float yy = w.y - sb;
  if (t < 1.5) {                                       // plaster, optionally with a timber frame
    c *= 0.92 + 0.12 * nz;
    c *= 1.0 - 0.22 * (1.0 - smoothstep(0.35, 1.0, w.y));       // splash dirt along the base
    if (t > 0.5) {
      float bay = 1.3, u = fract(w.x / bay), bx = u * bay, bi = floor(w.x / bay), nb = floor(len / bay);
      float post = min(bx, bay - bx);
      float ry = mod(yy, 2.7);
      float rail = min(min(abs(ry - 0.1), abs(ry - 2.6)), abs(ry - 0.92));
      float br = 9.0;
      if (bi < 0.5) br = abs(bx - (ry - 0.1) * 0.5) * 0.9;
      else if (bi > nb - 1.5) br = abs((bay - bx) - (ry - 0.1) * 0.5) * 0.9;
      else if (mod(bi, 3.0) < 0.5 && ry > 0.95) br = abs(bx - (ry - 0.95) * 0.75) * 0.8;
      float tm = min(min(post - 0.085, rail - 0.085), br - 0.07);
      float timber = 1.0 - smoothstep(-0.006, 0.006 + fw, tm);
      c = mix(c, vTimber * (0.85 + 0.3 * nz), timber * det);
      c = mix(c, mix(c, vTimber, 0.25), 1.0 - det);
    }
  } else if (t < 2.5) {                                // vertical boards
    float pb = w.x / 0.22, bid = floor(pb), pu = fract(pb);
    float gap = 1.0 - smoothstep(0.0, 0.07, min(pu, 1.0 - pu));
    c *= (0.82 + 0.32 * lt_hash(vec2(bid, 3.0))) * (0.9 + 0.2 * lt_noise(vec2(bid * 3.1, w.y * 1.7)));
    c *= 1.0 - 0.45 * gap * det;
    c *= 1.0 - 0.25 * (1.0 - smoothstep(0.3, 1.2, w.y));
  } else if (t < 3.5) {                                // rough stone blocks
    float row = floor(w.y / 0.34), bxs = w.x / 0.6 + 0.5 * mod(row, 2.0);
    float bu = fract(bxs), bv = fract(w.y / 0.34);
    float mortar = 1.0 - smoothstep(0.0, 0.08, min(min(bu, 1.0 - bu) * 0.6, min(bv, 1.0 - bv) * 0.34));
    c *= 0.8 + 0.35 * lt_hash(vec2(floor(bxs), row));
    c = mix(c, vec3(0.42, 0.40, 0.36), mortar * 0.6 * det);
  } else if (t < 4.5) {                                // painted sheet metal: wide even ribs, rust runs, a strip of roof light under the eaves
    float rb = abs(fract(w.x / 0.9) - 0.5) * 2.0;
    c *= 0.94 + 0.10 * lt_noise(vec2(w.x * 0.35, 3.0));
    c *= 1.0 - 0.20 * (1.0 - smoothstep(0.0, 0.16 + fw, rb)) * det2;
    c = mix(c, vec3(0.20, 0.10, 0.05), 0.35 * smoothstep(0.62, 0.95, lt_noise(vec2(w.x * 1.7, w.y * 0.14 + 7.0))));
    c *= 1.0 - 0.30 * (1.0 - smoothstep(0.3, 1.4, w.y));
    if (fl > 15.5) c = mix(c, vec3(0.46, 0.50, 0.46), smoothstep(6.0 - fw, 6.0 + fw, w.y) * (1.0 - smoothstep(6.9 - fw, 6.9 + fw, w.y)) * 0.85);
  } else if (t < 11.5) {                               // roof tiles (10) or slate (11)
    float rh = t > 10.5 ? 0.2 : 0.33, tw = t > 10.5 ? 0.3 : 0.24;
    float row = floor(w.y / rh), rv = fract(w.y / rh);
    float txs = w.x / tw + 0.5 * mod(row, 2.0), tu = fract(txs);
    c *= 0.82 + 0.3 * lt_hash(vec2(floor(txs), row));
    c *= mix(1.0, 0.68 + 0.32 * smoothstep(0.0, 0.55, rv), det);
    c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.07, min(tu, 1.0 - tu))) * det;
    c = mix(c, c * vec3(0.7, 0.78, 0.55), smoothstep(0.55, 0.85, lt_noise(w * 0.7 + 3.0)) * 0.5);   // moss and age
  } else if (t < 12.5) {                               // brick chimney
    float row = floor(w.y / 0.09), bu = fract(w.x / 0.25 + 0.5 * mod(row, 2.0)), bv = fract(w.y / 0.09);
    c *= 0.85 + 0.25 * lt_hash(vec2(floor(w.x / 0.25), row));
    c = mix(c, vec3(0.3), (1.0 - smoothstep(0.0, 0.12, min(bv, 1.0 - bv))) * 0.4 * det);
  } else if (t < 14.5) {                               // stacked logs, cut ends showing
    vec2 q = fract(w / 0.2) - 0.5; float id = lt_hash(floor(w / 0.2));
    float r = length(q);
    c *= 0.75 + 0.4 * id;
    c = mix(c, c * 1.45 + vec3(0.03, 0.02, 0.0), (1.0 - smoothstep(0.3, 0.38, r)) * det);
    c *= 1.0 - 0.5 * (smoothstep(0.38, 0.48, r)) * det;
  } else {                                             // manure heap
    c *= 0.7 + 0.5 * nz;
  }
  // windows, shutters and doors on plaster, timber and stone walls
  if (t < 3.5 && bHas(fl, 1.0) + bHas(fl, 8.0) > 0.5 && yy > 0.0) {
    bool tall = bHas(fl, 16.0) > 0.5;
    float sp = tall ? 3.6 : 2.4;
    float k = max(1.0, floor((len - 1.6) / sp) + 1.0);
    float off = (len - (k - 1.0) * sp) * 0.5;
    float i = clamp(floor((w.x - off) / sp + 0.5), 0.0, k - 1.0);
    float dx = abs(w.x - (off + i * sp));
    bool door = bHas(fl, 8.0) > 0.5 && sb < 0.5 && abs(i - floor(k * 0.5)) < 0.5;
    bool win = bHas(fl, 1.0) > 0.5;
    float wy0 = door ? 0.0 : (tall ? 1.8 : 0.85), wy1 = door ? 2.2 : (tall ? 5.6 : 2.0), hw = door ? 0.6 : (tall ? 0.7 : 0.45);
    if (door || win) {
      float aa = fw * 0.7, inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(wy0 - aa, wy0 + aa, yy) * (1.0 - smoothstep(wy1 - aa, wy1 + aa, yy));
      if (tall) inW *= step(length(vec2(dx / hw, max(0.0, yy - (wy1 - hw)) / hw)), 1.0);     // round-topped church windows
      float inner = (1.0 - smoothstep(hw - 0.08 - aa, hw - 0.08 + aa, dx)) * smoothstep(wy0 + 0.08 - aa, wy0 + 0.08 + aa, yy) * (1.0 - smoothstep(wy1 - 0.08 - aa, wy1 - 0.08 + aa, yy));
      vec3 glass = vec3(0.025, 0.032, 0.04) + vec3(0.05, 0.06, 0.07) * smoothstep(wy0, wy1, yy);
      vec3 wood = vec3(0.10, 0.065, 0.04) * (0.8 + 0.4 * nz);
      float mull = ((1.0 - smoothstep(0.035, 0.035 + aa, dx)) + (1.0 - smoothstep(0.035, 0.035 + aa, abs(yy - mix(wy0, wy1, 0.55))))) * (1.0 - smoothstep(0.06, 0.16, fw));
      vec3 wc = door ? mix(wood * 0.75, wood, inner) : mix(vec3(0.78, 0.76, 0.7), glass, inner * (1.0 - clamp(mull, 0.0, 1.0)));
      c = mix(c, wc, inW * det2);
      if (bHas(fl, 2.0) > 0.5 && !door) {
        float sh = step(hw + 0.02, dx) * step(dx, hw + 0.46) * step(wy0, yy) * step(yy, wy1);
        float slat = 0.85 + 0.15 * step(0.5, fract(yy / 0.12));
        c = mix(c, vec3(0.05, 0.12, 0.06) * slat, sh * det2);
      }
    }
  }
  // barn gate: big plank doors with a Z brace
  if (bHas(fl, 4.0) > 0.5) {
    float gx = abs(w.x - len * 0.5);
    float inG = step(gx, 1.9) * step(yy, 3.8) * step(0.0, yy);
    float zb = min(min(abs(yy - 0.4), abs(yy - 3.4)), abs((w.x - len * 0.5 + 1.9) * 0.8 - (yy - 0.4)));
    c = mix(c, c * 0.62, inG);
    c = mix(c, vTimber, inG * (1.0 - smoothstep(0.08, 0.1 + fw, zb)) * det);
  }
  diffuseColor.rgb = c;
}`;

/* ============================================================
   8. BUILDINGS KIT: a Franconian farm village, made entirely by code (shared by every map)
      Courtyard farms (half-timbered house, plank barn, stone stable, woodpile, henhouse, outhouse,
      manure heap) laid out along the roads, plus a church with a pointed spire.
      All buildings are merged into one mesh; timber frames, windows, shutters, doors, roof tiles,
      planks and stonework are painted per pixel by the building shader below.
   ============================================================ */
const MU = 1 / MPU;                                    // metres -> world units
const BT = { PLASTER: 0, TIMBER: 1, PLANKS: 2, STONE: 3, METAL: 4, TILE: 10, SLATE: 11, BRICK: 12, LOGS: 14, MUCK: 15 };
const BF = { WIN: 1, SHUT: 2, GATE: 4, DOOR: 8, TALL: 16 };
const BLD = { pos: [], nor: [], uv: [], col: [], mat: [], tim: [] };
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _vn = new THREE.Vector3();
function bTri(a, b, c, ua, ub, uc, col, mat, tim) {
  _v1.subVectors(b, a); _v2.subVectors(c, a); _vn.crossVectors(_v1, _v2).normalize();
  for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) {
    BLD.pos.push(p.x, p.y, p.z); BLD.nor.push(_vn.x, _vn.y, _vn.z); BLD.uv.push(u[0], u[1]);
    BLD.col.push(col.r, col.g, col.b); BLD.mat.push(mat[0], mat[1], mat[2], mat[3]); BLD.tim.push(tim.r, tim.g, tim.b);
  }
}
function bQuad(a, b, c, d, ua, ub, uc, ud, col, mat, tim) { bTri(a, b, c, ua, ub, uc, col, mat, tim); bTri(a, c, d, ua, uc, ud, col, mat, tim); }
// a local frame: metres, origin at (x, baseY, z) in world units, rotated by yaw
function bFrame(x, z, y, yaw) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  return (lx, ly, lz) => new THREE.Vector3(x + (lx * cs + lz * sn) * MU, y + ly * MU, z + (-lx * sn + lz * cs) * MU);
}
function groundBase(P, hx, hz, up = 0) {       // lowest ground under the four corners; up = how far to lift toward the highest one, so a long building on a slope is not half buried
  let m = 1e9, M = -1e9;
  for (const [a, b] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [0, 0]]) { const p = P(a, 0, b); const h = height(p.x, p.z); m = Math.min(m, h); M = Math.max(M, h); }
  return m + (M - m) * up;
}
// walls of a box between heights y0 and y1 (metres); four sides, uv in metres
function bWalls(P, L, B, y0, y1, type, flagsLong, flagsEnd, col, tim, sb = y0) {
  const x = L / 2, z = B / 2;
  const sides = [
    [[-x, z], [x, z], L, flagsLong], [[x, -z], [-x, -z], L, flagsLong],
    [[x, z], [x, -z], B, flagsEnd], [[-x, -z], [-x, z], B, flagsEnd],
  ];
  for (const [[ax, az], [bx, bz], len, fl] of sides) {
    bQuad(P(ax, y0, az), P(bx, y0, bz), P(bx, y1, bz), P(ax, y1, az), [0, y0], [len, y0], [len, y1], [0, y1], col, [type, len, fl, sb], tim);
  }
}
const REAL_MAP = !!MAPJ.centre;
/* A gable-roofed building. Ridge runs along local x. storeys: [{h, type, flagsLong, flagsEnd}] from the plinth up. */
function gableBuilding(o) {
  const P0 = bFrame(o.x, o.z, 0, o.yaw);
  const base = groundBase(P0, o.L / 2, o.B / 2, REAL_MAP ? 0.6 : 0), low = groundBase(P0, o.L / 2, o.B / 2);
  const P = bFrame(o.x, o.z, base, o.yaw);
  const tim = o.timber || lin(0x4a2e1e), col = o.wall || lin(0xe6e0d0), roofCol = o.roof || lin(0x8a3a24);
  bWalls(P, o.L, o.B, -2.0 - (base - low) / MU, 0.35, BT.STONE, 0, 0, lin(0x8f887a), tim);                   // stone plinth, runs into the ground
  let y = 0.35;
  for (const s of o.storeys) { bWalls(P, o.L, o.B, y, y + s.h, s.type, s.flagsLong || 0, s.flagsEnd || 0, s.col || col, tim, y); y += s.h; }
  const H = y, pitch = THREE.MathUtils.degToRad(o.pitch || 50), ov = o.over ?? 0.45, t = Math.tan(pitch);
  const Hr = H + (o.B / 2) * t, He = H - ov * t;
  const top = o.storeys[o.storeys.length - 1];
  const gt = o.gableType ?? top.type;
  for (const sx of [1, -1]) {      // gable triangles, painted like the top storey
    const a = P(sx * o.L / 2, H, sx * o.B / 2), b = P(sx * o.L / 2, H, -sx * o.B / 2), c = P(sx * o.L / 2, Hr, 0);
    bTri(a, b, c, [0, H], [o.B, H], [o.B / 2, Hr], top.col || col, [gt, o.B, o.gableFlags || 0, H], tim);
  }
  const xr = o.L / 2 + ov, sl = (o.B / 2 + ov) / Math.cos(pitch);
  const rt = o.roofType ?? BT.TILE;
  bQuad(P(-xr, He, o.B / 2 + ov), P(xr, He, o.B / 2 + ov), P(xr, Hr, 0), P(-xr, Hr, 0), [0, 0], [2 * xr, 0], [2 * xr, sl], [0, sl], roofCol, [rt, 2 * xr, 0, 0], tim);
  bQuad(P(xr, He, -o.B / 2 - ov), P(-xr, He, -o.B / 2 - ov), P(-xr, Hr, 0), P(xr, Hr, 0), [0, 0], [2 * xr, 0], [2 * xr, sl], [0, sl], roofCol, [rt, 2 * xr, 0, 0], tim);
  let chimTop = null;
  if (o.chimney) {
    const cx = o.L * 0.22, cz = -0.6, ch = Hr + 1.1;
    const Pc = bFrame(P(cx, 0, cz).x, P(cx, 0, cz).z, base, o.yaw);
    bWalls(Pc, 0.6, 0.6, H, ch, BT.BRICK, 0, 0, lin(0x8a4a38), tim);
    bQuad(Pc(-0.3, ch, 0.3), Pc(0.3, ch, 0.3), Pc(0.3, ch, -0.3), Pc(-0.3, ch, -0.3), [0, 0], [0.6, 0], [0.6, 0.6], [0, 0.6], lin(0x2a2522), [BT.BRICK, 0.6, 0, 0], tim);
    chimTop = Pc(0, ch, 0);
  }
  return { base, chimTop, P, H, Hr };
}
function boxThing(x, z, yaw, L, B, h, type, col, topType = type, topCol = col) {   // woodpiles, manure heaps
  const P0 = bFrame(x, z, 0, yaw), base = groundBase(P0, L / 2, B / 2), P = bFrame(x, z, base, yaw), tim = lin(0x3a2a1e);
  bWalls(P, L, B, -0.5, h, type, 0, 0, col, tim, -0.5);
  bQuad(P(-L / 2, h, B / 2), P(L / 2, h, B / 2), P(L / 2, h, -B / 2), P(-L / 2, h, -B / 2), [0, 0], [L, 0], [L, B], [0, B], topCol, [topType, L, 0, 0], tim);
}
function pyramid(P, w, y0, y1, type, col, tim) {   // a four-sided spire
  const h = w / 2, apex = P(0, y1, 0), sl = Math.hypot(h, y1 - y0);
  for (const [a, b] of [[[-h, h], [h, h]], [[h, h], [h, -h]], [[h, -h], [-h, -h]], [[-h, -h], [-h, h]]]) {
    bTri(P(a[0], y0, a[1]), P(b[0], y0, b[1]), apex, [0, 0], [w, 0], [w / 2, sl], col, [type, w, 0, 0], tim);
  }
}

/* ---- village plan (runs before trees and fields, so they keep clear of the farms) ---- */
const lots = [];
for (const [x, z, yaw, L, B, kind, r, seed, as] of MAPJ.lots) lots.push({ x, z, yaw, L, B, kind, as, r: r || Math.hypot(L, B) / 2 / MPU, seed: seed ?? hash2(Math.round(x * 7), Math.round(z * 7)) });     // farms and houses, from the map file
for (const l of lots) { l.area = (l.L * l.B) / 100; l.mx = l.x; l.mz = l.z; }       // built-up size as mapped: the rules count this, whatever the drawing below trims away
/* Footprints come as the smallest rectangle around each real house, so angled and L-shaped houses run into each other. Line neighbors up, then cut
   the smaller of two overlapping houses back to the wall of the bigger one, or drop it when less than half would be left. */
const STREET_SOLIDS = [];                              // { x, z, r }: street pieces a vehicle has to drive around (tools/ground_moves.js reads it, world_town.js fills it)
if (MAPJ.centre) {
  const own = lots.filter((l) => l.L && ['house', 'barn', 'shed', 'church'].includes(l.kind)), G = new Map(), gk = (x, z) => Math.floor(x / 6) * 1000 + Math.floor(z / 6), H = Math.PI / 2;
  for (const l of own) { const k = gk(l.x, l.z); (G.get(k) || G.set(k, []).get(k)).push(l); }
  const about = (l) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const m of G.get(gk(l.x + i * 6, l.z + j * 6)) || []) if (m !== l && !m.gone && Math.hypot(m.x - l.x, m.z - l.z) < m.r + l.r) o.push(m); return o; };
  const heavy = (l) => l.L * l.B + (l.as && l.as !== 'cityrow' ? 1e6 : l.kind === 'church' ? 1e5 : 0), order = own.slice().sort((a, b) => heavy(b) - heavy(a));
  for (const l of order) { const b = about(l).filter((m) => heavy(m) > heavy(l)).sort((p, q) => Math.hypot(p.x - l.x, p.z - l.z) - Math.hypot(q.x - l.x, q.z - l.z))[0]; if (!b) continue; const d = l.yaw - b.yaw, off = d - Math.round(d / H) * H; if (Math.abs(off) < 0.16) l.yaw -= off; }
  for (let round = 0; round < 3; round++) for (const l of order) { if (l.gone || l.kind === 'church' || l.as && l.as !== 'cityrow') continue; for (const b of about(l)) {
    if (heavy(b) < heavy(l) || heavy(b) === heavy(l) && b.x < l.x) continue;
    const c = Math.cos(l.yaw), s = Math.sin(l.yaw), cb = Math.cos(b.yaw), sb = Math.sin(b.yaw), hx = l.L / 2, hz = l.B / 2, X = b.L / 2, Z = b.B / 2;
    let q = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(([u, v]) => { const dx = (b.x - l.x) * MPU + u * cb + v * sb, dz = (b.z - l.z) * MPU - u * sb + v * cb; return [dx * c - dz * s, dx * s + dz * c]; });      // the other house, seen from this one, cut to this one's outline
    for (const [ax, lim, sg] of [[0, hx, 1], [0, hx, -1], [1, hz, 1], [1, hz, -1]]) { const o = []; for (let i = 0; i < q.length; i++) { const A = q[i], B = q[(i + 1) % q.length], a = lim - sg * A[ax], e = lim - sg * B[ax]; if (a >= 0) o.push(A); if ((a >= 0) !== (e >= 0)) { const t = a / (a - e); o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } q = o; if (!q.length) break; }
    if (q.length < 3) continue; const xs = q.map((p) => p[0]), zs = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); if (Math.min(x1 - x0, z1 - z0) < 0.35) continue;
    const cut = [[(hx - x0) / l.L, 0, -1, hx - x0], [(x1 + hx) / l.L, 0, 1, x1 + hx], [(hz - z0) / l.B, 1, -1, hz - z0], [(z1 + hz) / l.B, 1, 1, z1 + hz]].sort((p, r) => p[0] - r[0])[0], [share, ax, sg, m] = cut;
    if (share > 0.55 || (ax ? l.B : l.L) - m < 4) { l.gone = 1; break; }
    if (ax) l.B -= m; else l.L -= m; const mv = sg * m / 2 / MPU; if (ax) { l.x += mv * s; l.z += mv * c; } else { l.x += mv * c; l.z -= mv * s; }
    if (l.B > l.L) { const w = l.L; l.L = l.B; l.B = w; l.yaw += H; } l.r = Math.hypot(l.L, l.B) / 2 / MPU;
  } }
}
const houseGap = (x, z, me) => { let m = 3; for (const l of lotsAt(x, z)) { if (l === me) continue; const dx = x - l.x, dz = z - l.z; let d; if (!l.L) d = Math.hypot(dx, dz) - l.r; else { const c = Math.cos(l.yaw), s = Math.sin(l.yaw), a = Math.abs(dx * c - dz * s) - l.L / 2 / MPU, b = Math.abs(dx * s + dz * c) - l.B / 2 / MPU; d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)); } if (d < m) m = d; } return m; };      // how far to the next house wall, leaving out one house
const LOTG = new Map();      // which lots reach into each 4-unit square
for (const l of lots) if (!l.gone) for (let i = Math.floor((l.x - l.r - 1.2) / 4); i <= Math.floor((l.x + l.r + 1.2) / 4); i++) for (let j = Math.floor((l.z - l.r - 1.2) / 4); j <= Math.floor((l.z + l.r + 1.2) / 4); j++) { const k = i * 1000 + j; (LOTG.get(k) || LOTG.set(k, []).get(k)).push(l); }
const lotsAt = (x, z) => LOTG.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || [];
const nearLot = (x, z, pad = 0) => { for (const l of lotsAt(x, z)) if (Math.hypot(l.x - x, l.z - z) < l.r + pad) return true; return false; };
const lotAmount = (x, z) => { let m = 0; for (const l of lotsAt(x, z)) m = Math.max(m, 1 - smooth(l.r * 0.85, l.r * 1.25, Math.hypot(l.x - x, l.z - z))); return m; };
//@@END_PLAN@@

let BMAT = null;
//@@TOWN@@
function flushBuildings() {
  if (!BLD.pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(BLD.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(BLD.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(BLD.col, 3));
  g.setAttribute('aBUv', new THREE.Float32BufferAttribute(BLD.uv, 2));
  g.setAttribute('aBMat', new THREE.Float32BufferAttribute(BLD.mat, 4));
  g.setAttribute('aTimber', new THREE.Float32BufferAttribute(BLD.tim, 3));
  if (!BMAT) BMAT = (() => {
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { building: true });
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rr) => {
    prev(sh, rr);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBUv; attribute vec4 aBMat; attribute vec3 aTimber; varying vec2 vBUv; varying vec4 vBMat; varying vec3 vTimber;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBUv = aBUv; vBMat = aBMat; vTimber = aTimber;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBUv; varying vec4 vBMat; varying vec3 vTimber;\nfloat bHas(float f, float b){ return mod(floor(f / b + 0.001), 2.0); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL_BUILDING.replace('  diffuseColor.rgb = c;\n}', () => '  if (t > 19.5 && t < 29.5 || t > 31.5) { c = diffuseColor.rgb;\n' + NEON_TOWN.PAINT + '\n  float rf = max(step(21.5, t) * step(t, 23.5), step(32.5, t) * step(t, 33.5)); c = mix(vec3(dot(c, vec3(0.30, 0.55, 0.15))), c, mix(0.74, t > 22.5 ? 0.25 : 0.50, rf)) * mix(0.90, t > 22.5 ? 1.45 : 1.0, rf); } else ' + GLSL_GARDEN + '\n  diffuseColor.rgb = c;\n}'));
  };
  return mat; })();
  const m = new THREE.Mesh(g, BMAT); for (const l of TOWN_LOTS) if (!l.mesh) l.mesh = m;
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  window.__buildingTris = (window.__buildingTris || 0) + BLD.pos.length / 9; for (const k in BLD) BLD[k] = [];
}
/* ---- building the farms and the church ---- */
const houses = [];             // chimney tops, for the smoke
{
  const WALLS = [lin(0xece6d6), lin(0xe4d9bf), lin(0xdcc9a0), lin(0xe8ddd3), lin(0xd8d2c4)];
  const TIMBERS = [lin(0x3e2618), lin(0x5a2418), lin(0x2e2620), lin(0x4a3020)];
  const ROOFS = [lin(0x8e4a34), lin(0x7c4632), lin(0x86553e), lin(0x5e463c), lin(0x965038)];
  const PLANK = [lin(0x6a5038), lin(0x5a4a3a), lin(0x7a6248)];
  let topOf = null, topAt = 0; const noteTop = () => { if (!topOf) return; let t = -1e9; for (let i = topAt + 1; i < BLD.pos.length; i += 3) if (BLD.pos[i] > t) t = BLD.pos[i]; topOf.top = t > -1e8 ? t : undefined; topOf = null; };      // lot.top = how high the house reaches (the battle camera looks past it)
  const cellOf = (l) => Math.floor(l.x / 95) * 100 + Math.floor(l.z / 95), order = lots.filter((l) => !l.gone).sort((p, q) => cellOf(p) - cellOf(q)); let cell = null;      // one mesh per part of the map, so parts out of view cost nothing
  for (const lot of NORWAY || AFGHAN || HEATH ? [] : order) {      // Norwegian houses and hangars: tools/world_norway.js; Afghan houses: tools/world_afghan.js
    noteTop(); if (cell !== null && cellOf(lot) !== cell) flushBuildings(); cell = cellOf(lot); topOf = lot; topAt = BLD.pos.length;
    const r = (k) => hash2(Math.round(lot.seed * 9973) + k * 17, k * 31 + 7);
    const L = bFrame(lot.x, lot.z, 0, lot.yaw);         // lot frame in metres; +z faces the road
    const at = (lx, lz) => L(lx, 0, lz);
    const wall = WALLS[Math.floor(r(1) * WALLS.length)], timber = TIMBERS[Math.floor(r(2) * TIMBERS.length)], roof = ROOFS[Math.floor(r(3) * ROOFS.length)];
    if (lot.kind === 'tower') { townShell(lot.x, lot.z, lot.yaw, Math.min(lot.L || 7, 7), Math.min(lot.B || 7, 7), 'airtower', lot.seed, false); continue; }      // the airfield's control tower
    if (lot.kind === 'post') {       // the listening tower on the Kornberg: a tall square concrete shaft, wide aerial decks near the top, a round radome
      const P0 = bFrame(lot.x, lot.z, 0, lot.yaw), P = bFrame(lot.x, lot.z, groundBase(P0, 6, 6), lot.yaw), C = lin(0xb4b1a6), D = lin(0x8f8d84), box = (w, a, b, c, f = 0) => { bWalls(P, w, w, a, b, BT.PLASTER, f, f, c, timber); bQuad(P(-w / 2, b, w / 2), P(w / 2, b, w / 2), P(w / 2, b, -w / 2), P(-w / 2, b, -w / 2), [0, 0], [w, 0], [w, w], [0, w], c, [BT.PLASTER, w, 0, 0], timber); };
      const under = (w, y, c) => bQuad(P(-w / 2, y, -w / 2), P(w / 2, y, -w / 2), P(w / 2, y, w / 2), P(-w / 2, y, w / 2), [0, 0], [w, 0], [w, w], [0, w], c, [BT.PLASTER, w, 0, 0], timber);
      box(17, -3, 4.2, D, BF.WIN); box(9, 4.2, 44, C); for (const y of [30, 36.5, 43]) { under(17, y, D); box(17, y, y + 1.1, C); box(12, y + 1.1, y + 5.2, lin(0x55605a), y > 40 ? BF.WIN : 0); } box(13, 48.2, 49, C);
      for (let k = 0; k < 7; k++) { const a0 = -Math.PI / 2 + k * Math.PI / 7, a1 = a0 + Math.PI / 7, r = 4.6, y0 = 53 + r * Math.sin(a0), y1 = 53 + r * Math.sin(a1), q0 = r * Math.cos(a0), q1 = r * Math.cos(a1); for (let j = 0; j < 12; j++) { const b0 = j / 12 * Math.PI * 2, b1 = (j + 1) / 12 * Math.PI * 2; bQuad(P(q0 * Math.sin(b0), y0, q0 * Math.cos(b0)), P(q0 * Math.sin(b1), y0, q0 * Math.cos(b1)), P(q1 * Math.sin(b1), y1, q1 * Math.cos(b1)), P(q1 * Math.sin(b0), y1, q1 * Math.cos(b0)), [0, 0], [1, 0], [1, 1], [0, 1], lin(0xe9e7df), [BT.PLASTER, 1, 0, 0], timber); } }
      for (const [ox, oz, h] of [[4, 4, 10], [-4, 4, 7], [4, -4, 8]]) { const s = 0.14, T = (x, y, z) => P(ox + x, y, oz + z); for (const [x0, z0, x1, z1] of [[-s, s, s, s], [s, s, s, -s], [s, -s, -s, -s], [-s, -s, -s, s]]) bQuad(T(x0, 49, z0), T(x1, 49, z1), T(x1, 49 + h, z1), T(x0, 49 + h, z0), [0, 0], [1, 0], [1, 1], [0, 1], lin(0xb5382a), [BT.PLASTER, 1, 0, 0], timber); }
      continue;
    }
    if (lot.kind === 'hangar') {     // sheet-metal hall with a shallow roof
      const metal = lin(r(4) < 0.5 ? 0xaeb8b6 : 0xc4c0b0), dcol = lin(r(6) < 0.5 ? 0x5f7f86 : 0x7d8a72), pale = lin(0xd9d6ca);
      gableBuilding({ x: lot.x, z: lot.z, yaw: lot.yaw, L: lot.L, B: lot.B, pitch: 11, over: 0.3, wall: metal, timber, roof: lin(0x7f8885), roofType: BT.METAL, gableFlags: 0, storeys: [{ h: 7.5, type: BT.METAL, flagsLong: BF.TALL, flagsEnd: 0 }] });
      const P0 = bFrame(lot.x, lot.z, 0, lot.yaw), base = groundBase(P0, lot.L / 2, lot.B / 2, REAL_MAP ? 0.6 : 0), P = bFrame(lot.x, lot.z, base, lot.yaw), A = (MAPJ.apron || [])[0] || [[0, 0]], ax = A.reduce((q, p) => q + p[0], 0) / A.length, az = A.reduce((q, p) => q + p[1], 0) / A.length;
      const near = (q) => Math.hypot(q[0] - ax, q[2] - az), a1 = P(0, 0, lot.B / 2), a2 = P(0, 0, -lot.B / 2), v3 = (q) => (Array.isArray(q) ? q : [q.x, q.y, q.z]), side = near(v3(a1)) < near(v3(a2)) ? 1 : -1, n = 6, wd = Math.min(lot.L * 0.72, 30) / n;
      const pane = (x0, x1, y0, y1, out, c, t) => { const z = side * (lot.B / 2 + out), [p, q] = side > 0 ? [x0, x1] : [x1, x0]; bQuad(P(p, y0, z), P(q, y0, z), P(q, y1, z), P(p, y1, z), [0, 0.5], [x1 - x0, 0.5], [x1 - x0, 0.5 + y1 - y0], [0, 0.5 + y1 - y0], c, [t, x1 - x0, 0, 0], timber); };
      pane(-n * wd / 2 - 0.5, n * wd / 2 + 0.5, 6.1, 6.7, 0.42, pale, BT.PLASTER);      // the rail the sliding doors hang from
      for (let k = 0; k < n; k++) { const x = (k - n / 2) * wd, o = k % 2 ? 0.14 : 0.3; pane(x + 0.04, x + wd - 0.04, 0.1, 6.1, o, dcol, BT.METAL); pane(x + wd * 0.2, x + wd * 0.8, 3.7, 4.9, o + 0.05, lin(0x27343b), BT.PLASTER); }
      continue;
    }
    if (lot.tk) { const h = townShell(lot.x, lot.z, lot.fy, lot.L, lot.B, lot.tk, lot.seed, lot.east), k = lot.tk; if (r(8) < 0.12 && ['townhouse', 'farmhouse', 'settler', 'inn', 'villa'].includes(k)) houses.push({ chimTop: bFrame(h.x, h.z, h.y, h.yaw)(lot.L * 0.2, 12.5, 0) }); continue; }      // a real building from the map: its own size and direction
    if (lot.kind === 'church') { const c = at(0, -1); townShell(c.x, c.z, lot.yaw + Math.PI / 2, 27, 12, 'church', lot.seed, false); continue; }
    const ty = PLANK[Math.floor(r(4) * PLANK.length)], side = r(6) < 0.5 ? 1 : -1;                  // which side of the yard the house stands on
    const hp = at(-side * 6.5, 2.5), hL = 13 + r(8) * 3, hB = 8.5 + r(9) * 1.5;      // farmhouse, gable end to the road (as in Franconian villages)
    const h = townShell(hp.x, hp.z, lot.yaw + side * Math.PI / 2, hL, hB, r(5) < 0.7 ? 'farmhouse' : r(5) < 0.85 ? 'inn' : 'townhouse', lot.seed, false);
    houses.push({ chimTop: bFrame(h.x, h.z, h.y, h.yaw)(hL * 0.2, 12.5, 0) });
    if (r(11) < 0.9) { const bp = at(0, -8.5); townShell(bp.x, bp.z, lot.yaw, 18 + r(12) * 5, 9, 'barn', lot.seed + 0.31, false); }                      // barn across the back of the yard
    if (r(13) < 0.75) { const sp = at(side * 7.5, 1.0); townShell(sp.x, sp.z, lot.yaw - side * Math.PI / 2, 11, 6.5, 'barn', lot.seed + 0.57, false); }      // stable on the other side of the yard
    // small things around the yard
    const wp = at(r(14) * 6 - 3, -3.2); boxThing(wp.x, wp.z, lot.yaw, 4.5, 1.1, 1.6, BT.LOGS, lin(0x8a6a48), BT.LOGS, lin(0x6a5038));
    if (r(15) < 0.7) { const mp = at(side * 1.5, -1); boxThing(mp.x, mp.z, lot.yaw + 0.3, 3.2, 2.6, 0.9, BT.MUCK, lin(0x3a2c1e)); }
    if (r(16) < 0.6) { const cp = at(-side * 10.5, -6.5); gableBuilding({ x: cp.x, z: cp.z, yaw: lot.yaw, L: 2.6, B: 1.8, pitch: 35, over: 0.2, roof: lin(0x5a4a3a), timber,
      storeys: [{ h: 1.5, type: BT.PLANKS, col: ty, flagsLong: BF.DOOR }], gableType: BT.PLANKS }); }       // henhouse
    if (r(17) < 0.5) { const op = at(side * 11, -11); gableBuilding({ x: op.x, z: op.z, yaw: lot.yaw + 0.1, L: 1.3, B: 1.3, pitch: 40, over: 0.15, roof: lin(0x4a3e34), timber,
      storeys: [{ h: 2.0, type: BT.PLANKS, col: PLANK[0], flagsEnd: BF.DOOR }], gableType: BT.PLANKS }); }  // outhouse
  }
  noteTop(); flushBuildings();
  if (!NORWAY && !AFGHAN && !HEATH) planTown();
}
