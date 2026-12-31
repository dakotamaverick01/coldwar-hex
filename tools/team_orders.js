/* ============================================================
   TEAM ORDERS: one Move, Dig in or Rest for a whole company team (the owner, 25 Dec: "Yes, build it like this"). Attack stays an order for one platoon.
   u.team = the team's letter. S.team = team orders are switched on (stays on until switched off), S.solo = off for this one selection.
   S.plan = [{ u, r, c, path, stay }]: where everybody ends up, in driving order, worked out before the player confirms.
   ============================================================ */
const zeroed = (u) => !!R.zeroed && R.zeroed(u);      // the sea battle has its own rules without it
Object.assign(S, { team: false, solo: false, plan: null });
const TEAM_MAX = 5, teamName = (t) => (t === 'HQ' ? 'HQ team' : `Team ${t}`);
/* platoons that stand together form a team of three to five, with no more than two of a kind where that is possible; HQ, trucks and artillery form their own */
function makeTeams() {
  const fresh = G.units.filter((u) => u.side === 'US' && u.alive && !u.offboard && !u.ty.air && !u.ty.ship && !u.team); if (!fresh.length || naval()) return;
  const back = (u) => u.ty.hq || u.ty.truck || u.ty.indirect, rear = fresh.filter(back), line = fresh.filter((u) => !rear.includes(u)).sort((a, b) => a.c - b.c || a.r - b.r);
  for (const u of rear) u.team = 'HQ'; if (!line.length) return;
  const n = Math.max(1, Math.round(line.length / 4)), T = Array.from({ length: n }, (_, i) => line.slice(Math.round(i * line.length / n), Math.round((i + 1) * line.length / n)));
  const cost = (t) => { let s = 0; for (const a of t) for (const b of t) if (a !== b) s += R.dist(a, b) + (a.ty.cls === b.ty.cls ? 0.8 : 0); return s; };
  for (let run = 0, better = true; better && run < 20; run++) { better = false; for (const a of T) for (const b of T) if (a !== b) for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { const was = cost(a) + cost(b); [a[i], b[j]] = [b[j], a[i]]; if (cost(a) + cost(b) < was - 0.01) better = true; else [a[i], b[j]] = [b[j], a[i]]; } }
  const used = new Set(G.units.map((u) => u.team)), free = [...'ABCDEFGHIJKLMNOP'].filter((x) => !used.has(x)); T.sort((a, b) => a.reduce((s, u) => s + u.c, 0) / a.length - b.reduce((s, u) => s + u.c, 0) / b.length).forEach((t, i) => t.forEach((u) => { u.team = free[i]; }));
}
const waiting = (u) => u.alive && !u.offboard && !u.moved && !u.done && !u.fired && R.morState(u) !== 'broken';
const teamOf = (u) => (u && u.side === 'US' && u.team ? G.units.filter((m) => m.team === u.team && waiting(m)) : []);
const teamCan = (u) => !!u && !G.tut && S.phase === 'player' && !S.air && !naval() && waiting(u) && teamOf(u).length > 1;
const teamOn = () => S.team && !S.solo && teamCan(S.sel);

/* where the others go when the leader drives to h: they keep their places around the leader and take cover close by.
   Worked out in driving order, front first, each one already standing at its goal when the next one is planned, so what you see is what they will do. */
