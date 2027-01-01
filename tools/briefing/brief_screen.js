/* ============================================================
   THE BRIEFING: five pages of typed orders beside a map sheet that is marked up while you read. Menu page only.
   Words and drawings: tools/briefing/briefs.js. Positions of the objectives: data/briefing.json (BPLACES). Everything else comes from the rules of the mission.
   briefPages(M, C, diff) -> { title, time, kind, map, ref, tabs: [{ tab, html, draw, under }] }. C = the campaign, or null for a single mission.
   briefShow(root, B, foot, step) fills the screen made by briefHtml(B, back) and turns the pages. foot(last) = the buttons under the last page.
   ============================================================ */
const KIND_OF = { hold: 'Hold', capture: 'Capture', destroy: 'Destroy', breakout: 'Escape', naval: 'Sea battle', tutorial: 'Tutorial' };
const SIGN = { UK: ['J. Harker', 'Lieutenant Colonel, Royal Hussars'], hof: ['D. Whitlow', 'Captain, 2nd Armored Cavalry'], DK: ['Holm', 'Captain, Danish army'], NO: ['Aamodt', 'Major, Brigade North'], AF: ['Cole', 'Captain, 5th Special Forces Group'], SU: ['A. Sorokin', 'Major General, 8th Guards Army'] };
const VEH_PIC = { T55N: 'T55' }, VEH_SKIP = new Set(['BMPK', 'VDV', 'FERRY']), VEH_ORDER = ['T80', 'T64', 'T72', 'T55', 'T55N', 'T62', 'BMP2', 'BMP', 'BTR', 'BTR70', 'ZU23', 'FUEL', 'MTLB', 'BMD', 'BRDM', 'ATGM', 'LST', 'HOV', 'S2S1', 'BM21', 'ZSU', 'MI24', 'URAL', 'M1', 'M60', 'M2', 'M3', 'ITV', 'INF', 'M106', 'M163', 'AH1', 'M35'];
const NAVAL_CARD = { LST: ['Landing ship', 'The target. Takes two or three hits. Can stop two missiles in a turn.'], FRG: ['Frigate', 'Shoots down missiles for every ship near it.'], OSA: ['Osa missile boat', 'Hunts you along the coast. One or two hits sink it.'] };
const HIT_SIDE = new Set(['M1', 'M60', 'LEO']);      // tanks with thin sides: the Soviet cards point there
const cardHtml = (pic, name, text, hit) => `<div class="card"><b>${name}</b><div>${hit ? '<span class="hit">Hit here</span>' : ''}<img src="./assets/briefing/veh/${pic}_side.webp" alt="${name} from the side" loading="lazy"><img src="./assets/briefing/veh/${pic}_front.webp" alt="and from the front" loading="lazy"></div>${text}</div>`;
function vehCards(M) {
  if (M.type === 'naval') return Object.entries(NAVAL_CARD).map(([k, c]) => cardHtml(k, ...c)).join('');
  const L = M.landing ? M.landing.waves : [], ty = new Set([...M.su.map((x) => x[0]), ...L.flatMap((w) => [w.ship, ...w.load])]);
  return VEH_ORDER.filter((t) => ty.has(t) && !VEH_SKIP.has(t)).map((t) => { const y = rulesOf(M).TYPES[t], n = y.n > 1 && !y.ship ? `${y.n} to a platoon. ` : ''; return cardHtml(VEH_PIC[t] || t, (t === 'INF' ? 'M113 infantry' : y.label).replace(/ (tanks|scouts|infantry|missile carriers|airborne infantry)$/, ''), `${n}${y.good}. Weak: ${y.weak.replace(/^[A-Z](?=[a-z ])/, (l) => l.toLowerCase())}.`.replace(/\.\./g, '.'), isSu(M) && HIT_SIDE.has(t)); }).join('');
}
const unitCount = (list) => { const o = {}; for (const t of list) if (!HQS.includes(t)) o[t] = (o[t] || 0) + 1; return Object.entries(o); };
function briefPages(M, C) {
  const T = BRIEFS[M.id], P = BPLACES[M.id], ev = M.events || [], B = C && CAMPAIGN.BATTLES[C.at], sea = M.type === 'naval', name = (t) => (shopR.STRIKES[t] || shopR.TYPES[t]).label, turns = M.turns || 12, p = (l) => (l || []).map((x) => `<p>${x}</p>`).join(''), su = isSu(M), pen = (x) => (x ? `<p class="pen">${x}</p>` : ''), row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const photo = (page) => (T.photo[0] === page ? `<figure data-photo style="--r:${T.photo[3]}deg"><div><img src="./assets/briefing/photos/${T.photo[1]}.webp" alt="${T.photo[2]}"><figcaption>${T.photo[2]}</figcaption></div></figure>` : '');
  /* what comes at a fixed turn is told; what waits for something stays a surprise */
  const fixed = ev.filter((e) => e.do && e.when.turn && Object.keys(e.when).length === 1 && !e.hard), WX = { fog: 'Fog comes up', rain: 'Rain', snow: 'Snow', clear: 'Clears up' };
  const sky = [M.sky && M.sky !== 'clear' ? row('Now', { fog: 'Fog', rain: 'Rain', snow: 'Snow' }[M.sky]) : '', ...fixed.flatMap((e) => e.do.filter((a) => a.weather).map((a) => row(`Turn ${e.when.turn}`, WX[a.weather])))].join('');
  const come = fixed.flatMap((e) => e.do.filter((a) => (a.units && a.side !== 'SU') || a.strike || (a.barrage && a.by === 'US')).map((a) => row(a.units ? unitCount(a.units).map(([t, n]) => (n > 1 ? `${n} × ` : '') + name(t)).join(', ') : a.strike ? name(a.strike) : `Our guns fire on ${a.barrage === 'front' ? 'their front' : a.barrage}`, `Turn ${e.when.turn}`))).join('');
  const mine = C ? (sea ? [] : unitCount(CAMPAIGN.force(C))) : unitCount(coreOf(M));
  const camp = !C ? '' : (() => { const w = B.win && B.win !== B.lose, s = CAMPAIGN.SUPPLY, title = (id) => MISSIONS.find((m) => m.id === CAMPAIGN.BATTLES[id].m).title;
    return sea ? '<dl><dt>Each ship sunk</dt><dd>It is missing at the beach tomorrow.</dd><dt>Each boat left</dt><dd>4 or more give you 2 missile strikes at the beach, 1 to 3 give you one.</dd></dl>'
      : C.war ? `<dl><dt>Win</dt><dd>${T.win} Half your lost vehicles are repaired. ${WAR.PTS.win} repair points.</dd><dt>Lose</dt><dd>${T.lose} Nothing is repaired. ${WAR.PTS.lose} repair points.</dd></dl>`
      : `<dl><dt>Win</dt><dd>${T.win} Half your lost vehicles are repaired.${B.win ? ` ${s.win} repair points.` : ''}${w ? ` Next: ${title(B.win)}.` : ''}</dd><dt>Lose</dt><dd>${T.lose} Nothing is repaired.${B.win ? ` ${s.lose} repair points.` : ''}${w ? ` Next: ${title(B.lose)}.` : ''}</dd></dl>`; })();
  const sign = SIGN[M.nation || 'hof'], enemy = T.m.enemy.filter((d) => d.k === 'arrow' || (su && (d.k === 'line' || d.k === 'post'))).map((d) => (su ? d : { ...d, w: (d.w || 2.2) * 0.8 }));
  const goal = P.obj.flatMap(([n, , x, z, rx, rz], i) => { const at = T.lab && T.lab[i] || [x + rx + 5, z + 5]; return su ? [{ k: 'seal', c: 'r', n: i + 1, x: at[0] + 7, z: at[1] - 5, t: n }] : [gp.ov('g', x, z, rx, rz, { w: 3.4 }), gp.tx('g', at[0], at[1], n.toUpperCase(), { s: 17 })]; }).concat(P.task.filter(([id]) => (M.tasks || []).some((t) => t.id === id)).flatMap(([, n, x, z, rx, rz]) => { const at = T.task || [x + rx + 5, z + 5]; return [gp.ov('g', x, z, rx, rz, { dash: 1 }), gp.tx('g', at[0], at[1], n, { s: 14 })]; }));
  const notes = C ? campCarry(C) : [];
  return { su, title: M.title, time: su ? T.day.replace(/^\w+ /, '') : C ? campWhen(C, C.at) : T.day, kind: `${KIND_OF[M.type]}, ${turns} turns`, map: P.map, ref: P.ref, alt: `Map of ${M.where || B && B.place || ''}`, tabs: [
    { tab: 'Situation', draw: T.m.story, html: p(T.story) + (T.wire ? `<div class="wire"><span>${T.wire}</span></div>` : '') + p(T.after) + (notes.length ? `<div class="note"><h3>From your last battles</h3>${notes.map((x) => `<p>${x}</p>`).join('')}</div>` : '') + pen(T.pen) + photo('story') + (C && STORY[C.at] ? '<button class="lnk" data-x="scene">Play the scene again</button>' : '') },
    { tab: 'Enemy', draw: T.m.enemy, html: photo('enemy') + `<dl><dt>Seen</dt>${T.seen.map((x) => `<dd>${x}</dd>`).join('')}<dt>Guessed</dt>${T.guess.map((x) => `<dd>${x}</dd>`).join('')}</dl><h3>What he will probably do</h3>${p(T.plan)}${pen(T.penE)}<h3>${su ? 'Know where to hit them' : 'Know them when you see them'}</h3><div class="cards">${vehCards(M)}</div>` },
    { tab: 'Ground', draw: T.m.ground, html: photo('ground') + p(T.ground) + (sky ? `<h3>Weather</h3><table>${sky}</table>` : '') + pen(T.penG) },
    { tab: 'Our side', draw: T.m.side, under: enemy, html: photo('side') + (C ? `<p>${sea ? 'Six missile boats and one Tornado strike.' : campForce(C, M)}</p>${p(T.camp)}` : p(T.side)) + (mine.length ? `<table>${mine.map(([t, n]) => row(name(t), n)).join('')}</table>` : '') + (!C && M.core ? `<p>You choose the attachments yourself, for ${freeOf(shopR, M)} points.</p>` : '') + (come ? `<h3>On the way</h3><table>${come}</table>` : '') + pen(T.penS) },
    { tab: 'Orders', draw: [...(T.m.order || []), ...goal], under: enemy, html: (su ? `<div class="appr"><b>УТВЕРЖДАЮ</b>Approved, ${T.day.replace(/^\w+ |,.*/g, '')}</div>` : '') + `<p class="order">${T.order.replace('{T}', turns)}</p>` + (P.obj.length ? `<table>${P.obj.map(([n, pts], i) => row(su ? `<i class="no">${i + 1}</i>${n}` : n, plural(pts, 'point'))).join('')}</table>` + (P.obj.length > 1 && !M.people && M.type !== 'breakout' ? `<p>${['', 'One', 'Two', 'Three'][Math.ceil(P.obj.length / 2)]} of them win${P.obj.length < 3 ? 's' : ''} the battle. All is best.</p>` : '') : '') + (M.tasks || []).map((t) => `<p><b>Bonus:</b> ${t.hold ? `hold ${t.name} until turn ${t.by}` : `reach ${t.name} by turn ${t.by}`}. ${t.win}</p>`).join('') + (C ? camp : `<dl><dt>Win</dt><dd>${T.win}</dd><dt>Lose</dt><dd>${T.lose}</dd></dl>`) + (su ? SOVIET.sign : `<div class="sig">${sign[0]}<small>${sign[1]}</small></div>`) },
  ] };
}
const briefHtml = (B, back) => `<section class="scr brief"><div class="map">${back}${B.su ? '' : `<p class="stampd">${B.ref}</p>`}</div><div class="doc"><div class="tabs" role="tablist">${B.tabs.map((t, i) => `<button role="tab" data-s="${i}">${t.tab}</button>`).join('')}</div><article class="paper" tabindex="0"></article><div class="foot"></div></div></section>`;
function briefShow(root, B, end, foot, at = 0, turned = () => {}) {      // end = what stands under the orders, foot = the last buttons
  const $ = (s) => root.querySelector(s), paper = $('.paper'), n = B.tabs.length, view = sheetOf(B.map, $('.map'), B.alt, 0, B.su); let now = 0;
  const step = (i, first) => {
    const t = B.tabs[i], last = i === n - 1; now = i; turned(i);
    root.querySelectorAll('.tabs [data-s]').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
    paper.innerHTML = `${B.su ? SOVIET.secret : ''}<h1>${B.title}</h1><div class="hd"><span>${B.time}</span><span>${B.kind}</span></div>${t.html}${last ? end : ''}`; paper.scrollTop = 0;
    $('.foot').innerHTML = last ? foot : `<button class="tape red" data-s="${i + 1}">${B.tabs[i + 1].tab}<span>▸</span></button>`; view.draw(t.draw, 1700, t.under, first);
  };
  root.addEventListener('click', (e) => { const f = e.target.closest('figure[data-photo]'), b = e.target.closest('[data-s]'); if (b) step(+b.dataset.s); else if (f) lightbox(root, f); });
  root.step = (d) => { const i = now + d; if (i >= 0 && i < n) step(i); }; step(at, true);
}
function lightbox(root, f) { const l = document.createElement('div'); l.className = 'light'; l.append(f.cloneNode(true)); l.addEventListener('click', (e) => { e.stopPropagation(); l.remove(); }); root.append(l); }
addEventListener('keydown', (e) => { const r = document.getElementById('gCamp') || document.getElementById('gMenu'); if (!r || !r.step) return; if (e.key === 'ArrowRight') r.step(1); if (e.key === 'ArrowLeft') r.step(-1); });
