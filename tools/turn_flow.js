/* ============================================================
   TURN FLOW: what the Soviet turn did to you, who still needs you, and a word before you waste shots.
   - gRep: up to three lines after the Soviet turn. A tap on a line shows the place
   - needsYou: the platoons that Next counts and shows first
   - endWarn: the first End turn with shots left only says so, the second one ends the turn
   - NOW lines for the battles without lines of their own (tools/happen_show.js has the others)
   ============================================================ */
const gRep = mk('div', 'gRep'); gRep.setAttribute('role', 'status');
{ const s = document.createElement('style'); s.textContent = `
#gRep { position:fixed; z-index:2; left:12px; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 70px); max-width:480px; display:none; background:var(--af-paper-hi); color:var(--af-ink); border:2px solid var(--af-olive-dk); border-radius:4px; box-shadow:0 3px 12px rgba(0,0,0,.4); font:15px/1.25 -apple-system,system-ui,sans-serif; }
#gRep h2 { margin:0; padding:8px 12px 2px; font-size:12.5px; font-weight:800; color:#a23c17; }
#gRep button { display:flex; width:100%; min-height:44px; align-items:center; gap:9px; padding:4px 12px; border:0; border-top:1px solid rgba(40,44,30,.18); background:none; color:inherit; font:inherit; text-align:left; }
#gRep h2 + button { border-top:0; } #gRep i { flex:none; width:10px; height:10px; border-radius:2px; background:#ff5a4d; } #gRep i.us { background:#5fa6ff; } #gRep i.hit { background:#e0a020; } #gRep small { display:block; font-size:12.5px; opacity:.75; } #gRep u { margin-left:auto; flex:none; font-weight:700; }
body.asking #gRep, body.lvc #gRep { visibility:hidden; }`; document.head.append(s); }
let turnWas = null, repOn = null;
function repStart() {      // your turn is over: remember how things stand
  repOn = null; turnWas = AUTO || G.tut || naval() ? null : { hp: new Map(G.units.filter((u) => u.alive).map((u) => [u, u.hp])), own: new Map(G.objectives.map((o) => [o.name, o.owner])) };
}
function repLines() {
  const w = turnWas; if (!w) return []; const L = [], spot = (u) => ({ x: V(u).x, z: V(u).z }), of = (u) => (u.call && u.call !== u.ty.label ? `<small>${u.call}</small>` : '');
  for (const o of G.objectives) if (w.own.has(o.name) && w.own.get(o.name) !== o.owner) { const h = o.hexes[0], p = spotOf(h.r, h.c); L.push({ rank: 9, c: o.owner === 'US' ? 'us' : '', t: o.owner === 'US' ? `${o.name} is yours` : `The enemy took ${o.name}`, at: { x: p.x, z: p.z } }); }
  for (const [u, hp] of w.hp) if (u.side === 'US' && !u.escaped && !u.offboard && !u.ty.air) {
    if (!u.alive) L.push({ rank: 5 + (u.cost || 0) / 100, c: '', t: `${u.ty.label} destroyed${of(u)}`, at: spot(u) });
    else if (u.hp < hp) L.push({ rank: 1 + (hp - u.hp) / hp, c: 'hit', t: `${u.ty.label}: ${u.hp} of ${u.ty.n} left${of(u)}`, at: spot(u) });
  }
  L.sort((a, b) => b.rank - a.rank); return L;
}
function repShow() {
  const L = repLines(); turnWas = null; if (!L.length) return; repOn = { G, n: ordered() }; const top = L.slice(0, 3), more = L.length - 3;
  gRep.innerHTML = `<h2>Enemy turn${more > 0 ? ` · ${more} more hit` : ''}</h2>` + top.map((l, i) => `<button data-i="${i}"><i class="${RED() ? (l.c === 'us' ? '' : 'us') : l.c}"></i><span>${l.t}</span><u>Show</u></button>`).join('');
  gRep.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', (e) => { e.stopPropagation(); if (S.busy) return; camGoal = null; flyTo(fitView([top[i].at], 70), 0.7); })); repHud();
}
const ordered = () => G.units.filter((u) => u.side === 'US' && (u.moved || u.fired || u.done)).length;
function repHud() {      // called at the end of hud(): your first order puts it away, and it steps aside while a platoon or a lesson is on screen
  if (repOn && (repOn.G !== G || S.phase !== 'player' || S.busy || ordered() !== repOn.n)) repOn = null;
  gRep.style.display = repOn && !S.sel && !S.air && !les ? 'block' : 'none';
  if (les && G && G.mission && NOW[G.mission.id] === anyNow) { gNow.style.display = 'none'; document.body.classList.remove('nowOn'); }      // one box at a time
}

