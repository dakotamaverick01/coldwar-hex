/* ============================================================
   SAVING A BATTLE: turns the whole game state (G in tools/game_rules.js) into plain data and back.
   It walks everything reachable from G, so a new field on G, a unit or the Soviet plan is saved without a change here.
   Things that point at each other still do after loading (the plan's main attack IS one of its axes, a memory points at its unit).
   Not saved: functions (setupMission makes them again) and what belongs to the page, not the battle: the unit table and the ground.
   Format: { v, o: [...] }, o[0] = G. Each entry is { o: fields }, { a: list }, { m: Map } or { s: Set }. Inside an entry a list is a
   pointer: [7] = entry 7, ['y', 'M1'] = unit type, ['t', '3,-2'] = ground of that hex, ['n', 'Infinity'] = number JSON can't hold.
   Check: node tools/save_battle.test.mjs. Raise SAVE_V when an old save could no longer be played.
   ============================================================ */
const SAVE_V = 1;
function packBattle(R) {
  const G = R.G, out = [], seen = new Map(), types = new Map(Object.entries(R.TYPES).map(([k, y]) => [y, k]));
  const put = (x) => {
    if (typeof x === 'number' && !Number.isFinite(x)) return ['n', String(x)];
    if (x === null || typeof x !== 'object') return x;
    if (types.has(x)) return ['y', types.get(x)];
    if (x.r !== undefined && x === R.T(x.r, x.c)) return ['t', R.K(x.r, x.c)];
    if (seen.has(x)) return [seen.get(x)];
    const i = out.length, e = {}; out.push(e); seen.set(x, i);
    if (Array.isArray(x)) e.a = x.map(put);
    else if (x instanceof Map) e.m = [...x].map(([k, v]) => [put(k), put(v)]);
    else if (x instanceof Set) e.s = [...x].map(put);
    else { e.o = {}; for (const [k, v] of Object.entries(x)) if (typeof v !== 'function' && v !== undefined) e.o[k] = put(v); }
    return [i];
  };
  put(G); return { v: SAVE_V, o: out };
}
/* R must already have this mission set up (setupMission); its state is then replaced by the saved one */
function unpackBattle(R, data) {
  if (!data || data.v !== SAVE_V) throw new Error('save from another version');
  const G = R.G, made = data.o.map((e, i) => (i === 0 ? G : e.a ? [] : e.m ? new Map() : e.s ? new Set() : {}));
  const get = (x) => {
    if (!Array.isArray(x)) return x;
    const [k, id] = x; if (typeof k === 'number') return made[k];
    const v = k === 'y' ? R.TYPES[id] : k === 't' ? R.T(...id.split(',').map(Number)) : Number(id);
    if (v === undefined) throw new Error(`save needs ${id}, which is gone`); return v;
  };
  for (const k of Object.keys(G)) if (typeof G[k] !== 'function') delete G[k];
  data.o.forEach((e, i) => {
    const x = made[i];
    if (e.a) for (const v of e.a) x.push(get(v)); else if (e.m) for (const [k, v] of e.m) x.set(get(k), get(v)); else if (e.s) for (const v of e.s) x.add(get(v));
    else for (const [k, v] of Object.entries(e.o)) x[k] = get(v);
  });
  if (R.EV) R.EV.recut();                      // bridges that fell in this battle are river again
  G.mines ||= new Map();                       // battles saved before there were mines (25 Dec)
}