function planTeam(lead, h) {
  const all = teamOf(lead), at = (x) => HX.hexCenter(x.r, x.c), a = at(lead), b = at(h), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, was = all.map((u) => [u, u.r, u.c]);
  const want = new Map(all.map((u) => { const p = at(u); return [u, { x: b.x + (p.x - a.x) * 0.9, z: b.z + (p.z - a.z) * 0.9 }]; })), ahead = (u) => { const p = at(u); return (p.x * dx + p.z * dz) / L; }, out = [];
  try {
    for (const u of all.slice().sort((p, q) => ahead(q) - ahead(p))) {
      const rc = R.reach(u), w = want.get(u); let best = null;
      const rate = (x) => { const p = at(x), t = R.T(x.r, x.c); return Math.hypot(p.x - w.x, p.z - w.z) / HX.HEX_W - (R.covered(t) ? 0.9 : 0) + (['river', 'ford', 'marsh', 'bridge'].includes(t.kind) ? 2.5 : 0); };
      if (u === lead) { if (!rc.best.has(h.r + ',' + h.c)) return null; best = { r: h.r, c: h.c }; }
      else { let v = rate(u) - 0.15; for (const k of rc.best.keys()) { const [r, c] = k.split(',').map(Number); if (r === h.r && c === h.c) continue; const q = rate({ r, c }); if (q < v) { v = q; best = { r, c }; } } }
      if (best) { out.push({ u, ...best, path: R.pathTo(rc, best.r, best.c) }); u.r = best.r; u.c = best.c; } else out.push({ u, r: u.r, c: u.c, path: [{ r: u.r, c: u.c }], stay: true });
    }
  } finally { for (const [u, r, c] of was) { u.r = r; u.c = c; } }
  return out;
}
function teamHexes() {
  const list = [], u = S.sel;
  if (!S.plan) for (const h of litHexes()) list.push({ ...h, col: WINTER ? [0.01, 0.08, 0.3, 0.85] : [0.98, 0.98, 0.93, 0.8], line: WINTER ? 0.17 : 0.2 });
  for (const m of teamOf(u)) list.push({ r: m.r, c: m.c, col: m === u ? [0.9, 0.55, 0.05, 0.75] : [0.95, 0.7, 0.15, 0.5] });
  for (const p of S.plan || []) if (!p.stay) list.push({ r: p.r, c: p.c, col: [0.25, 0.9, 0.35, p.u === u ? 0.95 : 0.7] });
  return list;
}

