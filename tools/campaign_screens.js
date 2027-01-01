/* ============================================================
   CAMPAIGN SCREENS, only on the menu page. The look is the command post of tools/menu.css; the front map is drawn on with the grease pencil.
   Map -> briefing -> (place units, the battle, after the battle: tools/campaign_core.js on the 3D page) -> your platoons -> repair yard -> map.
   ============================================================ */
/* what earlier battles of the chapter mean for the next one, for the briefing */
function campCarry(C) {
  if (C.ch === 'norway' && C.done.length && C.at) {
    const out = [], won = (id) => C.done.some((d) => d[0] === id && d[1]), j = CAMPAIGN.jets(C), e = C.no.esc;
    if (C.at === 'nb') out.push(won('na') ? '<b>You took Evenes:</b> the Marines have landed.' : '<b>You lost Evenes:</b> most of the Marines, and their tanks, cannot land.');
    if (C.at === 'nc') out.push(won('nb') ? '<b>You held Skibotn:</b> the column is late and shorter.' : '<b>You lost Skibotn:</b> 3 more platoons are in the column.');
    if (C.at === 'nd') out.push(e ? `<b>${e} platoon${e > 1 ? 's' : ''} got past Oteren:</b> ${e > 6 ? '6 of them join' : e > 1 ? 'they join' : 'it joins'} the attack.` : '<b>Nothing got past Oteren:</b> they start with less.');
    if (C.at !== 'nb') out.push(j ? `<b>F-16 strikes: ${j}.</b> They fly from Evenes.` : '<b>No F-16 strikes.</b> Evenes is theirs.');
    out.push(campNew(C)); return out;
  }
  if (!C.ch) return C.at && C.done.length && CAMPAIGN.moreAt(C, C.at) ? [campNew(C)] : [];
  if (C.ch !== 'baltic' || !C.done.length || !C.at) return []; const s = C.sea, n = CAMPAIGN.strikes(C), out = [], lost = !C.done[C.done.length - 1][1], q = s.sunk.length;
  if (C.at === 'bb') out.push(q ? `<b>You sank ${q} ship${q > 1 ? 's' : ''} in the bay:</b> ${9 - q} landing ships reach the beach instead of 9.` : '<b>No ship was sunk in the bay:</b> all 9 landing ships reach the beach.');
  if (C.at === 'bc') out.push(lost ? '<b>You lost the beach:</b> one more landing ship gets ashore.' : '<b>You held the beach:</b> they start with less.');
  if (C.at === 'bd') out.push(s.quay ? '<b>The quay is gone:</b> no ferry can bring them tanks. The harbor is worth fewer points.' : '<b>They took the quay in one piece:</b> a ferry brings 3 tank platoons every four turns.');
  out.push(`<b>Missile boats left: ${s.boats}.</b> ${n ? `${n} strike${n > 1 ? 's' : ''} on a ship in sight.` : 'No strikes on ships.'}`);
  if (CAMPAIGN.moreAt(C, C.at)) out.push(campNew(C)); return out;
}
const campNew = (C) => `<b>New:</b> ${CAMPAIGN.moreAt(C, C.at).map(([t, k]) => { const l = CAMPAIGN.TY[t].label, s = k > 1 ? 's' : ''; return / platoon$/.test(l) ? `${k} ${l.replace(/^Rifle/, 'rifle')}${s}` : `${k} platoon${s} of ${l}`; }).join(', ')}.`;
const DK_MEDAL = '<svg viewBox="0 0 48 80" aria-hidden="true"><rect x="13" y="2" width="22" height="38" fill="#b3202a"/><rect x="22" y="2" width="4" height="38" fill="#f7f2e4"/><circle cx="24" cy="57" r="15" fill="#c9ced1" stroke="#5d6468" stroke-width="1.6"/><circle cx="24" cy="57" r="11" fill="none" stroke="#7d858a" stroke-width="1"/><path d="M21.5 48.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="#eef0f1" stroke="#7d858a" stroke-width=".8"/></svg>';
const NO_MEDAL = DK_MEDAL.replace('<rect x="22" y="2" width="4" height="38" fill="#f7f2e4"/>', '<rect x="20.5" y="2" width="7" height="38" fill="#f7f2e4"/><rect x="22.5" y="2" width="3" height="38" fill="#23356b"/>');
const MEDAL_ID = { 'Silver Star': 'silver_star', 'Bronze Star': 'bronze_star' };

