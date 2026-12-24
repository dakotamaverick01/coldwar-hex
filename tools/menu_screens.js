/* ============================================================
   MENU SCREENS (the owner approved the mock-up on 22 Dec: "Build it as shown").
   Title, missions, briefing, choose units, settings, how to play; pause, victory and defeat in the battle.
   The same file goes into two pages: index.html (HOME = true, tools/build_home.py), which has no 3D and opens at once,
   and mission-bridge.html, which only shows pause, how to play and the end screens over the battle.
   Look: tools/menu.css. Places, pictures and facts: data/places.json. The campaign map and platoon screens: campaign_screens.js.
   ============================================================ */
const menuCss = document.createElement('style'); menuCss.textContent = MENU_CSS; document.head.appendChild(menuCss);
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, drop(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const extra = () => (params.has('fps') ? '&fps=' + (params.get('fps') || 1) : '');      // ?fps=1 stays on from page to page
const toGame = (q) => { location.href = './mission-bridge.html?' + q + extra(); };
const toHome = (q = '') => { const s = (q + extra()).replace(/^&/, ''); location.href = './index.html' + (s ? '?' + s : ''); };
const missionOfId = (id) => MISSIONS.find((m) => m.id === id) || MISSIONS[0], placeOf = (id) => PLACES.find((p) => p.ids.includes(id)) || PLACES[0];
const turnsOf = (M) => `${M.turns || 12} turns`;
const GRADE = ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'];
const best = () => { try { return JSON.parse(store.get('af-best')) || {}; } catch (e) { return {}; } };      // mission id -> best grade so far, 0 to 3
const noteBest = (id, g) => { const b = best(); if (!(b[id] >= g)) { b[id] = g; store.set('af-best', JSON.stringify(b)); } };

/* ---- choose units: what may be bought ---- */
const SHOP = [['Tanks', ['M1', 'M60', 'LEO']], ['Scouts and missiles', ['M3', 'ITV']], ['Infantry', ['INF', 'M2', 'DRAG']], ['Support', ['M106', 'M163', 'M35']], ['Air', ['AH1', 'A10']]];
const SHOP_DK = [['Tanks', ['CENT']], ['Scouts and missiles', ['M41', 'TOW']], ['Infantry', ['INF']], ['Support', ['M106', 'M35']], ['Navy', ['BOAT']]], SHOP_NO = [['Tanks', ['NLEO', 'M60M']], ['Scouts and missiles', ['NM116', 'TOW']], ['Infantry', ['INF', 'MAR']], ['Support', ['M106', 'BV']], ['Air', ['AH1', 'F16']]], shopOf = (M) => (M.nation === 'DK' ? SHOP_DK : M.nation === 'NO' ? SHOP_NO : SHOP);
const NEW_UNITS = new Set(['CENT', 'M41', 'TOW', 'BOAT', 'NLEO', 'M60M', 'NM116', 'MAR', 'BV', 'F16']), MAX_STRIKES = 2, shopR = makeRules(HX, new Map());
const capOf = (M) => Math.max(M.size === 'Small' ? 14 : 22, M.us.filter(([t]) => !shopR.STRIKES[t]).length + 1);
const suggested = (M) => M.us.map((x) => x[0]).filter((t) => t !== 'M577');
const tally = (list) => list.reduce((o, t) => ((o[t] = (o[t] || 0) + 1), o), {});
const legalForce = (M, list) => Array.isArray(list) && list.length > 0 && list.every((t) => shopOf(M).some((g) => g[1].includes(t))) && list.reduce((s, t) => s + priceOf(shopR, t), 0) <= budgetOf(shopR, M) && list.filter((t) => !shopR.STRIKES[t]).length <= capOf(M) && list.filter((t) => shopR.STRIKES[t]).length <= MAX_STRIKES && list.some((t) => !shopR.STRIKES[t]);
function savedForce(M) { try { const f = JSON.parse(store.get('af-force2-' + M.id)); return legalForce(M, f) ? f : null; } catch (e) { return null; } }
const unitTy = (id) => shopR.STRIKES[id] || shopR.TYPES[id];

/* ---- state and helpers ---- */
const MN = { v: '', place: 0, m: +(store.get('af-m') || 1), diff: store.get('af-d') || 'normal', c: null, open: '', back: 'title', note: '', end: null, then: null };
const OPTS = {
  snd: ['Sound', 'af-snd', () => (HOME ? store.get('af-snd') !== '0' : SND.on), () => (HOME ? store.set('af-snd', store.get('af-snd') === '0' ? '1' : '0') : gameOpt.snd())],
  mus: ['Music', 'af-music', () => MUSIC.on, () => MUSIC.toggle()],
  cine: ['Battle camera', 'af-cine', () => (HOME ? store.get('af-cine') !== '0' : cinema), () => (HOME ? store.set('af-cine', store.get('af-cine') === '0' ? '1' : '0') : gameOpt.cine())],
  fast: ['Fast Soviet turns', 'af-fastall', () => (HOME ? store.get('af-fastall') === '1' : fastAll), () => (HOME ? store.set('af-fastall', store.get('af-fastall') === '1' ? '0' : '1') : gameOpt.fast())],
};
const mnArrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const mnBg = (n, k = '') => `<div class="bg ${k}" style="background-image:url(./assets/menu/${n}.webp)"></div>`;
const mnHead = (t, to) => `<header class="hd"><button data-go="${to}" aria-label="Back">${mnArrow}</button><h2>${t}</h2></header>`;
const mnSwitch = (k) => `<button class="row ${OPTS[k][2]() ? 'on' : ''}" role="switch" aria-checked="${OPTS[k][2]()}" data-opt="${k}">${OPTS[k][0]}<i class="sw"></i></button>`;
const mnSeg = () => `<div class="seg" role="group" aria-label="Difficulty">${['easy', 'normal', 'hard'].map((d) => `<button data-diff="${d}" class="${d === MN.diff ? 'on' : ''}" aria-pressed="${d === MN.diff}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>`;
const mnRoot = () => document.getElementById('gMenu');

const MENU = {
  title() {
    const C = campLoad(), sv = { camp: savedBattle('camp'), single: savedBattle('single') }, last = +store.get('af-battle-m');
    const kind = sv.camp && sv.single ? (sv.single.m === last && sv.camp.m !== last ? 'single' : 'camp') : sv.camp ? 'camp' : sv.single ? 'single' : '', s = sv[kind];
    const campTxt = !C ? 'New' : C.at ? `${CAMPAIGN.chapter(C).name}<br>Battle ${CAMPAIGN.BATTLES[C.at].n} of ${CAMPAIGN.chapter(C).last}` : `${CAMPAIGN.chapter(C).name}<br>Finished`;
    return `<div class="s">${mnBg('title', 'push')}<div class="logo"><p>Hof Gap, 1985</p><h1>Autumn<br>Forge</h1></div><div class="low wide">
      ${MN.note ? `<p>${MN.note}</p>` : ''}${s ? `<button class="go" data-resume="${kind}">Resume battle<small>${missionOfId(s.m).title}<br>Turn ${s.turn} of ${s.maxTurn}</small></button>` : ''}
      <button class="${s ? 'alt' : 'go'}" data-camp="1">Campaign<small>${campTxt}</small></button><button class="alt" data-go="missions">Single missions<small>${MISSIONS.length} missions</small></button>
      <div class="tri"><button data-go="how">How to play</button><button data-go="settings">Settings</button><button data-go="credits">Credits</button></div></div></div>`;
  },
  missions() {
    const b = best();
    return `<div class="s"><div class="car">${PLACES.map((p) => `<section aria-label="${p.name}">${mnBg(p.pic)}<div class="low wide" style="padding-bottom:calc(var(--sb) + 48px)"><div class="place"><h1>${p.name}</h1><p>${p.line}</p></div><div class="ms">${p.ids.map(missionOfId).map((M) => `<button class="m" data-m="${M.id}"><b>${M.title}</b><small>${M.short}, ${turnsOf(M)}</small><span class="${b[M.id] >= 1 ? 'w' : 'l'}">${b[M.id] === undefined ? '' : b[M.id] === 0.5 ? 'Draw' : GRADE[b[M.id]]}</span></button>`).join('')}</div></div></section>`).join('')}</div>
      <div class="over">${mnHead('Single missions', 'title')}</div><div class="dots" style="position:absolute;inset:auto 0 calc(var(--sb) + 2px);z-index:2">${PLACES.map((p, i) => `<button data-dot="${i}" class="${i === MN.place ? 'on' : ''}" aria-label="${p.name}"><i></i></button>`).join('')}</div></div>`;
  },
  brief() {
    const M = missionOfId(MN.m), P = placeOf(M.id), sv = savedBattle('single'), mine = sv && sv.m === M.id, sea = M.type === 'naval';
    return `<div class="s">${mnBg(P.pic)}${mnHead('', 'missions')}<div class="low wide" style="overflow-y:auto"><div class="place"><h1 style="font-size:40px">${M.title}</h1><p>${M.short}, ${turnsOf(M)}. ${P.name}</p></div><p>${M.brief}</p><p style="color:var(--dim)"><b style="color:var(--paper)">Intel:</b> ${M.intel}</p>${mnSeg()}
      ${sv ? `<p class="note">${mine ? 'Starting again' : 'Starting'} replaces your saved battle${mine ? '' : `, ${missionOfId(sv.m).title}`}.</p>` : ''}${mine ? `<button class="go" data-resume="single">Resume battle<small>Turn ${sv.turn} of ${sv.maxTurn}</small></button>` : ''}<button class="${mine ? 'alt' : 'go'} c" ${sea ? 'data-sail="1">Start' : 'data-go="force">Choose units'}</button></div></div>`;
  },
  force() {
    const M = missionOfId(MN.m), BUD = budgetOf(shopR, M), foe = new Set(M.su.map((x) => x[0])); if (!MN.c) MN.c = tally(savedForce(M) || suggested(M));
    const c = MN.c, list = forceList(), left = BUD - list.reduce((s, t) => s + priceOf(shopR, t), 0), n = list.filter((t) => !shopR.STRIKES[t]).length;
    const row = (id) => { const y = unitTy(id), k = c[id] || 0, full = shopR.STRIKES[id] ? k >= MAX_STRIKES : n >= capOf(M);
      return `<div class="u ${k ? '' : 'z'}"><img src="./assets/units/${id}.webp" alt=""><button class="nm" data-open="${id}" aria-expanded="${MN.open === id}"><b>${y.label}${NEW_UNITS.has(id) ? '<em>New</em>' : ''}</b><small>${y.cost} pts. ${y.tip}</small></button><div><button data-u="${id}" data-d="-1" aria-label="Remove one ${y.label}" ${k ? '' : 'disabled'}>−</button><b>${k}</b><button data-u="${id}" data-d="1" aria-label="Add one ${y.label}" ${priceOf(shopR, id) > left || full ? 'disabled' : ''}>+</button></div>
        ${MN.open === id ? `<section class="more"><p>${shopR.STRIKES[id] ? shopR.STRIKES[id].ship ? 'Call it in once, on any ship in sight.' : 'Call it in once, on any enemy in sight.' : `${y.n} ${y.air ? 'helicopters' : y.foot ? (id === 'MAR' ? 'squads' : id === 'TOW' ? 'missile teams' : 'two-man teams') : 'vehicles'}`}</p><p><b>Strong:</b> ${y.good}</p><p><b>Weak:</b> ${y.weak}</p></section>` : ''}</div>`; };
    const warn = !c.INF && !c.M2 && !c.MAR && M.objectives.length ? 'No infantry: you cannot capture objectives.' : foe.has('MI24') && !c.M163 && !M.nation ? (c.INF || c.M2 ? 'No Vulcan: only infantry can hit their helicopters.' : 'No Vulcan or infantry: nothing can hit their helicopters.') : !c.M35 && !c.BV ? 'No supply trucks: less ammo.' : !c.M3 && !c.M41 && !c.NM116 ? 'No scouts: you will spot them late.' : '';
    return `<div class="s">${mnHead('Choose units', 'brief')}<div class="list wide">${shopOf(M).map(([t, us]) => `<h2>${t}</h2>${us.map(row).join('')}`).join('')}</div>
      <div class="foot"><div class="wide" style="display:grid;gap:8px"><div class="pts"><span class="d">${left} point${left === 1 ? '' : 's'} left</span><span>${n} of ${capOf(M)} units</span></div><p class="warn" role="status">${warn}</p><div class="two"><button class="alt c" data-sug="1">Suggested</button><button class="go c" data-place="1" ${n ? '' : 'disabled'}>Place units</button></div></div></div></div>`;
  },
  settings: () => `<div class="s">${mnBg('auto', 'flat')}${mnHead('Settings', 'title')}<div class="list wide">${Object.keys(OPTS).map(mnSwitch).join('')}${campAny() ? '<h2 style="margin-top:30px">Saved games</h2><button class="row" data-go="erase">Erase campaign<span>›</span></button>' : ''}</div></div>`,
  erase: () => `<div class="s">${mnBg('auto', 'flat')}<div class="sheet wide"><h1>Erase the campaign?</h1><p>You lose all platoons, experience and medals of both chapters.</p><button class="go c" data-go="settings">Keep it</button><button class="alt c" data-erase="1">Erase</button></div></div>`,
  how: () => `<div class="s">${mnBg('saale', 'flat')}${MN.then ? '<header class="hd" style="padding-left:18px"><h2>How to play</h2></header>' : mnHead('How to play', MN.back)}<div class="list tx wide">${!HOME && naval() ? navHow() : `<p>Tap a unit, then a hex or an enemy. Tap again to confirm.</p><h2>Hex colors</h2>${[['#f7f7ed', 'Move (dark blue on snow)'], ['#ff7a2a', 'Move, then fire this turn'], ['#ffdb4d', 'Move, then fire missiles next turn'], ['#e8452f', 'Attack']].map((k) => `<div class="key"><i style="background:${k[0]}"></i>${k[1]}</div>`).join('')}<h2>In battle</h2><p><b>Side and rear hits</b> do the most damage.</p><p><b>Hold fire</b> and a unit shoots at enemies that drive into view.</p><p><b>Only infantry</b> captures objectives.</p><p><b>Yellow side objectives</b> bring extra help. Any ground unit counts.</p><p><b>Press and hold</b> a unit to see its view.</p>`}</div>${MN.then ? '<div class="foot"><button class="go c wide" data-then="1">Start</button></div>' : ''}</div>`,
  credits: () => `<div class="s">${mnBg('korn', 'flat')}${mnHead('Credits', 'title')}<div class="list tx wide"><p>Map data: © OpenStreetMap contributors (ODbL), Overture Maps Foundation.</p><p>Woods: © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0).</p><p>Heights: AWS Terrain Tiles, Copernicus EU-DEM, USGS SRTM. Norway: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.</p><p>Music by Kevin MacLeod (incompetech.com): “Americana”, “At Launch”, “Crossing the Divide”, “Fanfare for Space”, “Long Road Ahead”, “Song of the Volga Boatmen”, “Taps v2”, “The Parting”. Music by Scott Buckley (www.scottbuckley.com.au): “Uprising”. All licensed under Creative Commons Attribution 4.0 (creativecommons.org/licenses/by/4.0), volume adjusted.</p><p>The places and units are real. The battles are invented.</p></div></div>`,

  /* ---- in the battle ---- */
  pause() {
    const s = R.score(), rows = G.mission.type === 'naval' ? [['Landing ships sunk', `${s.sunk}, need ${NAVAL.win}`, s.sunk >= NAVAL.win], ['Your boats', `${6 - s.lost} of 6`, 1]] : G.mission.type === 'destroy' ? [['Destroyed', `${s.kills} of ${G.units.filter((u) => u.side === 'SU').length}`, 1], ['Escaped', G.escaped, !G.escaped]]
      : G.mission.type === 'breakout' ? [['Out', `${s.out} of ${outUnits().length}, need ${outNeed()}`, 1]] : G.objectives.map((o) => [o.name, o.owner === 'US' ? 'Yours' : 'Soviet', o.owner === 'US']);
    return `<div class="s"><div class="shade"></div><div class="sheet wide" role="dialog" aria-label="Pause"><h1>Turn ${G.turn} of ${G.maxTurn}</h1><div class="ob">${rows.map((r) => `<p>${r[0]}<b class="${r[2] ? '' : 'r'}">${r[1]}</b></p>`).join('')}</div>${mnSwitch('snd')}${mnSwitch('mus')}${mnSwitch('cine')}<button class="row" data-go="how">How to play<span>›</span></button><button class="go c" data-close="1">Resume</button><div class="two" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><button class="alt c" data-go="again">Restart</button><button class="alt c" data-quit="1">Save and quit</button></div></div></div>`;
  },
  again: () => `<div class="s"><div class="shade"></div><div class="sheet wide" role="dialog" aria-label="Restart"><h1>Restart this battle?</h1><p>${G.turn > 1 ? `You lose the ${G.turn - 1 > 1 ? G.turn - 1 + ' turns' : 'turn'} you have played.` : G.mission.type === 'naval' ? 'The battle starts over.' : 'You place your units again.'}</p><button class="go c" data-go="pause">Keep playing</button><button class="alt c" data-again="1">Restart</button></div></div>`,
  end() {
    const E = MN.end;
    return `<div class="s end ${E.win ? 'win' : 'lose'}">${mnBg((E.sea ? 'bay' : typeof WINTER !== 'undefined' && WINTER ? 'snow' : '') + (E.win ? 'win' : 'lose'), 'push')}<div class="logo" style="text-align:left"><p>${E.sub}</p><h1>${E.draw ? 'Draw' : E.win ? 'Victory' : 'Defeat'}</h1></div><div class="low wide">${E.text ? `<p style="font-size:18px">${E.text}</p>` : ''}
      ${E.nums ? `<div class="n3">${E.nums.map(([n, t]) => `<div><b ${typeof n === 'number' ? `data-n="${n}"` : ''}>${n}</b><span>${t}</span></div>`).join('')}</div>` : ''}
      ${E.rows ? `<div><details name="end"><summary>Points: ${E.total}</summary>${E.rows.map((r) => `<p>${r[0]}<span>${r[1]}</span></p>`).join('')}</details>${E.plan.length ? `<details name="end" style="border-top:0"><summary>Soviet plan</summary><div style="max-height:26vh;overflow-y:auto">${E.plan.map(([n, x]) => `<p style="justify-content:start;gap:12px"><b style="flex:none">Turn ${n}</b>${x}</p>`).join('')}</div></details>` : ''}</div>` : ''}
      ${E.then ? '<button class="go c" data-then="1">Continue</button>' : `<div class="two" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><button class="alt c" data-home="">Main menu</button><button class="go c" data-home="brief=${E.win ? nextMission(G.mission.id) : G.mission.id}">${E.win ? 'Next mission' : 'Try again'}</button></div>`}</div></div>`;
  },
};
const forceList = () => shopOf(missionOfId(MN.m)).flatMap((g) => g[1]).flatMap((t) => Array(MN.c[t] || 0).fill(t));
const nextMission = (id) => { const a = PLACES.flatMap((p) => p.ids); return a[(a.indexOf(id) + 1) % a.length]; };
const OVERLAY = new Set(['pause', 'again']);

function mnShow(v, keep = false) {
  const old = mnRoot(), y = keep && old && old.querySelector('.list') ? old.querySelector('.list').scrollTop : 0; if (old) old.remove();
  if (v === 'how' && !keep) MN.back = MN.v === 'pause' ? 'pause' : 'title';
  MN.v = v; const el = mk('div', 'gMenu', MENU[v]()); el.classList.toggle('clear', OVERLAY.has(v)); el.addEventListener('click', mnClick);
  if (keep) { el.firstElementChild.style.animation = 'none'; const l = el.querySelector('.list'); if (l) l.scrollTop = y; }
  const car = el.querySelector('.car');
  if (car) { car.scrollLeft = MN.place * car.clientWidth; car.addEventListener('scroll', () => { const k = Math.round(car.scrollLeft / car.clientWidth); if (k !== MN.place && PLACES[k]) { MN.place = k; el.querySelectorAll('[data-dot]').forEach((d, i) => d.classList.toggle('on', i === k)); } }); }
  if (v === 'end' && !matchMedia('(prefers-reduced-motion:reduce)').matches) el.querySelectorAll('[data-n]').forEach((b) => { const N = +b.dataset.n, t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 900); b.textContent = Math.round(N * (1 - (1 - k) ** 3)); if (k < 1 && b.isConnected) requestAnimationFrame(f); }; f(); });
}
function mnClose() { const el = mnRoot(); if (el) el.remove(); MN.v = ''; if (!HOME) window.__lt.resume(); }
/* a step the phone's back swipe can undo (menu page only) */
function mnGo(v) { mnShow(v); if (HOME) { try { history.pushState({ v, m: MN.m, place: MN.place }, ''); } catch (e) {} if (v === 'brief') warm(placeOf(MN.m).map); } }
function mnClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.go) { if (d.go === 'missions' && MN.v === 'brief') MN.place = PLACES.indexOf(placeOf(MN.m)); mnGo(d.go); }
  else if (d.m) { MN.m = +d.m; MN.c = null; store.set('af-m', MN.m); mnGo('brief'); }
  else if (d.dot) { const car = mnRoot().querySelector('.car'); car.scrollTo({ left: d.dot * car.clientWidth, behavior: 'smooth' }); }
  else if (d.diff) { MN.diff = d.diff; store.set('af-d', d.diff); mnShow('brief', true); }
  else if (d.opt) { OPTS[d.opt][3](); const on = OPTS[d.opt][2](); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
  else if (d.open) { MN.open = MN.open === d.open ? '' : d.open; mnShow('force', true); }
  else if (d.u) { MN.c[d.u] = (MN.c[d.u] || 0) + +d.d; mnShow('force', true); }
  else if (d.sug) { MN.c = tally(suggested(missionOfId(MN.m))); mnShow('force', true); }
  else if (d.place) { store.set('af-force2-' + MN.m, JSON.stringify(forceList())); toGame(`m=${MN.m}&d=${MN.diff}&place=1`); }
  else if (d.sail) toGame(`m=${MN.m}&d=${MN.diff}`);
  else if (d.resume) { const s = savedBattle(d.resume); if (s) toGame(`m=${s.m}&resume=${d.resume}`); else mnShow('title'); }
  else if (d.camp) { mnRoot().remove(); MN.v = ''; campScreen(); try { history.pushState({ v: 'camp' }, ''); } catch (err) {} }
  else if (d.erase) { campErase(); mnGo('title'); }
  else if (d.close) mnClose();
  else if (d.quit) { saveBattle(); toHome(); }
  else if (d.again) { if (campRun) toGame(`m=${G.mission.id}&camp=fight`); else toGame(`m=${G.mission.id}&d=${G.diff}${G.mission.type === 'naval' ? '' : '&place=1'}`); }
  else if (d.home !== undefined) toHome(d.home);
  else if (d.then) { const f = MN.then; MN.then = null; mnClose(); if (f) f(); }
}

/* ---- what the rest of the game calls ---- */
function menu(note = '') { if (!HOME) { if (note) store.set('af-note', note); toHome(); return; } MN.note = note; mnShow('title'); try { history.replaceState({ v: 'title', m: MN.m, place: MN.place }, ''); } catch (e) {} }
function howTo(then) { store.set('af-howto2', '1'); window.__lt.pause(); MN.then = then || (() => {}); mnShow('how'); }
function pauseMenu() { if (S.phase !== 'player' || S.busy) return; window.__lt.pause(); mnShow('pause'); }
function endScreen(E) { window.__lt.pause(); MN.end = E; MN.then = E.then || null; mnShow('end'); }
/* vehicles gone on one side, late arrivals that never came not counted */
const vehiclesLost = (side) => G.units.filter((u) => u.side === side && !u.late).reduce((s, u) => s + (u.alive || u.escaped ? u.ty.n - u.hp : u.ty.n), 0);
