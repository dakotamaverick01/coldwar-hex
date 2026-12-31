/* ============================================================
   THE WAR ON SCREEN, only on the menu page. Rules: tools/war_rules.js. Briefing, attachments, report, platoons and repair yard are the campaign screens (tools/campaign_screens.js).
   A day: morning news -> war map (which battle is yours?) -> that front -> help for the officer who fights the other one -> scene, briefing, battle, report -> night reports -> sometimes a question -> next day.
   W.stage in the saved war says where you are, so closing the page loses nothing.
   Every screen says what you see, what to do now and who does it (the owner, 31 Dec 2026).
   ============================================================ */
/* headlines: won, lost. The other battles use the name of the place */
const WAR_HEAD = {
  a: ['The bridge at Rudolphstein holds', 'Soviet tanks cross the border'], b: ['Convoy burns at Hof airfield', 'Hof airfield falls'], h: ['Cut-off Americans fight their way home', 'Americans trapped north of the Saale'],
  i: ['Americans take the Saale crossing back', 'Soviets keep the crossing north of Hof'], c: ['Tank column stopped at Hof airfield', 'Tanks roll past Hof'], d: ['The main attack fails at the Saale', 'The Saale line is broken'],
  e: ['The last trains leave Hof', 'The railway at Oberkotzau is cut'], f: ['The trains roll again', 'Two trains still stuck behind the lines'], j: ['The Kornberg tapes: this war was planned', 'The Kornberg falls silent'], k: ['The Kornberg tapes: this war was planned', 'The Kornberg stays in Soviet hands'],
  l: ['Münchberg stands', 'The road to Nuremberg is open'], m: ['Münchberg is free', 'Münchberg stays Soviet'], g: ['Tanks through the wall at Mödlareuth', 'The wall at Mödlareuth still stands'],
  ba: ['Landing ships burn in Faxe Bay', 'The landing fleet gets through'], bb: ['The beach at Faxe holds', 'Soviets land in Denmark'], bc: ['Faxe harbor holds', 'Faxe harbor falls'], bd: ['Denmark throws them back into the sea', 'Faxe stays in Soviet hands'],
  na: ['Marines land at Evenes', 'The Marines cannot land in Norway'], nb: ['Snow and guns stop them at Skibotn', 'Skibotn falls'], nc: ['The shore road is a graveyard', 'The column gets past Oteren'], nd: ['The last airfield in the north holds', 'Bardufoss falls'],
  x6: ['Supply convoy burns north of Hof', 'Supply convoy gets through'], x18: ['Hof holds', 'Soviet flag over Hof'],
};
const Cap = (s) => s[0].toUpperCase() + s.slice(1), warPlaces = (id) => (WAR.AT[id] || []).map((k) => WAR.PLACES14[k].name);
const warHead = (e) => { if (WAR_HEAD[e.id]) return WAR_HEAD[e.id][e.win ? 0 : 1]; const p = Cap(warPlaces(e.id)[0] || CAMPAIGN.BATTLES[e.id].place), take = WAR.PLACES14[WAR.AT[e.id][0]].take.includes(e.id); return e.win ? (take ? `${p}: ours again` : `${p}: attack beaten off`) : take ? `${p}: still theirs` : `${p}: lost`; };
/* what you chose in the battle, one line */
function warMemo(e) {
  const m = e.memo; if (!m) return '';
  if (e.id === 'x18' && m.peopleOut !== undefined) return m.peopleOut ? `${m.peopleOut} of 400 people left Hof by train.${m.katrin ? ' Katrin Wendt is with them.' : ' Katrin Wendt stayed with her patients.'}` : 'No train left Hof.';
  if (e.id === 'a' && m.refugeesOut !== undefined) return m.refugeesOut ? `${m.refugeesOut} more refugees got across the bridge.` : 'The last buses did not get across.';
  if (e.id === 'h' && m.woundedOut) return `${m.woundedOut} wounded came back over the river.`;
  return '';
}
const WAR_END = {
  border: ['The old border holds', 'They go home, and the map looks as it did before. It cost enough.'],
  refused: ['The regiment that refused', 'On the last morning both sides are ordered to attack. The engines stay off. First Wendt’s old regiment, then all the others. The talks have little left to decide.'],
  line: ['A line across Europe', 'Both armies stay where they stood this morning. Families wave to each other across a river.'],
  theirs: ['Peace on their terms', 'You kept part of the army and lost most of the map.'],
};
/* red arrows on the map of Europe, in percent: where they come from */
const WAR_ARROW = { hof: [[56, 80], [50, 82], [44.5, 85.4]], baltic: [[60, 62], [53, 65], [46, 66.3]], norway: [[72, 5], [66, 7], [60, 9.6]] };