/* room for attachments: platoons on the map, and at most three strikes with the ones you have earned */
const loanCap = (C) => (CAMPAIGN.room(C) < 99 ? 3 : Math.max(3, 24 - CAMPAIGN.picked(C).length)), loanStrikes = (C, M) => Math.max(1, MAX_STRIKES - M.us.filter((x) => ['BOAT', 'F16'].includes(x[0])).length);
const campForce = (C, M) => { const on = CAMPAIGN.picked(C), up = C.p.filter((p) => p.n), n = on.reduce((s, i) => s + C.p[i].n, 0); return (up.length > on.length ? `There is only room for ${on.length} of your ${up.length} platoons.` : `Your ${on.length} platoons, ${n} vehicles.`) + (C.war ? '' : CAMPAIGN.fit(C) < 0.8 ? ' The Soviet force is smaller to match your losses.' : ''); };
/* The front: arrows drawn while a battle is the next one. Percent of the map picture. r = seen, m = guessed, b = ours, t = [x, y, words, color] */
const FRONT = {
  a: { r: [[[43, -6], [37, 4], [33, 11]]], m: [[[30, 17], [29, 30], [34, 42], [47, 48]], [[63, 6], [56, 20], [57, 32], [60, 41]]], t: [[4, 58, '9,000 refugees\nin Hof', 'b']] },
  b: { r: [[[21, -6], [17, 14], [22, 34], [36, 48]]], m: [[[63, 6], [57, 20], [58, 40]]], t: [[4, 34, 'around the bridge', 'r']] }, h: { r: [[[43, -6], [38, 6], [36, 17]]], m: [[[28, 14], [24, 34], [44, 48]]], b: [[[34, 26], [38, 36], [48, 44]]], t: [] },
  i: { r: [[[62, -4], [57, 14], [54, 31]]], b: [[[56, 50], [55, 45], [53.6, 40]]], t: [[66, 47, 'hospital, 60 beds', 'k']] }, c: { r: [[[30, -4], [27, 22], [31, 42], [38, 52]]], m: [[[44, 58], [54, 66], [62, 74]]], t: [[58, 82, 'the camps', 'k']] },
  d: { r: [[[66, -4], [61, 14], [62, 34]]], m: [[[84, 14], [78, 32], [68, 42]]], t: [[4, 34.5, 'main attack, one road', 'r']] }, e: { r: [[[84, 14], [78, 38], [69, 54]]], m: [[[62, 30], [60, 44], [64, 54]]], t: [[70, 78, '3 trains, noon', 'k']] },
  f: { r: [[[84, 14], [80, 38], [69, 55]]], b: [[[60, 78], [62, 70], [65, 62]]], t: [[70, 78, 'railway cut', 'r']] }, j: { r: [[[98, 46], [95, 62], [89, 78]]], m: [[[74, 60], [78, 72], [84, 80]]], t: [[52, 97, '6 hours of tape', 'k']] }, k: { r: [[[98, 46], [95, 62], [89, 78]]], b: [[[66, 94], [74, 92], [83, 86]]], t: [] },
  l: { r: [[[26, 30], [29, 52], [32, 72]]], m: [[[52, 56], [46, 68], [38, 76]]], t: [[4, 96, 'Nuremberg, 90 km', 'k']] }, m: { r: [[[26, 30], [29, 52], [32, 70]]], b: [[[22, 98], [26, 90], [31, 82]]], t: [] }, g: { b: [[[52, 36], [52, 26], [54.4, 15]]], m: [[[78, 2], [70, 6], [60, 10]]], t: [[4, 48, 'the first morning forward', 'b']] },
  ba: { r: [[[104, 66], [90, 60], [73, 53]]], m: [], b: [[[84, 27], [80, 38], [71, 48]]], t: [[70, 74, '9 landing ships', 'r']] }, bb: { r: [[[50, 92], [47, 82], [44.5, 70]]], m: [[[100, 62], [70, 52], [40, 37]]], t: [[66, 66, 'dawn, Sunday', 'r']] },
  bc: { r: [[[42, 88], [36, 83], [30, 78]]], m: [], t: [[62, 60, 'a ferry, 9 tanks', 'r']] }, bd: { b: [[[3, 47], [10, 52], [17, 57]]], m: [[[104, 72], [84, 60], [60, 50]]], t: [[64, 70, 'second fleet,\ntomorrow', 'r']] },
  na: { m: [[[70, 64], [44, 74], [12, 80]]], b: [[[-4, 52], [0, 62], [4, 74]]], t: [[4, 48, '4,000 Marines', 'b']] }, nb: { r: [[[104, 2], [99, 12], [93.5, 23]]], m: [[[104, 48], [100, 40], [94, 32]]], t: [[58, 60, 'two divisions,\nfor Tromsø', 'r']] },
  nc: { r: [[[92, 22], [92, 29], [86, 35]]], m: [], t: [[58, 60, 'one road', 'r']] }, nd: { r: [[[80, 38], [68, 43], [55, 47]]], m: [], t: [[58, 62, 'what is left\nof them', 'r']] },
};
const FRONT_MAPS = { hof: ['hof', 'Map of the border country around Hof', 'The wall at Mödlareuth is open.', 'The wall at Mödlareuth still stands.'], baltic: ['baltic', 'Map of Faxe Bay, with the town of Faxe Ladeplads enlarged', 'Faxe is free.', 'Faxe is still theirs.'], norway: ['norway', 'Map of northern Norway from Evenes to the Lyngen fjord', 'The north still has an airfield.', 'The last airfield in the north is theirs.'] };
function frontDraw(C, titleOf) {             // -> [already there, drawn now]
  const X = (x) => (x - 50) * 4.2, Z = (y) => (y - 50) * 4.85, at = (l) => l.map(([x, y]) => [X(x), Z(y)]), B = CAMPAIGN.BATTLES, old = [], now = [], done = C.done.map(([id, won]) => ({ ...B[id], id, won })), cur = C.at && B[C.at];
  const same = (b) => done.filter((d) => Math.hypot(d.x - b.x, d.y - b.y) < 3).indexOf(b);
  for (const b of done) { const x = X(b.x) + same(b) * 16, z = Z(b.y); old.push(b.won ? { k: 'line', c: 'b', w: 4, p: [[x - 7, z], [x - 2, z + 6], [x + 8, z - 9]] } : { k: 'cross', c: 'r', x, z, r: 7, w: 4 }); }
  if (done.length > 1 || (done.length && cur)) old.unshift({ k: 'line', c: 'b', w: 2.4, dash: 1, p: at([...done, ...(cur ? [cur] : [])].map((b) => [b.x, b.y])) });
  if (!cur) return [[], old.length ? old : [gp.tx('k', 0, 0, '')]]; const F = FRONT[C.at] || {}, side = cur.x > 58 ? -1 : 1;
  for (const p of F.r || []) now.push(gp.ar('r', 28, at(p), { b: 10, head: 17, from: 0.05 })); for (const p of F.m || []) now.push(gp.may('r', 22, at(p), { b: 9, head: 16 })); for (const p of F.b || []) now.push(gp.ar('b', 24, at(p), { b: 10, head: 16 }));
  now.push(gp.ov('k', X(cur.x), Z(cur.y), 15, 13, { w: 3.2 }), gp.tx('k', X(cur.x) + 19 * side, Z(cur.y) + 7, C.war ? 'here' : `${cur.n}`, { s: 26, a: side < 0 ? 'right' : 'left' })); for (const [x, y, t, c] of F.t || []) now.push(gp.tx(c, X(x), Z(y), t, { s: 18 })); return [old, now];
}

