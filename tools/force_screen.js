/* ============================================================
   PICK YOUR FORCE and PLACE YOUR UNITS (the owner, 21 Dec: "I like the points idea... can we place units in a given area in-game?")
   Menu -> spend the points -> units stand in a suggested setup on the real map -> tap a unit, tap a hex -> Start.
   Only your own area is outlined; the Soviet setup stays hidden until the mission starts.
   ============================================================ */
const SHOP = [['Tanks', ['M1', 'M60']], ['Scouts and missiles', ['M3', 'ITV']], ['Infantry', ['INF', 'DRAG']], ['Support', ['M106', 'M163', 'M35']], ['Air', ['AH1', 'A10']]];
const NEW_UNITS = new Set(['DRAG', 'M163', 'AH1', 'A10']), CAP = 22, MAX_STRIKES = 2, shopR = makeRules(HX, TERR);
const forceCss = document.createElement('style');
forceCss.textContent = `
#gForce { position:fixed; inset:0; z-index:60; overflow-y:auto; -webkit-overflow-scrolling:touch; background:#d3c69f; color:#181d14; font:15px/1.4 -apple-system,BlinkMacSystemFont,system-ui,sans-serif; touch-action:pan-y; }
#gForce * { box-sizing:border-box; min-width:0; } #gForce .in { max-width:560px; margin:auto; }
#gForce header { background:#3a462c; color:#f5f0df; padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 14px; }
#gForce h1 { margin:0; font:800 24px/1.05 "Arial Black",Impact,-apple-system,sans-serif; text-transform:uppercase; letter-spacing:.02em; }
#gForce header p { margin:5px 0 0; } #gForce .rep { margin-top:10px; background:#242c1b; border-radius:6px; padding:9px 12px; } #gForce .rep b { color:#f0a58a; }
#gForce details { margin-top:8px; font-size:13px; } #gForce summary { min-height:32px; padding:6px 0; font-weight:700; }
#gForce main { padding:0 10px calc(env(safe-area-inset-bottom,0px) + 168px); } #gForce h2 { font:800 15px/1.2 -apple-system,sans-serif; margin:16px 2px 7px; }
#gForce .u { background:#efe8d4; border:2px solid #242c1b; border-radius:8px; margin-bottom:8px; overflow:hidden; } #gForce .u.on { background:#f9f5e9; box-shadow:inset 6px 0 #3a462c; }
#gForce .top { display:grid; grid-template-columns:96px minmax(0,1fr) auto; align-items:center; gap:8px; padding:6px 8px 6px 4px; } #gForce img { width:96px; height:60px; object-fit:contain; display:block; }
#gForce .nm { background:none; border:0; padding:8px 0; text-align:left; font:inherit; color:inherit; min-height:44px; } #gForce .nm strong { display:block; font-size:16px; line-height:1.2; } #gForce .nm span { color:#464e3c; font-size:13px; line-height:1.3; display:block; margin-top:2px; }
#gForce .nm em { font-style:normal; font-size:11px; font-weight:800; background:#b84a1f; color:#fff; border-radius:3px; padding:1px 5px; vertical-align:2px; margin-left:5px; }
#gForce .ct { display:grid; grid-template-columns:44px 24px 44px; align-items:center; text-align:center; } #gForce .ct i { grid-column:1/4; font:800 13px/1 -apple-system,sans-serif; padding-bottom:5px; color:#464e3c; } #gForce .ct b { font-size:19px; }
#gForce .ct button { height:44px; border-radius:6px; border:2px solid #242c1b; background:#3a462c; color:#fff; font:800 23px/1 -apple-system,sans-serif; } #gForce .ct button:disabled { opacity:.28; }
#gForce .more { padding:2px 12px 12px; font-size:14px; display:grid; gap:5px; } #gForce .more p { margin:0; } #gForce .g { color:#2c6e38; font-weight:800; } #gForce .w { color:#a62820; font-weight:800; }
#gForce footer { position:fixed; inset:auto 0 0; background:#242c1b; color:#f5f0df; padding:9px 14px calc(env(safe-area-inset-bottom,0px) + 12px); box-shadow:0 -4px 14px #0006; } #gForce .bar { height:8px; border-radius:4px; background:#ffffff26; overflow:hidden; margin:6px 0 8px; } #gForce .bar i { display:block; height:100%; background:#e0b04a; transition:width .15s; }
#gForce .ln { display:flex; justify-content:space-between; gap:10px; align-items:baseline; } #gForce .ln b { font-size:20px; } #gForce .warn { font-size:13px; line-height:1.3; margin:0 0 7px; color:#ffc9a8; min-height:17px; }
#gForce .go3 { display:grid; grid-template-columns:.8fr 1fr 1.6fr; gap:7px; } #gForce .go3 button { min-height:48px; border-radius:6px; border:2px solid #000; font:800 14px/1.1 -apple-system,sans-serif; background:#efe8d4; color:#181d14; } #gForce .go3 .st { background:#b84a1f; color:#fff; }`;
document.head.appendChild(forceCss);
const suggested = (M) => M.us.map((x) => x[0]).filter((t) => t !== 'M577');
const tally = (list) => list.reduce((o, t) => ((o[t] = (o[t] || 0) + 1), o), {});
const legalForce = (M, list) => Array.isArray(list) && list.length > 0 && list.every((t) => SHOP.some((g) => g[1].includes(t))) && list.reduce((s, t) => s + priceOf(shopR, t), 0) <= budgetOf(shopR, M) && list.filter((t) => !shopR.STRIKES[t]).length <= CAP && list.filter((t) => shopR.STRIKES[t]).length <= MAX_STRIKES && list.some((t) => !shopR.STRIKES[t]);
let lastForce = null;
function forceScreen(mId, diff) {
  const M = MISSIONS.find((m) => m.id === mId) || MISSIONS[0], BUD = budgetOf(shopR, M), key = 'af-force2-' + M.id; let saved = lastForce; lastForce = null;
  if (!saved) try { saved = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  let c = tally(legalForce(M, saved) ? saved : suggested(M)), open = '';
  S.phase = 'menu'; hud(); const old = document.getElementById('gForce'); if (old) old.remove();
  const ty = (id) => shopR.STRIKES[id] || shopR.TYPES[id], name = (id) => ty(id).label.replace(/ (tank )?platoon$/, '').replace('Rifle', 'Rifle platoon').replace(/^Rifle platoon, M113s$/, 'Rifle platoon');
  const hist = M.history ? M.history.replace(/https?:\/\/\S+/g, '').replace(/Source:\s*$/, '').replace(/\s*Verified place names:[^.]*\./, '').trim() : '';
  const ids = SHOP.flatMap((g) => g[1]), wide = mk('div', 'gForce', `<header><div class="in"><h1>Pick your force</h1><p><b>${M.title}.</b> ${M.brief}</p><div class="rep"><b>Scouts report:</b> ${M.intel}</div>${hist ? `<details><summary>The history behind it</summary>${hist}</details>` : ''}</div></header>
    <main class="in">${SHOP.map(([t, us]) => `<h2>${t}</h2>` + us.map((id) => { const y = ty(id); return `<section class="u" data-u="${id}"><div class="top"><img src="./assets/units/${id}.webp" alt="" width="96" height="60"><button class="nm" data-o="${id}"><strong>${name(id)}${NEW_UNITS.has(id) ? '<em>New</em>' : ''}</strong><span>${y.tip}</span></button><div class="ct"><i>${y.cost} points</i><button data-d="${id}" aria-label="Remove one ${name(id)}">−</button><b></b><button data-a="${id}" aria-label="Add one ${name(id)}">+</button></div></div><div class="more"><p>${shopR.STRIKES[id] ? 'Not a unit: you call it in once, on any enemy you can see.' : `${y.n} ${y.air ? 'helicopters' : y.foot ? 'two-man teams' : 'vehicles'} per unit.`}</p><p><span class="g">Strong:</span> ${y.good}</p><p><span class="w">Weak:</span> ${y.weak}</p></div></section>`; }).join('')).join('')}</main>
    <footer><div class="in"><div class="ln"><span><b class="left"></b> of ${BUD} points left</span><span class="n"></span></div><div class="bar"><i></i></div><p class="warn" role="status"></p><div class="go3"><button data-x="back">Back</button><button data-x="sug">Suggested</button><button data-x="go" class="st">Place units ▸</button></div></div></footer>`);
  const q = (s) => wide.querySelector(s), list = () => ids.flatMap((t) => Array(c[t] || 0).fill(t)), foe = new Set(M.su.map((x) => x[0]));
  function draw() {
    const spent = list().reduce((s, t) => s + priceOf(shopR, t), 0), left = BUD - spent, n = list().filter((t) => !shopR.STRIKES[t]).length;
    q('.left').textContent = left; q('.n').textContent = `${n} of ${CAP} units + HQ`; q('.bar i').style.width = 100 * spent / BUD + '%'; q('.st').disabled = !n;
    for (const id of ids) { const el = q(`[data-u="${id}"]`), k = c[id] || 0; el.classList.toggle('on', k > 0); el.querySelector('.ct b').textContent = k; el.querySelector('[data-d]').disabled = !k; el.querySelector('[data-a]').disabled = priceOf(shopR, id) > left || (shopR.STRIKES[id] ? k >= MAX_STRIKES : n >= CAP); el.querySelector('.more').style.display = open === id ? '' : 'none'; el.querySelector('.nm').setAttribute('aria-expanded', open === id); }
    q('.warn').textContent = !c.INF && M.objectives.length ? 'No rifle platoon: you will not be able to capture ground.' : foe.has('MI24') && !c.M163 ? (c.INF ? 'No Vulcan: only your infantry can bother their helicopters.' : 'No Vulcan: their helicopters will roam free.') : !c.M35 ? 'No supply trucks: ammo will run out.' : !c.M3 ? 'No scouts: you will see them later than they see you.' : '';
  }
  wide.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const { a, d, o, x } = b.dataset;
    if (a) c[a] = (c[a] || 0) + 1; else if (d) c[d]--; else if (o) open = open === o ? '' : o; else if (x === 'sug') c = tally(suggested(M));
    else if (x === 'back') { wide.remove(); clearGame(); menu(); return; }
    else if (x === 'go') { const f = list(); try { localStorage.setItem(key, JSON.stringify(f)); } catch (err) {} wide.remove(); startGame(M.id, diff, true, f); return; }
    draw();
  });
  draw();
}

