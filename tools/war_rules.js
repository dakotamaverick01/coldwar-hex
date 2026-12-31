/* ============================================================
   ONE WAR (31 Dec 2026): the three campaigns become one war of 14 days on one map. No screens here, so tools/sim_war.mjs can play whole wars. Screens: tools/war_screens.js.
   Saturday is Day 1. On Day 14 the peace talks open: what you hold that morning is what you keep (heldOf, ending).
   A round is one battle of yours. Rounds 0 and 1 are the morning and the evening of Day 1, at Hof only; from round 2 on the round is the day. Several places are attacked each day; you fight one battle, an officer fights the others.
   Days 1 to 9 tell the three stories (BATTLES in tools/campaign_rules.js, one battle a day on each front, win and loss lead to different ones). From then on places change hands: the battles x1 to x27 below.
   The odds shown for an officer are the odds rolled: whole tenths.
   W = { v, side, diff, r: round, stage: news | map | fight | night | ask | talks, pts: repair points for all fronts, c: { front: saved campaign C with C.war }, nx: { front: next story battle }, foe: { front: Soviet strength, 1 = as planned },
         held: { place: 1 ours, 0 theirs }, today: offers, pick: { ch, id }, help: front, night: reports, log, used: x battles that are over, flags, tale: lines for tomorrow's news }.
   Saved as af-war (tools/campaign_core.js). Never rename a battle, a place or a question: they are in saved wars.
   ============================================================ */
const X_BATTLES = {                          // no foe = the strength of the single battle. x, y: percent of the map of that front
  x18: { place: 'Hof', m: 18, x: 61, y: 46, at: '05:40', bg: 'e', b: 'They went around the city all week. Now they want it, and four hundred people are waiting for a train at the main station.' },
  x19: { place: 'Hof', m: 19, x: 61, y: 46, at: '07:00', bg: 'f', b: 'The city is theirs. Go in from the south, street by street, and take it back.' },
  x1: { place: 'the Saale crossing', m: 1, x: 63.1, y: 41.3, at: '08:30', bg: 'd', b: 'They want the crossing north of Hof again. Hold the bridge, the village and the hill road.' },
  x2: { place: 'the Saale crossing', m: 2, x: 63.1, y: 41.3, at: '06:40', bg: 'i', b: 'The crossing north of Hof is theirs. Take the bridge and the village back.' },
  x4: { place: 'the Saale crossing', m: 4, x: 63.1, y: 41.3, at: '13:30', bg: 'd', b: 'They are looking for a weak spot at the bend of the Saale. Hold the bridge, the south road and the hill road.' },
  x5: { place: 'Töpen', m: 5, x: 60, y: 24, at: '06:30', bg: 'i', b: 'Töpen lies on their road to the autobahn bridge. Take it, and they have to leave Rudolphstein.' },
  x3: { place: 'the Hof road', m: 3, x: 60, y: 47, at: '14:20', bg: 'c', b: 'A column is on the Hof road, on its way to the airfield. Stop it before it gets there.' },
  x8: { place: 'the airfield at Pirk', m: 8, x: 49.2, y: 51, at: '17:15', bg: 'b', b: 'They supply the whole front over the airfield. Destroy the convoy there, and they have to give it up.' },
  x9: { place: 'the airfield at Pirk', m: 9, x: 49.2, y: 51, at: '16:30', bg: 'c', b: 'Their tanks use the airfield as a road. Ambush them there, and it is ours again.' },
  x6: { place: 'the road north of Hof', m: 6, x: 60, y: 34, at: '17:40', bg: 'b', b: 'All their supply comes down one road. Destroy the convoy, and they are weaker at Hof.' },
  x10: { place: 'Oberkotzau', m: 10, x: 66.2, y: 58.4, at: '11:00', bg: 'e', b: 'They want the railway at Oberkotzau again. Keep the line open.' },
  x11: { place: 'Oberkotzau', m: 11, x: 66.2, y: 58.4, at: '06:40', bg: 'f', b: 'Oberkotzau is theirs, and the railway with it. Drive them out.' },
  x13: { place: 'the Kornberg', m: 13, x: 87.2, y: 83.5, at: '06:40', bg: 'j', b: 'They want the listening post on the Kornberg. Hold it and the ski lift for 8 turns.' },
  x14: { place: 'the Kornberg', m: 14, x: 87.2, y: 83.5, at: '16:30', bg: 'k', b: 'From the Kornberg they hear everything we say. Take the tower back.' },
  x15: { place: 'Münchberg', m: 15, x: 33.6, y: 78.5, at: '11:00', bg: 'l', b: 'Another regiment is coming down the autobahn. Hold Münchberg for 16 turns.' },
  x16: { place: 'Münchberg', m: 16, x: 33.6, y: 78.5, at: '08:30', bg: 'm', b: 'Münchberg is theirs, and the road to Nuremberg is open. Take the town back.' },
  x12: { place: 'Mödlareuth', m: 12, x: 55.1, y: 11.6, at: '07:10', bg: 'g', b: 'The wall at Mödlareuth still stands. Go through it and take the village.' },
  x20: { ch: 'baltic', place: 'the beach at Faxe', m: 20, x: 44.2, y: 65.7, at: '06:50', bg: 'bb', b: 'The second fleet is here. Hold the harbor, the beach houses and the station.' },
  x21: { ch: 'baltic', place: 'the harbor at Faxe', m: 21, x: 27.3, y: 76.2, at: '15:40', bg: 'bc', b: 'Part of the second fleet got ashore and wants the harbor. Hold it for 12 turns.' },
  x22: { ch: 'baltic', place: 'Faxe', m: 22, x: 20.4, y: 59.4, at: '09:10', bg: 'bd', b: 'Faxe is theirs, and more ships are on the way. Drive them back into the sea.' },
  x25: { ch: 'norway', place: 'Evenes', m: 25, x: 6.2, y: 79.4, at: '08:20', bg: 'na', b: 'They still hold the airfield at Evenes. Take it back within 14 turns.' },
  x26: { ch: 'norway', place: 'Oteren', m: 26, x: 82.4, y: 35.5, at: '13:10', bg: 'nc', b: 'Another column is on the shore road. Stop it at Oteren.' },
  x27: { ch: 'norway', place: 'Bardufoss', m: 27, x: 50.5, y: 46.8, at: '15:40', bg: 'nd', b: 'They are coming for Bardufoss again. Hold the airfield for 12 turns.' },
};
for (const [id, b] of Object.entries(X_BATTLES)) { b.n = 9; b.extra = true; b.foe = STRENGTH[b.m]; CAMPAIGN.BATTLES[id] = b; }