function campScreen(view = 'map', arg = null, keep = false) {
  const war = warOn(); if (war && (!campLoad() || ['map', '1', 'over', 'ending'].includes(view))) { warScreen(); return; }
  let C = campLoad(); if (!C) { C = CAMPAIGN.fresh('normal', campCh()); campSave(C); }
  /* the story: a scene before the first look at each briefing, and one after the last battle */
  const sid = view === 'brief' && C.at ? C.at : view === 'ending' && !C.at && C.last ? CAMPAIGN.chapter(C).end : '', seen = C.seen || (C.seen = []);
  if (view === 'ending' || (sid && !seen.includes(sid) && !savedBattle('camp'))) {
    const next = view === 'ending' ? 'map' : 'brief', won = !!(C.last && C.last.win); if (!sid) { campScreen('map'); return; }
    if (!seen.includes(sid)) seen.push(sid); campSave(C); storyScene(sid, won, sid === CAMPAIGN.chapter(C).end ? campWhen(C, C.last.id).split(',')[0] : campWhen(C, sid), () => campScreen(next)); return;
  }
  const { BATTLES: B, RANK, NEED, EFFECT, TY, level, full, fixCost } = CAMPAIGN, titleOf = (id) => MISSIONS.find((m) => m.id === B[id].m).title;
  const old = document.getElementById('gCamp'), y0 = keep && old && old.querySelector('.paper') ? old.querySelector('.paper').scrollTop : 0; mapDrop(); if (old) old.remove();
  const pick = (a, k) => a[Math.abs(k * 7 + C.done.length * 3) % a.length], armed = C.p.filter((p) => p.n), cur = C.at && B[C.at], sv = savedBattle('camp'), chap = CAMPAIGN.chapter(C), chId = C.ch || 'hof', sea = CAMPAIGN.atSea(C), radio = C.ch === 'baltic' ? RADIO_DK : C.ch === 'norway' ? RADIO_NO : NEON_CAMP_TEXT.RADIO;
  const strength = (p) => `<span class="men" aria-label="${p.n} of ${full(p)} left">${Array.from({ length: full(p) }, (_, i) => `<i class="${i < p.n ? '' : 'x'}"></i>`).join('')}</span>`;
  const row = (p, sub, right, attr = `data-one="${C.p.indexOf(p)}"`) => `<button class="pl ${p.n ? '' : 'gone'}" ${attr}><img src="./assets/units/${p.ty}.webp" alt=""><span><b>${p.name}</b><small>${sub}</small>${strength(p)}</span><span class="rk">${right}</span></button>`;
  const form = (title, line, body, foot, back) => `<section class="scr form"><div class="bar"><button class="tape" ${back[0]}>◂ ${back[1]}</button></div><article class="paper"><h1>${title}</h1><div class="hd"><span>${line}</span><span>${plural(C.pts, 'repair point')}</span></div>${body}</article><div class="foot">${foot}</div></section>`;
  const sides = war ? `<div class="seg" role="group" aria-label="Front">${Object.entries(WAR.FRONTS).map(([k, f]) => `<button data-ch="${k}" class="${k === chId ? 'on' : ''}" aria-pressed="${k === chId}">${f.name}</button>`).join('')}</div>` : '';      // the war has one stock of repair points for three fronts
  const FM = FRONT_MAPS[chId], pro = C.pro && !C.done.length && !sv && store.get('af-tut') !== '1';      // a new campaign can start with the tutorial, an hour before the first battle
  const V = {
    map() {
      const wins = C.done.filter((d) => d[1]).length;
      return `<section class="scr brief"><div class="map"><button class="tape back" data-x="menu">◂ Menu</button></div><div class="doc"><div class="tabs" role="group" aria-label="Chapter">${Object.entries(CAMPAIGN.CHAPTERS).map(([k, c]) => `<button data-ch="${k}" class="${k === chId ? 'on' : ''}" aria-pressed="${k === chId}">${c.tab || c.name}</button>`).join('')}</div><article class="paper">
        ${pro ? `<h1>${missionOfId(TUTORIAL).title}</h1><div class="hd"><span>Saturday, 06:00</span><span>Tutorial, 5 minutes</span></div><p>A border patrol at Mödlareuth an hour before the first battle. It shows you each order as you need it, in four turns.</p>` : cur ? `<h1>${titleOf(C.at)}</h1><div class="hd"><span>${cur.when}</span><span>Battle ${cur.n} of ${chap.last}</span></div><p>${cur.b}</p>${campCarry(C).length ? `<div class="note">${campCarry(C).map((t) => `<p>${t}</p>`).join('')}</div>` : ''}<table><tr><td>${sea ? 'Your force' : 'Platoons in action'}</td><td>${sea ? '6 missile boats' : `${armed.length} of ${C.p.length}`}</td></tr><tr><td>Repair points</td><td>${C.pts}</td></tr></table>${C.done.length || sv ? '' : `<div class="seg" role="group" aria-label="Difficulty">${['easy', 'normal', 'hard'].map((d) => `<button data-diff="${d}" class="${d === C.diff ? 'on' : ''}" aria-pressed="${d === C.diff}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>`}`
          : `<h1>${chap.title}</h1><div class="hd"><span>Chapter over</span><span>${wins} of ${C.done.length} won</span></div><p>${C.done[C.done.length - 1][1] ? FM[2] : FM[3]}</p><table><tr><td>Platoons that came home</td><td>${armed.length} of ${C.p.length}</td></tr><tr><td>Veteran or better</td><td>${C.p.filter((p) => p.n && level(p.xp) > 1).length}</td></tr></table>`}
        ${C.done.length ? `<h3>So far</h3><table>${C.done.map(([id, won, g]) => `<tr><td>${titleOf(id)}</td><td class="${g === 'Draw' ? '' : won ? 'won' : 'lost'}">${won ? g.replace(' victory', '') : 'Lost'}</td></tr>`).join('')}</table><button class="lnk" data-v="over">Start this chapter over</button>` : ''}</article>
        <div class="foot">${pro ? '<button class="tape" data-x="nopro">Skip</button><button class="tape red" data-x="tut">Tutorial<span>▸</span></button>' : `<button class="tape" data-v="list">Platoons</button>`}${pro ? '' : sv ? `<button class="tape red" data-x="resume">Resume<small>Turn ${sv.turn}/${sv.maxTurn}</small></button>` : cur ? '<button class="tape red" data-v="brief">Briefing<span>▸</span></button>' : (([k, c]) => `<button class="tape red" data-ch="${k}">${c.tab || c.name}<span>▸</span></button>`)(Object.entries(CAMPAIGN.CHAPTERS)[chap.no % 3])}</div></div></section>`;
    },
    over: () => form('Start over?', chap.title, '<p>You lose the platoons, experience and medals of this chapter. The other chapters stay as they are.</p>', '<button class="tape" data-x="new">Start over</button><button class="tape red" data-v="map">Keep playing</button>', ['data-v="map"', 'Map']),
    brief: () => briefHtml(briefPages(CAMPAIGN.missionOf(C), C), '<button class="tape back" data-v="map">◂ Map</button>'),
    pick() {                                 // small battlefields: who goes
      const on = CAMPAIGN.picked(C), max = CAMPAIGN.room(C), rifles = on.some((i) => C.p[i].ty === 'INF');
      return form('Who goes?', `<span id="room">${on.length} of ${max} picked</span>`, `<p>There is room for ${max} platoons. The others sit this one out.</p>${rifles ? '' : '<p class="pen red">No rifle platoon. Only they take objectives.</p>'}<div>${C.p.map((p, i) => (p.n ? row(p, `${TY[p.ty].label}, ${RANK[level(p.xp)].toLowerCase()}`, `<i class="tick ${on.includes(i) ? 'on' : ''}"></i>`, `data-pick="${i}" aria-pressed="${on.includes(i)}"`) : '')).join('')}</div>`, `<button class="tape red" data-v="loan" ${on.length ? '' : 'disabled'}>Attachments<span>▸</span></button>`, ['data-v="brief"', 'Briefing']);
    },
    loan() {                                 // attachments: extra units and strikes for this battle only
      const M = CAMPAIGN.missionOf(C), P = CAMPAIGN.loanPts(C), Z = shopPage(M, tally(CAMPAIGN.loan(C)), P, loanCap(C), loanStrikes(C, M), (arg && arg.open) || ''), own = CAMPAIGN.picked(C);
      return `<section class="scr form"><div class="bar"><button class="tape" data-v="${armed.length > CAMPAIGN.room(C) ? 'pick">◂ Platoons' : 'brief">◂ Briefing'}</button></div><article class="paper"><h1>Attachments</h1><div class="hd"><span>${M.title}</span><span>${P} points</span></div><p>On loan for this battle. They go back afterwards.${CAMPAIGN.loanMore(C) > 0 ? ` You are short of vehicles, so ${CAMPAIGN.loanMore(C)} of these points are extra.` : ''}</p>
        <section class="core"><h3>Your platoons</h3><div class="cg">${Object.entries(tally(own.map((i) => C.p[i].ty))).map(([t, k]) => `<div><img src="./assets/units/${t}.webp" alt=""><span><b>${k}×</b> ${TY[t].core || TY[t].label}</span></div>`).join('')}</div></section>${Z.html}</article><div class="foot">${Z.sum}${Z.list.length ? '<button class="tape" data-x="noloan">Clear</button>' : ''}<button class="tape red" data-x="fight">Place units<span>▸</span></button></div></section>`;
    },
    result() {
      const L = C.last, M = MISSIONS.find((m) => m.id === B[L.id].m), n = L.sea ? CAMPAIGN.strikes(C) : 0, show = L.sea ? [] : C.p.filter((p) => p.r && (p.r.dead || p.r.up || p.r.md || p.r.k > 2)).sort((a, b) => !!b.r.md - !!a.r.md || b.r.dead - a.r.dead || b.r.k - a.r.k);
      return `<section class="scr brief"><div class="map"></div><div class="doc"><div class="tabs"><button class="on">Report</button></div><article class="paper"><p class="stamp">${stampOf(M, L.win, L.draw)}</p><h1>${M.title}</h1><div class="hd"><span>${L.grade}</span><span>${plural(L.total, 'point')}</span></div>
        <div class="nums">${(L.sea ? [[L.sunk, 'landing ships sunk'], [L.left, 'on their way to Faxe'], [L.boats, 'of your 6 boats left']] : [[L.kills, 'enemy vehicles destroyed'], [L.hit, 'of yours lost'], [L.back, 'repaired']]).map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>
        ${L.draw ? '<p>Neither side won. Your lost vehicles are not repaired for free.</p>' : `<p class="wire">${pick(L.sea ? radio[L.win ? 'sea_won' : 'sea_lost'] : radio[L.win ? 'battle_won' : 'battle_lost'], L.sea ? L.sunk : L.kills)}</p>`}
        ${L.sea ? `<h3>At the beach tomorrow</h3><p>${L.left} landing ships instead of 9.</p><p>${n ? `${plural(n, 'missile boat strike')} for you.` : 'No missile boats to help you.'}</p>` : `<h3>Your platoons</h3><div>${show.map((p) => row(p, p.r.dead ? `${p.who} wounded` : `${plural(p.r.k, 'kill')}${p.r.up ? `, now ${RANK[level(p.xp)].toLowerCase()}` : ''}`, `<em class="${p.r.dead ? 'lost' : ''}">${p.r.dead ? 'Destroyed' : p.r.md || ''}</em>`)).join('') || '<p>Nothing to report.</p>'}</div>${planDl(L.plan)}`}</article>
        <div class="foot">${L.sea ? '<button class="tape red" data-v="map">Map<span>▸</span></button>' : war ? '<button class="tape red" data-v="map">Go on<span>▸</span></button>' : C.at ? `<button class="tape" data-v="map">Map</button><button class="tape red" data-v="yard">Repair yard<span>▸</span></button>` : '<button class="tape red" data-v="ending">Go on<span>▸</span></button>'}</div></div></section>`;
    },
    yard() {
      const need = C.p.filter((p) => p.n < full(p) && !p.away), ok = C.p.length - need.length;
      return form('Repair yard', war ? WAR.FRONTS[chId].land : C.last ? `After ${titleOf(C.last.id)}` : chap.title, `${sides}<figure><img src="./assets/campaign/yard.jpg" alt="Tanks in a repair yard"></figure><p>New crews lower a platoon’s experience. Points you don’t spend stay with you.${war ? ' All fronts share them.' : ''}</p>${sv ? '<p><b>Closed during a battle.</b></p>' : ''}<div>${need.map((p) => { const i = C.p.indexOf(p), c = fixCost(p); return `<div class="fixrow">${row(p, p.n ? `${TY[p.ty].label}, ${RANK[level(p.xp)].toLowerCase()}` : 'Destroyed. Comes back green', '')}<button class="box" data-fix="${i}" ${C.pts < c || sv ? 'disabled' : ''}>${p.n ? 'Add 1' : 'Rebuild'}<small>${plural(c, 'point')}</small></button></div>`; }).join('') || '<p><b>All platoons at full strength.</b></p>'}</div>${ok && need.length ? `<p>${ok} at full strength.</p>` : ''}`, '<button class="tape" data-v="list">Platoons</button><button class="tape red" data-v="map">Map<span>▸</span></button>', ['data-v="map"', 'Map']);
    },
    list: () => form('Your platoons', `${armed.length} of ${C.p.length} in action`, `${sides}<div>${C.p.map((p) => row(p, `${TY[p.ty].label}, ${p.kills ? plural(p.kills, 'kill') : 'no kills yet'}`, `<em>${RANK[level(p.xp)]}</em>`)).join('')}</div>`, '<button class="tape red" data-v="yard">Repair yard<span>▸</span></button>', ['data-v="map"', 'Map']),
    one() {
      const p = C.p[arg.i], l = level(p.xp), nx = NEED[l + 1];
      return form(p.name, p.unit, `<figure class="port"><img src="./assets/units/${p.ty}.webp" alt="${TY[p.ty].label}"><figcaption>${TY[p.ty].label}. ${p.who}.</figcaption></figure><table><tr><td>Rank</td><td>${RANK[l]}</td></tr><tr><td>Vehicles</td><td>${p.n} of ${full(p)}</td></tr><tr><td>Kills</td><td>${p.kills}</td></tr><tr><td>Lost</td><td>${p.lost}</td></tr></table><p>${EFFECT[l]} ${nx ? `${plural(nx - p.xp, 'point')} to ${RANK[l + 1].toLowerCase()}: 1 for a battle, 1 for a kill.` : ''}</p>
        ${p.medals.map((m) => `<div class="medal">${MEDAL_ID[m.t] ? NEON_CAMP_ART.medal(MEDAL_ID[m.t]) : C.ch === 'norway' ? NO_MEDAL : DK_MEDAL}<span><b>${m.t}, ${m.who}</b><br>${m.text}</span></div>`).join('')}<h3>Record</h3>${p.log.length ? `<table class="wrap">${p.log.map((x) => `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>` : '<p>No battles yet.</p>'}`, `<button class="tape red" data-v="${arg.from}">Back</button>`, [`data-v="${arg.from}"`, 'Back']);
    },
  };
  if (!V[view] || ((view === 'brief' || view === 'pick' || view === 'loan') && !cur) || (view === 'loan' && sea) || (view === 'result' && !C.last)) view = 'map';
  const el = mk('div', 'gCamp', V[view]()), $ = (s) => el.querySelector(s); if (keep) { el.firstElementChild.style.animation = 'none'; if ($('.paper')) $('.paper').scrollTop = y0; }
  if (view === 'map') { const [was, now] = pro ? [[], [gp.ov('k', (B.g.x - 50) * 4.2, (B.g.y - 50) * 4.85, 15, 13, { w: 3.2 }), gp.tx('k', (B.g.x - 50) * 4.2 + 19, (B.g.y - 50) * 4.85 + 7, 'your patrol', { s: 18 })]] : frontDraw(C, titleOf), v = mapView($('.map'), `./assets/briefing/front_${FM[0]}.webp`, 420, 485, 4, FM[1]); v.wide = 330; if (keep) { v.look(now); penReady.then(() => mapNow === v && v.board.finish(was.concat(now))); } else v.draw(now, 1500, was, true); }
  if (view === 'result') { const L = C.last, m = B[L.id].m; if (L.marks) sheetOf(L.marks.map, $('.map'), 'The map after the battle').draw(afterDraw(L.marks), 1100, [], true); else sheetOf(BPLACES[m].map, $('.map'), 'Map').look([]); }
  if (view === 'brief') {
    const M = CAMPAIGN.missionOf(C), choose = armed.length > CAMPAIGN.room(C);
    briefShow(el, briefPages(M, C), '', sv ? `<button class="tape" ${sea ? 'data-x="fight"' : 'data-v="loan"'}>Restart</button><button class="tape red" data-x="resume">Resume<small>Turn ${sv.turn}/${sv.maxTurn}</small></button>` : choose ? '<button class="tape red" data-v="pick">Choose platoons<span>▸</span></button>' : `<button class="tape red" ${sea ? 'data-x="fight">To sea' : `data-v="loan" ${armed.length ? '' : 'disabled'}>Choose attachments`}<span>▸</span></button>`, arg && arg.s || 0);
    warm(MAP_OF[M.id] || 'saale');
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.fix !== undefined) { if (CAMPAIGN.fix(C, +d.fix)) campSave(C); campScreen('yard', null, true); }
    else if (d.pick !== undefined) {
      const on = CAMPAIGN.picked(C), i = +d.pick, k = on.indexOf(i);
      if (k >= 0) on.splice(k, 1); else if (on.length < CAMPAIGN.room(C)) on.push(i); else { $('#room').textContent = `${on.length} is the limit. Take one out first.`; return; }
      C.pick = { at: C.at, ids: on.sort((a, b) => a - b) }; campSave(C); campScreen('pick', null, true);
    }
    else if (d.u) { const l = CAMPAIGN.loan(C).slice(), k = l.indexOf(d.u); if (+d.d > 0) l.push(d.u); else if (k >= 0) l.splice(k, 1); C.loan = { at: C.at, ids: l }; campSave(C); campScreen('loan', arg, true); }
    else if (d.open) campScreen('loan', { open: arg && arg.open === d.open ? '' : d.open }, true);
    else if (d.x === 'noloan') { C.loan = null; campSave(C); campScreen('loan', arg, true); }
    else if (d.one !== undefined) campScreen('one', { i: +d.one, from: view });
    else if (d.v) campScreen(d.v);
    else if (d.diff) { C.diff = d.diff; campSave(C); for (const x of b.parentNode.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); } }
    else if (d.x === 'new') { dropSave('camp'); campSave(CAMPAIGN.fresh(C.diff, chId)); campScreen('map'); }
    else if (d.ch) { if (d.ch !== chId) { campSet(d.ch); campScreen(war ? view : 'map'); } }
    else if (d.x === 'scene') storyScene(C.at, !!(C.last && C.last.win), campWhen(C, C.at), () => {});
    else if (d.x === 'resume') toGame(`m=${sv.m}&resume=camp`);
    else if (d.x === 'nopro') { store.set('af-tut', '1'); campScreen('map', null, true); }
    else if (d.x === 'tut') toGame(`m=${TUTORIAL}&from=camp`);
    else if (d.x === 'menu') { mapDrop(); el.remove(); menu(); }
    else if (d.x === 'fight') toGame(`m=${B[C.at].m}&camp=fight`);
  });
}
