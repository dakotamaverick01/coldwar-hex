/* ============================================================
   THE TUTORIAL on the screen (rebuilt 31 Dec, after the opening of "The city of Hof"): three opening cards (M.hello), then one box that always says the next tap.
   tutStep() works out the step from the battle itself, so nothing has to be put away or confirmed: do what it says, and the next step is there.
   Only the tap or button of the step does something. Any other tap makes the box blink and brings the place back into view.
   Rules part: tools/tutorial_rules.js. The box is gNow (tools/happen_show.js). The tutorial is never saved, so it cannot replace a saved battle.
   ============================================================ */
const tutOn = () => !!(G && G.tut), tutLeave = () => !!(G && G.mission && G.mission.type === 'breakout');
const tutCamp = () => tutOn() && params.get('from') === 'camp';
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#gTutSkip { position:fixed; z-index:2; left:68px; top:calc(env(safe-area-inset-top,0px) + 62px); min-height:48px; padding:0 14px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:700 14px/1 -apple-system,system-ui,sans-serif; display:none; }
#gNow.blink { animation:tutBlink .45s 2; } @keyframes tutBlink { 50% { background:#ffd9a0; transform:translateY(3px); } } body.asking #gTutSkip { visibility:hidden; }` }));
const gTutSkip = mk('button', 'gTutSkip', 'Skip tutorial'); gTutSkip.addEventListener('click', () => tutQuit());
function tutDone() { try { localStorage.setItem('af-tut', '1'); } catch (e) {} }
function tutQuit() { tutDone(); if (tutCamp()) campScreen('map'); else toHome(); }
/* -> { t: the words, unit | hex: what to tap, btn: the button to tap, see: hexes that must be in the picture, sign: [text, hex] } */
function tutStep() {
  if (!tutOn() || S.phase !== 'player' || G.over || !G.flags.told) return null;      // told: the opening is on its way or over
  const u = (t, s) => R.TUT.one(t, s), at = (x) => [x.r, x.c], go = (G.mission.tut.go[G.turn] || {}), sel = S.sel;
  const end = (t, see = [], sign) => ({ t: `${t} Tap <b>End turn</b>.`, btn: 'end', see, sign });
  /* one platoon drives to its hex: pick it, tap the green hex, tap again */
  const drive = (p, first, second, third, more = []) => { const h = go[p.type], see = [at(p), h, ...more], hex = { r: h[0], c: h[1] };
    return sel !== p ? { t: first, unit: p, see } : S.target ? { t: third || 'Tap it again to go.', hex, btn: 'move', see } : { t: second, hex, see }; };
  if (G.turn === 1) {
    const m = u('M3'), b = u('BMP', 'SU'), i = u('INF'), v = u('ITV');
    if (!m.moved) return drive(m, 'Tap your scouts.', 'White hexes: they can drive there. Tap the green one.');
    if (!G.tut.met && sel !== b) return { t: 'They found enemy infantry carriers. Red signs are enemies. Tap this one.', unit: b, see: [at(b), at(m)] }; G.tut.met = 1;
    if (!i.dug) return sel !== i ? { t: 'Any sign you tap shows its card below. Now tap your infantry.', unit: i, see: [at(i), at(b)] } : { t: 'They stay here. Dug in, they are hit 30% less often. Tap <b>Dig in</b>.', btn: 'dig', see: [at(i), [3, 7]] };
    return end('<b>Overwatch:</b> a platoon that hasn’t fired shoots by itself when an enemy drives into view. Your missile carrier is ready.', [at(v), [2, 8]], ['On overwatch', v]);
  }
  if (G.turn === 2) {
    const m = u('M1'), e = u('T72', 'SU');
    if (!m.moved) return drive(m, 'The missile carrier fired by itself. Now tap your tanks.', 'Orange hexes: drive there and still fire this turn. Tap the green one.', 'Enemies have overwatch too: the T-72 tanks will fire as you drive. Tap it again to go.', [at(e)]);
    if (!m.fired) return sel !== m ? { t: 'Tap your tanks.', unit: m, see: [at(m), at(e)] } : S.aim ? { t: 'From here you hit their side, where armor is thin. Tap <b>Fire</b>.', unit: e, btn: 'attack', see: [at(m), at(e)] } : { t: 'They missed you. Red hex: an enemy you can hit. Tap the T-72 tanks.', unit: e, see: [at(m), at(e)] };
    return end('The last T-72 shot back. Both sides return fire by themselves.', [at(m), at(e)]);
  }
  if (G.turn === 3) {
    const i = u('INF'), v = u('ITV'), k = u('M35'), q = u('M577');
    if (!i.rested) return sel !== i ? { t: 'The enemy took the crossroads, so it is red, and hit your infantry. Tap them.', unit: i, see: [at(i), at(u('T72', 'SU'))] } : { t: '<b>Shaken:</b> they hit 30% less often and move half as far. Tap <b>Rest</b>.', btn: 'rest', see: [at(i)] };
    if (!k.moved) return { also: ['Missile carrier', v], ...drive(k, 'They are steady again. Your missile carrier has 1 ammo left. Tap the supply truck.', 'Platoons inside its yellow ring get 2 ammo every turn. Tap the green hex.', '', [at(v)]) };
    if (sel !== q) return { t: 'Tap your command post.', unit: q, see: [at(q), at(i)], far: 1 };
    return { ...end('Platoons inside the purple ring hit 10% more often and recover faster.', [at(q), at(i)]), far: 1 };
  }
  const m = u('M1'), b = u('BMP', 'SU'), i = u('INF');
  if (b.alive) return sel !== m ? { t: 'Last turn. Take the crossroads back. Tap your tanks.', unit: m, see: [at(m), at(b)] } : { t: S.aim ? 'Tap <b>Fire</b>.' : 'Tap the enemy on the crossroads.', unit: b, btn: S.aim ? 'attack' : '', see: [at(m), at(b)] };
  if (!i.moved) return drive(i, 'Only infantry can take a place. Tap yours.', 'Tap the green hex.');
  return end('Your infantry holds the crossroads.', [at(i)]);
}
/* the box, the one button that works, and the signs. Called by nowHud(), after everything else is drawn */
let tutKey = '', tutSeen = null;
function tutBox() {
  const n = AUTO || S.asking || S.busy ? null : tutStep(); gNow.style.display = n ? 'block' : 'none'; document.body.classList.toggle('nowOn', !!n); gTutSkip.style.display = tutOn() && !AUTO && !S.busy && S.phase === 'player' ? 'block' : 'none';
  gNext.style.display = gUndo.style.display = 'none'; document.querySelectorAll('.lesHot').forEach((e) => e.classList.remove('lesHot')); if (AUTO) return;
  gEnd.style.display = n && n.btn === 'end' ? '' : 'none'; if (!n) return;
  for (const [c, b] of Object.entries(cBtn)) if (n.btn !== c) b.disabled = true; const hot = n.btn === 'end' ? gEnd : cBtn[n.btn]; if (hot) hot.classList.add('lesHot');
  gNow.innerHTML = `<small>Now</small>${n.t}`; gNow.style.top = Math.round(Math.max(gObj.getBoundingClientRect().bottom, gTutSkip.getBoundingClientRect().bottom) + 8) + 'px';
  if (n.t === tutKey) return; tutKey = n.t; dropTags((t) => t.kind === 'tut'); const s = n.sign || (n.unit ? [n.unit.side === 'SU' ? 'Enemy' : { M3: 'Scouts', INF: 'Infantry', M1: 'Tanks', M35: 'Supply truck', M577: 'Command post' }[n.unit.type], n.unit] : null);
  if (s) spotTag('tut', 0, s[0], [{ r: s[1].r, c: s[1].c }], s[0] === 'Enemy' ? '#ff9a8c' : '#ffe08a'); if (n.also) spotTag('tut', 1, n.also[0], [{ r: n.also[1].r, c: n.also[1].c }], '#ffe08a'); refreshHighlights(); tutLook(n);
}
/* everything the step is about fits between the box and the unit card. The camera only moves when it does not already */
function tutLook(n = tutStep()) {
  if (!n || !n.see.length) return; const P = n.see.map((h) => spotOf(h[0], h[1])), H = innerHeight, top = gNow.getBoundingClientRect().bottom + 34, low = Math.min(...[gCard, gEnd].filter((e) => e.style.display !== 'none').map((e) => e.getBoundingClientRect().top), H - 40) - 34;
  const on = P.every((p) => { _v.set(p.x, standY(p.x, p.z), p.z).project(camera); const x = (_v.x * 0.5 + 0.5) * innerWidth, y = (-_v.y * 0.5 + 0.5) * H; return _v.z < 1 && x > 44 && x < innerWidth - 44 && y > top && y < low; }); if (on && !camAnim && (n.far ? cam.dist > 200 : cam.dist < 135)) return;
  const xs = P.map((p) => p.x), zs = P.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), dist = n.far ? 225 : Math.max(80, Math.min(170, Math.max((z1 - z0 + 14) * 1.15 * H / Math.max(180, low - top), (x1 - x0 + 14) * 2.6)));
  camGoal = null; flyTo({ tx: (x0 + x1) / 2, tz: (z0 + z1) / 2 + ((H - top - low) / 2 / H + 0.02) * dist * 0.9, dist, yaw: 1.62, pitchOff: 0.08 }, 0.8);
}
/* a tap on the map: only what the step asks for counts */
async function tutTap(sx, sy) {
  const n = tutStep(), u = S.sel; if (!n) return; const q = (n.unit || n.hex) && tapMeans(sx, sy, n.hex ? [n.hex] : [], (x) => x === n.unit, n.hex || n.unit);
  if (q && q.unit) { if (q.unit.side === 'SU' && G.turn > 1) await pickUnit(q.unit); else select(q.unit); return; }
  if (q && q.hex) { const h = q.hex; if (S.target) { await playerMove(u, h, S.target.path); return; } S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null; refreshHighlights(); hud(); return; }
  gNow.classList.remove('blink'); void gNow.offsetWidth; gNow.classList.add('blink'); tutLook(n);
}
const tutStop = () => { const n = tutOn() && !AUTO && !S.busy && tutStep(); return n && n.hex ? n.hex.r + ',' + n.hex.c : ''; };      // this hex is drawn in green, not in white or orange
function tutHexes() {                          // a ring around the platoon to tap, green for the hex to tap
  const n = tutOn() && !AUTO && !S.busy && !S.asking && tutStep(); if (!n) return []; const Y = [1, 0.8, 0.1, 1], p = n.unit;
  if (n.hex) return S.target ? [] : [{ ...n.hex, col: [0.25, 0.9, 0.35, 0.95] }]; return p && !S.aim ? [{ r: p.r, c: p.c, col: p.side === 'SU' ? [1, 0.25, 0.15, 1] : Y, ring: true }, { r: p.r, c: p.c, col: p.side === 'SU' ? [1, 0.25, 0.15, 0.55] : [1, 0.8, 0.1, 0.45] }] : [];
}
const tutLearn = (n) => [['orders', 'see', 'dig', 'over'], ['side'], ['morale', 'ammo', 'hq'], ['win']].slice(0, n).flat().forEach((id) => learn(id, 2));      // what the turns so far have taught goes into the field manual
function tutTurn() { G.flags.told = true; tutKey = ''; tutLearn(G.turn - 1); }      // the start of your turn
function tutFinish(s) {
  tutLearn(9); tutDone(); dropTags((t) => t.kind === 'tut'); noteBest(TUTORIAL, s.grade); window.__result = { over: G.over, mission: TUTORIAL, grade: s.grade };
  const camp = tutCamp(); if (!camp) pageUrl({ m: TUTORIAL, menu: 1 });
  endScreen({ win: s.grade > 0, sub: 'The crossroads is yours', text: AFTERWORDS[TUTORIAL][s.grade > 0 ? 0 : 1], nums: [[vehiclesLost('SU'), 'enemy vehicles destroyed'], [vehiclesLost('US'), 'of yours lost'], [s.held, 'place held']], then: camp ? () => campScreen('map') : null });
}
