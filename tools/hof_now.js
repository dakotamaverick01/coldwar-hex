/* ============================================================
   THE NINE LATER HOF BATTLES ON SCREEN (31 Dec 2026): the Now line, the morning paper and what you did, battle by battle.
   Same shape as NOW, NEWS and DID in tools/happen_show.js. The events are in tools/events.js.
   ============================================================ */
const openTask = (id) => G.tasks.find((x) => x.id === id && x.state === 'open'), taskWas = (id, s) => G.tasks.some((t) => t.id === id && t.state === s), picked = (k, ...a) => a[G.chose[k]] || '';
const homeNow = (name) => { const u = unitOf(name); return !!u && u.alive && R.isHome(u); };
/* ---- trains on other maps: the pieces of railway from north to south, [piece, turned round], and the hex the middle of the train stops at ---- */
const RAILWAY = { oberkotzau: { way: [[3], [4, 1], [0, 1]], stop: [-1, 6], view: [-2, 1] } };
function railS(r, c) { const P = trainWay(), o = spotOf(r, c); let b = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0] - o.x, p[1] - o.z); if (d < bd) { bd = d; b = i; } }); return b / (P.length - 1) * TRAIN.L; }
function railStop() { trainShow(true); return railS(...RAILWAY[G.mission.map].stop) - TRAIN.len / 2; }
function railView(secs, hex) { const w = RAILWAY[G.mission.map]; trainWay(); const s = hex ? railS(...hex) : railStop() + TRAIN.len / 2, p = trainAt(s); camGoal = null; flyTo(hex ? { tx: p[0], tz: p[1] + 3, dist: 21, yaw: 0.9, pitchOff: 0.02 } : { tx: p[0] + 4.5, tz: p[1] + 1.6, dist: 12.5, yaw: 0.9, pitchOff: 0.03 }, secs); }
async function railRun(to) {      // through the town, or in to its stop, or out again
  const w = RAILWAY[G.mission.map]; if (!w) return; S.quiet = 2; const was = to === 'go' || to === 'back', stop = railStop(), mid = railS(...w.view) - TRAIN.len / 2;
  const [from, end, secs] = to === 'pass' ? [mid - 36, mid + 40, 10] : to === 'stop' ? [stop - 70, stop, 6.5] : [stop, stop + (to === 'back' ? -75 : 75), 6.5];
  trainPlace(from); railView(1.1, to === 'pass' ? w.view : null); if (was) await wait(900);
  await new Promise((ok) => { TRAIN.run = { t: 0, from, end, secs, in: to === 'stop', even: to === 'pass', ok }; }); S.quiet = false; if (to !== 'stop') trainShow(false);
}
/* ---- the border wall comes down on these hexes ---- */
function openWall(l, quiet) { for (const [r, c] of l) { const o = spotOf(r, c); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z < 24 && nBord.dist(o.x + x, o.z + z) < 1.2 && breachFence(o.x + x, o.z + z) && !quiet && Math.random() < 0.5) puff(o.x + x, standY(o.x + x, o.z + z) + 0.5, o.z + z, { color: 0xb9ad98, size: 1.6, life: 3, grow: 1, rise: 0.4, op: 0.7, drift: 0.4 }); } }
/* ---- a crowd on foot from one hex to another: Neon's people in ten groups one behind the other, so each follows the ground ---- */
async function walkOut(way) {
  const a = spotOf(...way[0]), b = spotOf(...way[1]), L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, yaw = Math.atan2(ux, uz), R0 = (i) => { const q = Math.sin(i * 78.233 + 9.7) * 43758.5; return q - Math.floor(q); }, G3 = [];
  for (let g = 0; g < 10; g++) { const l = [], mid = (g + 0.5) / 10 * L - 3; for (let k = g; k < 220; k += 10) { const s = mid + (R0(k) - 0.5) * L / 10, o = (R0(k + 300) - 0.5) * 1.5; l.push([a.x + ux * s - uz * o, a.z + uz * s + ux * o, yaw - Math.PI / 2 + (R0(k + 500) - 0.5) * 0.5, ['man_suitcase', 'woman_suitcase', 'father_shoulders', 'mother_child', 'teenager', 'man_old', 'nurse_walk', 'man_stand'][Math.floor(R0(k + 700) * 8)], Math.floor(R0(k + 900) * 4)]); } const m = crowdGeo(l); m.userData = { x: a.x + ux * mid, z: a.z + uz * mid }; scene.add(m); G3.push(m); }
  S.quiet = 2; camGoal = null; flyTo({ tx: mix(a.x, b.x, 0.7), tz: mix(a.z, b.z, 0.7), dist: 5.6, yaw: 0.35, pitchOff: 0.08 }, 1.2); const D = 9;
  for (let t = 0; t < D; t += 0.05) { const f = t / D * 6.5; G3.forEach((m, i) => { const k = f * (0.96 + (i * 3 % 5) * 0.02), q = m.userData; m.position.set(ux * k, standY(q.x + ux * k, q.z + uz * k) - standY(q.x, q.z) + Math.abs(Math.sin(t * 5 + i)) * 0.012, uz * k); }); await wait(50); }
  for (const m of G3) { scene.remove(m); m.geometry.dispose(); } S.quiet = false;
}
const firstLost = (l, words) => { const o = l.find((n) => ownerOf(n) && ownerOf(n) !== 'US'); return o ? { at: spotFor(o), t: words(o) } : null; };
Object.assign(NOW, {
  12: () => {
    const T = G.turn; if (T < 3) return { at: [6, -2], t: goLine('Drive to the wall.') };
    if (openTask('people')) return ownerOf('Mödlareuth') !== 'US' ? { at: spotFor('Mödlareuth'), t: 'Take back Mödlareuth. The people are still there.' } : { at: spotFor('Mödlareuth'), t: shotLine(`Hold Mödlareuth until turn ${openTask('people').by}.`) };
    return firstLost(['Mödlareuth', 'Gebersreuth', 'Juchhöh'], (o) => goLine(`Get infantry into ${o}.`)) || { t: shotLine('Hold what you have.') };
  },
  14: () => firstLost(['Listening post', 'Ski lift'], (o) => goLine(`Get infantry to the ${o.toLowerCase()}.`)) || { t: shotLine('Hold the hill.') },
  15: () => {
    if (G.truce >= G.turn) return { t: 'Truce. Move your platoons where you need them. Tap End turn.' }; if (G.turn === 1) return { t: 'Let them come. Tap End turn.' };
    const o = ['Münchberg', 'Road south', 'Autobahn exit', 'Schlegel', 'Straas'].find((n) => ownerOf(n) && ownerOf(n) !== 'US'); return o ? holdLine(o, /exit|south/.test(o) ? 'the ' + o.toLowerCase().replace('autobahn', 'autobahn') : o) : { t: shotLine('Hold all four places.') };
  },
  16: () => {
    const t = inTask('church'), k = [...seenUS].find((u) => u.name === 'Command post'); if (t) return { at: spotFor('Church'), t: goLine(`Reach the church by turn ${t.by}.`) };
    if (k && ownerOf('Münchberg') === 'US') return { at: [k.r, k.c], t: goLine('Destroy the command post before turn 15.') };
    return firstLost(['Münchberg', 'Schlegel', 'Autobahn exit'], (o) => goLine(`Get infantry ${o === 'Autobahn exit' ? 'to the autobahn exit' : 'into ' + o}.`)) || { t: shotLine('Hold what you have.') };
  },
  11: () => {
    const t = openTask('yard'), a = inTask('yard'); if (a) return { at: spotFor(t.name), t: goLine(`Reach the rail yard by turn ${t.by}.`) };
    if (G.flags.reached && !G.flags.safe) return { at: [-1, 7], t: shotLine('Guard the rail yard until the train leaves.') };
    return firstLost(['Old town', 'Main bridge', 'North bridge'], (o) => goLine(`Get infantry ${o === 'Old town' ? 'into the old town' : `onto the ${o.toLowerCase()}`}.`)) || { t: shotLine('Hold the town.') };
  },
  13: () => { if (G.turn === 1) return { t: 'Let them come. Tap End turn.' }; const o = ['Listening post', 'Ski lift'].find((n) => ownerOf(n) !== 'US'); return o ? holdLine(o, 'the ' + o.toLowerCase()) : { t: shotLine('Hold the listening post and the ski lift.') }; },
  10: () => {
    if (G.turn === 1) return { t: 'Let them come. Tap End turn.' }; const t = inTask('track'); if (t) return { at: spotFor(t.name), t: S.sel && shotAt(S.sel) ? shotLine('') : 'Move a platoon into the rail yard. Guard the last train.' };
    const o = ['Main bridge', 'Old town', 'North bridge'].find((n) => ownerOf(n) && ownerOf(n) !== 'US'); return o ? holdLine(o, 'the ' + o.toLowerCase()) : { t: shotLine(openTask('track') ? 'Hold the rail yard and the bridges.' : 'Hold the bridges and the old town.') };
  },
  1: () => {
    if (G.turn === 1) return { t: 'Let them come. Tap End turn.' }; const k = unitOf('Bridge trucks'); if (k && k.alive && G.turn < 9) return { at: [k.r, k.c], t: S.sel && shotAt(S.sel) ? shotLine('') : `Destroy the bridge trucks before turn 9.` };
    const o = ['Bridge', 'Village', 'Hill road', 'Pontoon bridge'].find((n) => ownerOf(n) && ownerOf(n) !== 'US'); return o ? holdLine(o, 'the ' + o.toLowerCase()) : { t: shotLine('Hold the bridge, the village and the hill road.') };
  },
  9: () => {
    const t = inTask('camp'); if (G.turn === 1) return { t: 'Let the column come. Tap End turn.' };
    if (t) return { at: spotFor(t.name), t: S.sel && shotAt(S.sel) ? shotLine('') : 'Move a platoon into the refugee camp.' };
    const b = inTask('tower'); if (b && !shotsLeft().length) return { at: spotFor('Tower'), t: `Bonus: hold the tower until turn ${b.by} for an A-10 strike.` };
    return { t: shotLine(openTask('camp') ? 'Hold the refugee camp.' : 'Hit the tanks.') };
  },
});
Object.assign(NEWS, {
  12: (s) => { const f = G.flags, w = unitOf('Wendt'); return [f.free ? 'Four hundred walk through the wall' : s.grade > 0 && !s.draw ? 'American tanks east of the wall' : 'The wall still stands', `${f.free ? 'Mödlareuth was cut in two for nineteen years. This morning its people walked out through the gap.' : 'The people of Mödlareuth are still in their cellars.'} ${f.gap ? 'Colonel Wendt opened the wall himself.' : w && !w.alive ? 'Colonel Wendt was killed in front of the wall.' : ''}`]; },
  14: (s) => { const f = G.flags; return [f.sent ? f.few ? 'Moscow calls the tape a fake' : 'Moscow planned the war in spring' : 'The tapes are lost', `${f.sent ? f.few ? 'One hour of Soviet orders reached the world. Some believe it, some don’t.' : 'Six hours of Soviet orders were heard around the world last night.' : 'Nobody will ever hear what was on them.'} ${oursIs('Listening post') ? 'The tower on the Kornberg is ours.' : 'The tower on the Kornberg is still theirs.'}`]; },
  15: (s) => { const b = unitOf('The buses'), n = b && b.escaped ? b.hp * 40 : 0; return [n ? `${n} children out of Münchberg` : 'The road to Nuremberg', `${G.flags.truce ? 'A Soviet general kept his word for ten minutes.' : 'The Americans turned down a truce.'} ${n ? 'Marta Vogel’s buses reached Nuremberg in the night.' : 'Marta Vogel’s buses never arrived.'} ${s.grade > 0 && !s.draw ? 'The road is still closed to Soviet tanks.' : 'Soviet tanks are on the road to Nuremberg.'}`]; },
  16: (s) => { const f = G.flags; return [s.grade > 0 && !s.draw ? 'Münchberg is free' : 'Counterattack fails at Münchberg', `${f.shelled ? 'The church was shelled. Eleven people died in its cellar.' : f.saved ? 'Pastor Lindner and thirty people came out of the church unhurt.' : 'The church burned down. Nobody reached the people below.'} ${f.cp ? 'General Sorokin’s command post was destroyed. He was not in it.' : ''}`]; },
  11: (s) => { const f = G.flags; return [f.safe ? 'Hospital train saved at Oberkotzau' : taskWas('yard', 'failed') ? 'Soviets take ninety patients north' : 'Fighting around a hospital train', `${f.safe ? `Katrin Wendt and ${f.cut ? 'seventy-eight' : 'ninety'} patients are on their way south.` : 'Katrin Wendt and her patients did not get out.'} ${f.cut ? 'Twelve patients died when our guns broke the track.' : ''} ${oursIs('Main bridge') ? 'The bridge is ours.' : 'The bridge is still theirs.'}`]; },
  13: (s) => { const f = G.flags, k = unitOf('Keller'); return [f.sent ? 'Moscow planned the war in spring' : 'The tapes are lost', `${f.sent ? 'Six hours of Soviet orders were heard around the world last night.' : 'Six hours of Soviet orders never left the Kornberg.'} ${!k ? '' : k.alive ? homeNow('Keller') ? 'Sergeant Keller and his crew are safe.' : '' : 'Sergeant Keller was killed on the way down.'}`]; },
  10: (s) => { const f = G.flags, c = G.chose.track; return [f.safe ? c === 0 ? 'All three trains are out of Hof' : 'Two trains and three ambulances leave Hof' : 'The last train never left', `${f.safe ? c === 0 ? 'Soldiers repaired the track under fire while ninety patients waited on board.' : `Katrin Wendt brought ${unitOf('Katrin').hp * 6} patients out by road. More than seventy stayed on the train.` : 'Katrin Wendt and ninety patients did not get out.'} ${oursIs('Main bridge') ? 'The bridge at Oberkotzau is ours.' : 'Soviet tanks hold the bridge at Oberkotzau.'}`]; },
  1: (s) => { const w = unitOf('Wendt'), f = G.flags; return [f.talked ? 'East German tanks turn around at the Saale' : s.grade > 0 && !s.draw ? 'The Saale crossing holds' : 'Soviet troops over the Saale', `${f.talked ? 'Colonel Wendt drove to his old regiment alone. Four platoons went home.' : w && !w.alive ? 'Colonel Wendt was killed on the way to his old regiment.' : f.shelled ? 'Colonel Wendt’s old regiment was shelled before it fired a shot.' : ''} ${oursIs('Bridge') ? 'The bridge is ours.' : 'The bridge is lost.'}`]; },
  9: (s) => { const lost = taskWas('camp', 'failed'), w = unitOf('Wendt');
    return [lost ? 'Soviet troops in a refugee camp' : s.grade > 0 && !s.draw ? 'Tank column destroyed at Hof airfield' : 'Tanks break through at Hof airfield', `${lost ? 'Four hundred people at Konradsreuth were taken in the night.' : 'The refugee camp at Konradsreuth is safe.'} ${w && !w.alive ? 'Colonel Wendt was killed at his radio.' : G.chose.false === 0 ? 'A false radio order stopped half of the column. Moscow calls it a lie.' : ''}`]; },
});
Object.assign(DID, {
  12: () => { const f = G.flags, w = unitOf('Wendt'); return [picked('wall', 'You let Wendt go first.', 'You kept Wendt back.'), f.gap ? 'He opened the wall.' : w && !w.alive ? 'He was killed at the wall.' : '', f.free ? 'Four hundred people got out.' : G.fired.has('people') ? 'The people did not get out in time.' : 'You never reached the people.'].filter(Boolean); },
  14: () => { const f = G.flags, k = unitOf('Keller'); return [picked('tapes', 'You waited for all of the tapes.', 'You took only the last hour.') || 'You never reached the tapes.', f.sent ? 'Keller brought them down.' : !k ? '' : k.alive ? 'Keller was still on the hill at the end.' : 'Keller was killed on the way down.'].filter(Boolean); },
  15: () => { const b = unitOf('The buses'); return [picked('hour', 'You took Sorokin’s truce.', 'You refused Sorokin’s truce.'), !b ? '' : b.escaped ? `${b.hp} of 3 buses got out.` : b.alive ? 'The buses were still on the road at the end.' : 'The buses were lost.'].filter(Boolean); },
  16: () => { const f = G.flags; return [picked('church', 'You shelled the church.', 'You stormed the church.'), f.shelled ? 'Eleven people died there.' : f.saved ? 'You got thirty people out.' : G.chose.church === 1 ? 'You came too late for the people in it.' : '', f.cp ? 'You destroyed Sorokin’s command post.' : unitOf('Command post') ? 'Sorokin’s command post got away.' : ''].filter(Boolean); },
  11: () => { const f = G.flags; return [picked('engine', 'You broke the track with your guns. Twelve patients died.', 'You raced for the train.'), f.safe ? 'Katrin’s train got out.' : taskWas('yard', 'failed') ? 'The train was taken north.' : f.reached ? 'You reached the train, but it never left.' : ''].filter(Boolean); },
  13: () => { const f = G.flags, k = unitOf('Keller'); return [picked('tapes', 'You sent the tapes at full power.', 'You sent the tapes quietly.'), f.sent ? 'The world has heard them.' : 'The tapes were lost.', !k ? '' : homeNow('Keller') ? 'Keller got off the hill.' : k.alive ? 'Keller was still on the hill at the end.' : 'Keller was killed.'].filter(Boolean); },
  10: () => { const f = G.flags; return [picked('track', 'You had the track repaired.', 'You sent Katrin out by road.'), f.safe ? 'Katrin is safe.' : G.chose.track === undefined ? '' : 'Katrin did not get out.', `You held ${G.objectives.filter((o) => o.owner === 'US').length} of 3 places.`].filter(Boolean); },
  1: () => { const f = G.flags, w = unitOf('Wendt'); return [f.talked ? 'You let Wendt talk to his old regiment. It went home.' : w ? w.alive ? 'Wendt never reached his old regiment.' : 'You sent Wendt out. He was killed.' : f.shelled ? 'You shelled Wendt’s old regiment.' : '', f.stopped ? 'You destroyed the bridge trucks.' : (G.spans || []).length ? 'They built a bridge west of the village.' : ''].filter(Boolean); },
  9: () => { const w = unitOf('Wendt'); return [picked('false', 'You let Wendt send the false order.', 'You kept Wendt off the radio.'), !w ? '' : w.alive ? homeNow('Wendt') ? 'Colonel Wendt is safe.' : 'Colonel Wendt was still in danger at the end.' : 'Colonel Wendt was killed.', taskWas('camp', 'failed') ? 'You lost the refugee camp.' : openTask('camp') || taskWas('camp', 'done') ? 'You held the refugee camp.' : ''].filter(Boolean); },
});