function warScreen(view = '', arg = null) {
  let W = warLoad(); if (!W) { W = WAR.fresh('normal'); warSave(W); } warMode(true);
  const old = document.getElementById('gCamp'); mapDrop(); if (old) old.remove(); const root = mnRoot(); if (root) { root.remove(); MN.v = ''; }
  const { FRONTS, PLACES14, PTS } = WAR, B = CAMPAIGN.BATTLES, sv = W.stage === 'fight' ? savedBattle('camp') : null, day = WAR.dayOf(W.r), title = (id) => WAR.mission(id).title, off = (id) => W.today.find((o) => o.id === id);
  if (!view) view = { news: 'news', night: 'night', ask: 'ask', talks: 'talks' }[W.stage] || 'map'; if (view === 'front' && !off(arg)) view = 'map';
  const sheet = (tab, h1, l, r, body, foot, map = '') => `<section class="scr brief war sheet1"><div class="map">${map}</div><div class="doc"><div class="tabs"><button class="on">${tab}</button></div><article class="paper"><h1>${h1}</h1>${l || r ? `<div class="hd"><span>${l}</span><span>${r}</span></div>` : ''}${body}</article><div class="foot">${foot}</div></div></section>`;
  const btn = (d, t, red = true) => `<button class="tape ${red ? 'red' : ''}" ${d}>${t}${red ? '<span>▸</span>' : ''}</button>`, tens = (n) => `${n} in 10`;
  const pro = W.r === 0 && store.get('af-tut') !== '1' && !sv, when = W.r === 0 ? 'Saturday morning' : W.r === 1 ? 'Saturday evening' : WAR.weekday(W.r), togo = WAR.left(W), count = `Peace talks in ${plural(togo, 'day')}`;
  const pic = (id) => `./assets/campaign/${B[id].bg}.jpg`;
  const V = {
    map() {
      const n = W.today.length, must = W.today.filter((o) => o.must).length, back = '<button class="tape back" data-x="menu">◂ Menu</button>';
      if (pro) return sheet('Day 1', missionOfId(TUTORIAL).title, 'Saturday, 06:00', 'Tutorial, 5 minutes', '<p>A border patrol at Mödlareuth, an hour before the war starts. It shows you each order as you need it, in four turns.</p>', btn('data-w="nopro"', 'Skip', false) + btn('data-w="tut"', 'Tutorial'), back);
      if (sv) return sheet(`Day ${day}`, title(W.pick.id), when, count, `<p>Your battle is not over yet.</p>`, btn('data-x="resume"', `Resume<small>Turn ${sv.turn}/${sv.maxTurn}</small>`), back);
      const row = (o) => `<button class="bat" data-w="front" data-id="${o.id}"><i class="${o.must ? 'r' : 'b'}"></i><span><b>${FRONTS[o.ch].name}: ${title(o.id)}</b><small>${o.must ? (n > 1 && must + n > 2 ? `Without you, we win ${tens(WAR.odds(W, o, false))}` : B[o.id].place[0].toUpperCase() + B[o.id].place.slice(1)) : 'You attack, or leave it for now'}</small></span><em>▸</em></button>`;
      return sheet(`Day ${day}`, n === 1 ? (W.r ? 'They come around you' : 'War breaks out') : `${n} battles today`, when, count, (W.r === 0 ? '<p>Hold Germany, Denmark and Norway for 14 days. Then peace talks open, and you keep what you hold.</p><p><b>It starts at Hof.</b> Choose how hard, then go.</p>' : n === 1 ? '<p><b>Tap the battle.</b></p>' : `<p><b>You fight one. Which?</b> ${must > 1 ? 'Your officers fight the others.' : must === 1 ? 'Where they attack and you are not there, an officer fights.' : 'The other can wait.'}</p>`)
        + (W.r ? `<div>${W.today.map(row).join('')}</div>` : '') + (W.r ? '' : `<div class="seg" role="group" aria-label="Difficulty">${['easy', 'normal', 'hard'].map((d) => `<button data-diff="${d}" class="${d === W.diff ? 'on' : ''}" aria-pressed="${d === W.diff}">${Cap(d)}</button>`).join('')}</div>`)
        + (W.r > 1 ? `<h3>What you hold</h3>${table()}<button class="lnk" data-w="rest">Fight nowhere today</button><br>` : '') + (W.r ? '<button class="lnk" data-w="over">Start a new war</button>' : '') + (campOld() ? '<br><button class="lnk" data-w="old">Your old campaigns</button>' : ''),
        W.r ? btn('data-v="yard"', `Repair yard<small>${plural(W.pts, 'point')}</small>`, false) + btn('data-v="list"', 'Platoons', false) : btn(`data-w="front" data-id="${W.today[0].id}"`, 'Go to Hof'), back);
    },
    front() {
      const o = off(arg), C = W.c[o.ch], at = C.at; C.at = o.id; C.press = W.foe[o.ch]; const carry = campCarry(C); C.at = at; const up = C.p.filter((p) => p.n), all = C.p.filter((p) => !p.away), sea = WAR.mission(o.id).type === 'naval';
      const alone = o.must && W.today.length > 1;
      return sheet(FRONTS[o.ch].name, title(o.id), WAR.whenOf(W, o.id), `${KIND_OF[WAR.mission(o.id).type]}, ${plural(WAR.mission(o.id).turns || 12, 'turn')}`, `<p>${B[o.id].b}</p>${carry.length ? `<div class="note">${carry.map((t) => `<p>${t}</p>`).join('')}</div>` : ''}<table>
        ${sea ? '<tr><td>Your force</td><td>6 missile boats</td></tr>' : `<tr><td>Your platoons here</td><td>${up.length} of ${all.length}</td></tr><tr><td>Vehicles running</td><td>${Math.round(CAMPAIGN.fit(C) * 100)}%</td></tr>`}<tr><td>The Soviets here</td><td>${WAR.strengthWord(W.foe[o.ch])}</td></tr>${warPlaces(o.id).length ? `<tr><td>At stake</td><td>${Cap(warPlaces(o.id).join(', ').replace(/the (?=beach|harbor)/g, ''))}</td></tr>` : ''}</table>
        <p>${!o.must ? 'This can wait. Nobody attacks here without you.' : alone ? `If you fight elsewhere, ${FRONTS[o.ch].who} fights here. He wins ${tens(WAR.odds(W, o, false))}.` : 'This is the only battle now.'}</p>`,
        (sea ? '' : btn(`data-v="yard" data-front="${o.ch}"`, 'Repairs', false)) + btn(`data-w="pick" data-id="${o.id}"`, 'Fight here'), '<button class="tape back" data-w="map">◂ War map</button>');
    },
    help() {                                 // before you leave: one officer can have your help
      const l = WAR.others(W), can = W.pts + (W.help ? PTS.help : 0) >= PTS.help;
      return sheet('Before you go', l.length > 1 ? 'Your officers fight too' : `${FRONTS[l[0].ch].who} fights too`, FRONTS[W.pick.ch].name + ' is yours', plural(W.pts, 'repair point'), `<p>${l.length > 1 ? 'You can help one of them.' : 'You can help.'} It costs ${PTS.help} repair points and pays for guns and planes.</p><div>${l.map((o) => `<div class="hlp"><span><b>${FRONTS[o.ch].name}: ${title(o.id)}</b><small>${FRONTS[o.ch].who} wins <b>${tens(WAR.odds(W, o))}</b>${W.help === o.id ? ', with your help' : `. With help ${tens(WAR.odds(W, o, true))}`}</small></span><button class="box ${W.help === o.id ? 'on' : ''}" data-w="help" data-id="${o.id}" ${can ? '' : 'disabled'}>${W.help === o.id ? 'Take back' : 'Help'}<small>${PTS.help} points</small></button></div>`).join('')}</div>${can ? '' : '<p>You don’t have enough points today.</p>'}`,
        btn('data-w="go"', `Go to ${FRONTS[W.pick.ch].name}`), '<button class="tape back" data-w="map">◂ War map</button>');
    },
    news() {
      const y = W.log.filter((e) => e.r === W.r - 1), mine = y.find((e) => e.you), top = mine || y[0], rest = y.filter((e) => e !== top); if (!top) { V.skip = 1; return V.map(); }
      const l = [...(top.say || []), warMemo(top)].filter(Boolean);
      return `<section class="scr brief war"><div class="map tv"><i style="background-image:url(${pic(top.id)})"></i><div class="cap"><b>${warHead(top)}</b><span>${Cap(B[top.id].place.replace(/^the /, ''))}, ${FRONTS[top.ch].name === 'Hof' ? 'West Germany' : FRONTS[top.ch].name}</span></div><u>ANR</u></div><div class="doc"><div class="tabs"><button class="on">Morning news</button></div><article class="paper"><h1>Day ${day}</h1><div class="hd"><span>${when}</span><span>${count}</span></div>
        <p>${mine ? `<b>${top.draw ? 'Your battle ended in a draw.' : top.win ? 'You won.' : 'You lost.'}</b> ` : ''}${l.join(' ')}</p>${rest.map((e) => `<p><b>${warHead(e)}.</b> ${FRONTS[e.ch].who} ${e.win ? 'won' : 'lost'} without you.${(e.say || []).length ? ' ' + e.say.join(' ') : ''}</p>`).join('')}${W.tale.length ? `<div class="note">${W.tale.map((t) => `<p>${t}</p>`).join('')}</div>` : ''}
        <h3>What you hold</h3>${table()}</article><div class="foot">${btn('data-w="wake"', 'War map')}</div></div></section>`;
    },
    night() {
      const e = W.log.filter((x) => x.you && x.r === W.r)[0], q = W.ask;
      return sheet(W.r ? 'Tonight' : 'Midday', W.night.length ? 'Reports from the others' : W.r === 0 && e ? (e.draw ? 'Nobody holds Rudolphstein for sure' : e.win ? 'Rudolphstein holds' : 'Rudolphstein is lost') : 'No other battle today', `Day ${day}, ${when}`, plural(W.pts, 'repair point'), (e && e.say.length ? `<p>${e.say.join(' ')}</p>` : '') + (W.night.length ? W.night.map((n) => `<div class="rep2"><b class="${n.win ? 'won' : 'lost'}">${n.win ? 'Won' : 'Lost'}</b><span><b>${FRONTS[n.ch].name}: ${title(n.id)}</b><small>${FRONTS[n.ch].who} had a chance of ${tens(n.n)}${n.helped ? ' with your help' : ''}. ${n.id === 'ba' ? `${plural(W.c.baltic.sea.sunk.length, 'landing ship')} sunk.` : n.lost ? `${plural(n.lost, 'vehicle')} lost.` : 'No vehicles lost.'} ${n.say.join(' ')}</small></span></div>`).join('') : '') + `<h3>What you hold</h3>${table()}`,
        (W.r ? btn('data-v="yard"', 'Repair yard', false) : '') + (q ? btn('data-w="toask"', 'Somebody wants to talk') : btn('data-w="dawn"', W.r === 0 ? 'This evening' : W.r === WAR.LAST - 1 ? 'Peace talks' : `Day ${day + 1}`)));
    },
    ask() {
      const q = WAR.ASK[W.ask];
      return `<section class="scr brief war talk"><div class="map tv still"><i style="background-image:url(./neon/portraits/${q.who}.webp)"></i></div><div class="doc"><div class="tabs"><button class="on">Tonight</button></div><article class="paper"><h1>${q.name}</h1><div class="hd"><span>${q.job}</span><span>${plural(W.pts, 'repair point')}</span></div><p class="ask">“${q.text}”</p>${q.note ? '' : '<p>Your answer:</p>'}<div>${q.opts.map((a, i) => `<button class="bat opt" data-w="answer" data-i="${i}" ${a.no && a.no(W) ? 'disabled' : ''}><span><b>${a.t}</b><small>${a.s}</small></span><em>▸</em></button>`).join('')}</div></article></div></section>`;
    },
    told: () => sheet('Tonight', arg.t, `Day ${day}, ${when}`, plural(W.pts, 'repair point'), `<p>${arg.line}</p>`, btn('data-v="yard"', 'Repair yard', false) + btn('data-w="dawn"', W.r === WAR.LAST - 1 ? 'Peace talks' : `Day ${day + 1}`)),
    talks() {
      const [h, t] = WAR_END[WAR.ending(W)], [n, all] = WAR.heldOf(W), mine = W.log.filter((e) => e.you), l = (k) => Object.values(W.c).reduce((s, C) => s + C.p.reduce((a, p) => a + (p[k] || 0), 0), 0);
      return sheet('Day 14', h, 'The peace talks', `${n} of ${all} places`, `<p>${t}</p>${table(true)}<table><tr><td>Battles you won</td><td>${mine.filter((e) => e.win && !e.draw).length} of ${mine.length}</td></tr><tr><td>Vehicles you lost</td><td>${l('lost')}</td></tr></table>`, btn('data-w="over"', 'New war', false) + btn('data-x="menu"', 'Menu'));
    },
    over: () => sheet('New war', 'Start a new war?', '', '', '<p>You lose this war with all its platoons and medals.</p>', btn('data-w="new"', 'Start over', false) + btn('data-w="map"', 'Keep playing')),
    rest: () => sheet(`Day ${day}`, 'Fight nowhere today?', when, count, `<p>Your officers fight every battle where they attack.</p>${W.today.filter((o) => o.must).map((o) => `<p><b>${FRONTS[o.ch].name}:</b> ${FRONTS[o.ch].who} wins ${tens(WAR.odds(W, o, false))}.</p>`).join('')}`, btn('data-w="rested"', 'Rest', false) + btn('data-w="map"', 'Back')),
  };
  function table(names) {                    // what you hold, front by front
    return `<table class="wrap hold">${Object.entries(FRONTS).map(([ch, f]) => { const [a, b] = WAR.heldOf(W, ch), lost = Object.values(PLACES14).filter((p) => p.ch === ch); const gone = Object.entries(PLACES14).filter(([k, p]) => p.ch === ch && !W.held[k]).map(([, p]) => p.name); return `<tr><td>${f.name}${gone.length && (names || gone.length < 4) ? `<small>Theirs: ${gone.map((g) => g.replace(/^the /, '')).join(', ')}</small>` : ''}</td><td>${a} of ${b}</td></tr>`; }).join('')}</table>`;
  }
  const el = mk('div', 'gCamp', V[view]()), $ = (s) => el.querySelector(s); if (V.skip) view = 'map';
  if (['map', 'help', 'night', 'told', 'over', 'rest', 'talks'].includes(view)) warDraw(W, $('.map'), view, pro);
  if (view === 'front') { const o = off(arg), C = { ...W.c[o.ch], at: o.id }, FM = FRONT_MAPS[o.ch], [was, now] = frontDraw(C, title), v = mapView($('.map'), `./assets/briefing/front_${FM[0]}.webp`, 420, 485, 4, FM[1]); v.wide = 330; v.draw(now, 1300, was, true); warm(MAP_OF[WAR.mission(o.id).id] || 'saale'); }
  /* a tap on a front of the map opens its battle */
  const m = $('.map'); let dn = null; if (view === 'map' && !sv && !pro) { m.addEventListener('pointerdown', (e) => { dn = [e.clientX, e.clientY]; }); m.addEventListener('pointerup', (e) => {
    if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 9 || !mapNow || e.target.closest('button')) return; const r = m.getBoundingClientRect(), x = (e.clientX - r.left - mapNow.x) / 2 / mapNow.k / 4.2, y = (e.clientY - r.top - mapNow.y) / 2 / mapNow.k / 4.85;
    const hit = W.today.map((o) => [Math.hypot((FRONTS[o.ch].x - x) * 4.2, (FRONTS[o.ch].y - y) * 4.85), o]).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < 48) warScreen('front', hit[1].id); }); }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, go = (v, a) => { warSave(W); warScreen(v, a); };
    if (d.v) { if (d.front) campSet(d.front); if (W.pick && W.stage === 'fight' && !sv) unpick(); warSave(W); campScreen(d.v); }
    else if (d.diff) { W.diff = d.diff; for (const C of Object.values(W.c)) C.diff = d.diff; go('map'); }
    else if (d.x === 'menu') { mapDrop(); el.remove(); menu(); }
    else if (d.x === 'resume') toGame(`m=${sv.m}&resume=camp`);
    else if (d.w === 'nopro') { store.set('af-tut', '1'); go('map'); }
    else if (d.w === 'tut') toGame(`m=${TUTORIAL}&from=camp`);
    else if (d.w === 'map') { if (W.pick && !sv) unpick(); go(W.stage === 'talks' ? 'talks' : W.stage === 'map' ? 'map' : ''); }
    else if (d.w === 'front') go('front', d.id);
    else if (d.w === 'pick') { WAR.choose(W, d.id); campSet(off(d.id).ch); if (WAR.others(W).length) go('help'); else { warSave(W); campScreen('brief'); } }
    else if (d.w === 'help') { WAR.sendHelp(W, W.help === d.id ? null : d.id); go('help'); }
    else if (d.w === 'go') { warSave(W); campScreen('brief'); }
    else if (d.w === 'wake') { W.stage = 'map'; W.tale = []; go('map'); }
    else if (d.w === 'toask') { W.stage = 'ask'; go('ask'); }
    else if (d.w === 'answer') { const t = WAR.ASK[W.ask].opts[+d.i].t, line = WAR.answer(W, +d.i); W.stage = 'night'; go('told', { t, line }); }
    else if (d.w === 'dawn') { WAR.dawn(W); go(''); }
    else if (d.w === 'rest' || d.w === 'over') go(d.w);
    else if (d.w === 'rested') { WAR.rest(W); go('night'); }
    else if (d.w === 'new') { dropSave('camp'); W = WAR.fresh(W.diff); go('map'); }
    else if (d.w === 'old') { warMode(false); campScreen('map'); }
  });
  function unpick() { WAR.sendHelp(W, null); W.c[W.pick.ch].at = null; W.pick = null; W.stage = 'map'; }
}
/* Europe with the grease pencil: a ring where a battle is, red arrows where they attack, and how many places you hold on each front */
function warDraw(W, box, view, pro) {
  const X = (x) => (x - 50) * 4.2, Z = (y) => (y - 50) * 4.85, now = [], F = WAR.FRONTS, live = view === 'map' && !pro;
  for (const [ch, f] of Object.entries(F)) {
    const o = W.today.filter((t) => t.ch === ch), on = live && o.length && W.stage !== 'talks', [a, b] = WAR.heldOf(W, ch), x = X(f.x), z = Z(f.y);
    if (on && o.some((t) => t.must)) now.push(gp.ar('r', 24, WAR_ARROW[ch].map(([p, q]) => [X(p), Z(q)]), { b: 9, head: 15, from: 0.05 }));
    if (on) now.push(gp.ov(o.some((t) => t.must) ? 'r' : 'b', x, z, 13, 12, { w: 3.6 })); else now.push(gp.ov('b', x, z, 5, 5, { w: 2.6 }));
    now.push(gp.tx(a === b ? 'b' : a ? 'k' : 'r', x - 17, z + (ch === 'norway' ? 34 : 6), `${f.name}\n${a} of ${b}`, { s: 19, a: 'right' }));
  }
  const v = mapView(box, './assets/briefing/front_war.webp', 420, 485, 4, 'Map of Europe from Norway to the Alps'); v.wide = 300; if (!wideScreen()) v.top = 14; v.draw(now, 1200, [], true);
}