/* ---- small name tags on the end positions, with a line from each platoon ---- */
const teamCss = document.createElement('style');
teamCss.textContent = `#gWays { position:fixed; inset:0; width:100%; height:100%; z-index:2; pointer-events:none; display:none; }
.endTag { position:fixed; z-index:2; left:0; top:0; pointer-events:none; background:#23803a; color:#fff; border:1.5px solid #14170f; padding:3px 5px; font:800 11px/1 ${SG_FONT}; white-space:nowrap; } .endTag.lead { background:#14602a; font-size:13px; }
#gCard.tm .hd > span:first-child { padding-right:76px; } #gTeam { position:absolute; right:38px; top:4px; min-width:66px; min-height:40px; padding:0 9px; border-radius:5px; border:1.5px solid var(--af-edge); background:var(--af-paper-hi); color:var(--af-ink); font:800 13px/1 -apple-system,system-ui,sans-serif; } #gTeam.on { background:#eda92a; border-color:var(--af-olive-dk); }
#gCard:not(.tm) #gTeam { display:none; }`;
document.head.appendChild(teamCss);
const gWays = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); gWays.id = 'gWays'; document.body.appendChild(gWays);
const gTeam = document.createElement('button'); gTeam.id = 'gTeam'; gTeam.textContent = 'Team'; gCard.appendChild(gTeam);
gTeam.addEventListener('click', () => { if (S.busy || !teamCan(S.sel)) return; const on = teamOn(); S.team = !on; S.solo = false; S.plan = null; S.target = S.aim = null; S.mode = 'move'; S.reach = R.reach(S.sel); refreshHighlights(); hud(); });
let ends = [];
function drawEnds() { for (const e of ends) e.el.remove(); ends = []; gWays.textContent = '';
  for (const p of S.plan || []) if (!p.stay) { const el = document.createElement('div'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.className = 'endTag' + (p.u === S.sel ? ' lead' : ''); el.textContent = p.u.ty.short; document.body.appendChild(el); for (const [k, v] of Object.entries({ fill: 'none', stroke: '#eafbe6', 'stroke-width': 2.5, 'stroke-dasharray': '6 5', style: 'filter:drop-shadow(0 0 1.5px #000)' })) ln.setAttribute(k, v); gWays.appendChild(ln); ends.push({ el, ln, p, w: el.offsetWidth, h: el.offsetHeight }); } }
function tickEnds() {
  const on = !!S.plan && teamOn() && !S.busy && !S.look; gWays.style.display = on ? 'block' : 'none'; if (!on) { if (ends.length) { for (const e of ends) e.el.remove(); ends = []; } return; }
  if (!ends.length || ends[0].p !== S.plan.find((p) => !p.stay)) drawEnds();
  const scr = (x, z, up) => { _v.set(x, standY(x, z) + up, z).project(camera); return _v.z > 1 ? null : { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight }; };
  for (const e of ends) { const c = HX.hexCenter(e.p.r, e.p.c), v = V(e.p.u); e.b = scr(c.x, c.z, 0.3); e.a = scr(v.x, v.z, 0.8); if (e.b) { e.x = e.b.x; e.y = e.b.y - 15; } }
  for (let n = 0; n < 12; n++) for (const p of ends) for (const q of ends) if (p !== q && p.b && q.b) { const ox = (p.w + q.w) / 2 + 2 - Math.abs(q.x - p.x), oy = (p.h + q.h) / 2 + 2 - Math.abs(q.y - p.y); if (ox > 0 && oy > 0) { if (ox < oy) { const s = (q.x < p.x ? -1 : 1) * ox / 2; p.x -= s; q.x += s; } else { const s = (q.y < p.y || q.y === p.y && ends.indexOf(q) < ends.indexOf(p) ? -1 : 1) * oy / 2; p.y -= s; q.y += s; } } }
  for (const e of ends) { const ok = !!e.b && !!e.a; e.el.style.display = e.ln.style.display = ok ? '' : 'none'; if (!ok) continue; e.el.style.transform = `translate(${Math.round(e.x - e.w / 2)}px, ${Math.round(e.y - e.h / 2)}px)`; e.ln.setAttribute('d', `M${e.a.x.toFixed(1)} ${e.a.y.toFixed(1)}L${e.b.x.toFixed(1)} ${e.b.y.toFixed(1)}`); }
}

/* ---- the card ---- */
function teamHud() {
  const u = S.sel, can = teamCan(u) && gCard.style.display !== 'none'; gCard.classList.toggle('tm', can); if (!can) return;
  const on = teamOn(), all = teamOf(u); gTeam.classList.toggle('on', on); gTeam.textContent = `Team ${all.length}`; gTeam.setAttribute('aria-pressed', on); if (!on) return;
  const kinds = new Map(); for (const m of all) kinds.set(m.ty.short, (kinds.get(m.ty.short) || 0) + 1);
  cNm.innerHTML = `<b>${teamName(u.team)}</b>${all.length} platoons`; cSt.textContent = [...kinds].map(([k, n]) => (n > 1 ? `${n} ${k}` : k)).join(', ');
  cInf.innerHTML = all.map((m) => `<div><b>${m.ty.label}</b> ${m.hp}/${m.ty.n}${m.ty.ammo ? `, ammo ${m.ammo}` : ''}${m.dug ? ', dug in' : ''}${zeroed(m) ? ', zeroed in' : ''}</div>`).join('');
  cCmds.style.display = S.busy ? 'none' : ''; for (const [c, b] of Object.entries(cBtn)) { b.style.display = ['move', 'dig', 'rest'].includes(c) ? '' : 'none'; b.classList.remove('go'); b.classList.toggle('on', c === 'move' && !S.plan); }
  cBtn.move.disabled = false; cBtn.dig.disabled = !all.some(R.canDig); cBtn.rest.disabled = !all.some(R.canRest); cBtn.move.textContent = 'Move';
  if (S.plan) { const go = S.plan.filter((p) => !p.stay), cov = S.plan.filter((p) => R.covered(R.T(p.r, p.c))).length, sh = S.plan.filter((p) => shotsFrom(p.u, p).some((x) => x.o)).length; cL3.textContent = `${go.length} move, ${cov} in cover${sh ? `, ${sh} can shoot after` : ''}.`; cBtn.move.textContent = 'Go'; cBtn.move.classList.add('go'); }
  else cL3.textContent = S.busy ? '' : 'Pick a hex for the whole team.';
}
async function teamCommand(c) {
  const u = S.sel, all = teamOf(u);
  if (c === 'move') { if (S.plan) await teamMove(); return; }
  if (c !== 'dig' && c !== 'rest') return;
  let n = 0; for (const m of all) { const k = m.mines; m.mines = 0; if (c === 'dig' ? R.digIn(m) : R.rest(m)) { n++; refreshBadge(V(m)); if (c === 'dig') dust(V(m)); } m.mines = k; }      // an engineer digs in with the others; laying mines stays its own order
  if (!n) return; S.undo = null; refreshMines(); banner(c === 'dig' ? `${teamName(u.team)} dug in` : `${teamName(u.team)} rested`, `${n} platoon${n > 1 ? 's' : ''}`); SND.radio(c === 'dig' ? 'dig' : 'rest', u); select(null); afterAction();
}
/* everybody drives at once as long as nobody shoots at them. Fire or mines stop the rest of the team, so the player decides again. */
async function teamMove() {
  const plan = S.plan.filter((p) => !p.stay), lead = S.sel, name = teamName(lead.team), seen = new Set([...seenUS].map((e) => e.id)), snaps = [], run = []; let hit = null, left = 0;
  S.busy = true; S.target = S.plan = null; setHighlights([]); hud(); SND.radio('move', lead);
  const quiet = (u, path) => { const k = { r: u.r, c: u.c, face: u.face, dug: u.dug }; let ok = true; for (let i = 1; i < path.length && ok; i++) { const o = R.unitAt(path[i].r, path[i].c); if (o && o !== u) continue; R.stepTo(u, path, i); ok = !R.foeMine('US', u.r, u.c) && !R.watchers(u).length; } Object.assign(u, k); return ok; };
  for (const { u, r, c, path } of plan) {
    if (hit || G.over) { left++; continue; } const v = V(u); v.felled = [];
    snaps.push({ u, x: v.x, z: v.z, yaw: v.yaw, fYaw: v.fYaw, snap: { r: u.r, c: u.c, moved: u.moved, dug: u.dug, done: u.done, face: u.face, stand: u.stand } });
    if (quiet(u, path)) { for (let i = 1; i < path.length; i++) R.stepTo(u, path, i); v.forceShow = true; run.push(animateMove(u, path).then(() => { v.forceShow = false; if (u.alive) placeVis(v); refreshBadge(v); })); R.moveUnit(u, r, c); refreshFog(); await wait(260); }
    else { await Promise.all(run); await drive(u, path, true); if (u.alive) placeVis(v); refreshBadge(v); refreshFog(); if (v.overwatched || v.tripped || !u.alive) hit = u; v.overwatched = 0; v.tripped = null; S.busy = true; }
  }
  await Promise.all(run); refreshFog(); const news = [...seenUS].some((e) => !seen.has(e.id));
  S.undo = hit || news || snaps.some((s) => s.u.escaped) ? null : { team: snaps };
  if (hit && left) banner(`${name} stopped`, `${hit.call || hit.ty.short} under fire. ${left} still to move.`, 2800); else if (news && !hit) { banner('Enemy spotted', 'This move stands'); SND.radio('spot', lead); }
  S.busy = false; const next = hit && plan.map((p) => p.u).find(waiting); select(next || null); afterAction();
}
function undoTeam() {
  const s = S.undo; if (S.busy || S.phase !== 'player') return; if (s.team.some((x) => x.u.fired)) { S.undo = null; hud(); return; }
  for (const x of s.team.slice().reverse()) { Object.assign(x.u, x.snap); const v = V(x.u); v.x = x.x; v.z = x.z; v.yaw = x.yaw; v.fYaw = x.fYaw; v.halt = v.easing = false; unfell(v); placeVis(v); refreshBadge(v); }
  S.undo = null; refreshFog(); select(s.team[0].u); saveBattle();
}
/* Next goes team by team while team orders are on */
function nextList(ready) { if (!S.team) return ready; const had = new Set(); return ready.slice().sort((a, b) => (a.team === 'HQ') - (b.team === 'HQ')).filter((u) => { if (!teamCan(u)) return true; if (had.has(u.team)) return false; had.add(u.team); return true; }); }
function nextFrom(list, u) { const i = list.findIndex((x) => x === u || S.team && u && teamCan(x) && x.team === u.team); return list[(i + 1) % list.length]; }
