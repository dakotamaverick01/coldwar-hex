/* ============================================================
   MOVING AND STOPPING IN THE TERRAIN (the owner, 22 Dec: "right now the units just sort of sit on top of the terrain").
   Looks only: hexes, ranges, cover and hit chances never ask this file anything.
   1. planWay()   the way over the ground: along roads, around houses, between trees (cheapest way over a fine grid, near the hexes of the move)
   2. standFor()  where each vehicle of a platoon stops: road shoulder, wood edge, beside a house, in a dip or behind a row of trees, open wedge
   3. planDrive() / walkDrive()  each vehicle drives its own way: out of its place, into the column, off to its next place
   4. fellTree()  small trees a vehicle drives over fall down; Undo stands them up again
   5. outlines    a thin line in the side's color around a vehicle where a tree or house hides it
   The places are kept on the unit as u.stand, so Resume battle shows the platoon where it stood.
   ============================================================ */

/* ---- 1. what the ground is like for a vehicle ---- */
function solids() { return typeof STREET_SOLIDS === 'undefined' ? [] : STREET_SOLIDS; }      // street pieces that stop a vehicle: [{ x, z, r }]
function lotGap(x, z) {                       // distance to the nearest house wall or solid street piece; below 0 = inside. Exact up to about 1.2
  let m = 3;
  for (const l of lotsAt(x, z)) {
    const dx = x - l.x, dz = z - l.z; let d;
    if (!l.L || !l.B) d = Math.hypot(dx, dz) - l.r;
    else { const c = Math.cos(l.yaw), s = Math.sin(l.yaw), a = Math.abs(dx * c - dz * s) - l.L / 2 / MPU, b = Math.abs(dx * s + dz * c) - l.B / 2 / MPU; d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)); }
    if (d < m) m = d;
  }
  for (const q of solids()) { const d = Math.hypot(x - q.x, z - q.z) - q.r; if (d < m) m = d; }
  return m;
}
const WC = 0.7, WX = BOARD.hx + 12, WZ = BOARD.hz + 12, WW = Math.ceil(2 * WX / WC), WH = Math.ceil(2 * WZ / WC), wayCost = new Float32Array(WW * WH), treeN = new Uint8Array(WW * WH);      // wayCost 0 = not worked out yet
const wIdx = (x, z) => Math.max(0, Math.min(WH - 1, Math.floor((z + WZ) / WC))) * WW + Math.max(0, Math.min(WW - 1, Math.floor((x + WX) / WC)));
const TREE_LIST = [...lodRefs.spruce, ...lodRefs.broad];
TREE_LIST.forEach((r, i) => { r.id = i; });
function treeCells(r, f) { const i0 = Math.floor((r.x + WX - 0.6) / WC), i1 = Math.floor((r.x + WX + 0.6) / WC), j0 = Math.floor((r.z + WZ - 0.6) / WC), j1 = Math.floor((r.z + WZ + 0.6) / WC); for (let j = Math.max(0, j0); j <= Math.min(WH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(WW - 1, i1); i++) f(j * WW + i); }
for (const r of TREE_LIST) treeCells(r, (k) => { if (treeN[k] < 250) treeN[k]++; });
const onDeck = (x, z) => BRIDGES.length > 0 && deckAt(x, z) > -50;
const wet = (x, z) => !onDeck(x, z) && (riverDist(x, z) < 2.2 || !!(PONDS.length && pondAt(x, z, 0.7)));
const nearFord = (x, z) => MAPJ.fords.some((f) => Math.hypot(f.x - x, f.z - z) < 7);
function costAt(k) {
  if (wayCost[k]) return wayCost[k];
  const x = ((k % WW) + 0.5) * WC - WX, z = (Math.floor(k / WW) + 0.5) * WC - WZ; let c;
  if (onDeck(x, z)) { c = 0.6; for (const b of BRIDGES) { if (b.out) continue; const [s, o] = alongBridge(b, x, z); if (s > -0.5 && s < b.len + 0.5 && Math.abs(o) < b.width / 2 + 0.6 && Math.abs(o) > Math.max(0.35, b.width / 2 - 0.9)) c = deckAt(x, z) - height(x, z) > 0.7 ? 400 : 8; } }      // nobody drives over the side of a high bridge, not even around a wreck
  else if (wet(x, z)) c = nearFord(x, z) ? 1.6 : 60;
  else {
    const g = lotGap(x, z), rd = roadDistAt(x, z);
    c = g < 0.2 ? 140 : g < 0.45 ? 45 : g < 0.62 ? 14 : g < 0.8 ? 5 : g < 1 ? 1.9 : 1.15; if (rd < 0.55) c = Math.max(0.5, c * 0.45);
    c += treeN[k] * (rd < 0.55 ? 0.15 : 0.8); const sl = slopeAt(x, z); if (sl > 0.45) c += (sl - 0.45) * 6;
  }
  return (wayCost[k] = c);
}
const costNow = (k) => costAt(k) + (busy.size ? busy.get(k) || 0 : 0);
/* parked vehicles and burned-out ones are in the way too. Only what the player can see: a hidden platoon must not show by a detour. */
const busy = new Map(); let parked = [];
function markBusy(me) {
  busy.clear(); parked = fallen.map((f) => [f.p[0], f.p[2]]); for (const v of vis.values()) if (v !== me && !v.air && v.u.alive && !v.u.offboard && !v.path && (v.u.side === me.u.side || v.group.visible) && Math.hypot(v.x - me.x, v.z - me.z) < 140) for (const m of v.mem) parked.push([v.x + m.ox, v.z + m.oz]);
  for (const [x, z] of parked) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j) * WC; if (d < 2.2) { const k = wIdx(x + i * WC, z + j * WC); busy.set(k, Math.max(busy.get(k) || 0, d < 1.6 ? 14 : 4)); } }
}
const taken = (x, z, r) => parked.some((p) => Math.hypot(p[0] - x, p[1] - z) < r);
/* cheapest way from a to b that stays near the given hexes. -> points about 0.7 apart, smoothed */
function planWay(a, b, hexes, wide = 6.4) {
  const xs = [a.x, b.x, ...hexes.map((p) => p.x)], zs = [a.z, b.z, ...hexes.map((p) => p.z)], i0 = Math.max(0, Math.floor((Math.min(...xs) - wide + WX) / WC)), i1 = Math.min(WW - 1, Math.floor((Math.max(...xs) + wide + WX) / WC)), j0 = Math.max(0, Math.floor((Math.min(...zs) - wide + WZ) / WC)), j1 = Math.min(WH - 1, Math.floor((Math.max(...zs) + wide + WZ) / WC));
  const W = i1 - i0 + 1, H = j1 - j0 + 1, N = W * H, ok = new Uint8Array(N), line = hexes.length ? hexes : [a, b];
  for (let q = 0; q < Math.max(1, line.length - 1); q++) {      // open the cells around each stretch of the move
    const p = line[q], n = line[q + 1] || p, dx = n.x - p.x, dz = n.z - p.z, L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor((Math.min(p.z, n.z) - wide + WZ) / WC) - j0); j <= Math.min(H - 1, Math.floor((Math.max(p.z, n.z) + wide + WZ) / WC) - j0); j++) for (let i = Math.max(0, Math.floor((Math.min(p.x, n.x) - wide + WX) / WC) - i0); i <= Math.min(W - 1, Math.floor((Math.max(p.x, n.x) + wide + WX) / WC) - i0); i++) {
      const x = (i + i0 + 0.5) * WC - WX, z = (j + j0 + 0.5) * WC - WZ, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / L2)); if ((x - p.x - dx * t) ** 2 + (z - p.z - dz * t) ** 2 < wide * wide) ok[j * W + i] = 1; }
  }
  const cell = (p) => Math.max(0, Math.min(H - 1, Math.floor((p.z + WZ) / WC) - j0)) * W + Math.max(0, Math.min(W - 1, Math.floor((p.x + WX) / WC) - i0)), s = cell(a), e = cell(b), ei = e % W, ej = Math.floor(e / W);
  ok[s] = ok[e] = 1; const best = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), hk = [], hf = [];
  const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hk[i] = hk[p]; hf[i] = hf[p]; i = p; } hk[i] = k; hf[i] = f; };
  const pop = () => { const top = hk[0], k = hk.pop(), f = hf.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hk[i] = hk[c]; hf[i] = hf[c]; i = c; } hk[i] = k; hf[i] = f; } return top; };
  best[s] = 0; push(s, 0);
  while (hk.length) {
    const k = pop(); if (done[k]) continue; done[k] = 1; if (k === e) break; const i = k % W, j = Math.floor(k / W), ck = costNow((j + j0) * WW + i + i0);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj || i + di < 0 || j + dj < 0 || i + di >= W || j + dj >= H) continue; const n = k + dj * W + di; if (done[n] || !ok[n]) continue;
      const d = best[k] + (ck + costNow((j + dj + j0) * WW + i + di + i0)) / 2 * (di && dj ? 1.414 : 1); if (d < best[n]) { best[n] = d; prev[n] = k; push(n, d + Math.hypot(i + di - ei, j + dj - ej) * 0.5); } }
  }
  if (prev[e] < 0) return [a, b];      // (the way is checked against houses at the end)
  let way = []; for (let k = e; k >= 0; k = prev[k]) way.unshift({ x: (k % W + i0 + 0.5) * WC - WX, z: (Math.floor(k / W) + j0 + 0.5) * WC - WZ });
  way[0] = { x: a.x, z: a.z }; if (way.length > 1) way[way.length - 1] = { x: b.x, z: b.z }; else way.push({ x: b.x, z: b.z });
  way = way.map((p, i) => { if (!i || i === way.length - 1) return p; const q = toRoad(p, 0.55); return q !== p && lotGap(q.x, q.z) < 0.6 && lotGap(q.x, q.z) < lotGap(p.x, p.z) ? p : q; });      // onto the road, unless a house stands on it
  for (let r = 0; r < 5; r++) way = way.map((p, i) => { if (!i || i === way.length - 1) return p; const x = (way[i - 1].x + 2 * p.x + way[i + 1].x) / 4, z = (way[i - 1].z + 2 * p.z + way[i + 1].z) / 4; return lotGap(x, z) < 0.65 && lotGap(p.x, p.z) > lotGap(x, z) ? p : { x, z }; });      // round the corners, but not through a wall
  if (wide < 24 && way.some((p) => lotGap(p.x, p.z) < 0.5 && Math.hypot(p.x - a.x, p.z - a.z) > 1.2 && Math.hypot(p.x - b.x, p.z - b.z) > 1.2)) return planWay(a, b, hexes, wide * 1.9);      // no gap between the houses here: look for a way round, further out
  return way;
}
function toRoad(p, reach) {                   // slide a point onto the middle of the road when one is this close
  let d = roadDistAt(p.x, p.z); if (d > reach) return p; let x = p.x, z = p.z;
  for (let st = 0.3; st > 0.05; st *= 0.6) for (let n = 0; n < 6; n++) { let b = null; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]]) { const q = roadDistAt(x + i * st, z + j * st); if (q < d - 0.01) { d = q; b = [x + i * st, z + j * st]; } } if (!b) break; [x, z] = b; }
  return { x, z };
}
function roadBy(p, reach) {                   // the nearest road point within reach, or null (roadDistAt itself only sees about one unit)
  if (roadDistAt(p.x, p.z) < 0.9) return toRoad(p, 0.95);
  for (let r = 0.8; r <= reach; r += 0.6) { let b = null, bd = 0.9; for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * 0.3927) * r, z = p.z + Math.sin(k * 0.3927) * r, d = roadDistAt(x, z); if (d < bd) { bd = d; b = { x, z }; } } if (b) return toRoad(b, 0.95); }
  return null;
}
function roadDir(p) {                         // which way the road runs at this point
  let b = 0, bd = 1e9; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 12, c = Math.cos(a), s = Math.sin(a); let d = 0; for (const q of [-1.6, -0.8, 0.8, 1.6]) d += roadDistAt(p.x + c * q, p.z + s * q); if (d < bd) { bd = d; b = a; } } return b;
}