/* ---- who needs you ---- */
const inBarrage = (u) => (G.barrages || []).some((q) => q.by === 'SU' && q.hexes.some((h) => h.r === u.r && h.c === u.c));
function needsYou(u) {
  if (offered.G === G && offered.turn === G.turn && offered.ids.has(u.id)) return false; if (shotAt(u) || !u.moved && !u.ty.air && (inBarrage(u) || zeroed(u))) return true;
  if (u.moved || u.done || u.ty.truck || u.ty.hq || u.ty.air || u.ty.indirect || u.pin > G.turn) return false; return !u.dug || G.mission.type === 'capture' || G.mission.type === 'breakout';
}
function needList(list) {      // nearest to a known enemy first
  const foes = [...seenUS].filter((e) => e.alive), far = (u) => foes.reduce((d, e) => Math.min(d, HX.hexDistance(u, e)), 99); return list.filter(needsYou).map((u) => [far(u), u]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

/* ---- End turn with shots left ---- */
let warned = '';
function endWarn() {
  const say = nowStep(); if (say && /Tap End turn\.$/.test(say.t) && G.turn === 1) return false;      // we told you to end the turn
  if (AUTO || G.tut || naval()) return false; const key = G.turn + ':' + (G.mission.id || ''); if (warned === key) return false; shotsLeft(); const n = R.alive('US').filter((u) => !offered.ids.has(u.id) && shotAt(u)).length; if (!n) return false;
  warned = key; banner(n > 1 ? `${n} platoons can still fire` : 'A platoon can still fire', 'Tap Next to see. Tap End turn again to end.', 2600); return true;
}

/* ---- the Now box for every other battle ---- */
function anyNow() {
  const T = G.turn, kind = G.mission.type, at = (o) => [o.hexes[0].r, o.hexes[0].c], held = (o) => R.alive('US').some((u) => !u.ty.air && o.hexes.some((h) => h.r === u.r && h.c === u.c));
  const lost = G.objectives.filter((o) => o.owner !== 'US').sort((a, b) => b.pts - a.pts), t = (G.tasks || []).find((x) => x.state === 'open' && !held(x)), u = S.sel && S.sel.side === 'US' ? S.sel : null;
  if (u && (S.aim || shotAt(u))) return { t: shotLine('') };
  if (kind === 'hold' && lost.length) return { at: at(lost[0]), t: `${lost[0].name} is lost. Send infantry to take it back.` };
  if (kind === 'capture' && lost.length) { const mine = R.alive('US').filter((x) => x.ty.inf || x.ty.foot), near = lost.slice().sort((a, b) => Math.min(...mine.map((x) => HX.hexDistance(x, a.hexes[0]))) - Math.min(...mine.map((x) => HX.hexDistance(x, b.hexes[0]))))[0]; return { at: at(near), t: `Take ${near.name}. Only infantry can.` }; }
  if (t && t.get && !shotsLeft().length) return { at: at(t), t: `Bonus: ${t.hold ? `hold ${t.name} until` : `reach ${t.name} by`} turn ${t.by} for ${t.get}.` };
  if (t && !t.get) return { at: at(t), t: t.hold ? `Put a platoon in ${t.name}. Hold it to turn ${t.by}.` : `Move a platoon to ${t.name} by turn ${t.by}.` };
  if (kind === 'destroy') return { t: shotLine('Stop the column before it gets away.') };
  return { t: shotLine(T >= G.maxTurn - 1 ? `Hold ${T === G.maxTurn ? 'one' : 'two'} more turn${T === G.maxTurn ? '' : 's'}.` : 'Hold what you have.') };
}
for (const m of Object.values(MISSIONS)) if (!NOW[m.id] && ['hold', 'capture', 'destroy'].includes(m.type)) NOW[m.id] = anyNow;
