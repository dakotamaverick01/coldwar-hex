/* ============================================================
   CAMPAIGN RULES (no screens here, so tools/sim_campaign.mjs can play whole campaigns): eight battles in a week. Hof starts with 9 platoons, 13 from the second battle and 17 from the third (the owner, 25 Dec: "Yes, with smaller first battles").
   A win leads to one battle, a loss to another. Ids are kept in saved campaigns: never rename or reuse one.
   Three chapters: Hof (battles a to m), the Baltic coast (ba to bd) and Arctic Norway (na to nd). Each has its own force, map and saved campaign (CHAPTERS); C.ch says which one, a save without it is Hof.
   What the Baltic chapter carries over is in C.sea: { sunk: [numbers of the landing ships sunk], boats: missile boats left } from battle ba, quay: true when no ferry can use the harbor any more.
   In the war (C.war, tools/war_rules.js) the same battles are used, but the Soviets no longer shrink with your losses (planned), a win pays more than a loss, and C.nx instead of C.at holds the next story battle.
   What Norway carries over: a win at Evenes (na) brings the Marines and the F-16s, a loss at Skibotn (nb) makes the column at Oteren longer, and C.no.esc, the platoons that got past Oteren (nc), attack at Bardufoss.
   A platoon p = { ty, name, unit, who, n: vehicles, xp, kills, lost, medals, log }. The owner approved the mock-up on 21 Dec.
   ============================================================ */
