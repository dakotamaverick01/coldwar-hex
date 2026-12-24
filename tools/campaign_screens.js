/* ============================================================
   CAMPAIGN SCREENS (the owner approved the mock-up on 21 Dec: "Build it as shown").
   Map -> briefing -> place units -> the battle -> result -> repair yard -> map. Rules: tools/campaign_rules.js.
   Saved on the phone after every step (key af-campaign). Each battle's map loads with the page, so going to another
   battlefield reloads it with ?camp=fight. While a screen is up the 3D view underneath stands still to save battery.
   ============================================================ */
let campRun = null;                          // the campaign whose battle is on the map now
/* two chapters, each with its own saved campaign. The one you looked at last is the one the menu goes on with */
function campCh() { let k = null; try { k = localStorage.getItem('af-chapter'); } catch (e) {} return CAMPAIGN.CHAPTERS[k] ? k : 'hof'; }
const campSet = (k) => { try { localStorage.setItem('af-chapter', k); } catch (e) {} };
const campKey = (ch = 'hof') => (ch === 'hof' ? 'af-campaign' : 'af-campaign-' + ch);
function campErase() { const was = campCh(); for (const k of Object.keys(CAMPAIGN.CHAPTERS)) { campSet(k); dropSave('camp'); try { localStorage.removeItem(campKey(k)); } catch (e) {} } campSet(was === 'hof' ? was : 'hof'); }
const campAny = () => Object.keys(CAMPAIGN.CHAPTERS).some((k) => { try { return !!localStorage.getItem(campKey(k)); } catch (e) { return false; } });
const campLoad = () => { try { const c = JSON.parse(localStorage.getItem(campKey(campCh()))); return c && c.v === 1 && c.p.length ? c : null; } catch (e) { return null; } };
const campSave = (C) => { try { localStorage.setItem(campKey(C.ch), JSON.stringify(C)); return true; } catch (e) { return false; } };
const campCss = document.createElement('style');
campCss.textContent = `
@font-face { font-family:"Barlow Condensed"; font-weight:700; font-display:swap; src:url(./assets/fonts/BarlowCondensed-Bold.woff2) format("woff2"); }
#gCamp { position:fixed; inset:0; z-index:60; overflow-y:auto; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; touch-action:pan-y; background:#242c1b; color:#181d14; font:16px/1.45 -apple-system,BlinkMacSystemFont,system-ui,sans-serif; }
#gCamp * { box-sizing:border-box; min-width:0; } #gCamp .in { max-width:480px; min-height:100%; margin:auto; background:#efe8d4; display:flex; flex-direction:column; }
#gCamp h1, #gCamp h2, #gCamp .n { font-family:"Barlow Condensed",-apple-system,sans-serif; font-weight:700; margin:0; line-height:1.05; } #gCamp h1 { font-size:33px; } #gCamp h2 { font-size:23px; } #gCamp p { margin:0; }
#gCamp button { font:700 17px/1.1 -apple-system,system-ui,sans-serif; color:inherit; border:0; background:none; min-height:44px; padding:0; text-align:left; -webkit-tap-highlight-color:transparent; }
#gCamp .top { display:flex; justify-content:space-between; align-items:center; gap:12px; background:#242c1b; color:#f7f2e4; padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px; } #gCamp .top .n { font-size:22px; } #gCamp .top small { display:block; font:500 13px/1.3 -apple-system,sans-serif; color:#d7cca8; } #gCamp .pts { text-align:right; flex:none; } #gCamp .pts .n { font-size:28px; }
#gCamp .map { position:relative; } #gCamp .map > img { display:block; width:100%; aspect-ratio:780/900; } #gCamp .map > svg { position:absolute; inset:0; width:100%; height:100%; }
#gCamp .town { position:absolute; transform:translate(-50%,-50%); font:600 14px/1 -apple-system,sans-serif; color:#3b3a2a; text-shadow:0 0 3px #efe8d4,0 0 3px #efe8d4,0 0 3px #efe8d4; white-space:nowrap; } #gCamp .side { position:absolute; font:700 18px/1 "Barlow Condensed",sans-serif; text-shadow:0 0 4px #efe8d4,0 0 4px #efe8d4; }
#gCamp .pin { position:absolute; transform:translate(-50%,-50%); width:44px; height:44px; display:grid; place-items:center; } #gCamp .pin i { width:32px; height:32px; border-radius:50%; display:grid; place-items:center; font:700 19px/1 "Barlow Condensed",sans-serif; background:#f7f2e4; border:3px solid #3a462c; color:#3a462c; }
#gCamp .pin.now i { background:#b84a1f; border-color:#f7f2e4; color:#fff; width:42px; height:42px; font-size:24px; box-shadow:0 0 0 5px rgba(184,74,31,.32); } #gCamp .pin.win i { background:#2c6e38; border-color:#f7f2e4; color:#fff; } #gCamp .pin.lose i { background:#a62820; border-color:#f7f2e4; color:#fff; } #gCamp .pin.may i { opacity:.75; border-style:dashed; }
#gCamp .pad { padding:16px; } #gCamp .grow { flex:1; } #gCamp .next { display:grid; gap:8px; align-content:start; } #gCamp .dim { color:#464e3c; }
#gCamp .go, #gCamp .alt { width:100%; min-height:54px; border-radius:4px; text-align:center; padding:0 12px; } #gCamp .go { background:#b84a1f; color:#fff; font-size:18px; } #gCamp .alt { background:#f7f2e4; border:2px solid #3a462c; } #gCamp .txt { width:100%; text-align:center; font-size:15px; color:#464e3c; }
#gCamp .two { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; } #gCamp .foot { position:sticky; bottom:0; background:#efe8d4; padding:10px 16px calc(env(safe-area-inset-bottom,0px) + 14px); display:grid; gap:6px; border-top:2px solid #d7cca8; }
#gCamp .hero { position:relative; height:calc(env(safe-area-inset-top,0px) + 210px); background:#3a462c center/cover; flex:none; } #gCamp .hero > div { position:absolute; inset:auto 0 0; padding:48px 16px 14px; color:#fff; background:linear-gradient(transparent,rgba(20,24,14,.88)); } #gCamp .hero .st { position:absolute; right:12px; top:calc(env(safe-area-inset-top,0px) + 14px); width:150px; background:#f7f2e4; border-radius:4px; padding:3px; inset:calc(env(safe-area-inset-top,0px) + 14px) 12px auto auto; } #gCamp .hero .st svg { display:block; width:100%; }
#gCamp .fork { border-block:2px solid #d7cca8; margin-top:6px; } #gCamp .fork div { display:grid; grid-template-columns:78px minmax(0,1fr); gap:10px; padding:11px 0; } #gCamp .fork div + div { border-top:1px solid #d7cca8; } #gCamp .fork div > b { font:700 19px/1.25 "Barlow Condensed",sans-serif; }
#gCamp .big { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; background:#3a462c; color:#f7f2e4; padding:14px 16px; } #gCamp .big .n { font-size:36px; display:block; } #gCamp .big span { font-size:14px; line-height:1.25; display:block; }
#gCamp .pl { display:grid; grid-template-columns:92px minmax(0,1fr) auto; gap:12px; align-items:center; width:100%; padding:8px 16px; border-bottom:1px solid #d7cca8; font-weight:500; } #gCamp .pl img { width:92px; height:58px; object-fit:contain; display:block; } #gCamp .pl b { display:block; font-size:16px; line-height:1.25; } #gCamp .pl small { font-size:14px; font-weight:400; color:#464e3c; display:block; line-height:1.35; } #gCamp .gone img { filter:grayscale(1); opacity:.45; } #gCamp .pl .rk svg { width:34px; height:34px; display:block; }
#gCamp .out { background:#ddd3b6; } #gCamp .out img, #gCamp .out span { opacity:.6; } #gCamp .tick { width:32px; height:32px; border-radius:4px; border:2px solid #3a462c; background:#f7f2e4; display:grid; place-items:center; font:700 20px/1 -apple-system,sans-serif; color:#fff; } #gCamp .pl:not(.out) .tick { background:#2c6e38; border-color:#2c6e38; }
#gCamp .dots { display:flex; gap:4px; margin-top:5px; } #gCamp .dots i { width:17px; height:9px; border-radius:2px; background:#3a462c; } #gCamp .dots i.x { background:none; border:2px solid #a62820; }
#gCamp .fix { background:#1f5f99; color:#fff; border-radius:4px; padding:0 12px; text-align:center; font-size:15px; min-height:48px; } #gCamp .fix:disabled { background:#d7cca8; color:#5f5a42; } #gCamp .fix small { color:inherit; font-size:13px; }
#gCamp .ctag { display:inline-block; font:700 14px/1 -apple-system,sans-serif; padding:5px 7px; border-radius:3px; background:#2c6e38; color:#fff; } #gCamp .ctag.bad { background:#a62820; }
#gCamp .stat { display:flex; justify-content:space-between; gap:12px; padding:10px 0; border-bottom:1px solid #d7cca8; } #gCamp .stat b { text-align:right; } #gCamp .log { list-style:none; margin:0; padding:0; } #gCamp .log li { padding:9px 0; border-bottom:1px solid #d7cca8; }
#gCamp .bar { height:12px; background:#d7cca8; border-radius:3px; overflow:hidden; margin-top:6px; } #gCamp .bar i { display:block; height:100%; background:#2c6e38; }
#gCamp .medal { display:grid; grid-template-columns:42px minmax(0,1fr); gap:12px; padding:10px 0; border-bottom:1px solid #d7cca8; font-size:15px; } #gCamp .medal svg { width:42px; height:70px; } #gCamp .radio { background:#242c1b; color:#f7f2e4; border-radius:4px; padding:10px 12px; font-size:15px; } #gCamp .radio b { color:#e0b04a; }
#gCamp .seg { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; } #gCamp .seg button { text-align:center; background:#f7f2e4; border:2px solid #3a462c; border-radius:4px; font-size:15px; } #gCamp .chs { display:flex; gap:8px; margin-bottom:5px; } #gCamp .chs button { min-height:44px; padding:0 11px; border:2px solid #6d7a55; border-radius:4px; color:#f7f2e4; font-size:16px; white-space:nowrap; } #gCamp .chs button.on { background:#f7f2e4; border-color:#f7f2e4; color:#181d14; } #gCamp .cy { background:#ddd3b6; border-radius:4px; padding:9px 12px; font-size:15px; }
#gCamp .seg button.on { background:#3a462c; color:#f7f2e4; } #gCamp .cr { font-size:11px; line-height:1.35; color:#5f5a42; }`;
document.head.appendChild(campCss);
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
  if (C.ch !== 'baltic' || !C.done.length || !C.at) return []; const s = C.sea, n = CAMPAIGN.strikes(C), out = [], lost = !C.done[C.done.length - 1][1], q = s.sunk.length;
  if (C.at === 'bb') out.push(q ? `<b>You sank ${q} ship${q > 1 ? 's' : ''} in the bay:</b> ${9 - q} landing ships reach the beach instead of 9.` : '<b>No ship was sunk in the bay:</b> all 9 landing ships reach the beach.');
  if (C.at === 'bc') out.push(lost ? '<b>You lost the beach:</b> one more landing ship gets ashore.' : '<b>You held the beach:</b> they start with less.');
  if (C.at === 'bd') out.push(s.quay ? '<b>The quay is gone:</b> no ferry can bring them tanks. The harbor is worth fewer points.' : '<b>They took the quay in one piece:</b> a ferry brings 3 tank platoons every four turns.');
  out.push(`<b>Missile boats left: ${s.boats}.</b> ${n ? `${n} strike${n > 1 ? 's' : ''} on a ship in sight.` : 'No strikes on ships.'}`);
  if (CAMPAIGN.moreAt(C, C.at)) out.push(campNew(C)); return out;
}
const campNew = (C) => `<b>New:</b> ${CAMPAIGN.moreAt(C, C.at).map(([t, k]) => { const l = CAMPAIGN.TY[t].label, s = k > 1 ? 's' : ''; return / platoon$/.test(l) ? `${k} ${l.replace(/^Rifle/, 'rifle')}${s}` : `${k} platoon${s} of ${l}`; }).join(', ')}.`;
const BALTIC_TOWNS = [['Faxe', 20.6, 21], ['Faxe Ladeplads', 45, 33.5], ['Rødvig', 59.8, 25.2], ['Stevns', 63, 9.8], ['Præstø', 9.2, 50.5], ['Stege', 57, 81.5], ['Møn', 73, 86.8]];      // tools/campaign_map_baltic.py prints most of them
const DK_MEDAL = '<svg viewBox="0 0 48 80" aria-hidden="true"><rect x="13" y="2" width="22" height="38" fill="#b3202a"/><rect x="22" y="2" width="4" height="38" fill="#f7f2e4"/><circle cx="24" cy="57" r="15" fill="#c9ced1" stroke="#5d6468" stroke-width="1.6"/><circle cx="24" cy="57" r="11" fill="none" stroke="#7d858a" stroke-width="1"/><path d="M21.5 48.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="#eef0f1" stroke="#7d858a" stroke-width=".8"/></svg>';
const NO_MEDAL = DK_MEDAL.replace('<rect x="22" y="2" width="4" height="38" fill="#f7f2e4"/>', '<rect x="20.5" y="2" width="7" height="38" fill="#f7f2e4"/><rect x="22.5" y="2" width="3" height="38" fill="#23356b"/>');
const NORWAY_TOWNS = [['Tromsø', 60.3, 12.7], ['Narvik', 24, 83.5], ['Setermoen', 47, 59.5], ['Finnsnes', 36, 35.5], ['Evenes', 9, 85.3], ['Bardufoss', 51, 52.8], ['Oteren', 80, 41.6], ['Skibotn', 90, 21.8]];      // tools/campaign_map_norway.py prints them; the battles are moved clear of their pins
const MEDAL_ID = { 'Silver Star': 'silver_star', 'Bronze Star': 'bronze_star' };
function campScreen(view = 'map', arg = null, keep = false) {
  let C = campLoad(); if (!C) { C = CAMPAIGN.fresh('normal', campCh()); campSave(C); }
  /* the story: a scene before the first look at each briefing, and one after the last battle */
  const sid = view === 'brief' && C.at ? C.at : view === 'ending' && !C.at && C.last ? CAMPAIGN.chapter(C).end : '', seen = C.seen || (C.seen = []);
  if (view === 'ending' || (sid && !seen.includes(sid) && !savedBattle('camp'))) {
    const next = view === 'ending' ? 'map' : 'brief', won = !!(C.last && C.last.win); if (!sid) { campScreen('map'); return; }
    if (!seen.includes(sid)) seen.push(sid); campSave(C); storyScene(sid, won, sid === CAMPAIGN.chapter(C).end ? CAMPAIGN.BATTLES[C.last.id].when.split(',')[0] : CAMPAIGN.BATTLES[sid].when, () => campScreen(next)); return;
  }
  const { BATTLES: B, RANK, NEED, EFFECT, TY, level, full, fixCost } = CAMPAIGN, titleOf = (id) => MISSIONS.find((m) => m.id === B[id].m).title;
  S.phase = 'menu'; hud(); const old = document.getElementById('gCamp'), y0 = keep && old ? old.scrollTop : 0; if (old) old.remove();
  const pick = (a, k) => a[Math.abs(k * 7 + C.done.length * 3) % a.length], armed = C.p.filter((p) => p.n), cur = C.at && B[C.at], sv = savedBattle('camp');
  const dots = (p) => `<span class="dots" aria-label="${p.n} of ${full(p)} left">${Array.from({ length: full(p) }, (_, i) => `<i class="${i < p.n ? '' : 'x'}"></i>`).join('')}</span>`, img = (p) => `<img src="./assets/units/${p.ty}.webp" alt="">`;
  const top = (a, b) => `<header class="top"><div><div class="n">${a}</div><small>${b}</small></div><div class="pts"><div class="n">${C.pts}</div><small>supply points</small></div></header>`;
  const hero = (id, a, b, st = '') => `<div class="hero" style="background-image:url(./assets/campaign/${B[id].bg}.jpg)">${st ? `<span class="st">${st}</span>` : ''}<div><h1>${a}</h1><p>${b}</p></div></div>`;
  const row = (p, right, sub) => `<button class="pl ${p.n ? '' : 'gone'}" data-one="${C.p.indexOf(p)}">${img(p)}<span><b>${p.name}</b><small>${sub}</small>${dots(p)}</span><span class="rk">${right}</span></button>`;
  const chap = CAMPAIGN.chapter(C), chId = C.ch || 'hof', sea = CAMPAIGN.atSea(C), radio = C.ch === 'baltic' ? RADIO_DK : C.ch === 'norway' ? RADIO_NO : NEON_CAMP_TEXT.RADIO;
  const tabs = () => `<div class="chs" role="group" aria-label="Chapter">${Object.entries(CAMPAIGN.CHAPTERS).map(([k, c]) => `<button data-ch="${k}" class="${k === chId ? 'on' : ''}" aria-pressed="${k === chId}" aria-label="Chapter ${c.no}, ${c.name}">${c.no}. ${c.tab || c.name}</button>`).join('')}</div>`;
  const MAPS = {
    hof: { img: 'map', alt: 'Map of the border country around Hof', sides: [['East Germany', 4, 5, '#a62820'], ['West Germany', 4, 24, '#1f5f99']], won: 'The wall at Mödlareuth is open.', lost: 'The wall at Mödlareuth still stands.', towns: [['Hof', 57.5, 46.5], ['Berg', 46, 27], ['Töpen', 60, 21], ['Naila', 11, 41], ['Hof airfield', 51, 57.5], ['Oberkotzau', 83, 58], ['Rehau', 90, 64], ['Schwarzenbach', 71, 71.5], ['Münchberg', 35, 85], ['Kornberg', 85, 90], ['Mödlareuth', 73, 11.6], ['Rudolphstein', 14, 14.5]] },
    baltic: { img: 'map_baltic', alt: 'Map of Faxe Bay, with the town of Faxe Ladeplads enlarged', sides: [['Denmark', 4, 5, '#1f5f99'], ['Faxe Bay', 62, 40, '#f7f2e4;text-shadow:none']], won: 'Faxe is free.', lost: 'Faxe is still theirs.', towns: BALTIC_TOWNS },
    norway: { img: 'map_norway', alt: 'Map of northern Norway from Evenes to the Lyngen fjord', sides: [['Norwegian Sea', 5, 14, '#f7f2e4;text-shadow:none'], ['Sweden', 78, 76, '#5f5a42']], won: 'The north still has an airfield.', lost: 'The last airfield in the north is theirs.', towns: NORWAY_TOWNS },
  }, MP = MAPS[chId];
  const KIND = { hold: 'Hold', capture: 'Capture', destroy: 'Destroy', breakout: 'Escape', naval: 'Sea battle' };
  const V = {
    map() {
      const D = Object.fromEntries(C.done.map((d) => [d[0], d[1]])), may = cur ? [...new Set([cur.win, cur.lose])].filter(Boolean) : [], path = C.done.map((d) => B[d[0]]).concat(cur ? [cur] : []), wins = C.done.filter((d) => d[1]).length;
      return top(tabs(), cur ? `Battle ${cur.n} of ${chap.last} · ${cur.when}` : 'Chapter over') + `<div class="map"><img src="./assets/campaign/${MP.img}.jpg" alt="${MP.alt}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${path.length > 1 ? `<polyline points="${path.map((m) => m.x + ',' + m.y).join(' ')}" fill="none" stroke="#1f5f99" stroke-width="4" vector-effect="non-scaling-stroke"/>` : ''}${may.map((i) => `<line x1="${cur.x}" y1="${cur.y}" x2="${B[i].x}" y2="${B[i].y}" stroke="#1f5f99" stroke-width="3" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
        ${MP.sides.map((t) => `<span class="side" style="left:${t[1]}%;top:${t[2]}%;color:${t[3]}">${t[0]}</span>`).join('')}${MP.towns.map((t) => `<span class="town" style="left:${t[1]}%;top:${t[2]}%">${t[0]}</span>`).join('')}
        ${Object.entries(B).filter(([i]) => i in D || i === C.at || may.includes(i)).map(([i, m]) => `<button class="pin ${i === C.at ? 'now' : i in D ? (D[i] ? 'win' : 'lose') : 'may'}" ${i === C.at ? 'data-v="brief"' : 'tabindex="-1"'} style="left:${m.x}%;top:${m.y}%" aria-label="${titleOf(i)}"><i>${m.n}</i></button>`).join('')}</div>
        <div class="pad next grow">${cur ? `<h1>${titleOf(C.at)}</h1>${C.done.length || sv ? '' : `<div class="seg" role="group" aria-label="Difficulty">${['easy', 'normal', 'hard'].map((d) => `<button data-diff="${d}" class="${d === C.diff ? 'on' : ''}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>`}<p>${cur.b}</p>`
          : `<h1>${wins} of ${C.done.length} battles won</h1><p>${C.done[C.done.length - 1][1] ? MP.won : MP.lost} ${armed.length} of ${C.p.length} platoons survived, ${C.p.filter((p) => p.n && level(p.xp) > 1).length} veteran or better.</p>`}</div>
        <div class="foot"><div class="two"><button class="alt" data-v="list">Your platoons</button>${sv ? `<button class="go" data-x="resume">Resume battle<br><small>Turn ${sv.turn}/${sv.maxTurn}</small></button>` : cur ? '<button class="go" data-v="brief">Briefing</button>' : (([k, c]) => `<button class="go" data-ch="${k}">Chapter ${c.no}</button>`)(Object.entries(CAMPAIGN.CHAPTERS)[chap.no % 3])}</div><div class="${C.done.length ? 'two' : ''}"><button class="txt" data-x="menu">Main menu</button>${C.done.length ? '<button class="txt" data-v="over">Start over</button>' : ''}</div></div><p class="cr pad">Map: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, ${chId === 'norway' ? 'Copernicus DEM © DLR, Airbus, ESA' : 'AWS Terrain Tiles'}.</p>`;
    },
    over: () => top('Start over', cur ? `Battle ${cur.n} of ${chap.last}` : chap.name) + `<div class="pad next grow"><h1>Start this chapter over?</h1><p>You lose its platoons, experience and medals. The other chapters stay as they are.</p></div><div class="foot"><button class="go" data-v="map">Keep playing</button><button class="alt" data-x="new">Erase and start over</button></div>`,
    brief() {
      const M = CAMPAIGN.missionOf(C), w = cur.win && cur.win !== cur.lose, s = CAMPAIGN.SUPPLY, hist = M.history ? M.history.replace(/https?:\/\/\S+/g, '').replace(/Source:\s*$/, '').replace(/\s*Verified place names:[^.]*\./, '').trim() : '';
      return hero(C.at, M.title, `${KIND[M.type]} · ${cur.when}`) + `<div class="pad next grow"><p>${cur.b}</p><p><b>Intel:</b> ${M.intel}</p>${campCarry(C).map((t) => `<p class="cy">${t}</p>`).join('')}<div class="fork">${sea ? `<div><b style="color:#2c6e38">Each ship sunk</b><span>It is missing at the beach tomorrow.</span></div><div><b style="color:#1f5f99">Each boat left</b><span>4 or more boats give you 2 missile strikes at the beach, 1 to 3 boats give you one.</span></div></div>` : `<div><b style="color:#2c6e38">If you win</b><span>Half your lost vehicles are repaired.${cur.win ? ` +${s.win} supply.` : ''}${w ? ` Next: <b>${titleOf(cur.win)}</b>.` : ''}</span></div><div><b style="color:#a62820">If you lose</b><span>No lost vehicles are repaired.${cur.win ? ` +${s.lose} supply.` : ''}${w ? ` Next: <b>${titleOf(cur.lose)}</b>.` : ''}</span></div></div>`}
        <p class="dim">${sea ? 'Your force: six missile boats and one Tornado strike.' : armed.length > CAMPAIGN.room(C) ? `The hill only has room for ${CAMPAIGN.room(C)} of your ${armed.length} platoons.` : `Your force: ${armed.length} platoons, ${armed.reduce((a, p) => a + p.n, 0)} vehicles, HQ, ${chId === 'hof' ? 'two truck sections' : 'trucks'}.`}${!sea && CAMPAIGN.fit(C) < 0.8 ? ' The Soviet force is smaller to match your losses.' : ''}</p></div>
        <div class="foot">${sv ? `<button class="go" data-x="resume">Resume battle, turn ${sv.turn}/${sv.maxTurn}</button><button class="alt" data-x="fight">Restart this battle</button>` : `<button class="go" ${armed.length > CAMPAIGN.room(C) ? 'data-v="pick">Pick your platoons' : `data-x="fight" ${armed.length ? '' : 'disabled'}>${sea ? 'To sea' : 'Place your units'}`} ▸</button>`}<div class="two"><button class="txt" data-v="map">Map</button><button class="txt" data-x="scene">Play the scene again</button></div></div>`;
    },
    pick() {                                 // small battlefields: who goes
      const on = CAMPAIGN.picked(C), max = CAMPAIGN.room(C), rifles = on.filter((i) => C.p[i].ty === 'INF').length;
      return top('Pick your platoons', `${on.length} of ${max} picked. The rest sit this one out.`) + `<div class="grow">${C.p.map((p, i) => (p.n ? `<button class="pl ${on.includes(i) ? '' : 'out'}" data-pick="${i}" aria-pressed="${on.includes(i)}">${img(p)}<span><b>${p.name}</b><small>${TY[p.ty].label} · ${RANK[level(p.xp)]}</small>${dots(p)}</span><span class="tick">${on.includes(i) ? '✓' : ''}</span></button>` : '')).join('')}</div>
        <div class="foot">${rifles ? '' : '<p><b>No rifle platoon picked. Only rifle platoons take objectives.</b></p>'}<button class="go" data-x="fight" ${on.length ? '' : 'disabled'}>Place your units ▸</button><button class="txt" data-v="brief">Briefing</button></div>`;
    },
    result() {
      if (C.last.sea) {
        const L = C.last, n = CAMPAIGN.strikes(C);
        return hero(L.id, L.win ? 'Victory' : 'Defeat', titleOf(L.id), NEON_CAMP_ART.stamp(L.win ? 'victory' : 'lost')) + `<div class="big"><div><b class="n">${L.sunk}</b><span>landing ships sunk</span></div><div><b class="n">${L.left}</b><span>on their way to Faxe</span></div><div><b class="n">${L.boats}</b><span>of your 6 boats left</span></div></div>
        <div class="pad next grow"><p class="radio"><b>Radio:</b> “${pick(radio[L.win ? 'sea_won' : 'sea_lost'], L.sunk)}”</p><p class="dim">${L.grade} · ${L.total} points</p><h2 style="margin-top:6px">At the beach tomorrow</h2><p>${L.left} landing ships instead of 9.</p><p>${n ? `${n} missile boat strike${n > 1 ? 's' : ''} for you.` : 'No missile boats to help you.'}</p></div>
        <div class="foot"><button class="go" data-v="map">Back to the map</button></div>`;
      }
      const L = C.last, show = C.p.filter((p) => p.r && (p.r.dead || p.r.up || p.r.md)).sort((a, b) => !!b.r.md - !!a.r.md || b.r.dead - a.r.dead || b.r.k - a.r.k);
      return hero(L.id, L.draw ? 'Draw' : L.win ? 'Victory' : 'Defeat', titleOf(L.id), L.draw ? '' : NEON_CAMP_ART.stamp(L.win ? (MISSIONS.find((m) => m.id === B[L.id].m).type === 'hold' ? 'held' : 'victory') : 'lost')) + `<div class="big"><div><b class="n">${L.kills}</b><span>enemy vehicles destroyed</span></div><div><b class="n">${L.hit}</b><span>of yours lost</span></div><div><b class="n">${L.back}</b><span>repaired</span></div></div>
        <div class="pad next" style="padding-bottom:8px">${L.draw ? '' : `<p class="radio"><b>Radio:</b> “${pick(radio[L.win ? 'battle_won' : 'battle_lost'], L.kills)}”</p>`}<p class="dim">${L.grade} · ${L.total} points</p><h2 style="margin-top:6px">Notable platoons</h2></div>
        <div class="grow">${show.map((p) => row(p, `<span class="ctag ${p.r.dead ? 'bad' : ''}">${p.r.dead ? 'Destroyed' : p.r.md || RANK[level(p.xp)]}</span>`, p.r.dead ? `${p.who} wounded` : `${p.r.k} kills${p.r.up ? `, now ${RANK[level(p.xp)].toLowerCase()}` : ''}`)).join('') || '<p class="pad">None.</p>'}<div class="pad">${planHtml(L.plan)}</div></div>
        <div class="foot"><button class="go" data-v="${C.at ? 'yard' : 'ending'}">${C.at ? `Repair yard · ${C.pts} points` : 'Chapter result'}</button></div>`;
    },
    yard() {
      const need = C.p.filter((p) => p.n < full(p)), ok = C.p.length - need.length;
      return top('Repair yard', C.last ? `After ${titleOf(C.last.id)}` : '') + `<img src="./assets/campaign/yard.jpg" alt="" style="display:block;width:100%;height:auto;aspect-ratio:780/345"><div class="pad"><p>New crews lower a platoon’s experience. Unspent points carry over.</p>${sv ? '<p><b>Closed during a battle.</b></p>' : ''}</div><div class="grow">${need.map((p) => { const i = C.p.indexOf(p), c = fixCost(p); return `<div class="pl ${p.n ? '' : 'gone'}"><button data-one="${i}" style="display:contents">${img(p)}<span><b>${p.name}</b><small>${p.n ? `${TY[p.ty].label} · ${RANK[level(p.xp)]}` : 'Destroyed. Rebuilds as green'}</small>${dots(p)}</span></button><button class="fix" data-fix="${i}" ${C.pts < c || sv ? 'disabled' : ''}>${p.n ? 'Add 1' : 'Rebuild'}<br><small>${c} points</small></button></div>`; }).join('') || '<p class="pad"><b>All platoons at full strength.</b></p>'}${ok && need.length ? `<p class="pad dim">${ok} other${ok > 1 ? 's' : ''} at full strength.</p>` : ''}</div><div class="foot"><button class="go" data-v="map">Back to the map</button></div>`;
    },
    list: () => top('Your platoons', `${armed.length} of ${C.p.length} in action`) + `<div class="grow">${C.p.map((p) => row(p, NEON_CAMP_ART.rankBadge(level(p.xp)), `${TY[p.ty].label} · ${RANK[level(p.xp)]}`)).join('')}</div><div class="foot"><div class="two"><button class="alt" data-v="yard">Repair yard</button><button class="go" data-v="map">Back to the map</button></div></div>`,
    one() {
      const p = C.p[arg.i], l = level(p.xp), nx = NEED[l + 1];
      return `<div style="background:#d3c69f;padding-top:env(safe-area-inset-top,0px)"><img src="./assets/units/${p.ty}.webp" alt="" style="display:block;width:100%;max-width:340px;height:auto;margin:auto"></div><div class="top" style="padding-top:10px"><div><h1 style="font-size:29px">${p.name}</h1><small style="font-size:15px">${p.unit}</small><small style="font-size:15px">${TY[p.ty].label} · ${p.who}</small></div><div class="rk" style="background:#f7f2e4;border-radius:4px;padding:5px;flex:none">${NEON_CAMP_ART.rankBadge(l).replace('<svg', '<svg width="40" height="40"')}</div></div>
        <div class="pad grow"><h2>${RANK[l]}</h2><p>${EFFECT[l]}</p><div class="bar"><i style="width:${nx ? Math.min(100, (p.xp - NEED[l]) / (nx - NEED[l]) * 100) : 100}%"></i></div><p class="dim" style="font-size:14px;margin:4px 0 8px">${nx ? `${nx - p.xp} XP to ${RANK[l + 1].toLowerCase()}. 1 per battle, 1 per kill.` : 'Top rank.'}</p>
        <div class="stat"><span>Vehicles</span><b>${p.n} of ${full(p)}</b></div><div class="stat"><span>Kills</span><b>${p.kills}</b></div><div class="stat"><span>Lost</span><b>${p.lost}</b></div>
        ${p.medals.map((m) => `<div class="medal">${MEDAL_ID[m.t] ? NEON_CAMP_ART.medal(MEDAL_ID[m.t]) : C.ch === 'norway' ? NO_MEDAL : DK_MEDAL}<span><b>${m.t}, ${m.who}</b><br>${m.text}</span></div>`).join('')}
        <h2 style="margin-top:18px">Battle record</h2><ul class="log">${p.log.map((x) => `<li><b>${x[0]}</b><br>${x[1]}</li>`).join('') || '<li>No battles yet.</li>'}</ul></div><div class="foot"><button class="go" data-v="${arg.from}">Back</button></div>`;
    },
  };
  if (!V[view] || ((view === 'brief' || view === 'pick') && !cur) || (view === 'result' && !C.last)) view = 'map';
  const el = mk('div', 'gCamp', `<div class="in">${V[view]()}</div>`); el.scrollTop = y0;
  setTimeout(() => { if (document.getElementById('gCamp') && window.__lt.pause) window.__lt.pause(); }, 50);
  const close = () => { el.remove(); window.__lt.resume && window.__lt.resume(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.fix !== undefined) { if (CAMPAIGN.fix(C, +d.fix)) campSave(C); campScreen('yard', null, true); }
    else if (d.pick !== undefined) {
      const on = CAMPAIGN.picked(C), i = +d.pick, k = on.indexOf(i);
      if (k >= 0) on.splice(k, 1); else if (on.length < CAMPAIGN.room(C)) on.push(i); else { el.querySelector('.top small').textContent = `${on.length} is the limit. Take one out first.`; return; }
      C.pick = { at: C.at, ids: on.sort((a, b) => a - b) }; campSave(C); campScreen('pick', null, true);
    }
    else if (d.one !== undefined) campScreen('one', { i: +d.one, from: view });
    else if (d.v) campScreen(d.v);
    else if (d.diff) { C.diff = d.diff; campSave(C); campScreen('map', null, true); }
    else if (d.x === 'new') { dropSave('camp'); campSave(CAMPAIGN.fresh(C.diff, chId)); campScreen('map'); }
    else if (d.ch) { if (d.ch !== chId) { campSet(d.ch); campScreen('map'); } }
    else if (d.x === 'scene') storyScene(C.at, !!(C.last && C.last.win), cur.when, () => {});
    else if (d.x === 'resume') { close(); resumeBattle('camp'); }
    else if (d.x === 'menu') { close(); clearGame(); menu(); }
    else if (d.x === 'fight') { const m = B[C.at].m; if ((MAP_OF[m] || 'saale') !== MAP_ID) { toGame(`m=${m}&camp=fight`); return; } close(); campFight(); }
  });
}
function campFight() {                       // puts the campaign's platoons on the map and starts the placing step
  const C = campLoad(); if (!C || !C.at) { campScreen(); return; }
  try { history.replaceState(null, '', location.pathname + '?camp=1&m=' + CAMPAIGN.BATTLES[C.at].m); } catch (e) {}
  campRun = C; const sea = CAMPAIGN.atSea(C); startGame(CAMPAIGN.BATTLES[C.at].m, C.diff, !sea, sea ? null : CAMPAIGN.force(C));
}
function campFinish(score) {                 // called by finish(): the battle's losses and kills go home with the platoons
  const C = campRun; campRun = null; const L = CAMPAIGN.settle(C, G, score, NEON_CAMP_TEXT.CITATIONS); L.plan = L.sea ? [] : enemyPlan(); if (!campSave(C)) banner('Not saved', 'Storage is blocked. Closing the page ends the campaign.', 4000);
  if (L.sea) { endScreen({ sea: true, win: L.win, sub: L.win ? score.gradeName : G.mission.title, text: `${L.sunk} landing ship${L.sunk === 1 ? '' : 's'} sunk. The other ${L.left} will be at the beach tomorrow.`, then: () => campScreen('result') }); return; }
  const esc = G.mission.type === 'breakout';
  if (L.draw) { endScreen({ draw: true, sub: score.drawWhy, text: 'Neither side won. Your lost vehicles are not repaired for free.', then: () => campScreen('result') }); return; }
  endScreen({ win: L.win, sub: L.win ? score.gradeName : G.mission.title, text: L.win ? (esc ? 'You are back over the Saale.' : 'You hold the field.') + ' Half your lost vehicles will be repaired.' : 'You lost the field and every wreck on it.', then: () => campScreen('result') });
}
