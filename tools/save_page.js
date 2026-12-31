/* ============================================================
   AUTOSAVE AND RESUME (the owner, 22 Dec: "Autosave + Resume"). The battle is saved when it starts, after each of your moves,
   attacks and orders, and at the start of each of your turns. One place for a single mission, one for the campaign battle.
   Rules state: tools/save_battle.js. This file adds what only the picture knows: wrecks, craters, broken fences, the camera.
   A refresh in the middle of a drive, a fight or the Soviet turn goes back to the last save. There is no Undo right after Resume.
   ============================================================ */
const SAVE_KEY = { single: 'af-battle', get camp() { return warOn() ? 'af-battle-war' : campCh() === 'hof' ? 'af-battle-camp' : 'af-battle-' + campCh(); } }, LAST_M = 'af-battle-m';      // LAST_M: mission of the newest save, so its map loads with the page (build_bridge_page_world.js, visual/boot.js)
const saving = !AUTO || params.has('save'); let saveWarned = false;
const r2 = (x) => Math.round(x * 100) / 100;
function saveBattle() {
  if (!saving || !G || G.tut || G.over || S.phase !== 'player') return;
  const sv = { m: G.mission.id, diff: G.diff, turn: G.turn, maxTurn: G.maxTurn, camp: campRun ? { at: campRun.at, n: campRun.done.length } : null, game: packBattle(R),
    fallen: fallen.map((f) => ({ ...f, p: f.p.map(r2), q: f.q.map(r2) })), seen: [...everSeen], holes: FXS.holes.slice(-CRT.quads), fence: [...BREACH], ruin: ruinList(), down: TREE_LIST.filter((r) => r.down).map((r) => r.id), cam: { tx: r2(cam.tx), tz: r2(cam.tz), dist: r2(cam.dist), yaw: r2(cam.yaw), pitchOff: r2(cam.pitchOff) } };
  try { localStorage.setItem(SAVE_KEY[campRun ? 'camp' : 'single'], JSON.stringify(sv)); localStorage.setItem(LAST_M, sv.m); }
  catch (e) { if (!saveWarned) { saveWarned = true; banner('Not saved', 'Storage is full or blocked. A refresh ends this battle.', 4000); } }
}
function savedBattle(kind) {                  // -> the save, or null when there is none that can be played
  let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE_KEY[kind])); } catch (e) {}
  if (!sv || !sv.game || sv.game.v !== SAVE_V || !MISSIONS.some((m) => m.id === sv.m)) return null;
  if (kind === 'camp') { const C = campLoad(); if (!C || !sv.camp || C.at !== sv.camp.at || C.done.length !== sv.camp.n) return null; }
  return sv;
}
function dropSave(kind) {
  try { const other = savedBattle(kind === 'camp' ? 'single' : 'camp'); localStorage.removeItem(SAVE_KEY[kind]); if (other) localStorage.setItem(LAST_M, other.m); else localStorage.removeItem(LAST_M); } catch (e) {}
}
function pageUrl(set) {                       // what a refresh opens: same map, without the steps that led here
  if (AUTO) return; const q = new URLSearchParams(location.search);
  for (const k of ['m', 'd', 'pick', 'place', 'camp', 'resume', 'menu']) q.delete(k); for (const [k, v] of Object.entries(set)) q.set(k, v);
  try { history.replaceState(null, '', location.pathname + '?' + q); } catch (e) {}
}
function resumeBattle(kind) {
  const sv = savedBattle(kind); if (!sv) { menu(); return; }
  if ((MAP_OF[sv.m] || 'saale') !== MAP_ID) { toGame(`m=${sv.m}&resume=${kind}`); return; }
  try { campRun = kind === 'camp' ? campLoad() : null; startGame(sv.m, sv.diff, false, null, sv); }
  catch (e) { console.warn('resume', e); campRun = null; dropSave(kind); clearGame(); menu('Your saved battle no longer works with this version of the game.'); }
}
function restoreRules(sv) { unpackBattle(R, sv.game); for (const id of sv.seen) everSeen.add(id); }      // called by startGame before anything is drawn
function restoreScene(sv) {                   // called by startGame once the units are on the map
  for (const v of vis.values()) if (!v.u.alive) { v.wreck = true; v.sp.visible = false; if (v.ship) sinkShip(v, true); }
  for (const f of sv.fallen) {
    const u = G.units.find((x) => x.id === f.id); if (!u) continue;
    const m = makeMem(u, f.i); m.g.position.fromArray(f.p); m.g.rotation.set(f.q[0], f.q[1], f.q[2], 'YXZ'); scene.add(m.g); fallen.push(f); charMem(m, u, !!f.t); if (f.t) { m.turret.position.set(f.t[0], LIE.y, f.t[1]); m.turret.rotation.set(LIE.x, f.t[2], LIE.z); } wrecks.push({ m, t: 0 });
  }
  for (const id of sv.down || []) { const r = TREE_LIST[id]; if (r) fellTree(r, hash2(id, 1) * 6.28, r.x, r.z, true); }
  for (const h of sv.holes) crater(...h);
  for (const r of sv.ruin || []) ruinHouse(...r);
  for (const k of sv.fence) breachFence(...k.split(',').map(Number));
  if (G.sky !== (G.mission.sky || 'clear')) skyTo(G.sky, 0);
  for (const b of G.barrages) barrTag(b);
  if (G.mission.type === 'breakout') { const mine = R.alive('US').filter((u) => !u.ty.air), w = mine.length && R.wayOut(mine.find((u) => u.ty.hq) || mine[0]); S.way = w && w.path; }
  refreshSmokeVis();
}
