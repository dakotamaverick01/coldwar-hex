/* ============================================================
   LESSONS IN BATTLE (the owner approved the mock-up on 31 Dec): a short card when a thing first happens, on your turn only, at most one a turn, each once ever.
   Two sentences, one number, one thing to do. The full rule is in the field manual (tools/field_manual.js), where the topic is then marked as learned.
   Shaken is the one you do yourself: Show me, then Rest. The same card also explains a colored word on the unit card when you tap it.
   Not in the tutorial (it has its own box), not at sea, not while the computer plays. Only the picture and the browser's store know about lessons;
   the battle itself carries G.lesTurn (last turn with a lesson) and G.lesN (how many so far), so Resume does not repeat one.
   ============================================================ */
const gLes = mk('div', 'gLes'); gLes.style.display = 'none'; gLes.setAttribute('role', 'status');
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#gLes { position:fixed; z-index:6; left:12px; right:12px; max-width:480px; margin:auto; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; padding:11px 12px; box-shadow:0 3px 12px rgba(0,0,0,.5); font:15px/1.36 -apple-system,system-ui,sans-serif; }
#gLes h2 { margin:0 0 3px; font-size:17px; line-height:1.2; display:flex; justify-content:space-between; gap:8px; } #gLes h2 small { font-weight:600; font-size:13px; color:var(--af-ink-dim); }
#gLes p { margin:0; } #gLes p + p { margin-top:5px; } #gLes .r { display:flex; gap:8px; margin-top:9px; justify-content:flex-end; }
#gLes button { min-height:44px; padding:0 16px; border-radius:3px; border:2px solid var(--af-olive-dk); background:none; color:var(--af-ink); font:700 15px/1 -apple-system,system-ui,sans-serif; } #gLes .go { background:var(--af-accent); color:#fff; }
#gCard [data-w] { text-decoration:underline dotted; text-underline-offset:2px; }
.lesHot { outline:3px solid #ffd21f; outline-offset:2px; animation:lesHot 1.1s infinite alternate; } @keyframes lesHot { to { box-shadow:0 0 0 8px rgba(255,210,31,.45); } } @media (prefers-reduced-motion:reduce) { .lesHot { animation:none; } }` }));
const LES_MAX = 5;                             // after this many in one battle only the urgent ones still come
let les = null;                                // what the card shows: { h, tag, p, btn: [[text, what it does, main]], u, hot, step, word }
const ours = () => R.alive('US').filter((u) => !u.offboard), foesSeen = () => [...seenUS].filter((e) => e.alive);
const ofUs = (f, by = () => 0) => ours().filter(f).sort((a, b) => by(b) - by(a))[0] || null;
const lostOf = (u) => u.ty.n - u.hp;
const REST_OK = (u) => R.canRest(u) && !(u.ty.eng && R.clearable(u));
const placesNeed = () => Math.ceil(G.objectives.length / 2);
function winText() {
  const T = G.mission.type; if (T === 'breakout') return null;
  if (T === 'destroy') { const n = G.units.filter((u) => u.side === 'SU').length; return `Destroy at least ${Math.ceil(n * 0.3)} of their ${n} platoons, and more than get away. ${Math.ceil(n * 0.75)} is a decisive victory.`; }
  const n = G.objectives.length, k = placesNeed(); return n < 2 ? `Hold ${G.objectives[0].name} when turn ${G.maxTurn} ends. Only infantry can take it.` : `${T === 'capture' ? 'Take and hold' : 'Hold'} at least ${k} of the ${n} marked places when turn ${G.maxTurn} ends. ${n === 2 ? 'Both' : `All ${n}`} is a decisive victory. Only infantry can take a place.`;
}
/* in order of importance. now: it is happening and matters this turn. find() -> false, or { u: the platoon, at: a hex to look at, far, h, p, ... } */
const LESSONS = [
  { id: 'guns', now: 1, find() {
    const b = (G.barrages || []).find((x) => x.by === 'SU' && ours().some((u) => R.EV.danger('US', u))), u = b && ours().find((x) => R.EV.danger('US', x)); if (!b) return false;
    return { at: u, far: 1, h: 'Soviet guns', p: 'Shells land on the red area when you end the turn. Drive out of it.' }; } },
  { id: 'broken', topic: 'morale', now: 1, find() {
    const u = ofUs((x) => R.morState(x) === 'broken'); if (!u) return false; const ok = REST_OK(u);
    return { u, h: 'This platoon is broken', p: `It cannot attack, and it falls back by itself. ${ok ? 'Rest gives it 4 morale.' : 'It recovers away from the enemy, fastest near the command post.'}`, rest: ok }; } },
  { id: 'shaken', topic: 'morale', now: 1, find() {
    const all = ours().filter((x) => R.morState(x) === 'shaken' && !x.ty.truck), u = all.filter(REST_OK).sort((a, b) => a.mor - b.mor)[0] || all[0]; if (!u) return false; const ok = REST_OK(u), n = lostOf(u);
    return { u, h: 'This platoon is shaken', p: `${n ? (u.ty.foot ? 'It took losses.' : `It lost ${n === 1 ? 'a vehicle' : `${n} vehicles`}.`) : 'It was under fire.'} Now it hits 30% less often and moves half as far.${ok ? '' : ' An enemy is too close for Rest: move it back first.'}`, rest: ok }; } },
  { id: 'ammo', now: 1, find() {
    const u = ofUs((x) => x.ty.ammo > 2 && x.ammo < 2, (x) => -x.ammo - (x.ty.indirect ? 5 : 0)); if (!u) return false; const left = u.ammo ? 'Enough for one more attack.' : 'It cannot attack or shoot back.';
    return { u, h: u.ammo ? 'Low ammo' : 'Out of ammo', p: `${left} Within 2 hexes of a truck it gets 2 back every turn. Far from a truck, <b>Rest</b> gives 2.` }; } },
  { id: 'zero', now: 1, find() {
    const u = ofUs((x) => zeroed(x), (x) => (x.ty.indirect ? 0 : 1) + (x.done ? 0 : 1)); return u && { u, h: 'Zeroed in', p: 'It fired from this hex two turns running, so it is hit 50% more often. Move it one hex and that is over.' }; } },
  { id: 'orders', intro: 1, find: () => { const u = ofUs((x) => canAct(x) && !x.ty.truck && !x.ty.hq && !x.ty.air); return u && { at: u, h: 'Giving orders', p: 'Tap a platoon, then a lit hex or an enemy. Tap again to confirm.' }; } },
  { id: 'hq', intro: 1, find: () => { const u = ofUs((x) => x.ty.hq); return u && { u, far: 1, ring: 1, h: 'Command post', p: 'Platoons inside the purple ring hit 10% more often and recover faster. Keep this vehicle alive.' }; } },
  { id: 'win', intro: 1, find() {
    const p = winText(), o = G.objectives[0]; return p && { at: o ? o.hexes[o.hexes.length >> 1] : null, far: 1, h: 'How you win', p }; } },
  { id: 'over', find: () => { const u = foesSeen().length && ofUs((x) => R.onWatch(x) && !x.done); return u && { u, h: 'Overwatch', p: 'A platoon that has not attacked or rested keeps watch. When an enemy drives into view, it fires by itself.' }; } },
  { id: 'task', find() { const t = (G.tasks || []).find((x) => x.state === 'open'); return t && { at: t.hexes[0], far: 1, h: 'Side objective', p: `${t.hold ? 'Hold' : 'Reach'} ${t.name} ${t.hold ? 'until' : 'by'} turn ${t.by}${t.win ? `: ${t.win}` : '.'} Any ground platoon counts there.` }; } },
  { id: 'dig', find: () => { const u = foesSeen().length && ofUs((x) => R.canDig(x) && !x.dug && !x.ty.truck && !x.ty.eng); return u && { u, h: 'Dig in', p: 'A platoon that will stay here should dig in. It is hit 30% less often until it moves or attacks.' }; } },
  { id: 'side', find() {
    for (const u of ours()) if (R.canAttack(u)) for (const e of seenUS) { const o = e.alive && R.odds(u, e); if (o && o.side !== 'front' && o.hi) return { u, h: 'Side shot', p: `This platoon can hit a ${e.ty.short} in the ${o.side}, where the armor is thin. Tap the orange enemy to see the odds.` }; } return false; } },
  { id: 'mines', find() {
    const k = G.mines && [...G.mines].find(([, m]) => m.known && m.side === 'SU'); if (!k) return false; const [r, c] = k[0].split(',').map(Number), eng = ours().some((u) => u.ty.eng);
    return { at: { r, c }, h: k[1].block ? 'Roadblock' : 'Mines', p: `${k[1].block ? 'It stops' : 'They stop'} whoever drives in. ${eng ? 'Put engineers next to it and tap <b>Rest</b> to clear it.' : 'You have no engineers here, so go around.'}` }; } },
  { id: 'air', find() {
    const e = foesSeen().find((x) => x.ty.air); if (e) return { at: e, h: 'Enemy helicopters', p: 'They fly over woods and hills. Only Vulcans, infantry and helicopters can shoot them down.' };
    const k = strikeKinds(); return k.length && k.some((s) => !R.STRIKES[s].gun && !R.STRIKES[s].ship) && G.struck.US !== G.turn && k.some(strikeUses) ? { hot: gAir, h: 'Air strike', p: 'One pass on any enemy in sight. Shilkas near the target can drive it off.' } : false; } },
  { id: 'smoke', find: () => { const u = foesSeen().length && ofUs((x) => R.canSmoke(x)); return u && { u, h: 'Smoke', p: `These mortars can fire smoke ${u.smokeLeft === 1 ? 'once' : u.smokeLeft === 2 ? 'twice' : `${u.smokeLeft} times`}. It blocks the view over 7 hexes until the end of the next turn.` }; } },
  { id: 'team', find: () => { const u = G.turn > 3 && ofUs((x) => teamCan(x) && teamOf(x).length > 2 && x.team !== 'HQ'); return u && { u, h: 'Team orders', p: '<b>Team</b> on the unit card moves these platoons together with one order.', hot: gTeam }; } },
];
const lesTopic = (L) => L.topic || L.id, lesSeen = (L) => { const k = learned(); return !!k['c_' + L.id] || !L.topic && !!k[L.id]; };

function lesClose() { if (!les) return; les = null; lesHud(); }
function lesOpen(x) { les = { t0: performance.now(), sel: S.sel, ...x }; gBanner.style.opacity = 0; lesHud(); }
/* the platoon ends up in the upper half of the screen, above the cards */
function lesLook(p, far) { const v = p.ty ? V(p) : spotOf(p.r, p.c), dist = far ? 190 : 85, k = far ? 34 : 13; camGoal = null; flyTo({ tx: v.x + Math.cos(cam.yaw) * k, tz: v.z + Math.sin(cam.yaw) * k, dist, pitchOff: Math.max(0, cam.pitchOff || 0) }, 0.9); }
const lesFree = () => S.phase === 'player' && !S.busy && !S.sel && !S.air && !S.look && !tourRun && !les && !document.getElementById('gModal') && !mnRoot();
/* called when your turn starts, and after Resume: waits until you are not in the middle of something */
async function lessonTurn() {
  if (!lessonsOn() || (AUTO && !params.has('lessons')) || G.tut || naval() || G.lesTurn === G.turn) return;
  const g = G, turn = G.turn; await wait(1300); for (let n = 0; n < 400 && G === g && G.turn === turn && !G.over && !lesFree(); n++) await wait(400);
  if (G !== g || G.turn !== turn || G.lesTurn === turn || !lesFree() || !lessonsOn()) return;
  for (const L of LESSONS) {
    if (lesSeen(L) || !L.now && (G.lesN || 0) >= LES_MAX) continue; const x = L.find(); if (!x) continue;
    learnHere(lesTopic(L)); learnHere('c_' + L.id); G.lesTurn = turn; G.lesN = (G.lesN || 0) + 1; saveBattle(); lesShow(x); return;
  }
}
function lesShow(x) {
  if (x.u || x.at) lesLook(x.u || x.at, x.far); if (x.u && !x.rest) select(x.u); if (x.ring) { S.mode = 'attack'; refreshHighlights(); }      // only the ring, no hexes to drive to
  lesOpen({ ...x, tag: 'New', btn: x.rest ? [['Got it', lesClose], ['Show me', () => lesRest(x.u), 1]] : [['Got it', () => { lesClose(); if (x.ring) select(null); }, 1]] });
}
function lesRest(u) {                          // the platoon is picked, Rest is lit
  if (!u.alive || !REST_OK(u)) { lesClose(); return; } S.team = false; select(u);
  lesOpen({ u, step: 'rest', hot: cBtn.rest, h: 'Rest it', tag: 'New', p: 'It cannot move, attack or keep watch this turn. Tap <b>Rest</b>.', btn: [['Not now', lesClose]] });
}
function lesRested(u) {                        // called by command() after a Rest
  if (!les || les.step !== 'rest' || les.u !== u) return; const st = R.morState(u);
  lesOpen({ u, h: st === 'steady' ? 'Steady again' : 'Better: only shaken', tag: 'Learned', p: 'You can look this up in the field manual, under Pause.', btn: [['Go on', lesClose, 1]] });
}
/* a tap on the map: the first one only puts the card away */
function lesTap() { if (!les || les.step === 'rest' || les.word) { if (les && les.word) lesClose(); return false; } if (performance.now() - les.t0 > 500) lesClose(); return true; }

/* ---- colored words on the unit card ---- */
const WORDS = {
  Shaken: (u) => ['Hits 30% less often. Moves half as far.', `morale is ${Math.floor(u.mor)} of 10. Being shot at and losses cost morale. From 6 it is steady.`, 'Rest gives 4. Near the command post and dug in it recovers faster.'],
  Broken: (u) => ['Cannot attack. Falls back by itself.', `morale is ${Math.floor(u.mor)} of 10. From 3 it can fight again.`, REST_OK(u) ? 'Rest gives 4.' : 'It recovers every turn, faster away from the enemy and near the command post.'],
  'No supply': (u) => [`Ammo ${u.ammo} of ${u.ty.ammo}, and no truck to refill it.`, 'a truck reaches 2 hexes.', `Drive it to a truck, or the truck to it. Rest gives 2 ammo anywhere.${R.inCommand(u) ? ' The command post gives it 1 a turn.' : ''}`],
  'No truck near': () => ['It has full ammo now, but will not get more by itself.', 'a truck reaches 2 hexes.', 'Keep a truck behind your fighting platoons.'],
  'No HQ': () => ['No bonus from the command post: 10% more hits and faster recovery.', `the command post is more than ${R.CMD_RANGE} hexes away, or lost.`, 'Tap the command post to see its purple ring. Move it closer.'],
  'Zeroed in': (u) => [`${u.side === 'US' ? 'The enemy hits it' : 'You hit it'} 50% more often.`, 'it fired from this hex two turns running.', 'Move it one hex.'],
  'Dug in': () => ['Hit 30% less often, and its morale comes back faster.', '', '', 'It ends when the platoon moves or attacks.'],
  Mounted: (u) => ['Still in its vehicles: easier to spot and to hit.', 'it moved this turn.', '', 'It gets out next turn if it stays.'],
  'Just landed': () => ['Cannot shoot and has no cover.', 'it is still coming ashore.', '', 'Over at its next turn.'],
  Ammo: (u) => [u.ammo ? 'Enough for one more attack.' : 'It cannot attack or shoot back.', 'each attack and each overwatch shot uses 1.', 'Within 2 hexes of a truck it gets 2 a turn. Rest gives 2.'],
  Losses: (u) => [`${lostOf(u)} of ${u.ty.n} lost. The rest fire fewer shots.`, '', '', 'Losses do not come back in this battle. Keep it out of the front line.'],
};
/* the words are small and stand close together: the one nearest to the finger counts, up to 14 pixels away */
function wordAt(x, y) {
  let b = null, bd = 14; for (const e of cSt.querySelectorAll('[data-w]')) { const q = e.getBoundingClientRect(), d = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)); if (d < bd) { bd = d; b = e.dataset.w; } } return b;
}
function wordCard(w) {
  const u = S.sel, f = WORDS[w]; if (!u || !f) return; if (les && les.word === w) { lesClose(); return; } const [what, why, fix, end] = f(u), mine = u.side === 'US';
  lesOpen({ word: w, u, h: w === 'Ammo' ? (u.ammo ? 'Low ammo' : 'Out of ammo') : w, tag: '', p: `<p>${what}</p>${why ? `<p><b>Why:</b> ${why}</p>` : ''}${fix && mine ? `<p><b>Fix it:</b> ${fix}</p>` : ''}${end ? `<p>${end}</p>` : ''}`, btn: [['Close', lesClose, 1]] });
}

