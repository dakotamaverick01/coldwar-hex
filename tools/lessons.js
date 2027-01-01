/* ============================================================
   LESSONS IN BATTLE (the owner approved the mock-up on 31 Dec): a short card when a thing first happens, on your turn only, at most one a turn, each once ever.
   Two sentences, one number, one thing to do. The full rule is in the field manual (tools/field_manual.js), where the topic is then marked as learned.
   The platoon it is about is already selected and the button to tap is lit, so you do it on the spot. The same card also explains a colored word on the unit card when you tap it.
   Not in the tutorial (it has its own box), not at sea, not while the computer plays. Only the picture and the browser's store know about lessons;
   the battle itself carries G.lesTurn (last turn with a lesson) and G.lesN (how many so far), so Resume does not repeat one.
   ============================================================ */
const gLes = mk('div', 'gLes'); gLes.style.display = 'none'; gLes.setAttribute('role', 'status');
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#gLes { position:fixed; z-index:6; left:12px; right:12px; max-width:480px; margin:auto; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; padding:11px 12px; box-shadow:0 3px 12px rgba(0,0,0,.5); font:15px/1.36 -apple-system,system-ui,sans-serif; }
#gLes h2 { margin:0 0 3px; font-size:17px; line-height:1.2; display:flex; justify-content:space-between; gap:8px; }
#gLes p { margin:0; } #gLes p + p { margin-top:5px; }
#gLes button { width:44px; height:44px; margin:-11px -12px -14px 0; border:0; background:none; color:var(--af-ink-dim); font:700 17px/1 -apple-system,system-ui,sans-serif; }
#gCard [data-w] { text-decoration:underline dotted; text-underline-offset:2px; }
.lesHot { outline:3px solid #ffd21f; outline-offset:2px; animation:lesHot 1.1s infinite alternate; } @keyframes lesHot { to { box-shadow:0 0 0 8px rgba(255,210,31,.45); } } @media (prefers-reduced-motion:reduce) { .lesHot { animation:none; } }` }));
const LES_MAX = 5;                             // after this many in one battle only the urgent ones still come
let les = null;                                // what the card shows: { h, p, u, hot, word }
const ours = () => R.alive('US').filter((u) => !u.offboard), foesSeen = () => [...seenUS].filter((e) => e.alive);
const ofUs = (f, by = () => 0) => ours().filter(f).sort((a, b) => by(b) - by(a))[0] || null;
const lostOf = (u) => u.ty.n - u.hp;
const REST_OK = (u) => R.canRest(u) && !(u.ty.eng && R.clearable(u));
const placesNeed = () => Math.ceil(G.objectives.length / 2);
const winHead = () => { const n = G.objectives.length, w = G.mission.type === 'capture' ? 'Take' : 'Hold'; return n < 2 ? `${w} it to win` : `${w} ${placesNeed()} of ${n} to win`; };      // above the list on the map
function winText() {
  const T = G.mission.type; if (T === 'breakout' || G.people || G.mission.fuel) return null;
  if (T === 'destroy') { const n = G.units.filter((u) => u.side === 'SU').length; return `Destroy at least ${Math.ceil(n * 0.3)} of their ${n} platoons, and more than get away. ${Math.ceil(n * 0.75)} is a decisive victory.`; }
  const n = G.objectives.length, k = placesNeed(); return n < 2 ? `Hold ${G.objectives[0].name} when turn ${G.maxTurn} ends. Only infantry can take it.` : `${T === 'capture' ? 'Take' : 'Hold'} ${k} of these ${n} places when turn ${G.maxTurn} ends: ${G.objectives.map((o) => o.name).join(', ')}. All ${n} is a decisive victory. Only infantry can take one.`;
}
/* in order of importance. now: it is happening and matters this turn. find() -> false, or { u: the platoon (it gets selected), at: a hex to look at, foe: also in the picture, far, hot: the button to tap, h, p }.
   The words: name the thing, one number, what to tap. No button to put a card away is ever needed: whatever you tap next counts, and the card is gone. */
const OVERWATCH = 'A platoon that hasn’t fired shoots by itself when an enemy drives into view. Theirs do too, so moving in sight is risky.';
const LESSONS = [
  { id: 'guns', now: 1, find() {
    const all = (G.barrages || []).some((x) => x.by === 'SU') ? ours().filter((x) => R.EV.danger('US', x)) : [], u = all.find((x) => !x.moved && !x.done) || all[0]; if (!u) return false;
    return { u: u.done ? null : u, at: u, far: 1, h: FOE() + ' guns', p: 'Shells hit the red hexes when you end the turn. Drive out.' }; } },
  { id: 'broken', topic: 'morale', now: 1, find() {
    const u = ofUs((x) => R.morState(x) === 'broken'); if (!u) return false; const ok = REST_OK(u);
    return { u, h: 'Broken', p: `It can’t attack and falls back by itself. ${ok ? 'Tap <b>Rest</b>.' : 'It recovers away from the enemy, fastest near the command post.'}`, hot: ok && cBtn.rest }; } },
  { id: 'shaken', topic: 'morale', now: 1, find() {
    const all = ours().filter((x) => R.morState(x) === 'shaken' && !x.ty.truck), u = all.filter(REST_OK).sort((a, b) => a.mor - b.mor)[0] || all[0]; if (!u) return false; const ok = REST_OK(u);
    return { u, h: 'Shaken', p: `It hits 30% less often and moves half as far. ${ok ? 'Tap <b>Rest</b>.' : 'An enemy is too close to rest: drive it back.'}`, hot: ok && cBtn.rest }; } },
  { id: 'ammo', now: 1, find() {
    const u = ofUs((x) => x.ty.ammo > 2 && x.ammo < 2, (x) => -x.ammo - (x.ty.indirect ? 5 : 0)); if (!u) return false;
    return { u, h: u.ammo ? 'Low ammo' : 'Out of ammo', p: `${u.ammo ? 'One attack left.' : 'It can’t shoot.'} A truck within 2 hexes gives it 2 every turn. <b>Rest</b> gives 2 anywhere.` }; } },
  { id: 'zero', now: 1, find() {
    const u = ofUs((x) => zeroed(x) && !x.done, (x) => (x.ty.indirect ? 0 : 1)); return u && { u, h: 'Zeroed in', p: 'It fired from this hex two turns running, so it is hit 50% more often. Move it one hex.' }; } },
  { id: 'orders', intro: 1, find: () => { const u = ofUs((x) => canAct(x) && !x.ty.truck && !x.ty.hq && !x.ty.air); return u && { u, h: 'Giving orders', p: 'White hexes: it can move there. Orange: move there and still fire. Tap one, then tap it again to go.' }; } },
  { id: 'over', intro: 1, find: () => { const u = !G.flags?.told && ofUs((x) => R.onWatch(x) && !x.done); return u && { u, h: 'Overwatch', p: OVERWATCH }; } },
  { id: 'win', intro: 1, find() {
    const p = winText(), o = G.objectives[0]; return p && { at: o ? o.hexes[o.hexes.length >> 1] : null, far: 1, h: 'How you win', p }; } },
  { id: 'hq', intro: 1, find: () => { const u = ofUs((x) => x.ty.hq); return u && { u, far: 1, ring: 1, h: 'Command post', p: 'Platoons inside its purple ring hit 10% more often and recover faster.' }; } },
  { id: 'task', find() { const t = (G.tasks || []).find((x) => x.state === 'open'); return t && { at: t.hexes[0], far: 1, h: t.must ? (t.hold ? 'Hold' : 'Reach') : t.save ? 'Rescue' : 'Bonus', p: `${t.hold ? 'Hold' : 'Reach'} ${t.name} ${t.hold ? 'until' : 'by'} turn ${t.by}${t.get ? ` for ${t.get}. You can win without it.` : '.'}` }; } },
  { id: 'dig', find: () => { const u = foesSeen().length && ofUs((x) => R.canDig(x) && !x.dug && !x.ty.truck && !x.ty.eng); return u && { u, h: 'Dig in', p: 'If it stays here, tap <b>Dig in</b>: it is hit 30% less often until it moves or attacks.', hot: cBtn.dig }; } },
  { id: 'side', find() {
    for (const u of ours()) if (R.canAttack(u)) for (const e of seenUS) { const o = e.alive && R.odds(u, e); if (o && o.side !== 'front' && o.hi) return { u, foe: e, h: 'Side shot', p: `It can hit the ${e.ty.short} in the ${o.side}, where armor is thin. Tap that enemy, then <b>Fire</b>.` }; } return false; } },
  { id: 'mines', find() {
    const k = G.mines && [...G.mines].find(([, m]) => m.known && m.side === 'SU'); if (!k) return false; const [r, c] = k[0].split(',').map(Number), eng = ours().some((u) => u.ty.eng);
    return { at: { r, c }, h: k[1].block ? 'Roadblock' : 'Mines', p: `${k[1].block ? 'It stops' : 'They stop'} whoever drives in. ${eng ? 'Engineers next to it clear it with <b>Rest</b>.' : 'Drive around.'}` }; } },
  { id: 'air', find() {
    const e = foesSeen().find((x) => x.ty.air); if (e) return { at: e, h: 'Enemy helicopters', p: `They fly over woods and hills. ${RED() ? 'Only Shilkas, infantry and helicopters' : 'Only Vulcans, infantry and helicopters'} can hit them.` };
    const k = strikeKinds(); return k.length && k.some((s) => !R.STRIKES[s].gun && !R.STRIKES[s].ship) && G.struck.US !== G.turn && k.some(strikeUses) ? { hot: gAir, h: 'Air strike', p: `One pass on any enemy in sight. Tap <b>${gAir.textContent.replace(/ ×.*/, '')}</b>, then an enemy.` } : false; } },
  { id: 'smoke', find: () => { const u = foesSeen().length && ofUs((x) => R.canSmoke(x)); return u && { u, h: 'Smoke', p: 'It blocks the view over 7 hexes until the end of the next turn. Tap <b>Smoke</b>, then a hex.', hot: cBtn.smoke }; } },
  { id: 'team', find: () => { const u = G.turn > 3 && ofUs((x) => teamCan(x) && teamOf(x).length > 2 && x.team !== 'HQ'); return u && { u, h: 'Team orders', p: 'Tap <b>Team</b> to move these platoons with one order.', hot: gTeam }; } },
];
const lesTopic = (L) => L.topic || L.id, lesSeen = (L) => { const k = learned(); return !!k['c_' + L.id] || !L.topic && !!k[L.id]; };

function lesClose() { if (!les) return; les = null; lesHud(); }
function lesOpen(x) { les = { t0: performance.now(), was: x.u && x.u.moved, ...x }; gBanner.style.opacity = 0; lesHud(); }
/* the platoon ends up in the upper half of the screen, above the cards */
function lesLook(p, far) { const v = p.ty ? V(p) : spotOf(p.r, p.c); camGoal = null; flyTo(fitView([v], far ? 190 : 85, { pitchOff: Math.max(0, cam.pitchOff || 0) }), 0.9); }
const lesFree = () => !(G.mission.hello && G.turn === 1) && !(heroOf() && (nowStep() || {}).hero) && S.phase === 'player' && !S.busy && !S.sel && !S.air && !S.look && !tourRun && !les && !document.getElementById('gModal') && !mnRoot();
/* called when your turn starts, and after Resume: waits until you are not in the middle of something */
async function lessonTurn() {
  if (!lessonsOn() || (AUTO && !params.has('lessons')) || G.tut || naval() || G.lesTurn === G.turn) return;
  const g = G, turn = G.turn; await wait(1300); for (let n = 0; n < 400 && G === g && G.turn === turn && !G.over && !lesFree(); n++) await wait(400);
  if (G !== g || G.turn !== turn || G.lesTurn === turn || !lesFree() || !lessonsOn()) return;
  for (const L of LESSONS) {
    if (lesSeen(L) || !L.now && (G.lesN || 0) >= LES_MAX) continue; const x = L.find(); if (!x) continue;
    learn(lesTopic(L)); learn('c_' + L.id); G.lesTurn = turn; G.lesN = (G.lesN || 0) + 1; saveBattle(); lesShow(x); return;
  }
}
function lesShow(x) {
  if (x.u) select(x.u); if (x.ring) { S.mode = 'attack'; refreshHighlights(); }      // only the ring, no hexes to drive to
  lesOpen(x);      // first, so that the picture is framed above it
  if (x.foe) { camGoal = null; flyTo(fitView([V(x.u), V(x.foe)], 90), 0.9); } else if (x.u || x.at) lesLook(x.u || x.at, x.far);
}
/* overwatch is told right after your very first move: from then on it can hit you */
function lesMoved() {
  const L = LESSONS.find((x) => x.id === 'over'), u = S.sel; if (!u || !u.moved || u.side !== 'US' || AUTO || !lessonsOn() || G.tut || naval() || G.over || G.flags?.told || lesSeen(L)) return;
  learn('over'); learn('c_over'); G.lesN = (G.lesN || 0) + 1; lesOpen({ ...L.find(), u, h: 'Overwatch', p: OVERWATCH });
}
/* a tap on the map always counts. A card that is not about the selected platoon is put away by it */
function lesTap() { if (les && !les.u && performance.now() - les.t0 > 500) lesClose(); }

/* ---- colored words on the unit card ---- */
const WORDS = {
  Shaken: (u) => ['Hits 30% less often. Moves half as far.', `morale is ${Math.floor(u.mor)} of 10. Being shot at and losses cost morale. From 6 it is steady.`, 'Rest gives 4. Near the command post and dug in it recovers faster.'],
  Broken: (u) => ['Cannot attack. Falls back by itself.', `morale is ${Math.floor(u.mor)} of 10. From 3 it can fight again.`, REST_OK(u) ? 'Rest gives 4.' : 'It recovers every turn, faster away from the enemy and near the command post.'],
  'No supply': (u) => [`Ammo ${u.ammo} of ${u.ty.ammo}, and no truck to refill it.`, 'a truck reaches 2 hexes.', `Drive it to a truck, or the truck to it. Rest gives 2 ammo anywhere.${R.inCommand(u) ? ' The command post gives it 1 a turn.' : ''}`],
  'No mules near': () => ['It has full ammo now, but will not get more by itself.', 'mules reach 2 hexes.', 'Keep mules behind your fighting platoons.'],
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
  lesOpen({ word: w, u, h: w === 'Ammo' ? (u.ammo ? 'Low ammo' : 'Out of ammo') : w, p: `<p>${what}</p>${why ? `<p><b>Why:</b> ${why}</p>` : ''}${fix && mine ? `<p><b>Fix it:</b> ${fix}</p>` : ''}${end ? `<p>${end}</p>` : ''}` });
}

/* called at the end of hud(): draws the card and keeps it above the unit card */
let lesDrawn = null, nowOff = false;
function lesHud() {
  if (les && (S.phase !== 'player' || S.busy || S.sel !== (les.u || null) || les.u && les.u.moved !== les.was)) les = null;      // you did something: the card is done
  if (les !== lesDrawn) {
    document.querySelectorAll('.lesHot').forEach((e) => e.classList.remove('lesHot')); lesDrawn = les; gLes.textContent = '';
    if (les) {
      gLes.innerHTML = `<h2>${les.h}<button aria-label="Close">✕</button></h2>${les.p.startsWith('<p>') ? les.p : `<p>${les.p}</p>`}`; gLes.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); lesClose(); }); if (les.hot) les.hot.classList.add('lesHot');
    }
  }
  gLes.style.display = les ? 'block' : 'none';
  if (les) { nowOff = true; gNow.style.display = 'none'; document.body.classList.remove('nowOn'); } else if (nowOff) { nowOff = false; nowHud(); }      // one box at a time: the Now box is back when the lesson is gone
  if (!les) return;
  const top = (gCard.style.display !== 'none' ? gCard : gEnd).getBoundingClientRect().top; gLes.style.bottom = `${Math.round(innerHeight - top + 8)}px`;
}
addEventListener('resize', () => { if (les) lesHud(); });