/* ---- 2. where a platoon stops ---- */
function HXIN(dx, dz) { return Math.max(Math.abs(dx), Math.abs(dx) / 2 + Math.abs(dz) * 0.866); }      // 5 = the edge of the hex
/* the road over a short bridge and 9 units beyond each end, a point every 0.25 */
function bridgeLine(b) {
  if (b.line) return b.line; const out = [], n = Math.round(b.len / 0.25);
  const go = (x, z, y) => { const o = []; for (let i = 0; i < 36; i++) { let by = y, bs = 1e9; for (const d of [0, 0.1, -0.1, 0.2, -0.2, 0.35, -0.35]) { const c = Math.cos(y + d), s = Math.sin(y + d), q = roadDistAt(x + c * 0.6, z + s * 0.6) + roadDistAt(x + c * 1.2, z + s * 1.2) + Math.abs(d) * 0.15; if (q < bs) { bs = q; by = y + d; } } if (i > 3) y = by; x += Math.cos(y) * 0.25; z += Math.sin(y) * 0.25; o.push([x, z]); } return o; };
  const y = Math.atan2(b.uz, b.ux); out.push(...go(b.a[0], b.a[1], y + Math.PI).reverse()); for (let i = 0; i <= n; i++) out.push([mix(b.a[0], b.b[0], i / n), mix(b.a[1], b.b[1], i / n)]); out.push(...go(b.b[0], b.b[1], y)); return b.line = out;
}
function nearOnLine(l, x, z) { let b = 0, bd = 1e9; l.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = i; } }); return b; }
function lineYaw(l, i) { const a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }
const onStilts = (t) => t && (t.dir !== undefined || t.kind === 'bridge' || t.kind === 'river');
function groundKind(t) { return !t ? 'open' : t.village || t.yard ? 'town' : t.woods ? 'wood' : t.road && !t.run ? 'road' : 'open'; }
function frontOf(u, t) {                      // where the enemy is, as far as this side can tell
  let b = null, bd = 26 * 10; for (const v of vis.values()) { if (v.u.side === u.side || !v.u.alive || v.u.offboard || !v.group.visible && u.side === 'US') continue; if (u.side === 'SU' && !v.group.visible) continue; const d = Math.hypot(v.x - t.x, v.z - t.z); if (d < bd) { bd = d; b = v; } }
  return b ? Math.atan2(b.z - t.z, b.x - t.x) : u.side === 'US' ? -Math.PI / 2 : Math.PI / 2;
}
/* free = nothing solid under a vehicle standing here with this heading */
function hullFree(x, z, yaw, pad = 0) { const c = Math.cos(yaw), s = Math.sin(yaw); for (const a of [-1.5, -0.75, 0, 0.75, 1.5]) for (const b of [-0.68, 0.68]) if (lotGap(x + c * a - s * b, z + s * a + c * b) < pad) return false; return true; }
function fitYaw(x, z, want) {                 // the heading closest to the wanted one that does not push the hull into a house
  if (lotGap(x, z) > 1.7) return want;
  for (let k = 0; k <= 7; k++) for (const s of k ? [1, -1] : [1]) { const y = want + s * k * 0.22; if (hullFree(x, z, y, 0.03)) return y; }
  let b = want, bs = -1e9; for (let k = -7; k <= 7; k++) { const y = want + k * 0.22; let s = -Math.abs(k) * 0.01; for (const q of [-1.5, -0.75, 0.75, 1.5]) s += Math.min(0.7, lotGap(x + Math.cos(y) * q, z + Math.sin(y) * q)); if (s > bs) { bs = s; b = y; } } return b;      // no room for the whole hull: the heading with the most
}
/* what open ground offers against fire from direction (fx, fz): a rise, a row of trees or a railway bank just ahead. 0 = nothing, 1.5 and up = good */
function coverAt(x, z, fx, fz) {
  const h = height(x, z); let dip = 0, row = 0; for (const q of [2, 2.8, 3.6]) dip = Math.max(dip, height(x + fx * q, z + fz * q) - h);
  for (const q of [1.8, 2.5]) for (const w of [-1.2, -0.6, 0, 0.6, 1.2]) if (treeN[wIdx(x + fx * q - fz * w, z + fz * q + fx * w)]) row++;
  const bank = railDist(x, z) < 2.9 && railDist(x + fx * 1.8, z + fz * 1.8) < 0.9 ? 1.2 : 0; return (dip > 1.4 ? 0 : smooth(0.18, 0.55, dip) * 1.7) + Math.min(1, row / 4) * 1.5 + bank;
}
/* no good place left in this hex: the least bad one, clear of walls first, then of other vehicles */
function squeezeIn(t, C, out, want) {
  let b = [want[0] * 0.8, want[1] * 0.8], bs = 1e9;
  for (let dz = -5.4; dz <= 5.4; dz += 0.6) for (let dx = -5.4; dx <= 5.4; dx += 0.6) {
    if (HXIN(dx, dz) > 5.2) continue; const x = t.x + dx, z = t.z + dz, ox = x - C.x, oz = z - C.z; if (onDeck(x, z) || wet(x, z)) continue;
    let s = Math.max(0, 0.6 - lotGap(x, z)) * 30 + Math.hypot(ox - want[0], oz - want[1]) * 0.1; for (const o of out) s += Math.max(0, 2.2 - Math.hypot(o[0] - ox, o[1] - oz)) * 8; for (const p of parked) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < 2.2) s += (2.2 - d) * 8; }
    if (s < bs) { bs = s; b = [ox, oz]; }
  }
  return b;
}
function standFor(u, t, n, face) {            // -> n places [dx, dz, turn] measured from the middle of the platoon's hex spot
  const kind = groundKind(t), f = frontOf(u, t), fx = Math.cos(f), fz = Math.sin(f), C = { x: t.px, z: t.pz }, out = [], cand = [];
  const F = FORM[n].map(([a, b], i) => [a * Math.cos(face) - b * Math.sin(face) + (hash2(u.id * 7 + i, t.r) - 0.5) * 0.7, a * Math.sin(face) + b * Math.cos(face) + (hash2(u.id * 7 + i, t.c + 50) - 0.5) * 0.7]);
  const road = kind === 'road' || kind === 'town' ? roadBy(C, 4.5) : null;
  for (let dz = -4.8; dz <= 4.8; dz += 0.6) for (let dx = -4.8; dx <= 4.8; dx += 0.6) {
    if (HXIN(dx, dz) > 4.2) continue; const x = t.x + dx, z = t.z + dz, g = lotGap(x, z);
    if (g < 0.72 || taken(x, z, 2.2) || onDeck(x, z) || riverDist(x, z) < 2.8 || PONDS.length && pondAt(x, z, 1.2) || railDist(x, z) < 1.3 || slopeAt(x, z) > 0.5) continue;
    const rd = roadDistAt(x, z), trees = treeN[wIdx(x, z)] + treeN[wIdx(x + fx, z + fz)] + treeN[wIdx(x - fx, z - fz)]; let s = trees * 0.25;
    if (kind === 'wood') { const at = (q, w) => forestAmount(x + fx * q - fz * w, z + fz * q + fx * w), ahead = at(1.8, 0) + at(3.4, 0) + at(5, 1.5) + at(5, -1.5), here = at(-0.8, 0) + at(-2.2, 0) + at(0, 1.4) + at(0, -1.4);
      s = Math.min(ahead, 2.4) * 1.3 - Math.min(here, 1.6) * 1.6 + trees * 0.12 - (dx * fx + dz * fz) * 0.12 + Math.abs(-dx * fz + dz * fx) * 0.05; if (rd < 0.8) s += 1.5; }
    else if (kind === 'road') { s += rd > 0.98 ? 2.4 + Math.hypot(x - C.x, z - C.z) * 0.1 : Math.abs(rd - 0.86) * 5; s += Math.hypot(x - C.x, z - C.z) * 0.12; if (rd < 0.62) s += 3; }
    else if (kind === 'town') {
      s += Math.abs(g - 0.85) * 1.6 + (rd < 0.6 ? 2.6 : 0) + (rd > 0.95 ? 0.7 : 0); const blind = lotGap(x + fx * 2, z + fz * 2) < 0.2 ? 1.4 : 0, corner = [1, -1].some((w) => lotGap(x + fx * 1.6 - fz * 1.5 * w, z + fz * 1.6 + fx * 1.5 * w) < 0.3); s += blind - (corner && !blind ? 1.2 : 0) + Math.hypot(dx, dz) * 0.05;
      if (![0, 0.52, 1.05, 1.57, 2.09, 2.62].some((q) => hullFree(x, z, q, 0.03))) continue; }
    cand.push([x - C.x, z - C.z, s, rd]);
  }
  let use = false; if (kind === 'open') { let good = 0; for (const c of cand) { c[4] = coverAt(C.x + c[0], C.z + c[1], fx, fz); if (c[4] > 0.8) good++; } use = good > 5; }      // a dip or a hedge in this hex: stop there; otherwise the plain wedge
  for (let i = 0; i < n; i++) {
    let b = null, bs = 1e9;
    for (const gap of kind === 'town' ? [3.4, 2.7, 2.2] : [3.1, 2.5, 2.1]) {
      for (const c of cand) { let s = kind === 'open' ? Math.hypot(c[0] - F[i][0], c[1] - F[i][1]) * (use ? 0.28 : 1) + c[2] - (use ? c[4] : 0) : c[2], near = 9; for (const o of out) near = Math.min(near, Math.hypot(o[0] - c[0], o[1] - c[1])); if (near < gap) continue; if (kind !== 'open' && out.length) s += Math.max(0, near - 4.6) * 0.35; if (s < bs) { bs = s; b = c; } }
      if (b) break;
    }
    if (!b) b = squeezeIn(t, C, out, F[i]);
    out.push([Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100, 0]);
  }
  if (kind === 'open' && !use) out.forEach((o, i) => { const g = lotGap(C.x + F[i][0], C.z + F[i][1]); if (g > 1.4 && riverDist(C.x + F[i][0], C.z + F[i][1]) > 2.8 && Math.hypot(o[0] - F[i][0], o[1] - F[i][1]) < 0.6) { o[0] = Math.round(F[i][0] * 100) / 100; o[1] = Math.round(F[i][1] * 100) / 100; } });      // on open ground the exact wedge, not the grid
  out.forEach((o, i) => { o[2] = kind === 'open' ? 0 : Math.round((hash2(u.id * 13 + i, t.r * 3 + t.c) - 0.5) * (kind === 'road' ? 0.5 : 0.3) * 100) / 100; });
  return out;
}
const standKey = (t) => t.r + ',' + t.c;
function standOf(v, t, face) {                // the places this platoon keeps while it is in this hex
  const u = v.u, n = v.mem.length; if (!u.stand || u.stand.at !== standKey(t) || u.stand.s.length < n) { markBusy(v); u.stand = { at: standKey(t), s: standFor(u, t, n, face) }; }
  return u.stand.s;
}
function loseStand(v, i) { if (v.u.stand && v.u.stand.s.length > i) v.u.stand.s.splice(i, 1); }
/* heading of vehicle i while the platoon stands. The turrets make up the difference (gameTick). */
function parkYaw(v, t, m, i) {                // heading of a parked vehicle: along the deck on a bridge, otherwise its own
  const d = !t ? undefined : t.dir !== undefined ? t.dir : t.line ? lineYaw(t.line, nearOnLine(t.line, v.x + m.ox, v.z + m.oz)) : undefined;
  return d === undefined ? standYaw(v, m, i) : Math.cos(v.yaw - d) < 0 ? d + Math.PI : d;
}
function standYaw(v, m, i) { const s = v.u.stand && v.u.stand.s[i]; return fitYaw(v.x + m.ox, v.z + m.oz, v.yaw + (s ? s[2] : 0)); }