/* ---- placing ---- */
const zoneMesh = new THREE.Mesh(new THREE.BufferGeometry(), hlMat); zoneMesh.frustumCulled = false; zoneMesh.renderOrder = 6; zoneMesh.visible = false; scene.add(zoneMesh);
let placing = null;
function clearGame() {                       // take the last battle off the map
  for (const v of vis.values()) { scene.remove(v.group); scene.remove(v.berm); } vis.clear(); for (const t of objTags) t.el.remove(); objTags = []; everSeen.clear();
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
  const u = S.sel, def = placing.M.type !== 'capture';
  gPlace.innerHTML = u ? `<b>${u.call} · ${u.ty.label}</b><p>${u.unit ? `<i>${u.unit}.</i> ` : ''}${u.ty.range && !u.ty.indirect ? 'Light hexes: it can hit these from here. Dark: hidden from it. ' : u.ty.truck ? 'Units inside the yellow ring get ammo. ' : u.ty.indirect ? 'Fires over hills, so keep it back. ' : 'Keep it close to the units it leads. '}Tap a hex inside the line to move it.</p>`
    : `<b>Place your units</b><p>${def ? 'They are dug in and ready.' : 'They start at the southern edge.'} Tap a unit to see what it covers, then tap a hex inside the bright line to move it. Or just press Start.</p>`;
  const row = document.createElement('div'); row.className = 'row'; gPlace.appendChild(row);
  for (const [t, cls, f] of [[campRun ? 'Briefing' : 'Change force', '', () => { if (campRun) { campRun = null; clearGame(); campScreen('brief'); return; } const M = placing.M, d = G.diff; lastForce = G.units.filter((x) => x.side === 'US' && !x.ty.hq).map((x) => x.type).concat(G.strikes.US); clearGame(); forceScreen(M.id, d); }],
    [placing.moved ? 'Suggested setup' : 'Suggested', '', () => { for (const [id, p] of placing.start) { const x = G.units.find((q) => q.id === id); x.r = p.r; x.c = p.c; settle(x); } placing.moved = false; S.sel = null; refreshHighlights(); hud(); }], ['Start', 'st', beginBattle]]) { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.addEventListener('click', f); if (t === 'Suggested') b.disabled = true, b.style.opacity = 0.45; row.appendChild(b); }
}
function settle(u) { const v = V(u), p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; v.halt = false; v.bermKey = ''; if (v.air) v.fly = standY(p.x, p.z) + 4.4; placeVis(v); }
function placeTap(sx, sy) {
  const hit = unitAtScreen(sx, sy, false), u = S.sel;
  if (hit) S.sel = hit === u ? null : hit;
  else if (u) {
    const p = pickGround(sx, sy); if (!p) return; const h = HX.pointToHex(p.x, p.z), o = R.place(u, h.r, h.c);
    if (!o) { banner('Outside your area', 'Units start inside the bright line' + (terrAt(h.r, h.c) && terrAt(h.r, h.c).kind === 'river' ? ', and not in the river' : '')); return; }
    settle(u); if (o !== true) settle(o); placing.moved = true;
  }
  refreshHighlights(); hud();
}
function beginBattle() {
  const go = placing.go; S.sel = null; zoneMesh.visible = false; S.phase = 'player'; placing = null; R.begin(); refreshFog(); for (const v of vis.values()) refreshBadge(v); go(); if (!localStorage.getItem('af-howto2')) howTo();
}
function howTo() {
  try { localStorage.setItem('af-howto2', '1'); } catch (e) {}
  const m = modal(`<h2>How it works</h2>
    <p><b>Tap a unit</b>, then pick a command: <b>Move</b>, <b>Attack</b> (the odds are shown first), <b>Dig in</b> or <b>Rest</b>. A unit can move and then attack; missiles cannot fire after moving.</p>
    <p><b>Each unit is a platoon.</b> Losses cost you guns. The target <b>shoots back</b>, and units that hold their fire shoot at enemies who drive into view. Hits on the <b>side or rear</b> do far more damage.</p>
    <p><b>Infantry takes ground.</b> Only a rifle platoon (INF) can capture a place.</p>
    <p><b>Helicopters</b> fly over anything and fire after moving, but anti-aircraft fire can hit them: watch for Shilkas. Your Vulcans and infantry can shoot down theirs. The <b>A-10</b> button calls in one air strike.</p>
    <p><b>Press and hold</b> a unit to see what it can see.</p><button class="go">Got it</button>`);
  m.querySelector('.go').addEventListener('click', () => m.remove());
}
