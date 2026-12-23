/* ============================================================
   CAMPAIGN RULES (no screens here, so tools/sim_campaign.mjs can play whole campaigns): eight battles in a week, the same 17 platoons.
   A win leads to one battle, a loss to another. Ids are kept in saved campaigns: never rename or reuse one.
   A platoon p = { ty, name, unit, who, n: vehicles, xp, kills, lost, medals, log }. The owner approved the mock-up on 21 Dec.
   ============================================================ */
const CAMPAIGN = (() => {
  const BATTLES = {                           // x, y: percent of assets/campaign/map.jpg (tools/campaign_map.py prints them)
    a: { place: 'Rudolphstein', foe: 0.9, m: 7, n: 1, x: 32.1, y: 13, when: 'Saturday, 07:40', bg: 'a', b: 'The 48 hours are up, and the last refugees are still on the road behind you. Hold the bridge and the villages for 12 turns.', win: 'b', lose: 'h' },
    b: { place: 'the airfield at Pirk', m: 8, n: 2, x: 49.2, y: 51, when: 'Saturday, 17:15', bg: 'b', b: 'The bridge held, so their tanks went around you, west of Hof. Ambush the supply convoy that follows them.', win: 'i', lose: 'c' },
    h: { place: 'Rudolphstein', m: 17, n: 2, x: 34.5, y: 23, when: 'Saturday, 17:15', bg: 'h', b: 'The bridge is lost and you are cut off north of the river. Get half your units back over the Saale.', win: 'i', lose: 'c' },
    i: { place: 'the Saale crossing', foe: 1.1, m: 2, n: 3, x: 53, y: 37, when: 'Sunday, 06:40', bg: 'i', b: 'They took the crossing north of Hof in the night, and the hospital is still being emptied. Take the bridge and the village back.', win: 'd', lose: 'd' },
    c: { place: 'the airfield at Pirk', m: 9, n: 3, x: 41, y: 55, when: 'Sunday, 16:30', bg: 'c', b: 'A tank column is past Hof and heading for the refugee camps. Ambush it at the airfield.', win: 'd', lose: 'd' },
    d: { place: 'the Saale crossing', m: 1, n: 4, x: 63.1, y: 41.3, when: 'Monday, 08:30', bg: 'd', b: 'Wendt offered to give himself up. Moscow sent its main attack instead. Hold the bridge, the village and the hill road.', win: 'e', lose: 'f' },
    e: { place: 'Oberkotzau', m: 10, n: 5, x: 66.2, y: 58.4, when: 'Monday, 11:00', bg: 'e', b: 'The crossing held. The last trains out of Hof run through Oberkotzau, and new T-80s are coming for the line. Keep it open.', win: 'j', lose: 'k' },
    f: { place: 'Oberkotzau', m: 11, n: 5, x: 66.2, y: 58.4, when: 'Tuesday, 06:40', bg: 'f', b: 'They got past Hof in the night and cut the railway. Two trains are stuck in the city. Drive them out of Oberkotzau.', win: 'j', lose: 'k' },
    j: { place: 'the Kornberg', foe: 1.1, m: 13, n: 6, x: 87.2, y: 83.5, when: 'Wednesday, 06:40', bg: 'j', b: 'The listening post on the Kornberg has picked up something big. Hold it and the ski lift for 8 turns, until the message is out.', win: 'l', lose: 'm' },
    k: { place: 'the Kornberg', foe: 1.1, m: 14, n: 6, x: 87.2, y: 83.5, when: 'Wednesday, 16:30', bg: 'k', b: 'They have the listening post, and the tapes are still inside. Take the tower back.', win: 'l', lose: 'm' },
    l: { place: 'Münchberg', foe: 1.15, m: 15, n: 7, x: 33.6, y: 78.5, when: 'Thursday, 11:00', bg: 'l', b: 'A fresh regiment is coming down the autobahn. Behind you there is nothing but road. Hold Münchberg for 16 turns.', win: 'g', lose: 'g' },
    m: { place: 'Münchberg', foe: 1.05, m: 16, n: 7, x: 33.6, y: 78.5, when: 'Thursday, 08:30', bg: 'm', b: 'They have reached Münchberg, and the camps have to move again. Attack from the south and take the town back.', win: 'g', lose: 'g' },
    g: { place: 'Mödlareuth', foe: 1.1, m: 12, n: 8, x: 55.1, y: 11.6, when: 'Friday, 07:10', bg: 'g', b: 'People are trapped behind the wall at Mödlareuth, and Wendt knows the way in. Go through the wall and take the village.' },
  }, LAST = 8;
  const FORCE = [['M1', 3], ['M60', 3], ['M3', 2], ['ITV', 2], ['INF', 3], ['DRAG', 1], ['M106', 1], ['M163', 1], ['AH1', 1]], TRUCKS = 2;
  const NAMES = typeof NEON_CAMP_TEXT !== 'undefined' ? NEON_CAMP_TEXT.LEADERS.map((l) => (l.rank === 'SFC' ? 'Sgt. ' : 'Lt. ') + l.last) : null;
  const LEADERS = NAMES || ['Reyes', 'Lindqvist', 'Okafor', 'Brandt', 'Hollis', 'Pruitt', 'Tanaka', 'Delgado', 'Whitcomb', 'Marsh', 'Kowalski', 'Boone', 'Ferrante', 'Yates', 'Sorensen', 'Gaines', 'McCray', 'Aldridge', 'Castellano', 'Hobbs', 'Varga', 'Strand', 'Pickett', 'Romero', 'Eklund', 'Dunn', 'Abbott', 'Ruiz', 'Fairchild', 'Lonergan'];
  const RANK = ['Green', 'Seasoned', 'Veteran', 'Elite'], NEED = [0, 5, 14, 28];      // experience: 1 for a battle, 1 for each vehicle knocked out
  const EFFECT = ['No bonus.', '+4% to hit.', '+8% to hit. Harder to shake.', '+12% to hit. Hard to shake, recovers faster.'];
  const SUPPLY = { start: 30, win: 45, lose: 45 }, FOE = { floor: 0.45, edge: 1.0, top: 1.3 };      // foe in BATTLES: later battles are harder, because by then your platoons are veterans
  const level = (xp) => (xp >= NEED[3] ? 3 : xp >= NEED[2] ? 2 : xp >= NEED[1] ? 1 : 0);
  const TY = makeRules(HX, new Map()).TYPES, full = (p) => TY[p.ty].n, unitCost = (p) => Math.max(1, Math.round(TY[p.ty].cost / TY[p.ty].n));
  function fresh(diff = 'normal') {
    let k = 0; const p = FORCE.flatMap(([ty, n]) => Array.from({ length: n }, (_, i) => { const [name, unit] = OOB.name(ty, 'US', i); return { ty, name, unit, who: LEADERS[k++ % LEADERS.length], n: TY[ty].n, xp: 0, kills: 0, lost: 0, medals: [], log: [], r: null }; }));
    return { v: 1, diff, at: 'a', done: [], pts: SUPPLY.start, p, next: k, last: null };
  }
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
  const worth = (list) => list.reduce((s, t) => s + (TY[t] ? TY[t].cost : 14), 0);
  const strength = (C) => { const M = base(C); return (picked(C).reduce((s, i) => s + TY[C.p[i].ty].cost * C.p[i].n / full(C.p[i]), 0) + worth(M.us.map((x) => x[0]).filter((t) => t === 'M35' || t === 'A10'))) / worth(M.us.map((x) => x[0])); };
  const fit = (C) => C.p.reduce((s, p) => s + p.n, 0) / C.p.reduce((s, p) => s + full(p), 0);      // share of your vehicles still running
  function missionOf(C) {
    const M = base(C), keep = Math.max(FOE.floor, Math.min(FOE.top, strength(C) * FOE.edge * (BATTLES[C.at].foe || 1))), su = []; let acc = 0;
    for (const x of M.su) { if (TY[x[0]].hq || TY[x[0]].truck) { su.push(x); continue; } const was = Math.floor(acc + 1e-6); acc += keep; for (let i = was; i < Math.floor(acc + 1e-6); i++) su.push(x); }
    return { ...M, su, easyDrop: Math.round((M.easyDrop || 0) * keep) };
  }
  /* what goes on the map: every platoon with vehicles left, two truck sections, and the mission's air strikes. HQ is added by setupMission */
  const force = (C) => picked(C).map((i) => C.p[i].ty).concat(Array(TRUCKS).fill('M35'), missionOf(C).us.map((x) => x[0]).filter((t) => t === 'A10'));
  function man(C, G) {                        // hands each unit on the map to its platoon. Call right after setupMission
    const left = picked(C).map((i) => ({ p: C.p[i], i }));
    for (const u of G.units) {
      if (u.side !== 'US') continue; const k = left.findIndex((x) => x.p.ty === u.type); if (k < 0) continue;
      const { p, i } = left.splice(k, 1)[0]; Object.assign(u, { pid: i, hp: p.n, hp0: p.n, vet: level(p.xp), call: p.name, unit: p.unit, who: p.who });
    }
  }
  function settle(C, G, score, cites) {              // after the battle: losses, repairs, experience, one medal, supply, next battle
    const id = C.at, B = BATTLES[id], M = base(C), win = score.grade > 0; let kills = 0, hit = 0, back = 0;
    for (const p of C.p) p.r = null;
    for (const u of G.units) {
      if (u.pid === undefined) continue; const p = C.p[u.pid], ko = u.hp0 - u.hp, k = u.kc || 0, b = win ? Math.ceil(ko / 2) : 0, was = level(p.xp);
      p.n = u.hp + b; p.lost += ko - b; p.kills += k; p.xp += 1 + k; kills += k; hit += ko; back += b;
      p.r = { ko, back: b, k, up: level(p.xp) > was, md: '', dead: !p.n };
      p.log.push([M.title, (k ? `${k} kill${k > 1 ? 's' : ''}` : 'No kills') + (ko ? `, ${ko} lost` : ', no losses') + (b ? `, ${b} repaired` : '')]);
    }
    const best = C.p.filter((p) => p.r && p.n && p.r.k >= 4).sort((x, y) => y.r.k - x.r.k)[0];
    if (best) { const t = best.r.md = best.r.k >= 14 ? 'Silver Star' : 'Bronze Star', L = cites ? cites[t === 'Silver Star' ? 'silver_star' : 'bronze_star'].filter((x) => M.type === 'hold' || !/defen[sd]|held|holding|halt|blunt/i.test(x)) : ['']; best.medals.push({ t, who: best.who, text: L[(best.r.k + C.done.length) % L.length].replace(/\{leader\}/g, best.who).replace(/\{platoon\}/g, best.name).replace(/\{place\}/g, B.place).replace(/\{kills\}/g, best.r.k) }); best.log[best.log.length - 1][1] += `. ${best.r.md} for ${best.who}`; }
    const gain = win ? SUPPLY.win : SUPPLY.lose; C.pts += gain; C.done.push([id, win, score.gradeName]);
    C.last = { id, win, grade: score.gradeName, total: score.total, kills: score.vehicles ?? kills, hit, back, gain }; C.at = B[win ? 'win' : 'lose'] || null; join(C);
    return C.last;
  }
  /* Colonel Wendt's East German T-55s join after the main attack (battle d), once. The story says so: tools/story.js */
  function join(C) {
    if (!C.at || !C.done.some((d) => d[0] === 'd') || C.p.some((p) => p.ty === 'DDR')) return; const [name, unit] = OOB.name('DDR', 'US', 0);
    C.p.push({ ty: 'DDR', name, unit, who: 'Capt. Albrecht', n: TY.DDR.n, xp: NEED[1], kills: 0, lost: 0, medals: [], log: [], r: null });
  }
  const fixCost = (p) => (p.n ? unitCost(p) : TY[p.ty].cost);
  function fix(C, i) {                        // one new vehicle with a new crew thins out the experience; a destroyed platoon starts again as green
    const p = C.p[i], c = fixCost(p); if (p.n >= full(p) || C.pts < c) return false; C.pts -= c;
    if (p.n) { p.xp = Math.round(p.xp * p.n / (p.n + 1)); p.n++; }
    else { p.n = full(p); p.xp = 0; p.medals = []; p.who = p.ty === 'DDR' ? 'Lt. Brandt' : LEADERS[C.next++ % LEADERS.length]; p.log.push(['Repair yard', `Rebuilt with new crews under ${p.who}`]); }
    return true;
  }
  return { BATTLES, LAST, room, picked, RANK, NEED, EFFECT, SUPPLY, TY, level, full, fresh, missionOf, strength, fit, force, man, settle, fix, fixCost };
})();