/* ---- 3. the drive ---- */
function wayOf(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return { pts, L, len: L[L.length - 1] }; }
function onWay(w, d) {                        // the point d units along
  const { pts, L } = w; if (d <= 0) return [pts[0].x, pts[0].z]; if (d >= w.len) { const e = pts[pts.length - 1]; return [e.x, e.z]; }
  let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= d) a = m; else b = m; } const k = (d - L[a]) / (L[b] - L[a] || 1e-6); return [mix(pts[a].x, pts[b].x, k), mix(pts[a].z, pts[b].z, k)];
}
function nearOnWay(w, x, z, to = w.len) { let b = 0, bd = 1e9; for (let d = 0; d <= to; d += 0.7) { const [px, pz] = onWay(w, d), q = Math.hypot(px - x, pz - z); if (q < bd) { bd = q; b = d; } } return b; }
function linkWay(a, b, ctl) {                 // a short curve from a to b, or a way around when something solid is between them
  const out = []; let bad = false; for (let k = 0; k <= 8; k++) { const t = k / 8, x = (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * ctl.x + t * t * b.x, z = (1 - t) * (1 - t) * a.z + 2 * t * (1 - t) * ctl.z + t * t * b.z; out.push({ x, z }); if (k && k < 8 && (lotGap(x, z) < 0.68 || wet(x, z) || taken(x, z, 1.5))) bad = true; }
  return bad ? planWay(a, b, [], 5) : out;
}
/* room for the hull, not only for its middle: points close to a wall slide away from it, in an alley to its middle */
function offWalls(pts) {
  for (let r = 0; r < 6; r++) {
    let any = false;
    for (let i = 1; i < pts.length - 1; i++) { const { x, z } = pts[i], g = lotGap(x, z); if (g >= 1.05 || onDeck(x, z)) continue; const gx = lotGap(x + 0.2, z) - lotGap(x - 0.2, z), gz = lotGap(x, z + 0.2) - lotGap(x, z - 0.2), l = Math.hypot(gx, gz); if (l < 0.02) continue; const k = Math.min(0.3, 1.1 - g) / l, q = { x: x + gx * k, z: z + gz * k }; if (lotGap(q.x, q.z) > g + 0.01 && !wet(q.x, q.z)) { pts[i] = q; any = true; } }
    if (!any) break; pts = pts.map((p, i) => { if (!i || i === pts.length - 1) return p; const x = (pts[i - 1].x + 2 * p.x + pts[i + 1].x) / 4, z = (pts[i - 1].z + 2 * p.z + pts[i + 1].z) / 4, g = lotGap(x, z); return g < 0.95 && g < lotGap(p.x, p.z) - 0.01 ? p : { x, z }; });
  }
  return pts;
}
const TURN = 3.2;                             // how fast a hull turns, radians a second at normal speed. In a bend the platoon slows down instead of skidding round (walkDrive)
function swing(m, y, most) { const d = Math.atan2(Math.sin(y - m.yaw), Math.cos(y - m.yaw)); m.yaw += Math.sign(d) * Math.min(Math.abs(d), most); }
/* across fields the platoon spreads out: [units behind the leader, places to the side] for each vehicle */
const WEDGE = { 1: [[0, 0]], 2: [[0, 0], [1.6, 1]], 3: [[0, 0], [2.1, -1], [2.1, 1]], 4: [[0, 0], [2.1, -1], [2.1, 1], [4.2, 1.9]] }, SIDE = 2.6, FS = 0.6;
function sideOf(w, d) { const a = onWay(w, Math.max(0, d - 2.2)), b = onWay(w, Math.min(w.len, d + 2.2)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }
/* how much of the side step fits at each stretch of the way (0 = in column, 1 = all of it): not on roads and bridges, between trees or houses, or into friends */
function roomBeside(w, lat) {
  const N = Math.ceil(w.len / FS) + 1, cap = new Float32Array(N), low = new Float32Array(N), out = new Float32Array(N), E = 5;
  for (let i = 0; i < N; i++) {
    const d = Math.min(w.len, i * FS), [x, z] = onWay(w, d), [nx, nz] = sideOf(w, d); if (onDeck(x, z) || riverDist(x, z) < 3.4 || roadDistAt(x, z) < 0.9 || borderDist(x, z) < 2.5) continue;
    let c = 0; for (const s of [0.34, 0.67, 1]) { const px = x + nx * lat * s, pz = z + nz * lat * s; if (Math.abs(px) > BOARD.hx || Math.abs(pz) > BOARD.hz || lotGap(px, pz) < 1.1 || treeN[wIdx(px, pz)] || riverDist(px, pz) < 2.6 || PONDS.length && pondAt(px, pz, 0.9) || busy.get(wIdx(px, pz)) || slopeAt(px, pz) > 0.5) break; c = s; }
    const a = sideOf(w, Math.max(0, d - 1.6)), b = sideOf(w, Math.min(w.len, d + 1.6)), bend = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) / 3.2; cap[i] = Math.min(c, 0.45 / Math.max(0.01, bend * Math.abs(lat)));
  }
  for (let i = 0; i < N; i++) { let m = 1; for (let k = Math.max(0, i - E); k <= Math.min(N - 1, i + E); k++) m = Math.min(m, cap[k]); low[i] = m; }
  for (let i = 0; i < N; i++) { let q = 0, n = 0; for (let k = Math.max(0, i - E); k <= Math.min(N - 1, i + E); k++) { q += low[k]; n++; } out[i] = q / n; } return out;      // smooth, and never wider than the room there is
}
function beside(w, d, lat, room) { const p = onWay(w, d); if (!lat) return p; const i = Math.min(room.length - 1, d / FS), a = Math.floor(i), k = mix(room[a], room[Math.min(room.length - 1, a + 1)], i - a) * lat, [nx, nz] = sideOf(w, d); return [p[0] + nx * k, p[1] + nz * k]; }
function pairUp(a, b) {                       // -> for each place in a the place in b, with the least crossing
  let best = null, bs = 1e18; const go = (i, used, s) => { if (s >= bs) return; if (i === a.length) { bs = s; best = [...used]; return; } for (let k = 0; k < b.length; k++) if (!used.includes(k)) go(i + 1, [...used, k], s + (a[i][0] - b[k][0]) ** 2 + (a[i][1] - b[k][1]) ** 2); }; go(0, [], 0); return [best, bs];
}
/* path = hexes of the move. last = the platoon stops here for good; otherwise it halts in column (someone opened fire). -> the plan for v.path, or null */
function planDrive(v, path, last) {
  const u = v.u, n = v.mem.length, H = path.map((p) => spotOf(p.r, p.c)), t0 = terrAt(path[0].r, path[0].c), end = path[path.length - 1], t = terrAt(end.r, end.c), goal = H[H.length - 1]; if (!n || !t) return null;
  markBusy(v); const S0 = { x: v.x, z: v.z }, r0 = t0 && t0.road && !onStilts(t0) && roadBy(S0, 4.5), r1 = t.road && !onStilts(t) && roadBy(goal, 4.5), A = r0 || S0, B = r1 || goal, trunk = wayOf(planWay(A, B, H)); if (trunk.len < 0.01) return null;
  const face = u.face, q = [...v.mem.keys()], start = v.mem.map((m) => [v.x + m.ox, v.z + m.oz]), [dx, dz] = onWay(trunk, Math.min(3, trunk.len)), dl = Math.hypot(dx - A.x, dz - A.z) || 1, ux = (dx - A.x) / dl, uz = (dz - A.z) / dl;
  q.sort((a, b) => (start[b][0] - start[a][0]) * ux + (start[b][1] - start[a][1]) * uz);      // the vehicle in front leads
  const W4 = WEDGE[n] || v.mem.map((m, k) => [k * 2.1, 0]), room = [], [sx0, sz0] = sideOf(trunk, 0), flip = (g) => start.reduce((s, p, i) => { const k = q.indexOf(i); return s + ((p[0] - S0.x) * sx0 + (p[1] - S0.z) * sz0) * W4[k][1] * g; }, 0);
  let lat = W4.map((o) => o[1] * SIDE * (flip(1) >= 0 ? 1 : -1)), tight = false; if (!v.u.ty.foot && trunk.len > 4) {
    lat.forEach((l, k) => { room[k] = l ? roomBeside(trunk, l) : null; }); tight = n > 1 && lat.every((l, k) => !l || Math.min(...room[k]) > 0.8);      // room all the way: a close wedge. Otherwise column distances, spread out where there is room
    if (tight) { const at = (g) => W4.map(([b, s]) => [A.x + sx0 * s * SIDE * g - ux * b, A.z + sz0 * s * SIDE * g - uz * b]), P1 = pairUp(at(1), start), P2 = pairUp(at(-1), start), g = P1[1] <= P2[1] ? 1 : -1, was = lat; lat = W4.map((o) => o[1] * SIDE * g); lat.forEach((l, k) => { if (l !== was[k]) room[k] = l ? roomBeside(trunk, l) : null; }); if (lat.every((l, k) => !l || Math.min(...room[k]) > 0.8)) q.splice(0, n, ...(g > 0 ? P1 : P2)[0]); else { lat = was; lat.forEach((l, k) => { room[k] = l ? roomBeside(trunk, l) : null; }); tight = false; } }
  } else lat = lat.map(() => 0);
  const lag = (k) => (tight ? W4[k][0] : k * MEM_GAP);
  let ends = null, turn = null;
  if (last) {
    if (onStilts(t)) ends = v.mem.map((m, i) => deckSlot(v, t, i, n)); 
    else { u.stand = null; const s = standOf(v, t, face), [ex, ez] = onWay(trunk, trunk.len - 3), fl = Math.hypot(B.x - ex, B.z - ez) || 1, wx = (B.x - ex) / fl, wz = (B.z - ez) / fl, far = [...s].sort((a, b) => (b[0] - a[0]) * wx + (b[1] - a[1]) * wz), to = tight ? pairUp(q.map((i, k) => { const p = beside(trunk, trunk.len, lat[k], room[k]); return [p[0] - wx * lag(k), p[1] - wz * lag(k)]; }), far.map((o) => [goal.x + o[0], goal.z + o[1]]))[0] : null; q.forEach((i, k) => { s[i] = far[to ? to[k] : k]; }); ends = s; }      // the first to arrive takes the far place, so nobody drives through a parked friend
    u.stand && u.stand.s.forEach((o) => { o[2] = o[2] || 0; });
  }
  const R = []; q.forEach((i, k) => {
    const at = (d) => beside(trunk, d, lat[k], room[k]);
    const [sx, sz] = start[i], j = Math.min(trunk.len, nearOnWay(trunk, sx, sz, Math.min(trunk.len, 9)) + 2.6), J = at(j), j2 = at(Math.min(trunk.len, j + 0.5)), tl = Math.hypot(j2[0] - J[0], j2[1] - J[1]) || 1, d = Math.hypot(J[0] - sx, J[1] - sz) * 0.45;
    const join = linkWay({ x: sx, z: sz }, { x: J[0], z: J[1] }, tl === 1 ? { x: (sx + J[0]) / 2, z: (sz + J[1]) / 2 } : { x: J[0] - (j2[0] - J[0]) / tl * d, z: J[1] - (j2[1] - J[1]) / tl * d }), lj = wayOf(join).len, pts = [...join]; let out = trunk.len - lag(k), tail = null;
    if (ends) { const ex = goal.x + ends[i][0], ez = goal.z + ends[i][1]; out = nearOnWay(trunk, ex, ez) - 2.6; out = Math.max(j, Math.min(trunk.len, out)); const L = at(out), l2 = at(Math.max(0, out - 0.5)), ll = Math.hypot(L[0] - l2[0], L[1] - l2[1]) || 1, e = Math.hypot(ex - L[0], ez - L[1]) * 0.45; tail = linkWay({ x: L[0], z: L[1] }, { x: ex, z: ez }, { x: L[0] + (L[0] - l2[0]) / ll * e, z: L[1] + (L[1] - l2[1]) / ll * e }); }
    for (let d2 = j + 0.6; d2 < out; d2 += 0.6) { const p = at(d2); pts.push({ x: p[0], z: p[1] }); } if (tail) pts.push(...tail.slice(1)); else if (out > j) { const p = at(out); pts.push({ x: p[0], z: p[1] }); }
    const w = wayOf(v.u.ty.foot ? pts : offWalls(pts)), ea = v.u.ty.foot ? Math.min(1.6, w.len / 5) : Math.min(6, w.len / 4); R[i] = { w, k, lj, lout: lj + Math.max(0, out - j), hold: j - lj + lag(k), ea, j, room: lat[k] ? room[k] : null };
  });
  const c = Math.min(...R.map((r) => r.hold)); let total = 0; for (const r of R) { r.hold -= c; r.dur = r.w.len + 2 * r.ea; total = Math.max(total, r.hold + r.dur); }
  const cen = (f) => { let x = 0, z = 0; for (const r of R) { const p = f(r); x += p[0]; z += p[1]; } return [x / n, z / n]; }, c0 = cen((r) => onWay(r.w, 0)), c1 = cen((r) => onWay(r.w, r.w.len));
  let wait = 0; v.mem.forEach((m, i) => { const w = R[i].w, a = onWay(w, Math.min(w.len, 0.9)), o = w.pts[0]; R[i].y0 = Math.hypot(a[0] - o.x, a[1] - o.z) > 0.2 ? Math.atan2(a[1] - o.z, a[0] - o.x) : m.yaw; if (R[i].k < 2) wait = Math.max(wait, Math.abs(Math.atan2(Math.sin(R[i].y0 - m.yaw), Math.cos(R[i].y0 - m.yaw))) / TURN * 0.7); });      // turn on the spot first
  return { R, wait, tight, wide: lat.map((l, k) => (l ? room[k].reduce((a, b) => a + b, 0) / room[k].length : 0)), i: 0, gone: 0, total, last, trunk, off0: [v.x - c0[0], v.z - c0[1]], off1: [goal.x - c1[0], goal.z - c1[1]], pts: [S0, goal], end: goal, town: H.some((h, i) => { const q = terrAt(path[i].r, path[i].c); return q && (q.village || q.yard); }) };
}
function walkDrive(v, P, step, dt) {          // step = units to go this frame. -> true when everyone has arrived
  const n = v.mem.length, w = [], sp = Math.max(1, spd()); let x = 0, z = 0; if (P.wait > 0) P.wait -= dt * sp; else {      // drivers brake before they have to turn hard: the pace follows the vehicle that is furthest off its heading
    let off = 0; if (!v.u.ty.foot) v.mem.forEach((m, i) => { const r = P.R[i], t = P.gone - r.hold; if (t < 0.3 || t > r.dur - 0.5) return; const d = Math.max(0, Math.min(r.w.len, t - r.ea)), h = onWay(r.w, Math.min(r.w.len, d + 2.2)), b = onWay(r.w, d); if ((h[0] - b[0]) ** 2 + (h[1] - b[1]) ** 2 > 0.3) off = Math.max(off, Math.abs(Math.atan2(Math.sin(Math.atan2(h[1] - b[1], h[0] - b[0]) - m.yaw), Math.cos(Math.atan2(h[1] - b[1], h[0] - b[0]) - m.yaw)))); });
    const goal = Math.max(0.45, 1 - Math.max(0, off - 0.22) * 0.9); P.pace = (P.pace ?? 1) + (goal - (P.pace ?? 1)) * Math.min(1, dt * sp * (goal < (P.pace ?? 1) ? 7 : 2.5)); P.gone = Math.min(P.total, P.gone + step * P.pace);
  }
  v.mem.forEach((m, i) => {
    const r = P.R[i], t = Math.max(0, P.gone - r.hold), a = r.ea; let d = t < 2 * a ? t * t / (4 * a || 1) : t - a; const rem = Math.max(0, r.dur - t); if (rem < 2 * a) d = r.w.len - rem * rem / (4 * a || 1); d = Math.max(0, Math.min(r.w.len, d));      // pull away and stop gently
    const p = onWay(r.w, d), h = onWay(r.w, Math.min(r.w.len, d + 0.9)), b = onWay(r.w, Math.max(0, d - 0.3)); m.wx = p[0]; m.wz = p[1]; m.onWay = d > 0.02 && rem > 0.02; m.own = r.k === 0 || d < r.lj || d > r.lout || !!r.room && r.room[Math.min(r.room.length - 1, Math.round((r.j + d - r.lj) / FS))] > 0.3; x += p[0]; z += p[1];
    if (m.onWay && (h[0] - b[0]) ** 2 + (h[1] - b[1]) ** 2 > 0.01) { const y = Math.atan2(h[1] - b[1], h[0] - b[0]); swing(m, y, dt * TURN * sp); } else if (rem > 0.02) swing(m, r.y0, dt * TURN * sp);
    if (r.k === 0) w[0] = m;
  });
  const k = smooth(0, 1, P.gone / P.total); v.x = x / n + mix(P.off0[0], P.off1[0], k); v.z = z / n + mix(P.off0[1], P.off1[1], k); if (P.gone >= P.total) { v.x = P.end.x; v.z = P.end.z; v.easing = true; }
  for (const m of v.mem) { m.ox = m.wx - v.x; m.oz = m.wz - v.z; } if (w[0]) v.yaw = w[0].yaw; return P.gone >= P.total;
}
/* a standing vehicle turns to its place's heading by and by instead of jumping */
function easeStand(v, dt) {
  if (!v.easing || v.path || v.air) return; let more = false;
  v.mem.forEach((m, i) => { const t = terrAt(v.u.r, v.u.c), y = parkYaw(v, t, m, i), d = Math.atan2(Math.sin(y - m.yaw), Math.cos(y - m.yaw)); if (Math.abs(d) > 0.015) { m.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * (v.quick ? 6 : 1.9) * Math.min(3, Math.max(1, spd()))); more = true; } });
  if (v.group.visible || !more) placeVis(v); if (!more) v.easing = v.quick = false;
}