const CAMPAIGN = (() => {
  const BATTLES = {                           // x, y: percent of assets/campaign/map.jpg (tools/campaign_map.py prints them)
    a: { place: 'Rudolphstein', foe: [0.96, 0.96, 0.9], m: 7, n: 1, x: 32.1, y: 13, when: 'Saturday, 07:40', bg: 'a', b: 'The 48 hours are up, and the last buses of refugees are still north of the river. Bring them over. Hold the bridge and the villages for 12 turns.', win: 'b', lose: 'h' },
    b: { place: 'the airfield at Pirk', foe: [1.19, 1.31, 1.08], m: 8, n: 2, x: 49.2, y: 51, when: 'Saturday, 17:15', bg: 'b', b: 'The bridge held, so their tanks went around you, west of Hof. Ambush the supply convoy that follows them. The controller is still in the tower.', win: 'i', lose: 'c' },
    h: { place: 'Rudolphstein', foe: [1.81, 1.75, 2.07], m: 17, n: 2, x: 34.5, y: 23, when: 'Saturday, 17:15', bg: 'h', b: 'The bridge is lost and you are cut off north of the river. Get half your units back over the Saale, and the ambulances with them.', win: 'i', lose: 'c' },
    i: { place: 'the Saale crossing', foe: [1.33, 1.32, 1.08], m: 2, n: 3, x: 53, y: 37, when: 'Sunday, 06:40', bg: 'i', b: 'They took the crossing north of Hof in the night, and the nurse Katrin Wendt is trapped in the village. Take it back, and the bridge with it.', win: 'd', lose: 'd' },
    c: { place: 'the airfield at Pirk', foe: [1.05, 1.24, 1.08], m: 9, n: 3, x: 41, y: 55, when: 'Sunday, 16:30', bg: 'c', b: 'A tank column is past Hof and heading for the refugee camps. Ambush it at the airfield.', win: 'd', lose: 'd' },
    d: { place: 'the Saale crossing', foe: [0.73, 0.81, 0.81], m: 1, n: 4, x: 63.1, y: 41.3, when: 'Monday, 08:30', bg: 'd', b: 'Wendt offered to give himself up. Moscow sent its main attack instead. Hold the bridge, the village and the hill road.', win: 'e', lose: 'f' },
    e: { place: 'Oberkotzau', foe: [0.74, 0.9, 0.87], m: 10, n: 5, x: 66.2, y: 58.4, when: 'Monday, 11:00', bg: 'e', b: 'The crossing held. The last trains out of Hof run through Oberkotzau, and new T-80s are coming for the line. Keep it open.', win: 'j', lose: 'k' },
    f: { place: 'Oberkotzau', foe: [1.41, 1.58, 1.38], m: 11, n: 5, x: 66.2, y: 58.4, when: 'Tuesday, 06:40', bg: 'f', b: 'They got past Hof in the night and cut the railway. Two trains are stuck in the city. Drive them out of Oberkotzau.', win: 'j', lose: 'k' },
    j: { place: 'the Kornberg', foe: [1.5, 1.34, 1.21], m: 13, n: 6, x: 87.2, y: 83.5, when: 'Wednesday, 06:40', bg: 'j', b: 'The listening post on the Kornberg has picked up something big. Hold it and the ski lift for 8 turns, until the message is out.', win: 'l', lose: 'm' },
    k: { place: 'the Kornberg', foe: [1.23, 2.4, 2.0], m: 14, n: 6, x: 87.2, y: 83.5, when: 'Wednesday, 16:30', bg: 'k', b: 'They have the listening post, and the tapes are still inside. Take the tower back.', win: 'l', lose: 'm' },
    l: { place: 'Münchberg', foe: [0.84, 0.85, 1.1], m: 15, n: 7, x: 33.6, y: 78.5, when: 'Thursday, 11:00', bg: 'l', b: 'A fresh regiment is coming down the autobahn. Behind you there is nothing but road. Hold Münchberg for 16 turns.', win: 'g', lose: 'g' },
    m: { place: 'Münchberg', foe: [1.16, 0.68, 0.72], m: 16, n: 7, x: 33.6, y: 78.5, when: 'Thursday, 08:30', bg: 'm', b: 'They have reached Münchberg, and the camps have to move again. Attack from the south and take the town back.', win: 'g', lose: 'g' },
    g: { place: 'Mödlareuth', foe: [1.18, 1.39, 0.95], m: 12, n: 8, x: 55.1, y: 11.6, when: 'Friday, 07:10', bg: 'g', b: 'People are trapped behind the wall at Mödlareuth, and Wendt knows the way in. Go through the wall and take the village.' },
    /* the Baltic coast: always all four battles, but what you did decides how strong the next one is */
    ba: { ch: 'baltic', place: 'Faxe Bay', m: 23, n: 1, x: 66.9, y: 51.8, when: 'Saturday, 05:10', bg: 'ba', b: 'Nine landing ships are on their way to Faxe. Your six missile boats wait under the cliffs. Every ship you sink stays away from the beach tomorrow.', win: 'bb', lose: 'bb' },
    bb: { ch: 'baltic', place: 'the beach at Faxe', foe: [1.5, 1.25, 1.06], m: 20, n: 2, x: 44.2, y: 65.7, when: 'Sunday, 06:50', bg: 'bb', b: 'The rest of the fleet lands at dawn. Hold the harbor, the beach houses and the station for 12 turns.', win: 'bc', lose: 'bc' },
    bc: { ch: 'baltic', place: 'the harbor at Faxe', foe: [1.24, 0.88, 0.67], m: 21, n: 3, x: 27.3, y: 76.2, when: 'Sunday, 15:40', bg: 'bc', b: 'They have a foothold in the west and want the harbor for their ferries. Hold the harbor, the station and the town for 12 turns.', win: 'bd', lose: 'bd' },
    bd: { ch: 'baltic', place: 'Faxe', foe: [1.82, 1.22, 1.04], m: 22, n: 4, x: 20.4, y: 59.4, when: 'Monday, 09:10', bg: 'bd', b: 'They took the harbor and the town in the night. Your brigade is here. Drive them back into the sea before the next fleet arrives.' },
    /* Arctic Norway: always all four battles too. foe: how strong the Soviets are for your force */
    na: { ch: 'norway', place: 'Evenes', foe: [1.26, 1.39, 0.91], m: 25, n: 1, x: 6.2, y: 79.4, when: 'Wednesday, 08:20', bg: 'na', b: 'Paratroopers hold the airfield at Evenes, and the Marines have nowhere to land. Take it back within 14 turns.', win: 'nb', lose: 'nb' },
    nb: { ch: 'norway', place: 'Skibotn', foe: [0.71, 0.72, 0.46], m: 24, n: 2, x: 91.7, y: 27.6, when: 'Thursday, 11:20', bg: 'nb', b: 'Their tanks are coming down the coast road. Hold Skibotn, where the road from Finland meets it, for 12 turns.', win: 'nc', lose: 'nc' },
    nc: { ch: 'norway', place: 'Oteren', foe: [0.75, 1, 0.7], m: 26, n: 3, x: 82.4, y: 35.5, when: 'Friday, 13:10', bg: 'nc', b: 'A long column is on the shore road. At Oteren it has to pass between the water and the mountain. Stop what you can.', win: 'nd', lose: 'nd' },
    nd: { ch: 'norway', place: 'Bardufoss', foe: [0.47, 0.67, 0.51], m: 27, n: 4, x: 50.5, y: 46.8, when: 'Saturday, 15:40', bg: 'nd', b: 'Bardufoss is the last airfield in the north, and what got past Oteren is on its way. Hold it for 12 turns.' },
  };
  const HOF_2 = [['M60', 1], ['M3', 1], ['DRAG', 1], ['M163', 1]], HOF_3 = [['M1', 1], ['M60', 1], ['ITV', 1], ['AH1', 1]];
  const CHAPTERS = {                          // first battle, number of battles, id of the closing scene (tools/story.js), the platoons, truck sections per battle (0 = as many as the mission has), leaders
    hof: { no: 1, name: 'Hof', title: 'Autumn Forge campaign', first: 'a', last: 8, end: 'end', force: [['M1', 2], ['M60', 1], ['M3', 1], ['ITV', 1], ['INF', 3], ['M106', 1]], trucks: 2,
      more: { b: HOF_2, h: HOF_2, i: HOF_3, c: HOF_3 } },
    baltic: { no: 2, name: 'Baltic coast', tab: 'Baltic', title: 'The Baltic coast', first: 'ba', last: 4, end: 'bend', nation: 'DK', force: [['CENT', 3], ['M41', 1], ['TOW', 2], ['INF', 5], ['M106', 2]], trucks: 0,
      more: { bc: [['CENT', 1], ['INF', 1]], bd: [['CENT', 3], ['M41', 1]] },      // fresh platoons that join before a battle
      leaders: ['Madsen', 'Kjær', 'Lund', 'Østergaard', 'Bech', 'Winther', 'Krogh', 'Skov', 'Mikkelsen', 'Juhl', 'Friis', 'Toft', 'Bruun', 'Dahl', 'Nygaard', 'Holst', 'Riis', 'Kofoed', 'Lauridsen', 'Vestergaard', 'Berg', 'Thygesen', 'Buch', 'Damgaard'] },
    norway: { no: 3, name: 'Norway', title: 'Arctic Norway', first: 'na', last: 4, end: 'nend', nation: 'NO', force: [['NLEO', 3], ['NM116', 2], ['TOW', 2], ['INF', 5], ['M106', 2]], trucks: 0,
      more: { nb: (won) => (won('na') ? [['MAR', 2], ['M60M', 1], ['AH1', 1]] : [['MAR', 1]]), nc: () => [['TOW', 1], ['INF', 1]], nd: () => [['NLEO', 1], ['MAR', 1]] },
      leaders: ['Hansen', 'Johansen', 'Nilsen', 'Bakken', 'Lien', 'Haugen', 'Moen', 'Solberg', 'Strøm', 'Aas', 'Fjeld', 'Myhre', 'Eide', 'Sandvik', 'Brekke', 'Nygård', 'Tangen', 'Rønning', 'Hovland', 'Karlsen', 'Vik', 'Ness', 'Berge', 'Dahle'] },
  };
  const chapter = (C) => CHAPTERS[C.ch] || CHAPTERS.hof;
  const NAMES = typeof NEON_CAMP_TEXT !== 'undefined' ? NEON_CAMP_TEXT.LEADERS.map((l) => (l.rank === 'SFC' ? 'Sgt. ' : 'Lt. ') + l.last) : null;
  const DK_LEADERS = CHAPTERS.baltic.leaders.map((n, i) => (i % 3 === 2 ? 'Sgt. ' : 'Lt. ') + n), NO_LEADERS = CHAPTERS.norway.leaders.map((n, i) => (i % 3 === 2 ? 'Sgt. ' : 'Lt. ') + n), MARINES = new Set(['MAR', 'M60M', 'AH1']);
  const leadersOf = (C, ty) => (C.ch === 'baltic' ? DK_LEADERS : C.ch === 'norway' && !MARINES.has(ty) ? NO_LEADERS : LEADERS), wonAt = (C) => (id) => C.done.some((d) => d[0] === id && d[1]);
  const moreAt = (C, at) => { const m = C.ch || C.grow ? (chapter(C).more || {})[at] : null; return typeof m === 'function' ? m(wonAt(C)) : m; };      // the platoons that join before a battle
  const LEADERS = NAMES || ['Reyes', 'Lindqvist', 'Okafor', 'Brandt', 'Hollis', 'Pruitt', 'Tanaka', 'Delgado', 'Whitcomb', 'Marsh', 'Kowalski', 'Boone', 'Ferrante', 'Yates', 'Sorensen', 'Gaines', 'McCray', 'Aldridge', 'Castellano', 'Hobbs', 'Varga', 'Strand', 'Pickett', 'Romero', 'Eklund', 'Dunn', 'Abbott', 'Ruiz', 'Fairchild', 'Lonergan'];
  const RANK = ['Green', 'Seasoned', 'Veteran', 'Elite'], NEED = [0, 5, 14, 28];      // experience: 1 for a battle, 1 for each vehicle knocked out
  const EFFECT = ['No bonus.', '+4% to hit.', '+8% to hit. Harder to shake.', '+12% to hit. Hard to shake, recovers faster.'];
  const SUPPLY = { start: 30, win: 45, lose: 45 }, FOE = { floor: 0.4, top: 1.9 };      // foe in BATTLES: later battles are harder, because by then your platoons are veterans
  const level = (xp) => (xp >= NEED[3] ? 3 : xp >= NEED[2] ? 2 : xp >= NEED[1] ? 1 : 0);
  const TY = makeRules(HX, new Map()).TYPES, full = (p) => TY[p.ty].n, unitCost = (p) => Math.max(1, Math.round(TY[p.ty].cost / TY[p.ty].n));
  function recruit(C, list) {                 // new platoons at full strength, numbered on from the ones already there
    for (const [ty, n] of list) for (let j = 0; j < n; j++) { const [name, unit] = OOB.name(ty, 'US', C.p.filter((p) => p.ty === ty).length, chapter(C).nation || 'US'), L = leadersOf(C, ty); C.p.push({ ty, name, unit, who: L[C.next++ % L.length], n: TY[ty].n, xp: 0, kills: 0, lost: 0, medals: [], log: [], r: null }); }
  }
  function fresh(diff = 'normal', ch = 'hof') {
    const C = { v: 1, diff, at: CHAPTERS[ch].first, done: [], pts: SUPPLY.start, p: [], next: 0, last: null }; if (ch === 'hof') C.pro = C.grow = 1;      // pro: offer the tutorial first (campaign_screens.js). grow: platoons join before battles 2 and 3; Hof campaigns saved before 25 Dec had all 17 from the start
    if (ch !== 'hof') C.ch = ch; if (ch === 'baltic') C.sea = { sunk: [], boats: 6, quay: false }; if (ch === 'norway') C.no = { esc: 0 };
    recruit(C, CHAPTERS[ch].force); return C;
  }
  const atSea = (C) => !!C.at && base(C).type === 'naval';
  const base = (C) => MISSIONS.find((m) => m.id === BATTLES[C.at].m);
  /* The small map has room for 12 platoons and two truck sections: the player picks who goes (C.pick), the rest sit it out. */
  const room = (C) => (base(C).size === 'Small' ? 12 : 99);
  function picked(C) {                        // indexes of the platoons that fight this battle
    const up = C.p.map((p, i) => i).filter((i) => C.p[i].n > 0), max = room(C); if (up.length <= max) return up;
    if (C.pick && C.pick.at === C.at) return C.pick.ids.filter((i) => up.includes(i)).slice(0, max);
    const val = (i) => { const p = C.p[i]; return (p.ty === 'INF' ? 100 : 0) + TY[p.ty].cost * (p.n / full(p)) * (1 + 0.1 * level(p.xp)); };      // suggestion: all rifle platoons (they take ground), then the strongest
    return up.sort((a, b) => val(b) - val(a)).slice(0, max).sort((a, b) => a - b);
  }
  /* The missions are balanced for a full force. The Soviets are cut to match what you have left (experience not counted), so losses hurt but one bad battle does not end the campaign. */
  /* Attachments (the owner, 25 Dec: "On loan for one battle"): your surviving platoons are the core, and for every battle the commander lends you a few points of extra units and strikes.
     They go home afterwards; the choice is made afresh each time. C.loan = { at, ids }. The Soviets are measured against the points, not against what you picked. */
  const LOAN = { hof: 40, baltic: 30, norway: 30 }, loanBase = (C) => (atSea(C) ? 0 : C.at === 'a' && C.grow ? 20 : base(C).size === 'Small' ? 25 : base(C).size === 'Big' ? 55 : LOAN[C.ch || 'hof']);
  const loanMore = (C) => (C.war && !atSea(C) ? Math.min(40, Math.round((planned(C) - own(C)) / 2)) : 0), loanPts = (C) => loanBase(C) + Math.max(0, loanMore(C));      // in the war: half of what you are short of comes as extra attachments
  const loan = (C) => (C.loan && C.loan.at === C.at ? C.loan.ids : []);
  const TRUCKS = ['M35', 'BV'], STRIKE = ['BOAT', 'F16'];      // the strikes earlier battles have earned you; an A-10 is an attachment
  const worth = (list) => list.reduce((s, t) => s + (TY[t] ? TY[t].cost : 14), 0);
  const foeAt = (C) => { const f = BATTLES[C.at].foe || 1; return Array.isArray(f) ? f[['easy', 'normal', 'hard'].indexOf(C.diff)] : f; }, own = (C) => picked(C).reduce((s, i) => s + TY[C.p[i].ty].cost * C.p[i].n / full(C.p[i]), 0);
  const planned = (C) => { const l = C.p.filter((p) => !p.away).map((p) => TY[p.ty].cost).sort((a, b) => b - a); return l.slice(0, room(C)).reduce((s, c) => s + c, 0) * 0.92; };      // what your force on this front should be worth by now
  const strength = (C) => { const M = base(C); return ((C.war ? planned(C) : own(C)) + worth(M.us.map((x) => x[0]).filter((t) => TRUCKS.includes(t) || STRIKE.includes(t))) + loanBase(C)) / worth(M.us.map((x) => x[0])); };
  const fit = (C) => C.p.reduce((s, p) => s + p.n, 0) / C.p.reduce((s, p) => s + (p.away ? 0 : full(p)), 0);      // share of your vehicles still running
  function missionOf(C) {
    if (atSea(C)) return base(C);
    const M = C.ch === 'baltic' ? coastal(C) : C.ch === 'norway' ? northern(C) : base(C), keep = Math.max(FOE.floor, Math.min(FOE.top, strength(C) * foeAt(C) * (C.war ? C.press || 1 : 1)));
    return { ...M, foe: [keep, keep, keep] };      // every wave thinner or thicker: scaleForce in tools/game_rules.js
  }
  /* the Faxe missions as the battles before have left them */
  const strikes = (C) => (C.sea.boats > 3 ? 2 : C.sea.boats > 0 ? 1 : 0);
  function coastal(C) {
    const M = base(C), L = { ...M.landing }, lost = C.done.length > 1 && !C.done[C.done.length - 1][1];
    if (C.at === 'bb') L.waves = FLEET.map((s, i) => ({ ...s, no: i })).filter((s) => s.no > 8 || !C.sea.sunk.includes(s.no)).sort((a, b) => a.turn - b.turn);
    if (C.at === 'bc' && lost) L.waves = L.waves.concat({ turn: 3, beach: 'West beach', ship: 'LST', load: ['T72', 'BTR'] });      // the beach is theirs: one more ship gets through
    if (C.at === 'bd' && C.sea.quay) L.ferry = { ...L.ferry, cut: true };
    const intel = C.at === 'bd' && C.sea.quay ? 'Naval infantry in the houses, T-55s and T-72s behind them, mines on the roads.' : M.intel, events = M.events.map((e) => (e.id === 'boat' ? { ...e, say: e.say.replace('Sehested', 'Norby') } : e));      // a boat that was not in the bay
    return { ...M, intel, events, boats: (C.sea.names || []).slice(0, strikes(C)).concat('Norby'), landing: L, us: M.us.filter((x) => x[0] !== 'BOAT').concat(Array(strikes(C)).fill(['BOAT', ''])) };
  }
  /* the Norwegian missions as the battles before have left them */
  const jets = (C) => ({ na: 1, nc: wonAt(C)('na') ? 1 : 0, nd: wonAt(C)('na') ? 2 : 0, x25: 1, x26: wonAt(C)('na') ? 1 : 0, x27: wonAt(C)('na') ? 1 : 0 }[C.at] || 0);
  function northern(C) {
    const M = base(C), won = wonAt(C), us = M.us.filter((x) => x[0] !== 'F16').concat(Array(jets(C)).fill(['F16', ''])); let su = M.su, events = M.events;
    if (C.at === 'nb' && !won('na')) events = events.filter((e) => e.id !== 'tanks');      // no runway, no Marine tanks
    if (C.at === 'nc' && !won('nb')) su = su.concat([['T72', 2], ['BMP', 2], ['MTLB', 3]]);
    if (C.at === 'nd') { let cut = 3; su = su.filter((x) => !(x[1] === 2 && x[0] === 'T72')).filter((x) => !(x[1] === 2 && x[0] === 'BMP' && cut-- > 0)).concat(Array.from({ length: Math.min(6, C.no.esc) }, (_, i) => [i % 2 ? 'BMP' : 'T72', 2])); }
    return { ...M, us, su, events };
  }
  /* the nine landing ships of the sea battle, in the order they sail there, and what each of them brings to the beach (missions 23 and 20). Then three hovercraft, which the boats never met */
  const FLEET = [
    { turn: 2, beach: 'main', ship: 'LST', load: ['T55N', 'T55N'] }, { turn: 2, beach: 'side', ship: 'LST', load: ['T55N', 'BTR'] }, { turn: 4, beach: 'main', ship: 'LST', load: ['T72', 'BTR'] },
    { turn: 4, beach: 'side', ship: 'LST', load: ['T55N', 'T55N'] }, { turn: 6, beach: 'main', ship: 'LST', load: ['T72', 'T72'] }, { turn: 6, beach: 'side', ship: 'LST', load: ['T72', 'BMP'] },
    { turn: 8, beach: 'main', ship: 'LST', load: ['T72', 'BMP'] }, { turn: 8, beach: 'side', ship: 'LST', load: ['T72', 'BMP'] }, { turn: 8, beach: 'main', ship: 'LST', load: ['T72', 'T72'] },
    { turn: 3, beach: 'main', ship: 'HOV', load: ['BTR', 'BTR'] }, { turn: 5, beach: 'West road', ship: 'HOV', load: ['BTR', 'BTR'], skip: 'easy' }, { turn: 6, beach: 'side', ship: 'HOV', load: ['BTR', 'BTR'] },
  ];
  /* what goes on the map: every platoon with vehicles left, two truck sections, and the mission's air strikes. HQ is added by setupMission */
  const force = (C) => picked(C).map((i) => C.p[i].ty).concat(Array(chapter(C).trucks || base(C).us.filter((x) => TRUCKS.includes(x[0])).length).fill(C.ch === 'norway' ? 'BV' : 'M35'), missionOf(C).us.map((x) => x[0]).filter((t) => STRIKE.includes(t)), loan(C));
  function man(C, G) {                        // hands each unit on the map to its platoon. Call right after setupMission
    const left = picked(C).map((i) => ({ p: C.p[i], i }));
    for (const u of G.units) {
      if (u.side !== 'US' || u.extra) continue; const k = left.findIndex((x) => x.p.ty === u.type); if (k < 0) continue;
      const { p, i } = left.splice(k, 1)[0]; Object.assign(u, { pid: i, hp: p.n, hp0: p.n, vet: level(p.xp), call: p.name, unit: p.unit, who: p.who });
    }
    const seen = {};                          // the rest is on loan: numbered on from your own platoons, so no name comes twice
    for (const u of G.units) if (u.side === 'US' && u.pid === undefined && !u.extra && !u.ty.hq && !u.ty.truck) { const [name, unit] = OOB.name(u.type, 'US', C.p.filter((p) => p.ty === u.type).length + (seen[u.type] = (seen[u.type] || 0) + 1) - 1, chapter(C).nation || 'US'); Object.assign(u, { call: name, unit, loan: true }); }
  }
  const pay = (C, win, draw) => (C.war ? (draw ? 30 : win ? 45 : 15) : win ? SUPPLY.win : SUPPLY.lose);
  function next(C, win) {
    if (!C.war) { C.at = BATTLES[C.at][win ? 'win' : 'lose'] || null; join(C); return; }
    if (!BATTLES[C.at].extra) { C.nx = BATTLES[C.at][win ? 'win' : 'lose'] || null; C.at = C.nx; join(C); } C.at = null;
  }
  function settleSea(C, G, score) {           // after the battle in the bay: the ships that will be missing tomorrow, and the boats that come home
    const id = C.at, win = score.grade > 0, ships = G.units.filter((u) => u.type === 'LS'), gain = pay(C, win); for (const p of C.p) p.r = null;
    C.sea.sunk = ships.map((u, i) => (u.alive ? -1 : i)).filter((i) => i >= 0); C.sea.boats = G.units.filter((u) => u.side === 'US' && u.alive).length; C.sea.names = G.units.filter((u) => u.side === 'US' && u.alive).map((u) => u.call);
    C.pts += gain; C.done.push([id, win, score.gradeName]); C.last = { id, win, grade: score.gradeName, total: score.total, sea: true, sunk: C.sea.sunk.length, left: ships.length - C.sea.sunk.length, boats: C.sea.boats, gain }; next(C, win); C.last.nx = C.nx; return C.last;
  }
  const broken = (G) => { const l = G.units.filter((u) => u.side === 'SU' && !u.late), n = l.reduce((s, u) => s + u.ty.n, 0); return n ? l.reduce((s, u) => s + (u.escaped ? 0 : u.ty.n - Math.max(0, u.alive ? u.hp : 0)), 0) / n : 0; };      // share of their vehicles knocked out
  function settle(C, G, score, cites) {              // after the battle: losses, repairs, experience, one medal, supply, next battle
    if (atSea(C)) return settleSea(C, G, score);
    const id = C.at, B = BATTLES[id], M = base(C), win = score.grade > 0; let kills = 0, hit = 0, back = 0;
    for (const p of C.p) p.r = null;
    for (const u of G.units) {
      if (u.pid === undefined) continue; const p = C.p[u.pid], ko = u.hp0 - u.hp, k = u.kc || 0, b = win && !score.draw ? Math.ceil(ko / 2) : 0 /* a draw: the story goes on as after a win, but no free repairs */, was = level(p.xp);
      p.n = u.hp + b; p.lost += ko - b; p.kills += k; p.xp += 1 + k; kills += k; hit += ko; back += b;
      p.r = { ko, back: b, k, up: level(p.xp) > was, md: '', dead: !p.n };
      p.log.push([M.title, (k ? `${k} kill${k > 1 ? 's' : ''}` : 'No kills') + (ko ? `, ${ko} lost` : ', no losses') + (b ? `, ${b} repaired` : '')]);
    }
    const best = C.p.filter((p) => p.r && p.n && p.r.k >= 4).sort((x, y) => y.r.k - x.r.k)[0];
    if (best) { const dk = C.ch === 'baltic' || (C.ch === 'norway' && !MARINES.has(best.ty)), t = best.r.md = dk ? 'Medal for bravery' : best.r.k >= 14 ? 'Silver Star' : 'Bronze Star', L = cites ? cites[dk ? 'army_commendation' : t === 'Silver Star' ? 'silver_star' : 'bronze_star'].filter((x) => M.type === 'hold' || !/defen[sd]|held|holding|halt|blunt/i.test(x)) : ['']; best.medals.push({ t, who: best.who, text: L[(best.r.k + C.done.length) % L.length].replace(/\{leader\}/g, best.who).replace(/\{platoon\}/g, best.name).replace(/\{place\}/g, B.place).replace(/\{kills\}/g, best.r.k) }); best.log[best.log.length - 1][1] += `. ${best.r.md} for ${best.who}`; }
    if (id === 'bc' && (win || (G.landing && G.landing.ferry.cut))) C.sea.quay = true;      // held: the quay is blown up when you leave it in the night
    if (id === 'nc') C.no.esc = G.escaped || 0;
    const gain = pay(C, win, score.draw); C.pts += gain; C.done.push([id, win, score.gradeName]);
    C.last = { id, win, draw: !!score.draw, grade: score.gradeName, total: score.total, kills: score.vehicles ?? kills, hit, back, gain, part: broken(G) }; next(C, win); C.last.nx = C.nx;
    return C.last;
  }
  /* Colonel Wendt's East German T-55s join after the main attack (battle d), once. The story says so: tools/story.js */
  function join(C) {
    recruit(C, moreAt(C, C.at) || []); if (C.ch) return;
    if (!C.at || !C.done.some((d) => d[0] === 'd') || C.p.some((p) => p.ty === 'DDR')) return; const [name, unit] = OOB.name('DDR', 'US', 0);
    C.p.push({ ty: 'DDR', name, unit, who: 'Capt. Albrecht', n: TY.DDR.n, xp: NEED[1], kills: 0, lost: 0, medals: [], log: [], r: null });
  }
  const fixCost = (p) => (p.n ? unitCost(p) : TY[p.ty].cost);
  function fix(C, i) {                        // one new vehicle with a new crew thins out the experience; a destroyed platoon starts again as green
    const p = C.p[i], c = fixCost(p); if (p.away || p.n >= full(p) || C.pts < c) return false; C.pts -= c;
    if (p.n) { p.xp = Math.round(p.xp * p.n / (p.n + 1)); p.n++; }
    else { p.n = full(p); p.xp = 0; p.medals = []; p.who = p.ty === 'DDR' ? 'Lt. Brandt' : leadersOf(C, p.ty)[C.next++ % leadersOf(C, p.ty).length]; p.log.push(['Repair yard', `Rebuilt with new crews under ${p.who}`]); }
    return true;
  }
  return { next, recruit, loanMore, base, BATTLES, CHAPTERS, FLEET, loanPts, loan, chapter, atSea, strikes, jets, moreAt, room, picked, RANK, NEED, EFFECT, SUPPLY, TY, level, full, fresh, missionOf, strength, fit, force, man, settle, fix, fixCost };
})();
