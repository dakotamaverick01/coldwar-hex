/* ============================================================
   PLACE YOUR UNITS (the owner, 21 Dec: "I like the points idea... can we place units in a given area in-game?")
   The points are spent on the menu page (tools/menu_screens.js). Here the units stand in a suggested setup on the real map -> tap a unit, tap a hex -> Start.
   Only your own area is outlined; the Soviet setup stays hidden until the mission starts.
   ============================================================ */
/* ---- placing ---- */
const zoneMesh = new THREE.Mesh(new THREE.BufferGeometry(), hlMat); zoneMesh.frustumCulled = false; zoneMesh.renderOrder = 6; zoneMesh.visible = false; scene.add(zoneMesh);
let placing = null;
function clearGame() {                       // take the last battle off the map
  for (const v of vis.values()) { scene.remove(v.group); scene.remove(v.berm); } vis.clear(); raiseAll(); for (const t of objTags) t.el.remove(); objTags = []; clearMines(); everSeen.clear(); fallen.length = rolling.length = 0; pyreN = -1;
  Object.assign(S, { sel: null, target: null, aim: null, undo: null, look: null, air: false, airAim: null, reach: null, busy: false }); G = null; placing = null; zoneMesh.visible = false; setHighlights([]);
}
function drawZone() {                        // one bright line around your own area, nothing over the ground inside it
  const P = [], C = [], I = [], RAD = 5.77, W = 0.55, SEG = 4;
  for (const t of TERR.values()) if (G.zone(t)) for (let k = 0; k < 6; k++) {
    const m = Math.PI / 3 * (k + 1), nb = HX.pointToHex(t.x + Math.cos(m) * 10, t.z + Math.sin(m) * 10), T2 = TERR.get(HXK(nb.r, nb.c)); if (T2 && G.zone(T2)) continue;
    const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3, b0 = P.length / 3;
    for (let i = 0; i <= SEG; i++) for (const q of [RAD, RAD - W * 1.6]) { const f = i / SEG, x = t.x + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * q, z = t.z + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * q; P.push(x, Math.max(height(x, z), waterAt(x, z)) + 0.22, z); C.push(1, 0.96, 0.78, 0.95); }
    for (let i = 0; i < SEG; i++) { const o = b0 + i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 4)); g.setIndex(I); zoneMesh.geometry.dispose(); zoneMesh.geometry = g; zoneMesh.visible = true;
}
/* what the picked unit covers from where it stands: light = it can see and reach it, dark = hidden from it */
function coverView(u) {
  const reach = u.ty.indirect || !u.ty.range ? 0 : u.ty.range, out = []; if (!reach) return u.ty.truck ? HX.hexRing(u.r, u.c, R.SUP_RANGE).filter((h) => terrAt(h.r, h.c)).map((h) => ({ r: h.r, c: h.c, col: [1, 0.8, 0.25, 0.7], flat: true })) : out;
  for (const h of HX.hexesWithin(u.r, u.c, reach)) { const t = terrAt(h.r, h.c), d = R.dist(u, h); if (!t || !d) continue; const ok = d <= 1 || R.losU(u, u, { ty: {} }, h); out.push({ r: h.r, c: h.c, col: ok ? [1, 0.93, 0.5, 0.17] : [0.02, 0.03, 0.06, 0.4], flat: true }); }
  return out;
}
function startPlacing(M, go) {
  placing = { M, go, start: new Map(G.units.filter((u) => u.side === 'US').map((u) => [u.id, { r: u.r, c: u.c, dug: u.dug }])), moved: false }; drawZone(); refreshFog();
  const mine = R.alive('US'); let x = 0, z = 0; for (const u of mine) { const p = HX.hexCenter(u.r, u.c); x += p.x; z += p.z; }
  flyTo({ tx: x / mine.length, tz: z / mine.length + 6, dist: 125, yaw: 1.62, pitchOff: 0.06 }, 1.2); refreshHighlights(); hud();
}
function hudPlace() {
  gPlace.style.display = S.phase === 'place' && placing ? 'block' : 'none'; if (!placing || S.phase !== 'place') return;
  const u = S.sel, def = R.alive('US').some((x) => x.dug);
  gPlace.innerHTML = u ? `<b>${u.ty.label}</b> ${u.call}<p>${u.ty.hq ? `Leads units within ${R.CMD_RANGE} hexes.` : u.ty.truck ? 'Yellow ring: supply range.' : u.ty.indirect ? 'Fires over hills. Keep it back.' : 'Light hexes: in its line of fire. Dark: hidden.'}</p>`
    : `<b>Place your units</b><p>Tap a unit, then a hex inside the line.${def ? ' Ground units start dug in.' : ''}</p>`;
  const row = document.createElement('div'); row.className = 'row'; gPlace.appendChild(row);
  for (const [t, cls, f] of [['Attachments', '', () => { if (campRun) { campRun = null; clearGame(); campScreen('loan'); return; } const M = placing.M, d = G.diff; toHome(`force=${M.id}&d=${d}`); }],
    ['Reset', '', () => { for (const [id, p] of placing.start) { const x = G.units.find((q) => q.id === id); x.r = p.r; x.c = p.c; settle(x); } placing.moved = false; S.sel = null; refreshHighlights(); hud(); }], ['Start', 'st', beginBattle]]) { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.addEventListener('click', f); if (t === 'Reset' && !placing.moved) b.disabled = true, b.style.opacity = 0.45; row.appendChild(b); }
}
function settle(u) { const v = V(u), p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; v.halt = v.easing = false; v.bermKey = ''; unfell(v); if (v.air) v.fly = standY(p.x, p.z) + 4.4; placeVis(v); }
function placeTap(sx, sy) {
  const u = S.sel, p = u && pickGround(sx, sy), h = p && HX.pointToHex(p.x, p.z), free = h && terrAt(h.r, h.c) && G.zone(terrAt(h.r, h.c)) && !R.unitAt(h.r, h.c), q = tapMeans(sx, sy, free ? [h] : [], (x) => x.side === 'US', null), hit = q && q.unit;
  if (hit) S.sel = hit === u ? null : hit;
  else if (u) {
    if (!p) return; const o = R.place(u, h.r, h.c);
    if (!o) { banner('Outside your area', terrAt(h.r, h.c) && terrAt(h.r, h.c).kind === 'river' ? 'Not in the river' : ''); return; }
    settle(u); if (o !== true) settle(o); placing.moved = true;
  }
  refreshHighlights(); hud();
}
function beginBattle() {
  const go = placing.go; S.sel = null; zoneMesh.visible = false; S.phase = 'player'; placing = null; R.begin(); for (const u of G.units) u.team = undefined; makeTeams(); refreshFog(); for (const v of vis.values()) refreshBadge(v); go(); if (!localStorage.getItem('af-howto2')) howTo(orders); else orders(); if (G.landing) { const b = G.landing.ferry ? spotOf(-2, 3) : spotOf(-5, -1); glideTo(b.x, b.z); }
}