/* ---- 4. trees that get driven over ---- */
const FALL_S = 0.45, falling = [], _fm = new THREE.Matrix4(), _fp = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fs = new THREE.Vector3(), _fa = new THREE.Vector3(), _ft = new THREE.Quaternion();
function lowTree(r, m) { r.im.setMatrixAt(r.i, m); r.im.instanceMatrix.addUpdateRange(r.i * 16, 16); r.im.instanceMatrix.needsUpdate = true; }
function leanTree(r, k) {                     // k 0 = upright, 1 = on the ground
  r.up.decompose(_fp, _fq, _fs); _fa.set(Math.sin(r.fallTo), 0, -Math.cos(r.fallTo)).negate(); _ft.setFromAxisAngle(_fa, -1.5 * k * k); _fq.premultiply(_ft); _fs.x *= 1 - 0.35 * k; _fs.z *= 1 - 0.35 * k; _fp.y += 0.05 * k; r.saved.compose(_fp, _fq, _fs);
}
function fellTree(r, yaw, x, z, quiet) {
  if (r.down) return; r.down = 1; if (!r.up) { r.up = new THREE.Matrix4(); if (r.saved) r.up.copy(r.saved); else r.im.getMatrixAt(r.i, r.up); } if (!r.saved) r.saved = new THREE.Matrix4();
  const side = Math.sign(-(r.x - x) * Math.sin(yaw) + (r.z - z) * Math.cos(yaw)) || 1; r.fallTo = yaw + side * (0.75 + 0.6 * hash2(r.id, 3)); r.up.decompose(_fp, _fq, _fs); lowTree(r, _fm.compose(_fp, _fq, _fs.multiplyScalar(0.001)));      // far away the tree is simply gone; close by it lies on the ground
  treeCells(r, (k) => { if (treeN[k]) treeN[k]--; wayCost[k] = 0; });
  if (quiet) leanTree(r, 1); else { leanTree(r, 0); falling.push({ r, t: 0 }); }
}
function raiseTree(r) { if (!r.down) return; r.down = 0; r.saved.copy(r.up); lowTree(r, r.up); treeCells(r, (k) => { treeN[k]++; wayCost[k] = 0; }); const i = falling.findIndex((f) => f.r === r); if (i >= 0) falling.splice(i, 1); }
function raiseAll() { for (const r of TREE_LIST) if (r.down) raiseTree(r); }
function tickFalling(dt) { for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.t = Math.min(1, f.t + dt / FALL_S * Math.min(3, spd())); leanTree(f.r, f.t); if (f.t >= 1) falling.splice(i, 1); } }
/* trees that line a road are brushed, not felled. A parked tank also clears what stands in its own shape and before its gun. */
function crushTrees(v, quiet) {               // only what the player can see: a hidden Soviet platoon must not give itself away
  if (v.air || v.u.ty.foot || !v.group.visible) return;
  for (const m of v.mem) { const x = v.x + m.ox, z = v.z + m.oz; const c = Math.cos(m.yaw), s = Math.sin(m.yaw), big = !v.path && !m.small, g = m.yaw + (v.tYawGoal || 0), gc = Math.cos(g), gs = Math.sin(g), gun = big && v.hasTurret; if (![-1.6, -0.8, 0, 0.8, 1.6].some((q) => treeN[wIdx(x + c * q, z + s * q)] || gun && q > 0 && treeN[wIdx(x + gc * (q + 1), z + gs * (q + 1))])) continue; const RR = big ? 3.2 : 1.9;
    for (let a = Math.floor((x - RR) / LOD_CELL); a <= Math.floor((x + RR) / LOD_CELL); a++) for (let b = Math.floor((z - RR) / LOD_CELL); b <= Math.floor((z + RR) / LOD_CELL); b++) for (const r of lodBuckets.get(a + ',' + b) || []) { if (r.down) continue; const dx = r.x - x, dz = r.z - z, al = dx * c + dz * s, ac = -dx * s + dz * c; const gl = dx * gc + dz * gs, ga = Math.abs(-dx * gs + dz * gc);
      if (al > (big ? -1.8 : -1.45) && al < (big ? 1.9 : 1.6) && Math.abs(ac) < (v.path && roadDistAt(r.x, r.z) < 0.9 ? 0.4 : big ? 1.0 : 0.72) || gun && gl > 0 && gl < 3 && ga < 0.42) { fellTree(r, m.yaw, x, z, quiet); (v.felled = v.felled || []).push(r); } } }
}
function unfell(v) { for (const r of v.felled || []) raiseTree(r); v.felled = []; }

