/* A map sheet you can push around, with the grease pencil on it (tools/briefing/grease.js). Used by the briefing and the campaign map on the menu page and by the page after a battle.
   mapView(box, src, W, H, S, alt, thumb): box = a .map element, src = the sheet, W x H = its size in map units, S = canvas pixels per unit, su = the Soviet pencil.
   view.look(items, ease) frames everything drawn in items, view.draw(items, ms, under) wipes the sheet and draws them (under = already there, not drawn live). */
const noMotion = matchMedia('(prefers-reduced-motion:reduce)').matches, wideScreen = () => innerWidth >= 820;
let mapNow = null;
const penReady = document.fonts ? Promise.race([document.fonts.load('40px "Covered By Your Grace"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => 0) : Promise.resolve();
const suPenReady = () => (document.fonts ? Promise.race([Promise.all([document.fonts.load('40px Neucha'), document.fonts.load('700 40px Oswald')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => 0) : Promise.resolve());
function mapView(box, src, W, H, S, alt, thumb, su) {
  mapDrop(); const U = 2, sh = document.createElement('div'); sh.className = 'sheet'; sh.style.cssText = `width:${W * U}px;height:${H * U}px;${thumb ? `background:url(${thumb}) 0 0/100% 100%` : ''}`;
  const im = new Image(); im.alt = alt; im.decoding = 'async'; im.src = src; const cv = document.createElement('canvas'); sh.append(im, cv); box.prepend(sh);
  const M = { box, cv, board: new (su ? SOVIET.Board : GREASE.Board)(cv, W, H, S), x: 0, y: 0, k: 0.5, cam: [], n: 0, wide: 170, top: 62 }; M.board.ts = wideScreen() ? 0.72 : 1;
  const lim = () => { const w = box.clientWidth, h = box.clientHeight; M.k = Math.min(2.2, Math.max(M.k, w / W / U, h / H / U)); M.x = Math.min(0, Math.max(w - W * U * M.k, M.x)); M.y = Math.min(wideScreen() ? 0 : 56, Math.max(h - H * U * M.k - (wideScreen() ? 0 : 26), M.y)); };      // on a phone the edge of the sheet may come clear of the back button and the folder tabs
  const put = (ease) => { lim(); sh.style.transition = ease && !noMotion ? 'transform .9s cubic-bezier(.45,.05,.2,1)' : 'none'; sh.style.transform = `translate(${M.x}px,${M.y}px) scale(${M.k})`; };
  const zoom = (f, cx, cy) => { const k0 = M.k; M.k *= f; lim(); f = M.k / k0; if (f !== 1) { M.x = cx - (cx - M.x) * f; M.y = cy - (cy - M.y) * f; } };
  M.look = (items, ease) => {                // the part of the box that no button covers
    M.cam = items; if (!items.length) { M.k = 0; put(ease); return; } const vw = box.clientWidth, vh = box.clientHeight, top = M.top, side = 12, bot = wideScreen() ? 60 : 32; let a, b, c, d; M.board.min = 0;
    for (let i = 0; i < 3; i++) { [a, b, c, d] = M.board.bounds(items); const grow = Math.max(0, M.wide - (c - a)) / 2; a -= grow; c += grow; M.k = Math.min((vw - side * 2) / (c - a), (vh - top - bot) / (d - b), wideScreen() ? 3.6 : 2.2) / U; M.board.min /* the writing never gets too small to read */ = Math.min(20, (wideScreen() ? 19 : 16.5) / U / M.k); }
    const k = M.k; M.x = vw / 2 - ((a + c) / 2 + W / 2) * U * k; M.y = top + (vh - top - bot) / 2 - ((b + d) / 2 + H / 2) * U * k;
    if (M.low) { lim(); if ((d - b) * U * M.k > vh - top - bot) M.y = vh - bot - (d + H / 2) * U * M.k; }      // too tall for this screen: show the lower end (the war map: your own attack)
    put(ease);
  };
  M.draw = (items, ms = 1500, under = [], first = false) => {
    const n = ++M.n; M.look(items, !first);
    (su ? suPenReady() : penReady).then(() => { if (n !== M.n || mapNow !== M) return; M.board.clear(); if (first) M.look(items); if (under.length) M.board.add(under, false); setTimeout(() => { if (n === M.n && mapNow === M) M.board.add(items, !noMotion, ms); }, noMotion ? 0 : first ? 250 : 500); });
  };
  const P = new Map(); let was = null;
  const mid = () => { const a = [...P.values()], x = a.reduce((s, p) => s + p[0], 0) / a.length, y = a.reduce((s, p) => s + p[1], 0) / a.length; return { x, y, d: a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0 }; };
  box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; box.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); was = mid(); });
  box.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); const n = mid(), r = box.getBoundingClientRect(); zoom(was.d && n.d ? n.d / was.d : 1, n.x - r.left, n.y - r.top); M.x += n.x - was.x; M.y += n.y - was.y; put(); was = n; });
  const up = (e) => { P.delete(e.pointerId); if (P.size) was = mid(); }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', (e) => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); put(); }, { passive: false });
  return mapNow = M;
}
function mapDrop() { if (!mapNow) return; mapNow.n++; mapNow.board.run++; mapNow.cv.width = mapNow.cv.height = 0; mapNow = null; }      // iPhones keep the memory of a canvas until it has no size
addEventListener('resize', () => { if (mapNow && mapNow.box.isConnected) mapNow.look(mapNow.cam); });
const sheetOf = (map, box, alt, S, su) => (su ? mapView(box, `./assets/briefing/sheets/${map}_su.webp`, 456, 516, S || (wideScreen() ? 5 : 4), alt, `./assets/briefing/sheets/${map}_su_t.webp`, true) : mapView(box, `./assets/briefing/sheets/${map}.webp`, 420, 460, S || (wideScreen() ? 5 : 4), alt, `./assets/briefing/sheets/${map}_t.webp`));
/* the sheet after the battle: a cross for every platoon lost, a ring round every objective. marks = afterMarks(G) */
function afterMarks(G) {
  const at = (h) => { const p = HX.hexCenter(h.r, h.c); return [Math.round(p.x), Math.round(p.z)]; }, mid = (l) => { const p = l.map(at); return [0, 1].map((i) => Math.round(p.reduce((s, q) => s + q[i], 0) / p.length)); };
  return { su: isSu(G.mission), map: MAP_OF[G.mission.id] || 'saale', x: G.units.filter((u) => !u.alive && !u.escaped && !u.late).map((u) => [u.side === 'US' ? 'b' : 'r', ...at(u)]), o: G.objectives.map((o) => [o.owner === 'US' ? 1 : 0, o.name, ...mid(o.hexes)]) };
}
function afterDraw(m) {
  const seen = new Set(), x = m.x.filter(([, a, b]) => !seen.has(a + ',' + b) && seen.add(a + ',' + b));
  if (m.su) return [...x.map(([c, a, b]) => ({ k: 'cross', c: c === 'b' ? 'r' : 'b', x: a, z: b, r: 5, w: 3.2 })), ...m.o.map(([w, n, a, b], i) => ({ k: 'seal', c: w ? 'r' : 'b', n: i + 1, x: a, z: b, t: `${n}, ${w ? 'taken' : 'theirs'}` }))];      // you are red there
  return [...m.o.map(([w, , a, b]) => ({ k: 'oval', c: w ? 'g' : 'r', x: a, z: b, rx: 17, rz: 13, w: 3 })), ...x.map(([c, a, b]) => ({ k: 'cross', c, x: a, z: b, r: 4.5, w: 2.6 })), ...m.o.map(([w, n, a, b]) => ({ k: 'text', c: w ? 'g' : 'r', x: Math.min(a + 19, 90), z: b + 14, t: `${n}, ${w ? 'held' : 'lost'}`, s: 15 }))];
}
