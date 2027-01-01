/* ============================================================
   MENU SCREENS (the owner, 24 Dec, on the mock-up of the command post: "Outstanding all around. Build it.").
   Everything is an object on the table of a 1985 command post: folders, typed orders, army maps marked with grease pencil, label tape for every button.
   Title, missions, briefing, choose units, settings; pause and the page after the battle.
   The same file goes into two pages: index.html (HOME = true, tools/build_home.py), which has no 3D and opens at once,
   and mission-bridge.html, which only shows pause, the field manual and the page after the battle.
   The field manual: tools/field_manual.js.
   Look: tools/menu.css. Briefings: tools/briefing/. Places and facts: data/places.json. The campaign: campaign_core.js (both pages), campaign_screens.js (menu page).
   ============================================================ */
const menuCss = document.createElement('style'); menuCss.textContent = MENU_CSS; document.head.appendChild(menuCss);
const storeMem = {}, store = {                // where the browser keeps nothing (some viewers), it is remembered until the page closes
  get(k) { try { return localStorage.getItem(k); } catch (e) { return k in storeMem ? storeMem[k] : null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { storeMem[k] = String(v); } }, drop(k) { delete storeMem[k]; try { localStorage.removeItem(k); } catch (e) {} } };
const extra = () => (params.has('fps') ? '&fps=' + (params.get('fps') || 1) : '');      // ?fps=1 stays on from page to page
const toGame = (q) => { location.href = './mission-bridge.html?' + q + extra(); };
const toHome = (q = '') => { const s = (q + extra()).replace(/^&/, ''); location.href = './index.html' + (s ? '?' + s : ''); };
const missionOfId = (id) => MISSIONS.find((m) => m.id === id) || MISSIONS[0], placeOf = (id) => PLACES.find((p) => p.ids.includes(id)) || PLACES[0];
/* the folders of Single battles: one for each battlefield, and one for all battles played as the Soviets */
const suId = (id) => (MISSIONS.find((m) => m.id === id) || {}).nation === 'SU', FOLDS = PLACES.map((p) => ({ ...p, ids: p.ids.filter((id) => !suId(id)) }));
FOLDS.splice(1, 0, { map: 'hof_n', name: 'Soviet side', line: 'You command the Soviets', ids: MISSIONS.filter((m) => m.nation === 'SU' && !m.draft).map((m) => m.id) });
const foldOf = (id) => Math.max(0, FOLDS.findIndex((p) => p.ids.includes(id)));
const turnsOf = (M) => `${M.turns || 12} turns`;
const GRADE = ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'];
const best = () => { try { return JSON.parse(store.get('af-best')) || {}; } catch (e) { return {}; } };      // mission id -> best grade so far, 0 to 3, 0.5 for a draw
const noteBest = (id, g) => { const b = best(); if (!(b[id] >= g)) { b[id] = g; store.set('af-best', JSON.stringify(b)); } };

/* ---- attachments: what the free third of the points may buy. The core force is fixed (CORES in tools/game_rules.js); nothing is picked for you (the owner, 24 Dec) ---- */
const SHOP = [['Tanks', ['M1', 'M60', 'LEO']], ['Infantry and engineers', ['INF', 'M2', 'ENG']], ['Missiles', ['ITV', 'DRAG']], ['155 mm howitzers', ['CLUS', 'COPP', 'RAAM']], ['Air', ['AH1', 'A10']], ['Support', ['M3', 'M106', 'M163', 'M35']]];
const SHOP_DK = [['Tanks', ['CENT']], ['Infantry and engineers', ['INF', 'ENG']], ['Missiles', ['TOW']], ['155 mm howitzers', ['CLUS']], ['Navy', ['BOAT']], ['Support', ['M41', 'M106', 'M35']]], SHOP_NO = [['Tanks', ['NLEO', 'M60M']], ['Infantry and engineers', ['INF', 'MAR', 'ENG']], ['Missiles', ['TOW']], ['155 mm howitzers', ['CLUS']], ['Air', ['AH1', 'F16']], ['Support', ['NM116', 'M106', 'BV']]], SHOP_AF = [['On foot', ['SF', 'MUJ']], ['Missiles', ['DRAG', 'TOW', 'STNG']], ['Support', ['DSHK', 'MORT', 'MULE']]], SHOP_SU = [['Tanks', ['T80', 'T64', 'T72']], ['Infantry', ['BMP2', 'BMP', 'BTR']], ['Missiles', ['ATGM']], ['Artillery', ['S2S1', 'BM21']], ['Air', ['MI24', 'SU25']], ['Support', ['BRDM', 'ZSU', 'URAL']]], SHOP_UK = [['Tanks', ['CHAL', 'CHIEF']], ['Infantry', ['UKINF']], ['Missiles', ['STRIK', 'MILAN']], ['155 mm howitzers', ['CLUS']], ['Air', ['LYNX', 'A10']], ['Support', ['SCIM', 'UKMOR', 'RAP', 'BED']]], shopOf = (M) => (M.nation === 'UK' ? SHOP_UK : M.nation === 'SU' ? SHOP_SU : M.nation === 'AF' ? SHOP_AF : M.nation === 'DK' ? SHOP_DK : M.nation === 'NO' ? SHOP_NO : SHOP);
const MAX_STRIKES = 3, shopR = makeRules(HX, new Map()), onMap = (l) => l.filter((t) => !shopR.STRIKES[t]).length;
const capOf = (M) => Math.max(M.size === 'Small' ? 14 : 22, onMap(M.us.map(([t]) => t)) + 1) - onMap(coreOf(M));      // room on the map for so many attachments
const tally = (list) => list.reduce((o, t) => ((o[t] = (o[t] || 0) + 1), o), {});
const legalPick = (M, list) => Array.isArray(list) && list.every((t) => shopOf(M).some((g) => g[1].includes(t))) && list.reduce((s, t) => s + priceOf(shopR, t), 0) <= freeOf(shopR, M) && onMap(list) <= capOf(M) && list.length - onMap(list) <= MAX_STRIKES;
function savedPick(M) { try { const f = JSON.parse(store.get('af-pick-' + M.id)); return legalPick(M, f) ? f : null; } catch (e) { return null; } }
/* the whole force for the battle: core, then attachments */
function savedForce(M) { const p = savedPick(M); return p ? coreOf(M).concat(p) : null; }
let redR = null; const rulesOf = (M) => (M && M.nation === 'SU' ? (redR ||= (() => { const r = makeRules(HX, new Map()); r.redTexts(); return r; })()) : shopR);      // the same units, described from the other side
const unitTy = (id, M) => shopR.STRIKES[id] || rulesOf(M).TYPES[id];

/* the shop: scouts' report, every unit with + and -, and the points left. Used by the single missions and by the campaign (tools/campaign_screens.js) */
function shopPage(M, c, points, cap, strikes, open) {
    const list = shopList(M, c), left = points - list.reduce((s, t) => s + priceOf(shopR, t), 0), n = onMap(list);
    const row = (id) => { const y = unitTy(id, M), k = c[id] || 0, one = shopR.STRIKES[id], full = one ? list.length - n >= strikes : n >= cap;
      const what = one ? (y.lay ? 'One salvo, on any hex.' : y.gun ? 'One salvo, on any enemy in sight.' : y.ship ? 'One strike, on any ship in sight.' : 'One strike, on any enemy in sight.') : `${y.n} ${y.air ? 'helicopters' : y.foot ? (id === 'MULE' ? 'strings of mules' : ['MAR', 'SF', 'MUJ'].includes(id) ? 'squads' : ['TOW', 'MILAN'].includes(id) ? 'missile teams' : 'two-man teams') : 'vehicles'}.`;
      return `<div class="u ${k ? '' : 'z'}"><button class="nm" data-open="${id}" aria-expanded="${open === id}"><img src="./assets/units/${id}.webp" alt=""><span><b>${y.label}</b><small>${plural(y.cost, 'point')}. ${y.tip}</small></span></button><div><button data-u="${id}" data-d="-1" aria-label="Remove one ${y.label}" ${k ? '' : 'disabled'}>−</button><b>${k}</b><button data-u="${id}" data-d="1" aria-label="Add one ${y.label}" ${y.cost > left || full ? 'disabled' : ''}>+</button></div>
        ${open === id ? `<section class="more"><p>${what}</p><p><b>Strong:</b> ${y.good}</p><p><b>Weak:</b> ${y.weak}</p></section>` : ''}</div>`; };
    return { list, left, html: `<p class="rep"><b>Scouts’ report</b>${M.intel}</p><div class="shop">${shopOf(M).map(([t, us]) => `<section><h3>${t}</h3>${us.map(row).join('')}</section>`).join('')}</div>`,
      sum: `<div class="sum"><b>${left}</b><span>${left === 1 ? 'point' : 'points'} left</span><p role="status">${n >= cap ? 'No room for more units' : ''}</p></div>` };
}
const shopList = (M, c) => shopOf(M).flatMap((g) => g[1]).flatMap((t) => Array(c[t] || 0).fill(t));

/* ---- state and helpers ---- */
const MN = { v: '', place: 0, m: +(store.get('af-m') || 1), diff: store.get('af-d') || 'normal', c: null, open: '', back: 'title', note: '', end: null, then: null, step: 0 };
const OPTS = {
  snd: ['Sound', 'af-snd', () => (HOME ? store.get('af-snd') !== '0' : SND.on), () => (HOME ? store.set('af-snd', store.get('af-snd') === '0' ? '1' : '0') : gameOpt.snd())],
  mus: ['Music', 'af-music', () => MUSIC.on, () => MUSIC.toggle()],
  cine: ['Battle camera', 'af-cine', () => (HOME ? store.get('af-cine') !== '0' : cinema), () => (HOME ? store.set('af-cine', store.get('af-cine') === '0' ? '1' : '0') : gameOpt.cine())],
  fast: ['Fast enemy turns', 'af-fastall', () => (HOME ? store.get('af-fastall') === '1' : fastAll), () => (HOME ? store.set('af-fastall', store.get('af-fastall') === '1' ? '0' : '1') : gameOpt.fast())],
};
const mnSwitch = (k) => `<button class="row ${OPTS[k][2]() ? 'on' : ''}" role="switch" aria-checked="${OPTS[k][2]()}" data-opt="${k}">${OPTS[k][0]}<i class="tick"></i></button>`;
const mnSeg = () => `<div class="seg" role="group" aria-label="Difficulty">${['easy', 'normal', 'hard'].map((d) => `<button data-diff="${d}" class="${d === MN.diff ? 'on' : ''}" aria-pressed="${d === MN.diff}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>`;
const mnBack = (to, t) => `<div class="bar"><button class="tape" data-go="${to}">◂ ${t}</button></div>`;
const mnForm = (bar, body, foot = '') => `<section class="scr form">${bar}<article class="paper">${body}</article>${foot ? `<div class="foot">${foot}</div>` : ''}</section>`;
const mnSlip = (label, body) => `<section class="scr slip"><div class="shade"></div><article class="paper" role="dialog" aria-label="${label}">${body}</article></section>`;
const mnRoot = () => document.getElementById('gMenu');
const STAMP = { hold: 'Held', capture: 'Taken', destroy: 'Stopped', breakout: 'Out', naval: 'Sunk', tutorial: 'Home' }, stampOf = (M, win, draw) => (draw ? 'Draw' : win ? STAMP[M.type] : 'Lost');
const planDl = (plan) => (plan && plan.length ? `<h3>What their commander did</h3><dl>${plan.map(([n, x]) => `<dt>Turn ${n}</dt><dd>${x}</dd>`).join('')}</dl>` : '');

const MENU = {
  title() {
    const sv = { camp: savedBattle('camp'), single: savedBattle('single') }, last = +store.get('af-battle-m');
    const kind = sv.camp && sv.single ? (sv.single.m === last && sv.camp.m !== last ? 'single' : 'camp') : sv.camp ? 'camp' : sv.single ? 'single' : '', s = sv[kind];
    const w = warLoad(), campTxt = !w ? '14 days' : w.stage === 'talks' ? 'Over' : `Day ${WAR.dayOf(w.r)} of ${WAR.LAST}`;
    return `<section class="scr title"><h1>Autumn Forge. Hof Gap, October 1985</h1><nav>${MN.note ? `<p class="wire">${MN.note}</p>` : ''}${s ? `<button class="tape red big" data-resume="${kind}">Resume<small>${missionOfId(s.m).title}<br>Turn ${s.turn} of ${s.maxTurn}</small></button>` : ''}
      <button class="tape big ${s ? '' : 'red'}" data-camp="1">The war<small>${campTxt}</small></button><button class="tape big" data-go="missions">Single battles<small>${MISSIONS.filter((m) => !m.draft).length}</small></button>
      <div class="row"><button class="tape" data-go="how">Field manual</button><button class="tape" data-go="settings">Settings</button><button class="tape" data-go="credits">Credits</button></div></nav></section>`;
  },
  missions() {                               // one folder for each battlefield
    const b = best();
    return `<section class="scr draw">${mnBack('title', 'Menu')}<div class="folds">${FOLDS.map((p, i) => `<div class="fold ${i === MN.place ? 'open' : ''}" style="--x:${[8, 90, 170][i % 3]}px"><button data-fold="${i}" aria-expanded="${i === MN.place}">${p.name}</button><div><p class="ln">${p.line}</p><div class="in"><div class="clip"><img src="./assets/briefing/sheets/${p.map}_s.webp" alt="Map of ${p.name}" loading="lazy"></div>${p.ids.map(missionOfId).map((M) => `<button class="ms" data-m="${M.id}"><b>${M.title}</b><small>${M.short}, ${turnsOf(M)}</small>${b[M.id] === undefined ? '' : `<i class="${b[M.id] >= 1 ? 'w' : ''}">${b[M.id] === 0.5 ? 'Draw' : b[M.id] ? GRADE[b[M.id]].replace(' victory', '') : 'Lost'}</i>`}</button>`).join('')}</div></div></div>`).join('')}</div></section>`;
  },
  brief: () => briefHtml(briefPages(missionOfId(MN.m), null), isSu(missionOfId(MN.m)) ? '<button class="tape back" data-go="cover">◂ File</button>' : '<button class="tape back" data-go="missions">◂ Battles</button>'),
  cover: () => { const M = missionOfId(MN.m), T = BRIEFS[M.id]; return SOVIET.cover(M, T.day.replace(/^\w+ /, ''), T.to); },      // Soviet battles only
  front: () => SOVIET.front(BRIEFS[MN.m].day.replace(/^\w+ /, '').replace(/,.*/, '')),
  force() {                                  // the core force, the scouts' report, then the attachments
    const M = missionOfId(MN.m), FREE = freeOf(shopR, M); if (!MN.c) MN.c = {}; const list = forceList(), last = savedPick(M), core = Object.entries(tally([hqOf(M), ...coreOf(M)])), Z = shopPage(M, MN.c, FREE, capOf(M), MAX_STRIKES, MN.open);
    return mnForm(mnBack('brief', 'Briefing'), `<h1>Attachments</h1><div class="hd"><span>${M.title}</span><span>${FREE} points</span></div>
      <section class="core"><h3>Your core force</h3><div class="cg">${core.map(([t, k]) => `<div><img src="./assets/units/${t}.webp" alt=""><span><b>${k}×</b> ${unitTy(t).core || unitTy(t).label}</span></div>`).join('')}</div></section>${Z.html}`,
      `${Z.sum}${last && last.length && !list.length ? '<button class="tape" data-last="1">Same as last time</button>' : list.length ? '<button class="tape" data-none="1">Clear</button>' : ''}<button class="tape red" data-place="1">Place units<span>▸</span></button>`);
  },
  settings: () => mnForm(mnBack('title', 'Menu'), `<h1>Settings</h1><div>${Object.keys(OPTS).map(mnSwitch).join('')}</div>${campAny() ? '<button class="lnk" data-go="erase">Erase the war' + (campOld() ? ' and old campaigns' : '') + '</button>' : ''}`),
  erase: () => mnForm(mnBack('settings', 'Settings'), '<h1>Erase the war?</h1><p>You lose every platoon, all experience and all medals, also of campaigns you started before the war.</p>', '<button class="tape" data-erase="1">Erase</button><button class="tape red" data-go="settings">Keep them</button>'),
  credits: () => mnForm(mnBack('title', 'Menu'), `<h1>Credits</h1><p>The places and units are real. The battles and the people are invented.</p><h3>Maps</h3><p>© OpenStreetMap contributors (ODbL), Overture Maps Foundation. Woods: © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0). Heights: AWS Terrain Tiles, Copernicus EU-DEM, USGS SRTM. Norway: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.</p><h3>Music</h3><p>Kevin MacLeod (incompetech.com): “Americana”, “At Launch”, “Crossing the Divide”, “Fanfare for Space”, “Long Road Ahead”, “Song of the Volga Boatmen”, “Taps v2”, “The Parting”. Scott Buckley (www.scottbuckley.com.au): “Uprising”. All licensed under Creative Commons Attribution 4.0 (creativecommons.org/licenses/by/4.0), volume adjusted.</p><h3>Command post</h3><p>Lettering: Courier Prime, Covered By Your Grace, Overpass Mono, Sofia Sans, Barlow, Oswald, Old Standard, Neucha, Marck Script (SIL Open Font License). Objects on the table: Poly Haven (CC0).</p>`),

  /* ---- in the battle ---- */
  pause() {
    const s = R.score(), rows = G.mission.type === 'naval' ? [['Landing ships sunk', `${s.sunk}, need ${NAVAL.win}`, s.sunk >= NAVAL.win], ['Your boats', `${6 - s.lost} of 6`, 1]] : G.mission.type === 'destroy' ? [['Destroyed', `${s.kills} of ${G.units.filter((u) => u.side === 'SU').length}`, 1], ['Escaped', G.escaped, !G.escaped]]
      : G.mission.type === 'breakout' ? [['Out', `${s.out} of ${outUnits().length}, need ${outNeed()}`, 1]] : G.objectives.map((o) => [o.name, o.owner === 'US' ? 'Yours' : FOE(), o.owner === 'US']);
    return mnSlip('Pause', `<h1>${G.mission.title}</h1><div class="hd"><span>Turn ${G.turn} of ${G.maxTurn}</span></div><table>${rows.map((r) => `<tr><td>${r[0]}</td><td class="${r[2] ? 'won' : 'lost'}">${r[1]}</td></tr>`).join('')}</table><div>${mnSwitch('snd')}${mnSwitch('mus')}${mnSwitch('cine')}${manualRow()}</div><div class="foot"><button class="tape" data-go="again">Restart</button><button class="tape" data-quit="1">${G.tut ? 'Quit' : 'Save and quit'}</button><button class="tape red wide" data-close="1">Back to the battle</button></div>`);
  },
  again: () => mnSlip('Restart', `<h1>Restart this battle?</h1><p>${G.turn > 1 ? `You lose the ${G.turn - 1 > 1 ? G.turn - 1 + ' turns' : 'turn'} you have played.` : G.mission.type === 'naval' || G.tut ? 'The battle starts over.' : 'You place your units again.'}</p><div class="foot"><button class="tape" data-again="1">Restart</button><button class="tape red" data-go="pause">Keep playing</button></div>`),
  end() {                                    // the sheet with what happened on it, and the report
    const E = MN.end, M = G.mission, snow = typeof WINTER !== 'undefined' && WINTER, pic = (E.sea ? 'bay' : snow ? 'snow' : '') + (E.win ? 'win' : 'lose');
    return `<section class="scr brief end"><div class="map"></div><div class="doc"><div class="tabs"><button class="on">After the battle</button></div><article class="paper">${isSu(M) ? SOVIET.secret : `<p class="stamp">${stampOf(M, E.win, E.draw)}</p>`}<h1>${M.title}</h1><div class="hd"><span>${E.sub}</span>${E.total ? `<span>${E.total} points</span>` : ''}</div>
      ${E.nums ? `<div class="nums">${E.nums.map(([n, t]) => `<div><b ${typeof n === 'number' ? `data-n="${n}"` : ''}>${n}</b>${t}</div>`).join('')}</div>` : ''}${E.news || ''}${isSu(M) ? SOVIET.verdict(E.win, E.draw, endText(E, M)) : `<p>${E.news ? '' : endText(E, M)}</p>`}<figure style="--r:1.2deg"><div><img src="./assets/briefing/photos/${pic}.webp" alt="The field after the battle"></div></figure>${isSu(M) && E.win ? SOVIET.sign : ''}${E.rows ? `<h3>Points</h3><table>${E.rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>` : ''}${planDl(E.plan)}</article>
      <div class="foot">${E.then ? '<button class="tape red" data-then="1">Go on<span>▸</span></button>' : `<button class="tape" data-home="">Menu</button><button class="tape red" data-home="brief=${E.win ? nextMission(M.id) : M.id}">${E.win ? 'Next battle' : 'Try again'}<span>▸</span></button>`}</div></div></section>`;
  },
};
const endText = (E, M) => E.text || (E.draw ? 'Neither side won.' : AFTERWORDS[M.id][E.win ? 0 : 1]);
const plural = (n, one, many = one + 's') => `${n} ${+n === 1 ? one : many}`;
const forceList = () => shopList(missionOfId(MN.m), MN.c);
const nextMission = (id) => { if (id === TUTORIAL) return 7; const a = FOLDS.flatMap((p) => p.ids).filter((i) => suId(i) === suId(id) && i !== TUTORIAL); return a[(a.indexOf(id) + 1) % a.length]; };
const OVERLAY = new Set(['pause', 'again']), SU_VIEWS = new Set(['cover', 'front', 'brief', 'force', 'pause', 'again', 'end']);

function mnShow(v, keep = false) {
  const old = mnRoot(), lid = v === 'brief' && MN.v === 'cover' && !noMotion && old && old.querySelector('.file'), y = keep && old && old.querySelector('.paper') ? old.querySelector('.paper').scrollTop : 0; mapDrop(); if (old) old.remove();
  if (v === 'how' && !keep && MN.v !== 'topic') MN.back = MN.v === 'pause' ? 'pause' : 'title';
  MN.v = v; const el = mk('div', 'gMenu', MENU[v]()); el.classList.toggle('clear', OVERLAY.has(v)); el.classList.toggle('su', SU_VIEWS.has(v) && isSu(HOME ? missionOfId(MN.m) : G.mission));
  if (lid) { const o = mk('div', 'mnLid'); o.className = 'scr cover over'; lid.classList.add('go'); o.append(lid); el.append(o); lid.addEventListener('animationend', () => o.remove()); setTimeout(() => o.remove(), 1200); }      // the file opens
  el.addEventListener('click', mnClick);
  if (keep) { el.firstElementChild.style.animation = 'none'; const l = el.querySelector('.paper'); if (l) l.scrollTop = y; }
  if (v === 'missions') { const f = el.querySelector('.fold.open'); if (f && MN.place > 1) f.scrollIntoView({ block: 'center' }); }
  if (v === 'brief') {
    const M = missionOfId(MN.m), sv = savedBattle('single'), mine = sv && sv.m === M.id, go = M.tut ? 'data-sail="1">Start' : M.type === 'naval' ? 'data-sail="1">To sea' : 'data-go="force">Choose attachments';
    briefShow(el, briefPages(M, null), (M.tut ? '' : mnSeg()) + (sv && !M.tut ? `<p class="small">${mine ? 'Starting again' : 'Starting'} replaces your saved battle${mine ? '' : `, ${missionOfId(sv.m).title}`}.</p>` : ''), mine ? `<button class="tape" ${go}</button><button class="tape red" data-resume="single">Resume<small>Turn ${sv.turn}/${sv.maxTurn}</small></button>` : `<button class="tape red" ${go}<span>▸</span></button>`, MN.step, (i) => { MN.step = i; });
  }
  if (v === 'front') { const m = mapView(el.querySelector('.map'), './assets/briefing/front_su.webp', 420, 485, 4, 'Map of Europe', '', true); m.low = true; m.draw(SOVIET.FRONT, 1500, [], true); }
  if (v === 'end') {
    const m = afterMarks(G); sheetOf(m.map, el.querySelector('.map'), 'The map after the battle', wideScreen() ? 4 : 3, m.su).draw(afterDraw(m), 1300, [], true);
    if (!noMotion) el.querySelectorAll('[data-n]').forEach((b) => { const N = +b.dataset.n, t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 900); b.textContent = Math.round(N * (1 - (1 - k) ** 3)); if (k < 1 && b.isConnected) requestAnimationFrame(f); }; f(); });
  }
}
function mnClose() { mapDrop(); const el = mnRoot(); if (el) el.remove(); MN.v = ''; if (!HOME) window.__lt.resume(); }
/* a step the phone's back swipe can undo (menu page only) */
function mnGo(v) { mnShow(v); if (HOME) { try { history.pushState({ v, m: MN.m, place: MN.place }, ''); } catch (e) {} if (v === 'brief' || v === 'cover') warm(missionOfId(MN.m).map); } }
function mnClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.go) { if (d.go === 'missions' && (MN.v === 'brief' || MN.v === 'cover')) MN.place = foldOf(MN.m); mnGo(d.go); }
  else if (d.m) { MN.m = +d.m; MN.c = null; MN.step = 0; store.set('af-m', MN.m); mnGo(isSu(missionOfId(MN.m)) ? 'cover' : 'brief'); }
  else if (d.fold) { const i = +d.fold, shut = MN.place === i && innerWidth < 820; MN.place = shut ? -1 : i; mnRoot().querySelectorAll('.fold').forEach((f, k) => { f.classList.toggle('open', k === MN.place); f.firstElementChild.setAttribute('aria-expanded', k === MN.place); }); if (!shut) b.scrollIntoView({ block: 'nearest', behavior: noMotion ? 'auto' : 'smooth' }); }
  else if (d.diff) { MN.diff = d.diff; store.set('af-d', d.diff); for (const x of b.parentNode.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); } }
  else if (d.opt) { OPTS[d.opt][3](); const on = OPTS[d.opt][2](); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
  else if (d.topic) { MN.topic = +d.topic; mnGo('topic'); }
  else if (d.relearn) { store.drop('af-learned'); store.set('af-lessons', '1'); mnShow('how', true); }
  else if (d.open) { MN.open = MN.open === d.open ? '' : d.open; mnShow('force', true); }
  else if (d.u) { MN.c[d.u] = (MN.c[d.u] || 0) + +d.d; mnShow('force', true); }
  else if (d.last) { MN.c = tally(savedPick(missionOfId(MN.m)) || []); mnShow('force', true); }
  else if (d.none) { MN.c = {}; mnShow('force', true); }
  else if (d.place) { store.set('af-pick-' + MN.m, JSON.stringify(forceList())); toGame(`m=${MN.m}&d=${MN.diff}&place=1`); }
  else if (d.tut) toGame(`m=${TUTORIAL}`);
  else if (d.sail) toGame(`m=${MN.m}&d=${MN.diff}`);
  else if (d.resume) { const s = savedBattle(d.resume); if (s) toGame(`m=${s.m}&resume=${d.resume}`); else mnShow('title'); }
  else if (d.camp) { mapDrop(); mnRoot().remove(); MN.v = ''; warMode(true); campScreen(); try { history.pushState({ v: 'camp' }, ''); } catch (err) {} }
  else if (d.erase) { campErase(); mnGo('title'); }
  else if (d.close) mnClose();
  else if (d.quit) { saveBattle(); toHome(); }
  else if (d.again) { if (campRun) toGame(`m=${G.mission.id}&camp=fight`); else toGame(`m=${G.mission.id}&d=${G.diff}${G.mission.type === 'naval' || G.tut ? '' : '&place=1'}${params.get('from') ? '&from=camp' : ''}`); }
  else if (d.home !== undefined) toHome(d.home);
  else if (d.then) { const f = MN.then; MN.then = null; mnClose(); if (f) f(); }
}

/* ---- what the rest of the game calls ---- */
function menu(note = '') { if (!HOME) { if (note) store.set('af-note', note); toHome(); return; } MN.note = note; mnShow('title'); try { history.replaceState({ v: 'title', m: MN.m, place: MN.place }, ''); } catch (e) {} }
function pauseMenu() { if (S.phase !== 'player' || S.busy) return; window.__lt.pause(); mnShow('pause'); }
function endScreen(E) { window.__lt.pause(); MN.end = E; MN.then = E.then || null; mnShow('end'); }
/* vehicles gone on one side, late arrivals that never came not counted */
const vehiclesLost = (side) => G.units.filter((u) => u.side === side && !u.late).reduce((s, u) => s + (u.alive || u.escaped ? u.ty.n - u.hp : u.ty.n), 0);