/* ---- 5. soldiers beside houses, at the wood edge and in the ditch ---- */
function squadSpots(v, t) {                   // -> 8 places measured from the middle of the platoon, or null for the plain line on open ground
  const kind = groundKind(t); if (kind === 'open' || onStilts(t) || !v.mem.length) return null; const f = v.yaw, fx = Math.cos(f), fz = Math.sin(f), out = [], cand = [];
  for (let dz = -4.8; dz <= 4.8; dz += 0.4) for (let dx = -4.8; dx <= 4.8; dx += 0.4) {
    if (HXIN(dx, dz) > 4.6) continue; const x = t.x + dx, z = t.z + dz, g = lotGap(x, z); if (g < 0.16 || wet(x, z) || v.mem.some((m) => Math.hypot(v.x + m.ox - x, v.z + m.oz - z) < 1.7)) continue;
    const m = Math.min(...v.mem.map((q) => Math.hypot(v.x + q.ox - x, v.z + q.oz - z))), rd = roadDistAt(x, z); let s = Math.abs(m - 2.3) * 0.5 - (dx * fx + dz * fz) * 0.1;
    if (kind === 'town') s += Math.min(1.2, Math.abs(g - 0.26)) * 3 + (rd < 0.45 ? 1.5 : 0) + (lotGap(x + fx * 0.8, z + fz * 0.8) < 0.05 ? 1.2 : 0); else if (kind === 'wood') { s += forestAmount(x + fx * 2, z + fz * 2) * 1.5 - Math.min(0.5, forestAmount(x - fx, z - fz)) * 2; if (treeN[wIdx(x, z)] > 1) s += 0.8; } else s += Math.abs(rd - 0.75) * 1.5;
    cand.push([x - v.x, z - v.z, s]);
  }
  cand.sort((a, b) => a[2] - b[2]); for (const gap of [0.85, 0.6]) { for (const c of cand) { if (out.length >= 8) break; if (out.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) > gap)) out.push(c); } if (out.length >= 8) break; }
  return out.length >= 8 ? out : null;
}
const SQUAD_LOW = ['prone', 'kneel', 'kneel', 'kneel', 'kneel', 'stand', 'prone', 'kneel'], SQUAD_ROLE = ['rifle', 'mg', 'rifle', 'at', 'leader', 'rifle', 'mg', 'rifle'];
function placeSquad(v, t, dug) {              // -> true when this platoon's soldiers have places of their own
  const open = !!t && groundKind(t) === 'open'; if (!t || open && !AFGHAN || onStilts(t)) return false; if (v.easing && v.ownSquad) return true;
  const key = [t.r, t.c, dug ? 1 : 0, v.mem.length, Math.round(v.yaw / 0.35), v.u.stand && v.u.stand.at].join(); if (v.ownKey === key) return !!v.ownSquad;
  v.ownKey = key; dropSquad(v); const c = Math.cos(v.yaw), q = Math.sin(v.yaw), k = 0.95, s = open ? SQUAD_ROLE.map((_, i) => { const x = (3.65 + (hash2(i, 9) - 0.5) * 1.5) * k, z = ((i - 3.5) * 0.9 + (i < 4 ? -0.75 : 0.75) + (hash2(i, 3) - 0.5) * 0.36) * k; return [x * c - z * q, x * q + z * c]; }) : squadSpots(v, t); if (!s) return false;      // open: the usual loose line, but on a mountain every man stands on his own bit of ground
  v.ownSquad = SOLDIER.make(lookOf(v.u), s.map(([x, z], i) => [SQUAD_ROLE[i], dug && SQUAD_LOW[i] === 'stand' ? 'kneel' : SQUAD_ROLE[i] === 'mg' ? 'prone' : SQUAD_ROLE[i] === 'at' ? 'kneel' : SQUAD_LOW[i], (x * c + z * q) / k, (-x * q + z * c) / k, (hash2(i, v.u.id) - 0.5) * 0.7, i * 7 + 3]));
  const y0 = standY(v.x, v.z), sink = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const lx = p.getX(i) * k, lz = p.getZ(i) * k; p.setY(i, p.getY(i) + (standY(v.x + lx * c - lz * q, v.z + lx * q + lz * c) - y0) / k); } p.needsUpdate = true; g.computeBoundingSphere(); }, C = v.ownSquad, mk = C.mkHi;
  sink(C.hull); if (mk) C.mkHi = () => { const had = !!C.hi; mk.call(C); if (!had && C.hi) sink(C.hi.hull); }; v.ownYaw = v.yaw; return true;
}
function dropSquad(v) { if (v.ownSquad) { v.ownSquad.hull.dispose(); if (v.ownSquad.hi) v.ownSquad.hi.hull.dispose(); } v.ownSquad = null; }