/* called at the end of hud(): draws the card and keeps it above the unit card */
let lesDrawn = null;
function lesHud() {
  if (les && (S.phase !== 'player' || les.u && S.sel !== les.u && (les.word || les.step) || !les.word && !les.step && S.sel && S.sel !== les.u || S.busy)) les = null;
  if (les !== lesDrawn) {
    document.querySelectorAll('.lesHot').forEach((e) => e.classList.remove('lesHot')); lesDrawn = les; gLes.textContent = '';
    if (les) {
      gLes.innerHTML = `<h2>${les.h}<small>${les.tag}</small></h2>${les.p.startsWith('<p>') ? les.p : `<p>${les.p}</p>`}<div class="r"></div>`; if (les.hot) les.hot.classList.add('lesHot');
      for (const [t, f, main] of les.btn) { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'go'; b.addEventListener('click', (e) => { e.stopPropagation(); f(); }); gLes.lastChild.appendChild(b); }
    }
  }
  gLes.style.display = les ? 'block' : 'none'; if (!les) return;
  const top = (gCard.style.display !== 'none' ? gCard : gEnd).getBoundingClientRect().top; gLes.style.bottom = `${Math.round(innerHeight - top + 8)}px`;
}
addEventListener('resize', () => { if (les) lesHud(); });
