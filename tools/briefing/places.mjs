/* Where the objectives of each mission lie on its map sheet -> data/briefing.json (read by tools/build_home.py). Run again after changing objectives, side objectives or maps:
   node tools/briefing/places.mjs
   { mission: { map, ref: grid reference of the middle of the map, obj: [[name, points, x, z, rx, rz]], task: [[id, name, x, z, rx, rz]] } }, in map units, x east, z south. */
import * as HX from '../hex.js';
import fs from 'fs';
const rd = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + ['order_of_battle', 'events', 'landing', 'commander', 'tutorial_rules', 'naval_rules', 'game_rules'].map((f) => rd(f + '.js')).join('\n');
const { makeRules, MISSIONS, setupMission } = new Function(src + '\nreturn { makeRules, MISSIONS, setupMission };')();
const CENTRE = { saale: [50.3199, 11.9189] };      // for a map that does not say it itself (this one: tools/campaign_map.py)
function grid(lat, lon) {                    // MGRS, 100 m squares
  const D = Math.PI / 180, zone = Math.floor((lon + 180) / 6) + 1, l0 = (zone * 6 - 183) * D, f = lat * D, a = 6378137, e2 = 0.00669438, ep = e2 / (1 - e2), N = a / Math.sqrt(1 - e2 * Math.sin(f) ** 2), T = Math.tan(f) ** 2, C = ep * Math.cos(f) ** 2, A = Math.cos(f) * (lon * D - l0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * f - (3 * e2 / 8 + 3 * e2 ** 2 / 32) * Math.sin(2 * f) + (15 * e2 ** 2 / 256) * Math.sin(4 * f));
  const E = 500000 + 0.9996 * N * (A + (1 - T + C) * A ** 3 / 6), Y = 0.9996 * (M + N * Math.tan(f) * (A * A / 2 + (5 - T + 9 * C) * A ** 4 / 24));
  const col = ['STUVWXYZ', 'ABCDEFGH', 'JKLMNPQR'][zone % 3][Math.floor(E / 1e5) - 1], rows = 'ABCDEFGHJKLMNPQRSTUV', row = rows[(Math.floor(Y / 1e5) + (zone % 2 ? 0 : 5)) % 20], p = (v) => String(Math.floor(v % 1e5 / 100)).padStart(3, '0');
  return `${zone}${'CDEFGHJKLMNPQRSTUVWX'[Math.min(19, Math.floor((lat + 80) / 8))]} ${col}${row} ${p(E)} ${p(Y)}`;
}
const out = {};
for (const M of MISSIONS.filter((m) => !m.draft)) {
  const map = M.map || 'saale', D = JSON.parse(rd(`../data/maps/${map}.json`)), b = D.board || [160, 177]; Object.assign(HX.BOARD, { hx: b[0], hz: b[1] });
  const c = D.centre || [...CENTRE[map]].reverse(), o = out[M.id] = { map, ref: grid(c[1], c[0]) }; if (M.type === 'naval') { o.obj = []; o.task = []; continue; }
  const T = new Map(JSON.parse(rd(M.map ? `terr_cache_${M.map}.json` : 'terr_cache.json')).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), R = makeRules(HX, T); setupMission(R, M, HX);
  const box = (hexes) => { const p = hexes.map((h) => HX.hexCenter(h.r, h.c)), X = p.map((q) => q.x), Z = p.map((q) => q.z), a = Math.min(...X), c = Math.max(...X), d = Math.min(...Z), e = Math.max(...Z); return [(a + c) / 2, (d + e) / 2, Math.max(13, (c - a) / 2 + 7), Math.max(10, (e - d) / 2 + 6)].map((v) => Math.round(v)); };
  o.obj = R.G.objectives.map((x) => [x.name, x.pts, ...box(x.hexes)]); o.task = R.G.tasks.map((x) => [x.id, x.name, ...box(x.hexes)]);
}
fs.writeFileSync(new URL('../../data/briefing.json', import.meta.url), '{\n' + Object.entries(out).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