/* ---- 6. the outline where a tree or house hides a vehicle ---- */
const OUT_MAX = 40, OUT_COL = { US: new THREE.Color(0x7fc4ff), SU: new THREE.Color(0xff7a5c) }, outSets = new Map(), uOutPx = { value: new THREE.Vector2(0.004, 0.002) }, uOutA = { value: 0.55 };
const outVert = (grow) => `${grow ? 'attribute vec3 aSm; uniform vec2 uOutPx;' : ''} varying vec3 vC;
  void main(){ vC = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w;
  ${grow ? 'vec2 n = (projectionMatrix * viewMatrix * vec4(mat3(instanceMatrix) * aSm, 0.0)).xy; n.x /= max(uOutPx.x, 1e-5); n.y /= max(uOutPx.y, 1e-5); gl_Position.xy += n / max(length(n), 1e-4) * uOutPx * gl_Position.w; vec4 nr = projectionMatrix * viewMatrix * vec4(w.xyz + normalize(cameraPosition - w.xyz) * 0.9, 1.0); gl_Position.z = nr.z / nr.w * gl_Position.w;' : ''} }`;      // the line counts as a little closer than the vehicle, so grass and the ground under it do not set it off
const outMask = new THREE.ShaderMaterial({ vertexShader: outVert(false), fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }', colorWrite: false, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp });
const outLine = new THREE.ShaderMaterial({ uniforms: { uOutPx, uOutA }, vertexShader: outVert(true), fragmentShader: 'varying vec3 vC; uniform float uOutA; void main(){ gl_FragColor = vec4(vC, uOutA); }', depthFunc: THREE.GreaterDepth, depthWrite: false, transparent: true, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });      // ReplaceStencilOp: each pixel is tinted once
function roughShape(g) {                      // the same shape from about a tenth of the triangles, with one direction per corner so the line has no gaps
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, Q = 0.26, M = new Map(), P = [], id = new Int32Array(n), tri = [];
  for (let i = 0; i < n; i++) { const v = ix ? ix.getX(i) : i, x = p.getX(v), y = p.getY(v), z = p.getZ(v), k = Math.round(x / Q) + ',' + Math.round(y / Q) + ',' + Math.round(z / Q); let c = M.get(k); if (c === undefined) { c = P.length; M.set(k, c); P.push([0, 0, 0, 0, 0, 0, 0]); } const a = P[c]; a[0] += x; a[1] += y; a[2] += z; a[3]++; id[i] = c; }
  for (const a of P) for (let q = 0; q < 3; q++) a[q] /= a[3]; const had = new Set();
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [id[i], id[i + 1], id[i + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); tri.push(a, b, c);
    const A = P[a], B = P[b], C = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const o of [A, B, C]) for (let q = 0; q < 3; q++) o[4 + q] += N[q]; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((a) => a.slice(0, 3)), 3)); out.setAttribute('aSm', new THREE.Float32BufferAttribute(P.flatMap((a) => { const l = Math.hypot(a[4], a[5], a[6]) || 1; return [a[4] / l, a[5] / l, a[6] / l]; }), 3)); out.setIndex(tri); return out;
}
function outSet(src) {
  let s = outSets.get(src); if (s) return s; const g = roughShape(src);
  const mk = (mat, order) => { const m = new THREE.InstancedMesh(g, mat, OUT_MAX); m.setColorAt(0, OUT_COL.US); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = order; m.count = 0; m.visible = false; scene.add(m); return m; };
  s = { mask: mk(outMask, 7), line: mk(outLine, 8), n: 0 }; outSets.set(src, s); return s;
}
function hiddenFrom(x, y, z) {                // does a tree or a house stand between the camera and this point?
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, L = Math.hypot(cx - x, cz - z), ux = (cx - x) / L, uz = (cz - z) / L, rise = (cy - y) / L;
  for (let d = 0.8; d < Math.min(L - 1, 14); d += 0.8) { const up = rise * d; if (up > 7) return false; const px = x + ux * d, pz = z + uz * d, lots = lotsAt(px, pz).length > 0, tr = treeN[wIdx(px, pz)]; if (!lots && !tr) continue; const ly = y + up, h = height(px, pz);
    if (lots && h + 1.4 > ly && lotGap(px, pz) < 0.05) return true;
    if (tr && h + 3.4 > ly) for (const r of lodBuckets.get(Math.floor(px / LOD_CELL) + ',' + Math.floor(pz / LOD_CELL)) || []) if (!r.down && !r.g && Math.hypot(r.x - px, r.z - pz) < 0.6 && h + (r.kind === 'broad' ? 1.6 : 2.6) > ly) return true; }
  return false;
}
let outTurn = 0, outN = 0;
function tickOutlines() {                     // map view only: the battle camera has no outlines, like the unit badges
  const list = [...vis.values()], px = 0.5 + 0.6 * Math.min(1, 40 / Math.max(20, cam.dist)), shown = (v) => !v.air && !v.ship && !v.wreck && !v.u.ty.foot && v.group.visible && cam.dist < 190 && cam.dist > 42 && !FXS.cine; let n = 0, fresh = false; uOutA.value = 0.55 * Math.min(1, Math.max(0, (cam.dist - 42) / 22)); uOutPx.value.set(px * 2 / innerWidth, px * 2 / innerHeight); outTurn++;      // close up you see the vehicle itself, and the line would only be a scribble over the trees
  for (let q = 0; q < list.length; q++) { const v = list[q], on = shown(v); if (on && (outTurn + q) % 10 === 0) for (const m of v.mem) { const x = v.x + m.ox, z = v.z + m.oz, h = hiddenFrom(x, standY(x, z) + 0.7, z); if (h !== !!m.hid) { m.hid = h; fresh = true; } } if (on) for (const m of v.mem) if (m.hid) { n++; if (v.path || v.easing || v.hasTurret && Math.abs(v.tYawGoal - v.tYaw) > 0.02) fresh = true; } }
  if (!fresh && n === outN && outTurn % 30) return; outN = n;                 // nothing moved: keep what is there
  for (const s of outSets.values()) s.n = 0;
  if (n) for (const v of list) if (shown(v)) for (const m of v.mem) { if (!m.hid) continue; m.g.updateWorldMatrix(true, true); const lod = m.hull.userData.lod; for (const o of [m.hull, m.turret]) { if (!o) continue; const s = outSet(lod ? (o === m.hull ? lod.hull : lod.turret) : o.geometry); if (s.n >= OUT_MAX) continue; for (const im of [s.mask, s.line]) { im.setMatrixAt(s.n, o.matrixWorld); im.setColorAt(s.n, OUT_COL[v.u.side]); } s.n++; } }
  for (const s of outSets.values()) for (const im of [s.mask, s.line]) { im.count = s.n; im.visible = s.n > 0; if (s.n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } }
}
