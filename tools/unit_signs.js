/* ============================================================
   UNIT SIGNS: a paper counter with the army symbol for every platoon ("B: Stack", the owner's pick of 24 Dec from neon/markers.html).
   Signs keep the same size on the screen at every zoom. Signs of one side that would cover each other join into one counter with a number;
   a tap opens it (openTray). Close up the counter becomes a small plate below the vehicles.
   Also here: the big hit chance on the enemy you aim at (tickOdds).
   v.st = what the sign shows, frozen while v.held (a hit is not told before the round lands). v.rect = its place on the screen, used by tapMeans.
   v.grp = the platoons in this counter (on its lead), v.under = this platoon sits in another one's counter.
   ============================================================ */
const SG = { W: 64, H: 56, X: 7, Y: 9, w: 46, h: 40, PX: 7, PY: 16, pw: 52, ph: 24, TEX: 3, ink: '#14170f', paper: '#f4eedd', dim: '#c3ba9c' };
const SG_FONT = '"Helvetica Neue", -apple-system, system-ui, Arial, sans-serif';
const sgSym = new Map();                     // the army symbol per kind and side, drawn once
function symbolOf(u) {
  const red = RED(), k = u.type + u.side + red; let s = sgSym.get(k); if (s) return s;
  s = { img: new Image(), ok: false }; sgSym.set(k, s); s.img.onload = () => { s.ok = true; };
  s.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(NEON_NATO.natoSymbol(u.ty.sym || u.type, u.side, { width: 272, height: 208, icon: u.ty.ship ? SHIP_ICON : NEON_NATO_AIR.airIcon(u.ty.sym || u.type) }).replaceAll('#7cc4fa', red ? '#f0604f' : '#4aa6f5').replaceAll('#f4867c', red ? '#4aa6f5' : '#f0604f'));      // stronger than on paper: the game's picture washes colors out
  return s;
}
/* what one platoon has to tell */
function signState(u) {
  return { zero: u.alive && zeroed(u), hp: u.hp, n: Math.min(6, u.ty.n), mor: u.alive ? R.morState(u) : 'steady', low: !!u.ty.ammo && u.ammo < 2, dug: !!u.dug,
    done: u.side === 'US' && S.phase === 'player' && !!u.done, watch: u.side === 'US' && (S.phase === 'enemy' || !!u.done) && !u.ty.hq && !!R.onWatch && R.onWatch(u) };
}
function signCanvas() { const c = document.createElement('canvas'); c.width = SG.W * SG.TEX; c.height = SG.H * SG.TEX; return c; }
/* t = signState, plus sel, tgt, count and plate */
function drawSign(cv, u, t) {
  const g = cv.getContext('2d'), P = t.plate, X = P ? SG.PX : SG.X, Y = P ? SG.PY : SG.Y, w = P ? SG.pw : SG.w, h = P ? SG.ph : SG.h, us = u.side === 'US', sym = symbolOf(u);
  const box = (x, y, bw, bh, fill, lw = 1.5) => { g.fillStyle = fill; g.fillRect(x, y, bw, bh); g.lineWidth = lw; g.strokeStyle = SG.ink; g.strokeRect(x, y, bw, bh); };
  const text = (s, x, y, px, col, max, al = 'left') => { g.font = `800 ${px}px ${SG_FONT}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  g.setTransform(SG.TEX, 0, 0, SG.TEX, 0, 0); g.clearRect(0, 0, SG.W, SG.H);
  for (let l = Math.min(2, (t.count || 1) - 1); l > 0; l--) box(X + l * 2.5, Y + l * 2.5, w, h, l === 1 ? '#d8cfb2' : '#bfb596', 1.3);
  if (t.sel || t.tgt) { g.lineWidth = 7.5; g.strokeStyle = SG.ink; g.strokeRect(X, Y, w, h); g.lineWidth = 5; g.strokeStyle = t.tgt ? '#d2401c' : '#ffd23c'; g.strokeRect(X, Y, w, h); }
  box(X, Y, w, h, t.done ? SG.dim : SG.paper);
  // the symbol
  const sw = P ? 25 : 31.5, sh = sw * 38 / 46, sx = P ? X + 1.5 : X + 12, sy = P ? Y + 1.7 : Y + 2;
  if (sym.ok) g.drawImage(sym.img, 11 * 4, 1.5 * 4, 46 * 4, 38 * 4, sx, sy, sw, sh);
  if (t.done) { g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip(); g.fillStyle = 'rgba(195,186,156,.45)'; g.fillRect(sx, sy, sw, sh); g.strokeStyle = 'rgba(20,23,15,.4)'; g.lineWidth = 1.2; g.beginPath(); for (let i = -sh; i < sw; i += 4.5) { g.moveTo(sx + i, sy + sh); g.lineTo(sx + i + sh, sy); } g.stroke(); g.restore(); }
  // its name, on the color of its morale
  const col = t.mor === 'broken' ? '#c9301f' : t.mor === 'shaken' ? '#eda92a' : null, name = u.ty.naval && us ? u.call : u.ty.short, nx = P ? X + 27.5 : X, ny = P ? Y : Y + 28.5, nw = P ? w - 27.5 : w, nh = P ? 13 : h - 28.5, ink = t.mor === 'broken' ? '#fff' : SG.ink;
  if (col) { g.fillStyle = col; g.fillRect(nx + 0.75, ny + 0.75, nw - 1.5, nh - 1.5); }
  const dw = t.dug && !P ? 18 : 0; text(name, nx + (P ? 1.5 : 3), ny + nh / 2 + 0.3, P ? 9.5 : 10.5, ink, nw - 5 - dw);
  if (dw) { g.fillStyle = '#4a3a22'; g.fillRect(X + w - dw - 1.5, ny + 1.6, dw, nh - 3.4); text('DUG', X + w - dw / 2 - 1.5, ny + nh / 2 + 0.3, 7.6, '#fff', dw - 1, 'center'); }
  // one box per vehicle, black = lost
  const live = us !== RED() ? '#2f90e6' : '#e24a3a', n = t.n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i < t.hp ? live : '#1d211b'; g.lineWidth = 0.9; g.strokeStyle = SG.ink; let r;
    if (P) { const bw = (nw - 5 - (n - 1) * 1.4) / n; r = [nx + 1.5 + i * (bw + 1.4), Y + 14.5, bw, 6.2]; } else { const bh = (24.5 - (n - 1) * 1.5) / n; r = [X + 3, Y + 3 + (n - 1 - i) * (bh + 1.5), 7, bh]; }
    g.fillRect(...r); g.strokeRect(...r);
  }
  // corners: low ammo, on watch, shaken or broken, how many platoons
  const mark = (cx, cy, fill) => { g.save(); g.translate(cx, cy); g.fillStyle = fill; g.strokeStyle = SG.ink; g.lineWidth = 1.3; };
  if (t.low) { mark(X, Y, '#ffd23c'); g.beginPath(); g.moveTo(0, -7); g.lineTo(7, 5.5); g.lineTo(-7, 5.5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = SG.ink; g.fillRect(-1, -2.6, 2, 4.4); g.fillRect(-1, 2.7, 2, 1.7); g.restore(); }
  if (t.watch) { mark(X, P ? Y + h : Y + 28, SG.paper); g.fillRect(-6, -4.5, 12, 9); g.strokeRect(-6, -4.5, 12, 9); g.beginPath(); g.moveTo(-4.3, 0); g.quadraticCurveTo(0, -4.6, 4.3, 0); g.quadraticCurveTo(0, 4.6, -4.3, 0); g.stroke(); g.fillStyle = SG.ink; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill(); g.restore(); }
  if (col) { mark(X + w, P ? Y + h : Y + 18, col); g.fillRect(-5.5, -5.5, 11, 11); g.strokeRect(-5.5, -5.5, 11, 11); g.lineWidth = 1.8; g.strokeStyle = ink; g.beginPath(); if (t.mor === 'broken') { g.moveTo(-3, -3); g.lineTo(3, 3); g.moveTo(3, -3); g.lineTo(-3, 3); } else { g.moveTo(-3.7, 1.4); g.lineTo(-1, -2.6); g.lineTo(1, 2.6); g.lineTo(3.7, -1.4); } g.stroke(); g.restore(); }
  if (t.zero) { mark(X + w / 2 - 2, P ? Y - 3 : Y, '#ffc01e'); g.beginPath(); g.arc(0, 0, 7.2, 0, 7); g.fill(); g.lineWidth = 1.6; g.stroke(); g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(a * 2.4, b * 2.4); g.lineTo(a * 8.6, b * 8.6); } g.stroke(); g.fillStyle = SG.ink; g.beginPath(); g.arc(0, 0, 1.3, 0, 7); g.fill(); g.restore(); }
  if (t.count > 1) { box(X + w - 11, Y - 8, 19, 13, SG.ink, 1); g.strokeStyle = SG.paper; g.lineWidth = 1; g.strokeRect(X + w - 11, Y - 8, 19, 13); text('×' + t.count, X + w - 1.5, Y - 1, 10.5, SG.paper, 17, 'center'); }
  return sym.ok;
}

let sgNext = 0;
const signShown = (v) => S.quiet !== 2 && !(v.u.ty.civ && v.u.side === 'SU' && RED()) && v.group.visible && v.sp.visible && (v.u.alive || v.held);
function tickSigns(dt) {
  const list = [], sea = !!G && naval(), aim = S.aim ? S.aim.t : S.airAim; camera.updateMatrixWorld();
  const W = innerWidth, H = innerHeight, tan = 2 * Math.tan(camera.fov * Math.PI / 360) / H, K = 1.08 - 0.16 * Math.max(0, Math.min(1, (cam.dist - 130) / 110));
  for (const v of vis.values()) {
    v.rect = null; const on = !FXS.cine && signShown(v); v.sp.material.visible = false; if (!on) { v.under = null; continue; }
    if (!v.held || !v.st) v.st = signState(v.u);
    const p = v.group.position; _v.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse); const dep = -_v.z; if (dep < 1) { v.under = null; continue; }
    v.plate = dep < (v.plate ? 52 : 46); v.wpp = dep * tan; v.k = K * (v.plate ? 1.12 : Math.max(0.72, Math.min(1, cam.dist * 1.45 / dep)));      // a little smaller far behind the middle of the picture
    const up = v.plate ? 0.4 : v.air ? v.fly - p.y + 1.6 : v.ship ? v.ship.s.tall : 2.0; v.up = up;
    _v.set(p.x, p.y + up, p.z).project(camera); v.ax = (_v.x * 0.5 + 0.5) * W; v.ay = (-_v.y * 0.5 + 0.5) * H + (v.plate ? Math.min(90, 1.5 / v.wpp) : 0); list.push(v);
  }
  sgNext -= dt; if (sgNext <= 0) { sgNext = 0.15; joinSigns(list, sea); }
  const mix = Math.min(1, dt * 10);
  for (const v of list) {
    if (v.under && !v.under.grp) v.under = null; if (v.under) continue;
    const m = v.grp || [v], n = m.length; let x = 0, y = 0; for (const q of m) { x += q.ax; y += q.ay; } x /= n; y /= n;
    v.ox = (v.ox || 0) + ((v.gx || 0) - (v.ox || 0)) * mix; v.oy = (v.oy || 0) + ((v.gy || 0) - (v.oy || 0)) * mix;
    const dx = x - v.ax + v.ox, dy = y - v.ay + v.oy + (v.plate ? Math.min(90, 1.5 / v.wpp) : 0);
    const t = { ...v.st, plate: v.plate, count: n, sel: m.some((q) => q.u === S.sel), tgt: !!aim && m.some((q) => q.u === aim) };
    if (n > 1) { const any = (f) => m.some((q) => f(q.st)); t.low = any((q) => q.low); t.zero = any((q) => q.zero); t.watch = any((q) => q.watch); t.done = !any((q) => !q.done); t.mor = any((q) => q.mor === 'broken') ? 'broken' : any((q) => q.mor === 'shaken') ? 'shaken' : 'steady'; }
    const key = Object.values(t).join(); if (key !== v.sKey) { if (drawSign(v.cv, v.u, t)) v.sKey = key; v.tex.needsUpdate = true; }
    const P = v.plate, k = v.k, cx = P ? SG.PX + SG.pw / 2 : SG.X + SG.w / 2, cy = P ? SG.PY : SG.Y + SG.h;      // the point of the picture that sits on the platoon
    v.sp.center.set((cx - dx / k) / SG.W, 1 - (cy - dy / k) / SG.H); v.sp.position.set(0, v.up, 0); v.sp.scale.set(SG.W * k * v.wpp, SG.H * k * v.wpp, 1);
    v.sp.renderOrder = t.tgt ? 23 : t.sel ? 22 : 20; v.sp.material.visible = true;
    const w = (P ? SG.pw : SG.w) * k, h = (P ? SG.ph : SG.h) * k, by = v.ay - (P ? Math.min(90, 1.5 / v.wpp) : 0) + dy; v.rect = { x: v.ax + dx, y: P ? by + h / 2 : by - h / 2, w, h };
  }
  tickTray(); tickOdds(dt); tickEnds();
}
/* which signs share a counter, and small steps aside for the rest. Joined signs stay joined until they are well clear, so nothing flickers while the map moves. */
function joinSigns(list, sea) {
  const lone = heroOf(), may = (v) => !sea && v.u !== lone /* the platoon of the story always has its own sign: one tap picks it */ && !v.plate && !v.path && !v.forceShow && !v.held && (S.phase === 'player' || S.phase === 'enemy'), used = new Set(), all = [];
  for (const v of list) {
    const w = SG.w * v.k, h = SG.h * v.k; if (used.has(v)) continue; used.add(v); const m = [v];
    if (may(v)) for (const q of list) if (!used.has(q) && q.u.side === v.u.side && may(q)) { const was = v.pack && v.pack === q.pack, f = was ? 1.05 : 0.86; if (Math.abs(q.ax - v.ax) < w * f && Math.abs(q.ay - v.ay) < h * f) { m.push(q); used.add(q); } }
    const pack = m.length > 1 ? m.map((q) => q.u.id).join() : null, aim = S.aim ? S.aim.t : S.airAim;
    const lead = m.find((q) => q.u === aim) || m.find((q) => q.u === S.sel) || m.find((q) => !q.st.done) || m[0];
    for (const q of m) { q.pack = pack; q.grp = null; q.under = q === lead ? null : lead; } lead.grp = m.length > 1 ? m : null;
    let x = 0, y = 0; for (const q of m) { x += q.ax; y += q.ay; } all.push({ v: lead, x: x / m.length, y: y / m.length, w: lead.plate ? SG.pw * lead.k : w + (m.length > 1 ? 7 : 0), h: lead.plate ? SG.ph * lead.k : h + (m.length > 1 ? 9 : 0), dx: 0, dy: 0 });
  }
  for (let i = 0; i < 14; i++) for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    const p = all[a], q = all[b], rx = q.x + q.dx - p.x - p.dx, ry = q.y + q.dy - p.y - p.dy, ox = (p.w + q.w) / 2 + 2 - Math.abs(rx), oy = (p.h + q.h) / 2 + 2 - Math.abs(ry); if (ox <= 0 || oy <= 0) continue;
    if (ox < oy) { const s = (rx < 0 ? -1 : 1) * ox * 0.5; p.dx -= s; q.dx += s; } else { const s = (ry < 0 ? -1 : 1) * oy * 0.5; p.dy -= s; q.dy += s; }
  }
  for (const p of all) { const w = SG.w * p.v.k, h = SG.h * p.v.k; p.v.gx = Math.max(-w * 0.7, Math.min(w * 0.7, p.dx)); p.v.gy = Math.max(-h * 0.7, Math.min(h * 0.7, p.dy)); }
}

/* ---- an opened counter: every platoon in it, with your chance to hit it ---- */
const sgCss = document.createElement('style');
sgCss.textContent = `#gTray { position:fixed; z-index:6; left:0; top:0; display:none; flex-wrap:wrap; gap:2px; max-width:min(354px, calc(100vw - 16px)); padding:4px; background:var(--af-paper); border:2px solid var(--af-ink); box-shadow:0 3px 10px #0007; }
#gTray button { width:67px; min-height:62px; padding:2px 0 3px; border:0; border-radius:0; background:none; color:var(--af-ink); font:800 15px/1 ${SG_FONT}; } #gTray canvas { position:static; display:block; touch-action:manipulation; pointer-events:none; width:64px; height:56px; margin:auto; }
#gOdds { position:fixed; z-index:4; left:0; top:0; width:104px; height:64px; display:none; pointer-events:none; background:#f7f2e4; border:2.5px solid #14170f; box-shadow:0 2px 6px #0006; color:#14170f; text-align:center; font:900 34px/39px ${SG_FONT}; }
#gOdds b { display:block; height:21px; font:900 16px/21px ${SG_FONT}; letter-spacing:.03em; color:#fff; border-bottom:2px solid #14170f; }
#gOdds.good b { background:#23803a; } #gOdds.mid b { background:#eda92a; color:#14170f; } #gOdds.poor b { background:repeating-linear-gradient(115deg, #c9301f 0 7px, #a32314 7px 14px); }
#gLead { position:fixed; z-index:4; left:0; top:0; height:3px; display:none; pointer-events:none; background:#14170f; box-shadow:0 0 0 1px #f7f2e4; transform-origin:0 50%; }`;
document.head.appendChild(sgCss);
const [gTray, gOdds, gLead] = ['gTray', 'gOdds', 'gLead'].map((id) => { const e = document.createElement('div'); e.id = id; document.body.appendChild(e); return e; });
let tray = null;
gTray.addEventListener('pointerdown', () => { if (tray) tray.armed = true; });      // the click that belongs to the opening tap does not count
function closeTray() { if (!tray) return false; tray = null; gTray.style.display = 'none'; return true; }
function openTray(units, pick) {
  const u = S.sel, mine = u && u.side === 'US' && !S.air; gTray.textContent = ''; const at = units.map((e) => V(e)).map((v) => v.under || v)[0];
  tray = { at, draw: [], c: [cam.tx, cam.tz, cam.dist, cam.yaw] };
  for (const e of units) {
    const b = document.createElement('button'), cv = signCanvas(), o = mine && e.side === 'SU' && R.canAttack(u) ? R.odds(u, e) : null; b.append(cv); b.setAttribute('aria-label', e.ty.label);
    if (o) b.append(`${Math.round(o.p * 100)}%`); tray.draw.push({ cv, e, ok: false }); b.addEventListener('click', (ev) => { if (!tray || (!tray.armed && ev.detail)) return; closeTray(); pick(e); }); gTray.append(b);
  }
  gTray.style.display = 'flex'; tray.w = gTray.offsetWidth; tray.h = gTray.offsetHeight; tickTray();
}
function tickTray() {
  if (!tray) return; const c = tray.c, r = tray.at.rect;
  if (!r || S.busy || S.phase !== 'player' || Math.hypot(cam.tx - c[0], cam.tz - c[1]) > cam.dist * 0.06 || Math.abs(cam.dist / c[2] - 1) > 0.12 || Math.abs(cam.yaw - c[3]) > 0.2) { closeTray(); return; }
  for (const d of tray.draw) if (!d.ok) d.ok = drawSign(d.cv, d.e, { ...signState(d.e), sel: d.e === S.sel });
  const top = Math.max(gObj.getBoundingClientRect().bottom, gPause.getBoundingClientRect().bottom) + 6, low = (gCard.style.display !== 'none' ? gCard : gEnd).getBoundingClientRect().top - 6;
  let y = r.y - r.h / 2 - 14 - tray.h; if (y < top) y = r.y + r.h / 2 + 12; y = Math.max(top, Math.min(low - tray.h, y));
  gTray.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - tray.w - 8, r.x - tray.w / 2)))}px, ${Math.round(y)}px)`;
}

/* ---- the hit chance, next to the enemy you aim at: never on it, on your own platoon, under a panel or past the edge ---- */
const OD = { w: 104, h: 64, t: 0, u: null, dx: 0, dy: 0, key: '' };
function tickOdds(dt) {
  const a = S.phase === 'player' && !S.busy && !S.look && !FXS.cine && !tray && S.aim && S.aim.o && S.aim.o.p !== undefined ? S.aim : null, v = a && V(a.t), r = v && (v.under || v).rect;
  if (!r || r.x < 0 || r.x > innerWidth || r.y < 0 || r.y > innerHeight) { if (OD.key) { OD.key = ''; OD.u = null; gOdds.style.display = gLead.style.display = 'none'; } return; }
  const o = a.o, p = Math.round(o.p * 100), tier = !o.hi || p < 35 ? 'poor' : p < 60 ? 'mid' : 'good', key = [p, o.side, tier].join();
  if (key !== OD.key) { OD.key = key; gOdds.className = tier; gOdds.innerHTML = `<b>${tier === 'good' ? '▲' : tier === 'mid' ? '◆' : '▼'} ${o.side.toUpperCase()}</b>${p}%`; gOdds.style.display = gLead.style.display = 'block'; }
  const { w, h } = OD, W = innerWidth; OD.t -= dt;
  if (OD.u !== a.t || OD.t <= 0) {
    OD.t = 0.25; const hud = [gTurn, gObj, gCard, gNext, gEnd, gPause, gAir, gUndo, gNow].map((e) => e.getBoundingClientRect()).filter((b) => b.width), signs = []; for (const q of vis.values()) if (q.rect && q.rect !== r) signs.push([q.rect, q.u === S.sel || (q.grp && q.grp.some((z) => z.u === S.sel))]);
    const top = 8, low = innerHeight - 8, cost = (x, y) => {
      if (x - w / 2 < 6 || x + w / 2 > W - 6 || y - h / 2 < top || y + h / 2 > low || hud.some((b) => x - w / 2 < b.right + 4 && x + w / 2 > b.left - 4 && y - h / 2 < b.bottom + 4 && y + h / 2 > b.top - 4)) return 1e6;
      if (Math.abs(x - r.x) < (w + r.w) / 2 + 9 && Math.abs(y - r.y) < (h + r.h) / 2 + 9) return 1e7;
      let c = Math.hypot(x - r.x, y - r.y) + Math.max(0, y - r.y) * 0.5;      // rather above: below stand the vehicles
      for (const [s, own] of signs) { const ex = Math.min(x + w / 2, s.x + s.w / 2) - Math.max(x - w / 2, s.x - s.w / 2), ey = Math.min(y + h / 2, s.y + s.h / 2) - Math.max(y - h / 2, s.y - s.h / 2); if (ex > 0 && ey > 0) c += own ? 4000 : 40 + ex * ey * 0.25;
        for (let f = 0.2; f < 0.9; f += 0.2) if (Math.abs(r.x + (x - r.x) * f - s.x) < s.w / 2 && Math.abs(r.y + (y - r.y) * f - s.y) < s.h / 2) { c += own ? 60 : 22; break; } }      // nor should its line cross other signs
      return c;
    };
    let best = OD.u === a.t ? cost(r.x + OD.dx, r.y + OD.dy) * 0.8 : 1e8, bx = OD.dx, by = OD.dy;
    for (const far of [0, 24, 55, 95, 150]) for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, dx = Math.cos(q) * ((r.w + w) / 2 + 12 + far), dy = Math.sin(q) * ((r.h + h) / 2 + 12 + far), c = cost(r.x + dx, r.y + dy); if (c < best) { best = c; bx = dx; by = dy; } }
    OD.u = a.t; OD.dx = bx; OD.dy = by;
  }
  const x = r.x + OD.dx, y = r.y + OD.dy; gOdds.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px)`;
  const cut = (bw, bh) => Math.min(bw / 2 / Math.max(1e-3, Math.abs(OD.dx)), bh / 2 / Math.max(1e-3, Math.abs(OD.dy))), t0 = cut(r.w + 6, r.h + 6), t1 = 1 - cut(w, h), len = Math.max(0, t1 - t0) * Math.hypot(OD.dx, OD.dy);
  gLead.style.width = len + 'px'; gLead.style.transform = `translate(${r.x + OD.dx * t0}px, ${r.y + OD.dy * t0 - 1.5}px) rotate(${Math.atan2(OD.dy, OD.dx)}rad)`;
}