const WAR = (() => {
  const { BATTLES, SUPPLY } = CAMPAIGN, LAST = 14, DAY = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const FRONTS = {                            // x, y: percent of assets/briefing/front_war.webp (tools/war_map.py prints them). from: the round of its first story battle
    hof: { name: 'Hof', land: 'West Germany', who: 'Captain Whitlow', x: 42.3, y: 86.3, from: 0 },
    baltic: { name: 'Denmark', land: 'Faxe, on the Baltic', who: 'Captain Holm', x: 43.9, y: 66.5, from: 2 },
    norway: { name: 'Norway', land: 'the far north', who: 'Major Aamodt', x: 57.4, y: 10.4, from: 6 },
  };
  /* the places on the table on Day 14. hold: battles when they attack it, take: battles to win it back */
  const PLACES14 = {
    rud: { ch: 'hof', name: 'Rudolphstein', take: ['x5'], hold: [] }, saale: { ch: 'hof', name: 'the Saale crossing', hold: ['x4', 'x1'], take: ['x2'] }, city: { ch: 'hof', name: 'the city of Hof', hold: ['x18'], take: ['x19'] },
    pirk: { ch: 'hof', name: 'Hof airfield', hold: ['x3'], take: ['x9', 'x8'] }, ober: { ch: 'hof', name: 'Oberkotzau', hold: ['x10'], take: ['x11'] }, korn: { ch: 'hof', name: 'the Kornberg', hold: ['x13'], take: ['x14'] },
    muen: { ch: 'hof', name: 'Münchberg', hold: ['x15'], take: ['x16'] }, moed: { ch: 'hof', name: 'Mödlareuth', hold: [], take: ['x12'], theirs: true },
    beach: { ch: 'baltic', name: 'Faxe beach', hold: ['x20'], take: ['x22'] }, harbor: { ch: 'baltic', name: 'Faxe harbor', hold: ['x21'], take: ['x22'] }, town: { ch: 'baltic', name: 'Faxe', hold: [], take: ['x22'] },
    even: { ch: 'norway', name: 'Evenes', hold: [], take: ['x25'] }, skib: { ch: 'norway', name: 'Skibotn', hold: [], take: [] }, oter: { ch: 'norway', name: 'Oteren', hold: ['x26'], take: [] }, bard: { ch: 'norway', name: 'Bardufoss', hold: ['x27'], take: [] },
  };
  /* what a battle decides. gone: theirs when the battle begins, whatever happened before (the story says so) */
  const AT = { a: ['rud'], h: ['rud'], b: ['pirk'], c: ['pirk'], i: ['saale'], d: ['saale'], e: ['ober'], f: ['ober'], j: ['korn'], k: ['korn'], l: ['muen'], m: ['muen'], g: ['moed'], bb: ['beach'], bc: ['harbor'], bd: ['beach', 'harbor', 'town'], na: ['even'], nb: ['skib'], nc: ['oter'], nd: ['bard'],
    x5: ['rud'], x18: ['city'], x19: ['city'], x1: ['saale'], x2: ['saale'], x4: ['saale'], x3: ['pirk'], x8: ['pirk'], x9: ['pirk'], x10: ['ober'], x11: ['ober'], x13: ['korn'], x14: ['korn'], x15: ['muen'], x16: ['muen'], x12: ['moed'], x20: ['beach'], x21: ['harbor'], x22: ['beach', 'harbor', 'town'], x25: ['even'], x26: ['oter'], x27: ['bard'] };
  const GONE = { h: ['rud'], i: ['saale'], f: ['ober'], k: ['korn'], m: ['muen'], bd: ['beach', 'harbor', 'town'], na: ['even'] };
  const PTS = { start: 40, win: 45, draw: 30, lose: 15, officer: 10, help: 20 }, BASE = { easy: 6, normal: 5, hard: 4 };
  const dayOf = (r) => (r < 2 ? 1 : Math.min(LAST, r)), weekday = (r) => DAY[(dayOf(r) - 1) % 7], left = (W) => LAST - dayOf(W.r);
  const timeOf = (id) => BATTLES[id].at || BATTLES[id].when.split(', ')[1], whenOf = (W, id) => `${weekday(W.r)}, ${timeOf(id)}`;
  const mission = (id) => MISSIONS.find((m) => m.id === BATTLES[id].m), frontOf = (id) => BATTLES[id].ch || 'hof', storyRound = (id) => FRONTS[frontOf(id)].from + BATTLES[id].n - 1;
  const limit = (v) => Math.round(Math.max(0.6, Math.min(1.4, v)) * 100) / 100;

  function fresh(diff = 'normal', rand = Math.random) {
    const W = { v: 1, side: 'us', diff, r: 0, stage: 'map', pts: PTS.start, c: {}, nx: { hof: 'a', baltic: 'ba', norway: 'na' }, foe: { hof: 1, baltic: 1, norway: 1 }, held: {}, today: [], pick: null, help: null, night: [], log: [], used: [], flags: {}, tale: [] };
    for (const ch of Object.keys(FRONTS)) { const C = CAMPAIGN.fresh(diff, ch); C.war = 1; C.at = null; delete C.pro; W.c[ch] = C; }
    for (const [k, p] of Object.entries(PLACES14)) W.held[k] = p.theirs ? 0 : 1;
    morning(W, rand); return W;
  }
  /* what happens today. must: they attack or the story needs it, so an officer fights if you don't. The others wait for you */
  function morning(W, rand = Math.random) {
    const out = [], add = (id, must) => { if (id && !out.some((o) => o.id === id)) out.push({ ch: frontOf(id), id, must }); };
    for (const ch of Object.keys(FRONTS)) if (W.nx[ch] && storyRound(W.nx[ch]) === W.r) add(W.nx[ch], true);
    if (W.r === 8) add('x18', true);
    if (W.r >= 9 && W.r < LAST) {
      const free = (l) => l.find((id) => !W.used.includes(id) && !out.some((o) => o.id === id)), open = Object.entries(PLACES14).filter(([, p]) => !W.nx[p.ch]).map(([k, p]) => ({ k, p, v: W.foe[p.ch] + rand() * 0.6 })).sort((a, b) => b.v - a.v);
      const hits = open.filter((o) => W.held[o.k] && free(o.p.hold)), want = W.r === 9 ? 0 : W.r >= 12 ? 3 : 2;
      for (const far of [true, false]) for (const o of hits) if (out.length < want && free(o.p.hold) && (!far || !out.some((x) => x.ch === o.p.ch))) add(free(o.p.hold), true);      // two attacks, three on the last two days, on different fronts if they can
      let n = 0; for (const o of open) if (n < (out.length > 2 ? 0 : out.length > 1 ? 1 : 2) && !W.held[o.k] && free(o.p.take)) { add(free(o.p.take), false); n++; }
      if (out.length < 2 && !W.used.includes('x6')) add('x6', false);
      if (!out.length) { W.used = []; return morning(W, rand); }      // everything has been fought over once
    }
    for (const o of out) for (const k of GONE[o.id] || []) W.held[k] = 0;
    W.today = out; W.pick = null; W.help = null; W.night = [];
  }
  /* ---- the battle you fight ---- */
  function choose(W, id) { const o = W.today.find((x) => x.id === id), C = W.c[o.ch]; sendHelp(W, null); for (const c of Object.values(W.c)) c.at = null; W.pick = { ch: o.ch, id }; W.stage = 'fight'; C.at = id; C.diff = W.diff; C.press = W.foe[o.ch]; C.day = weekday(W.r); return C; }
  const others = (W) => W.today.filter((o) => o.must && !(W.pick && o.id === W.pick.id));
  /* chance of an officer, in tenths: difficulty, how strong they are there, how many of his vehicles still run, and your help */
  function odds(W, o, help = W.help === o.id) { const C = W.c[o.ch], v = BASE[W.diff] - 0.5 - (W.foe[o.ch] - 1) * 7 - (1 - CAMPAIGN.fit(C)) * 6 + (help ? 2.5 : 0); return Math.round(Math.max(1, Math.min(9, v))); }
  function sendHelp(W, id) { if (W.help) { W.pts += PTS.help; W.help = null; } if (id && W.pts >= PTS.help) { W.pts -= PTS.help; W.help = id; } }

  /* ---- after a battle, yours or an officer's: who holds the place, how strong they still are, what it changes elsewhere ---- */
  function result(W, id, win, you, part) {   // part = share of their vehicles destroyed
    const ch = frontOf(id), f0 = W.foe[ch]; for (const k of AT[id] || []) W.held[k] = win && id !== 'h' ? 1 : 0;      // h: the way out over the river, the bridge stays theirs
    W.foe[ch] = limit(f0 - part * 0.22 + (win ? -0.04 : 0.08)); if (id === 'x6' && win) W.foe.hof = limit(W.foe.hof - 0.12);
    if (BATTLES[id].extra) W.used.push(id);
    const say = []; if (id === 'bd' && win) { W.pts += 20; say.push('Ships can reach Denmark again: 20 more repair points.'); } if (id === 'na' && win) say.push('Jets fly from Evenes again.'); if (id === 'bb' && !win) say.push('They have a beach in Denmark now.');
    if ((id === 'j' || id === 'k') && win) { W.foe.norway = limit(W.foe.norway - 0.1); say.push('The tapes from the Kornberg name their targets in Norway. They will be weaker there.'); }
    const e = { r: W.r, ch, id, win, you, say }; W.log.push(e); return e;
  }
  function settled(W, C, L) {                // your battle is over; CAMPAIGN.settle has done the platoons
    const { id, ch } = W.pick; W.c[ch] = C; C.at = null; if (L.nx !== undefined) W.nx[ch] = L.nx; W.pts = C.pts;
    const e = result(W, id, L.win && !L.draw, true, L.sea ? L.sunk / 9 : L.part || 0); e.draw = !!L.draw; if (L.draw) for (const k of AT[id] || []) W.held[k] = GONE[id] || /^x(2|5|8|9|11|12|14|16|19|22|25)$/.test(id) || id === 'g' ? 0 : 1;      // a draw: the place stays with whoever had it
    if (C.memo) { e.memo = C.memo; delete C.memo; }
  }
  /* an officer's battle: rolled with the odds that were shown; his platoons lose vehicles and learn like yours */
  function officer(W, o, rand) {
    const C = W.c[o.ch], n = odds(W, o), win = rand() * 10 < n; C.at = o.id; let lost = 0; const M = mission(o.id);
    if (M.type === 'naval') { const sunk = win ? 4 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 3), boats = win ? 4 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 2), all = Array.from({ length: 9 }, (_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); C.sea.sunk = all.slice(0, sunk).sort((a, b) => a - b); C.sea.boats = boats; C.sea.names = ['Hammer', 'Suenson', 'Willemoes', 'Bille', 'Bredal', 'Sehested'].slice(0, boats); lost = 6 - boats; }
    else for (const i of CAMPAIGN.picked(C)) { const p = C.p[i]; let ko = 0; for (let k = 0; k < p.n; k++) if (rand() < (win ? 0.12 : 0.24)) ko++; const back = win ? Math.ceil(ko / 2) : 0, k = Math.floor(rand() * 2.4); p.n -= ko - back; p.lost += ko - back; p.kills += k; p.xp += 1 + k; lost += ko - back; p.log.push([M.title, `${FRONTS[o.ch].who} in command${ko ? `, ${ko} lost` : ''}`]); }
    for (const p of C.p) p.r = null;
    if (o.id === 'bc' && win) C.sea.quay = true; if (o.id === 'nc') C.no.esc = win ? Math.floor(rand() * 3) : 3 + Math.floor(rand() * 4);
    C.done.push([o.id, win, win ? 'Won by ' + FRONTS[o.ch].who.split(' ')[1] : 'Defeat']); if (BATTLES[o.id].extra) C.at = null; else { CAMPAIGN.next(C, win); W.nx[o.ch] = C.nx; }
    if (win) W.pts += PTS.officer; const e = result(W, o.id, win, false, win ? 0.25 : 0.12); e.n = n; e.lost = lost; e.helped = W.help === o.id; return e;
  }
  function night(W, rand = Math.random) {    // called once, right after your battle, so reloading the page changes nothing
    W.night = others(W).map((o) => officer(W, o, rand)); for (const ch of Object.keys(FRONTS)) W.foe[ch] = limit(W.foe[ch] + ((W.r < 9 ? 1 : 1.1) - W.foe[ch]) * 0.3);      // both sides bring up what they have: slowly back to the plan. In the last days Moscow sends its reserves
    W.stage = 'night'; const q = ASK[dayOf(W.r)]; W.ask = q && W.r > 1 && (!q.if || q.if(W)) ? dayOf(W.r) : 0;
  }
  function rest(W, rand) { W.pick = null; night(W, rand); }      // you fight nobody today: officers fight everything
  function dawn(W, rand) { W.ask = 0; W.r++; if (W.r >= LAST) { W.stage = 'talks'; W.today = []; return; } W.stage = W.r === 1 ? 'map' : 'news'; morning(W, rand); }

  /* ---- a question in the evening. do(W) -> the line that tells what came of it. Both answers cost something ---- */
  const mend = (W, ch, max) => { let n = 0; for (const p of W.c[ch].p) while (n < max && p.n && p.n < CAMPAIGN.full(p)) { p.n++; n++; } return n; };
  const join = (W, ch, ty) => { CAMPAIGN.recruit(W.c[ch], [[ty, 1]]); return W.c[ch].p[W.c[ch].p.length - 1].name; };
  const ASK = {
    2: { who: 'katrin_work', name: 'Katrin Wendt', job: 'Nurse, Hof hospital', text: 'We have sixty beds to move and no trucks. Can I have yours tonight?', opts: [
      { t: 'Send the trucks', s: 'Costs 15 repair points.', no: (W) => W.pts < 15, do: (W) => { W.pts -= 15; W.flags.katrin = 1; return 'The beds are out of Hof before morning. Katrin: “I will not forget this.”'; } },
      { t: 'I need them myself', s: 'Costs nothing now.', do: (W) => { W.flags.katrin = 0; return 'The hospital moves on foot. It takes all night.'; } }] },
    4: { who: 'sorokin_sure', name: 'General Sorokin', job: 'Soviet commander at Hof', text: 'Six quiet hours, Captain. We both have wounded lying out there.', opts: [
      { t: 'Accept', s: 'Up to 5 of your lost vehicles at Hof come back. Soviets there get stronger too.', do: (W) => { const n = mend(W, 'hof', 5); W.foe.hof = limit(W.foe.hof + 0.12); return `${n ? `${plural2(n, 'vehicle')} brought back.` : 'You had nothing to bring back.'} His trucks used the hours too.`; } },
      { t: 'Refuse', s: 'Nobody gets a rest.', do: () => 'The guns do not stop. Nobody gets stronger tonight.' }] },
    5: { if: (W) => W.flags.katrin === 1, note: true, who: 'katrin_work', name: 'Katrin Wendt', job: 'Nurse, Hof hospital', text: 'You sent me trucks on Sunday. Today I am sending you people. They are patched up, and they can drive.', opts: [{ t: 'Thank you', s: 'Up to 4 of your lost vehicles at Hof get new crews.', do: (W) => { const n = mend(W, 'hof', 4); if (!n) W.pts += 20; return n ? `${plural2(n, 'vehicle')} back in action at Hof.` : 'No vehicle needs them, so they help in the repair yards: 20 repair points.'; } }] },
    6: { who: 'whitlow_calm', name: 'Captain Whitlow', job: 'US cavalry, at Hof', text: 'One fresh platoon of M60 tanks has landed. Everybody wants it. Where does it go?', opts: ['hof', 'baltic', 'norway'].map((ch) => ({ t: FRONTS[ch].name, s: ch === 'baltic' ? 'Holm has old Centurions.' : ch === 'norway' ? 'Aamodt has the smallest force.' : 'The most places to lose.', do: (W) => `${join(W, ch, ch === 'norway' ? 'M60M' : 'M60')} is on its way.` })) },
    7: { if: (W) => W.c.hof.p.some((p) => p.ty === 'DDR' && p.n), who: 'wendt_firm', name: 'Colonel Wendt', job: 'East German army, on our side', text: 'One of my old regiments has stopped firing. Let me go and talk to them.', opts: [
      { t: 'Let him go', s: 'You lose his tanks for the rest of the war.', do: (W) => { for (const p of W.c.hof.p) if (p.ty === 'DDR') { p.n = 0; p.away = 1; } W.flags.stop = 1; W.foe.hof = limit(W.foe.hof - 0.25); return 'Wendt talks to them all night. In the morning their tanks stay parked. The Soviets at Hof are weaker.'; } },
      { t: 'Too risky', s: 'His tanks stay with you.', do: () => 'By morning the regiment has new officers. It fires again.' }] },
    11: { who: 'whitlow_tired', name: 'Captain Whitlow', job: 'US cavalry, at Hof', text: 'The last ammunition train of the war is here. The guns of one front can fire all night. Which one?', opts: ['hof', 'baltic', 'norway'].map((ch) => ({ t: FRONTS[ch].name, s: `Makes the Soviets there weaker.`, do: (W) => { W.foe[ch] = limit(W.foe[ch] - 0.2); return `The guns fire until dawn. The Soviets in ${ch === 'hof' ? 'front of Hof' : FRONTS[ch].name} are weaker.`; } })) },
  };
  const plural2 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function answer(W, i) { const q = ASK[W.ask], line = q.opts[i].do(W); W.tale = [line]; W.ask = 0; return line; }

  /* ---- the count ---- */
  const heldOf = (W, ch) => { const l = Object.entries(PLACES14).filter(([, p]) => !ch || p.ch === ch); return [l.filter(([k]) => W.held[k]).length, l.length]; };
  function ending(W) { const [n] = heldOf(W); return n >= 13 ? 'border' : W.flags.stop && n >= 10 ? 'refused' : n >= 7 ? 'line' : 'theirs'; }
  const strengthWord = (v) => (v < 0.8 ? 'weak' : v < 0.95 ? 'weakened' : v <= 1.05 ? 'at full strength' : v <= 1.2 ? 'strong' : 'very strong');
  return { LAST, FRONTS, PLACES14, AT, GONE, PTS, ASK, fresh, morning, choose, others, odds, sendHelp, settled, night, rest, dawn, answer, heldOf, ending, dayOf, weekday, left, whenOf, timeOf, mission, frontOf, strengthWord };
})();
