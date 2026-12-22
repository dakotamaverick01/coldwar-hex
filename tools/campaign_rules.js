/* ============================================================
   CAMPAIGN RULES (no screens here, so tools/sim_campaign.mjs can play whole campaigns): five battles, the same 17 platoons.
   A platoon p = { ty, name, unit, who, n: vehicles, xp, kills, lost, medals, log }. The owner approved the mock-up on 21 Dec.
   ============================================================ */
const CAMPAIGN = (() => {
  const BATTLES = {
    a: { place: 'Rudolphstein', foe: 0.9, m: 7, n: 1, x: 27.9, y: 14.8, when: 'Saturday, 07:40', bg: 'a', b: 'Soviet tanks are lined up on the Berlin autobahn. Hold the bridge and the villages for 12 turns.', win: 'b', lose: 'c' },
    b: { place: 'the airfield at Pirk', m: 8, n: 2, x: 55, y: 73.9, when: 'Saturday, 17:15', bg: 'b', b: 'They went around you, west of Hof. Their fuel and ammunition are crossing the airfield at Pirk, and you get there first.', win: 'd', lose: 'd' },
    c: { place: 'the airfield at Pirk', m: 9, n: 2, x: 55, y: 73.9, when: 'Saturday, 16:30', bg: 'c', b: 'The bridge is lost and a tank column is already past Hof. Hit it from the woods while it crosses the open airfield at Pirk.', win: 'd', lose: 'd' },
    d: { place: 'the Saale crossing', m: 1, n: 3, x: 77, y: 59, when: 'Sunday, 08:30', bg: 'd', b: 'The main attack. Hold the bridge, the village and the hill road north of Hof.', win: 'e', lose: 'f' },
    e: { place: 'Oberkotzau', m: 10, n: 4, x: 82, y: 85.6, when: 'Sunday, 11:00', bg: 'e', b: 'The crossing held, so they swing around Hof with new T-80s. Stop them in the railway town south of the city.', win: 'g', lose: 'g' },
    f: { place: 'Oberkotzau', m: 11, n: 4, x: 82, y: 85.6, when: 'Monday, 06:40', bg: 'f', b: 'They got past Hof in the night and hold Oberkotzau, the railway town to the south. Drive them out before their main body arrives.', win: 'g', lose: 'g' },
    g: { place: 'Mödlareuth', m: 12, n: 5, x: 64, y: 14.4, when: 'Tuesday, 07:10', bg: 'g', b: 'The last push. Everything you still have goes north, through the wall that cuts Mödlareuth in two, to throw them back over the border.' },
  };
  const FORCE = [['M1', 3], ['M60', 3], ['M3', 2], ['ITV', 2], ['INF', 3], ['DRAG', 1], ['M106', 1], ['M163', 1], ['AH1', 1]], TRUCKS = 2;
  const NAMES = typeof NEON_CAMP_TEXT !== 'undefined' ? NEON_CAMP_TEXT.LEADERS.map((l) => (l.rank === 'SFC' ? 'Sgt. ' : 'Lt. ') + l.last) : null;
  const LEADERS = NAMES || ['Reyes', 'Lindqvist', 'Okafor', 'Brandt', 'Hollis', 'Pruitt', 'Tanaka', 'Delgado', 'Whitcomb', 'Marsh', 'Kowalski', 'Boone', 'Ferrante', 'Yates', 'Sorensen', 'Gaines', 'McCray', 'Aldridge', 'Castellano', 'Hobbs', 'Varga', 'Strand', 'Pickett', 'Romero', 'Eklund', 'Dunn', 'Abbott', 'Ruiz', 'Fairchild', 'Lonergan'];
  const RANK = ['Green', 'Seasoned', 'Veteran', 'Elite'], NEED = [0, 5, 14, 28];      // experience: 1 for a battle, 1 for each vehicle knocked out
  const EFFECT = ['No bonus yet.', 'Hits a little more often (+4%).', 'Hits more often (+8%) and is harder to shake.', 'Hits much more often (+12%), is hard to shake and steadies itself.'];
  const SUPPLY = { start: 30, win: 45, lose: 45 }, FOE = { floor: 0.45, edge: 1.0, top: 1.1 };
  const level = (xp) => (xp >= NEED[3] ? 3 : xp >= NEED[2] ? 2 : xp >= NEED[1] ? 1 : 0);
  const TY = makeRules(HX, new Map()).TYPES, full = (p) => TY[p.ty].n, unitCost = (p) => Math.max(1, Math.round(TY[p.ty].cost / TY[p.ty].n));
  function fresh(diff = 'normal') {
    let k = 0; const p = FORCE.flatMap(([ty, n]) => Array.from({ length: n }, (_, i) => { const [name, unit] = OOB.name(ty, 'US', i); return { ty, name, unit, who: LEADERS[k++ % LEADERS.length], n: TY[ty].n, xp: 0, kills: 0, lost: 0, medals: [], log: [], r: null }; }));
    return { v: 1, diff, at: 'a', done: [], pts: SUPPLY.start, p, next: k, last: null };
  }
  const base = (C) => MISSIONS.find((m) => m.id === BATTLES[C.at].m);
  /* The missions are balanced for a full force. The Soviets are cut to match what you have left (experience not counted), so losses hurt but one bad battle does not end the campaign. */
  const worth = (list) => list.reduce((s, t) => s + (TY[t] ? TY[t].cost : 14), 0);
  const strength = (C) => { const M = base(C); return (C.p.reduce((s, p) => s + TY[p.ty].cost * p.n / full(p), 0) + worth(M.us.map((x) => x[0]).filter((t) => t === 'M35' || t === 'A10'))) / worth(M.us.map((x) => x[0])); };
  function missionOf(C) {
    const M = base(C), keep = Math.max(FOE.floor, Math.min(FOE.top, strength(C) * FOE.edge * (BATTLES[C.at].foe || 1))), su = []; let acc = 0;
    for (const x of M.su) { if (TY[x[0]].hq || TY[x[0]].truck) { su.push(x); continue; } const was = Math.floor(acc + 1e-6); acc += keep; for (let i = was; i < Math.floor(acc + 1e-6); i++) su.push(x); }
    return { ...M, su, easyDrop: Math.round((M.easyDrop || 0) * keep) };
  }
  /* what goes on the map: every platoon with vehicles left, two truck sections, and the mission's air strikes. HQ is added by setupMission */
  const force = (C) => C.p.filter((p) => p.n > 0).map((p) => p.ty).concat(Array(TRUCKS).fill('M35'), missionOf(C).us.map((x) => x[0]).filter((t) => t === 'A10'));
  function man(C, G) {                        // hands each unit on the map to its platoon. Call right after setupMission
    const left = C.p.map((p, i) => ({ p, i })).filter((x) => x.p.n > 0);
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
      p.log.push([M.title, (k ? `${k} knocked out` : 'No kills') + (ko ? `, ${ko} of its own hit` : ', no losses') + (b ? `, ${b} repaired` : '')]);
    }
    const best = C.p.filter((p) => p.r && p.n && p.r.k >= 4).sort((x, y) => y.r.k - x.r.k)[0];
    if (best) { const t = best.r.md = best.r.k >= 14 ? 'Silver Star' : 'Bronze Star', L = cites ? cites[t === 'Silver Star' ? 'silver_star' : 'bronze_star'].filter((x) => M.type === 'hold' || !/defen[sd]|held|holding|halt|blunt/i.test(x)) : ['']; best.medals.push({ t, who: best.who, text: L[(best.r.k + C.done.length) % L.length].replace(/\{leader\}/g, best.who).replace(/\{platoon\}/g, best.name).replace(/\{place\}/g, B.place).replace(/\{kills\}/g, best.r.k) }); best.log[best.log.length - 1][1] += `. ${best.r.md} for ${best.who}`; }
    const gain = win ? SUPPLY.win : SUPPLY.lose; C.pts += gain; C.done.push([id, win, score.gradeName]);
    C.last = { id, win, grade: score.gradeName, total: score.total, kills: score.vehicles ?? kills, hit, back, gain }; C.at = B[win ? 'win' : 'lose'] || null;
    return C.last;
  }
  const fixCost = (p) => (p.n ? unitCost(p) : TY[p.ty].cost);
  function fix(C, i) {                        // one new vehicle with a new crew thins out the experience; a destroyed platoon starts again as green
    const p = C.p[i], c = fixCost(p); if (p.n >= full(p) || C.pts < c) return false; C.pts -= c;
    if (p.n) { p.xp = Math.round(p.xp * p.n / (p.n + 1)); p.n++; }
    else { p.n = full(p); p.xp = 0; p.medals = []; p.who = LEADERS[C.next++ % LEADERS.length]; p.log.push(['Repair yard', `Rebuilt with new crews under ${p.who}`]); }
    return true;
  }
  return { BATTLES, RANK, NEED, EFFECT, SUPPLY, TY, level, full, fresh, missionOf, strength, force, man, settle, fix, fixCost };
})();
