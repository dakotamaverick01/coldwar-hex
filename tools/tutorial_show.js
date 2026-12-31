/* ============================================================
   THE TUTORIAL on the screen: one box at the top with one radio line and the next tap, for the script in tools/tutorial_rules.js.
   Opened with ?m=28, or &from=camp when a new Hof campaign starts with it. It is never saved, so it cannot replace a saved battle.
   ============================================================ */
const tutOn = () => !!(G && G.tut), tutLeave = () => !!(G && G.mission && (G.mission.type === 'breakout' || (G.tut && G.exit)));
const tutCamp = () => tutOn() && params.get('from') === 'camp';
const gTut = mk('div', 'gTut'); gTut.style.display = 'none';
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#gTut { position:fixed; z-index:2; left:64px; right:12px; top:calc(env(safe-area-inset-top,0px) + 62px); max-width:460px; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; padding:8px 10px; font:15px/1.35 -apple-system,system-ui,sans-serif; }
#gTut p { margin:0; } #gTut i { display:block; font-size:13px; color:var(--af-ink-dim); margin-bottom:4px; } #gTut b { font-weight:700; }
#gTutSkip { position:fixed; z-index:2; right:12px; top:calc(env(safe-area-inset-top,0px) + 10px); min-height:44px; padding:0 14px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; }` }));
const gTutSkip = mk('button', 'gTutSkip', 'Skip tutorial'); gTutSkip.addEventListener('click', () => tutQuit());
function tutDone() { try { localStorage.setItem('af-tut', '1'); } catch (e) {} }
function tutQuit() { tutDone(); if (tutCamp()) campScreen('map'); else toHome(); }
const TUT_RADIO = { 1: 'Engines across the fence. Scouts, go and look.', 2: 'They are driving up to the fence. Don’t fire first. Infantry, dig in.', 3: 'Everybody stay where you are and watch the road.', 4: 'They are through the fence. Tanks, hit them from the side.', 5: 'More tanks behind them, too many for you. Pull back.', 6: 'Get the last ones out.' };
function tutText() {
  const u = S.sel, p = R.TUT.pupil();
  if (G.turn === 1) return p.moved ? 'BMPs, parked behind the rise. Scouts see further than anyone else: 2 km. Tap <b>End turn</b>.' : u !== p ? 'Tap the scouts.' : S.target ? 'Tap the same hex again, or <b>Go</b>.' : 'Tap the lit hex.';
  if (G.turn === 2) return p.dug ? 'Dug in, it is hit 30% less often until it moves or attacks. Tap <b>End turn</b>.' : u !== p ? 'Tap the infantry.' : 'Tap <b>Dig in</b>.';
  if (G.turn === 3) return 'A platoon that has not fired keeps watch. When an enemy drives into view, it fires by itself. Tap <b>End turn</b>.';
  if (G.turn === 4) {
    if (!p.alive || p.fired) return 'Armor is thinnest at the side and rear. A platoon that survives an attack shoots back. These cannot: they are stuck in the wire. Tap <b>End turn</b>.';
    if (!p.moved) return u !== p ? 'Tap the tanks.' : S.target ? 'Tap the same hex again, or <b>Go</b>.' : 'Tap a lit hex. From there you hit the side of a T-72.';
    return u !== p ? 'Tap the tanks.' : S.aim ? 'Tap <b>Fire</b>.' : 'Tap a T-72.';
  }
  const left = R.alive('US').filter((x) => !x.moved); if (!left.length) return 'Tap <b>End turn</b>.';
  return G.turn === 5 ? `To win, get at least ${outNeed()} of your 4 platoons out. Drive them south to the green hexes. Some need two turns.` : 'Last turn. Drive the others onto the green hexes.';
}
function tutHud() {                            // called at the end of hud()
  const on = tutOn() && !AUTO && S.phase === 'player';
  gTut.style.display = on && !S.busy ? 'block' : 'none'; gTutSkip.style.display = on && !G.exit ? 'block' : 'none';
  if (!on) return; if (G.turn < 5) gNext.style.display = 'none';
  gTut.innerHTML = `<i>Squadron: “${TUT_RADIO[G.turn] || ''}”</i><p role="status">${tutText()}</p>`;
}
function tutHexes() {                          // a ring around the platoon to tap, and the hex to look from
  if (!tutOn() || S.phase !== 'player') return []; const p = R.TUT.pupil(), Y = [1, 0.8, 0.1, 1];
  return p && p.alive && !p.done && S.sel !== p ? [{ r: p.r, c: p.c, col: Y, ring: true }, { r: p.r, c: p.c, col: [1, 0.8, 0.1, 0.45] }] : [];
}
/* every turn opens on the ground the lesson is about */
function tutView(secs = 0.9) {
  const L = { 1: [[10, 7], [0, 5]], 2: [[7, 7], [0, 8]], 3: [[8, 8], [0, 8]], 4: [[6, 2], [2, 8]], 5: [[4, 6], [13, 6]], 6: [[8, 6], [14, 6]] }[G.turn] || [[8, 7], [2, 7]], a = spotOf(...L[0]), b = spotOf(...L[1]);
  camGoal = null; flyTo({ tx: (a.x + b.x) / 2, tz: (a.z + b.z) / 2 + (G.turn === 4 ? 0 : 3), dist: G.turn === 4 ? 195 : G.turn > 4 ? 180 : 140, yaw: 1.62, pitchOff: 0.06 }, secs);
}
const tutLearn = (n) => [['orders', 'see'], ['dig'], ['over'], ['side']].slice(0, n).flat().forEach((id) => learn(id, 2));      // what the turns so far have taught goes into the field manual
function tutTurn() {                           // the start of your turn
  tutLearn(G.turn - 1); tutView(); SND.radio('note', 'bn');
  if (G.exit && !spotTags.some((t) => t.kind === 'way')) { const c = G.exitList.filter((h) => h.r === G.mission.exitRow).sort((x, y) => Math.abs(x.c - 7) - Math.abs(y.c - 7))[0]; spotTag('way', 0, 'Way out', [c], '#8fe0a0'); }
}
function tutFinish(s) {
  tutLearn(9); tutDone(); dropTags((t) => t.kind === 'way'); noteBest(TUTORIAL, s.grade); window.__result = { over: G.over, mission: TUTORIAL, grade: s.grade, out: s.out };
  const camp = tutCamp(); if (!camp) pageUrl({ m: TUTORIAL, menu: 1 });
  endScreen({ win: s.grade > 0, sub: `${s.out} of 4 platoons out`, text: AFTERWORDS[TUTORIAL][s.grade > 0 ? 0 : 1], nums: [[vehiclesLost('SU'), 'enemy vehicles destroyed'], [vehiclesLost('US'), 'of yours lost'], [s.out, 'platoons out']], then: camp ? () => campScreen('map') : null });
}
