"""Phone mock-up of the stage "Make decisions matter": team orders, the "Zeroed in" mark, Soviet guns on platoons that sit still. The game itself is not changed.
   python3 tools/make_team_mockup.py <out folder>      Then publish the folder as a private claude.ai page. Built on tools/make_testpage.py (mission 1).
   The battle starts on turn 4: three turns of platoons that only sat and fired are worked out while the page loads, always the same ones."""
import sys, subprocess
out = sys.argv[1]
subprocess.run([sys.executable, 'tools/make_testpage.py', '1', out, 'Team orders mock-up', 'A playable mock-up of a turn-based 3D hex strategy battle set in 1985, made for a phone held upright. The player gives one order to a whole company team, sees where every platoon will end up, and moves platoons that the enemy guns have zeroed in on.'], check=True)
s = open(f'{out}/index.html').read()
def sub(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
sub(" + '&fps=1';", ';')
# ---- rules: zeroed in, and guns on groups that sit still (as in the trial of 25 Dec: hit chance +40%, two guns, every second turn from turn 4) ----
sub("if (tgt.dug) { p *= 0.7; why.push('target dug in'); }", "if (tgt.dug) { p *= 0.7; why.push('target dug in'); }\n    if (zeroed(tgt)) { p *= 1.4; why.push('target zeroed in'); }")
sub("  function odds(att, tgt, fromHex, reacting) {", """  const zeroed = (u) => u.shotsHere >= 2 && u.spot === K(u.r, u.c);      // fired from this hex two turns running
  function sitting() {                        // start of your turn: who still stands where they stood, and who fired from there
    for (const u of G.units) { if (!u.alive || u.offboard) continue; const k = K(u.r, u.c); if (u.spot === k) u.stay = (u.stay || 0) + 1; else { u.spot = k; u.stay = u.shotsHere = 0; } if (u.firedTurn === G.turn - 1) u.shotsHere = (u.shotsHere || 0) + 1; }
  }
  function guns(ev) {                         // Soviet guns: only on platoons their own troops know about, one turn of warning
    if (G.turn < 4 || G.turn % 2 || (G.barrages || []).some((b) => b.by === 'SU')) return; let best = null;
    const kn = [...G.mem.SU.values()].filter((m) => m.u.alive && !m.u.offboard && !m.u.ty.air && m.u.stay >= 2 && m.r === m.u.r && m.c === m.u.c);
    for (const k of kn) for (const h of HX.hexesWithin(k.r, k.c, 1)) { const n = kn.filter((q) => dist(q, h) <= 1).length; if (n >= 2 && (!best || n > best.n) && T(h.r, h.c) && !alive('SU').some((e) => dist(e, h) <= 2)) best = { n, r: h.r, c: h.c }; }
    if (best) { const b = { by: 'SU', r: best.r, c: best.c, hexes: HX.hexesWithin(best.r, best.c, 1).filter((h) => T(h.r, h.c)), guns: 2, turn: G.turn }; (G.barrages = G.barrages || []).push(b); ev.push({ kind: 'warn', b }); }
  }
  function odds(att, tgt, fromHex, reacting) {""")
sub("if (!G.over) EV.turn(ev);", "if (!G.over) { sitting(); EV.turn(ev); guns(ev); }")
sub("return { G, EV, LAND, TUT,", "return { zeroed, foeMine, covered, G, EV, LAND, TUT,"); s = s.replace(" clearable, mineSpot,", " clearable, mineSpot,")
# ---- the page ----
sub("function select(u) {\n  S.sel = u;", "function select(u) {\n  S.solo = false; S.plan = null; S.sel = u;")
sub("  if (naval()) { navCommand(c); return; }", "  if (naval()) { navCommand(c); return; }\n  if (teamOn()) { teamCommand(c); return; }")
sub("mineHexes(), ...eventHexes(), ...beachHexes());\n  const u = S.sel;", "mineHexes(), ...eventHexes(), ...beachHexes());\n  if (teamOn()) { list.push(...teamHexes()); setHighlights(list); return; }\n  const u = S.sel;")
sub("function doUndo() {", "function doUndo() {\n  if (S.undo && S.undo.team) { undoTeam(); return; }")
sub("      S.aim = { t: hit, o }; S.target = null;", "      S.solo = true; S.plan = null; S.aim = { t: hit, o }; S.target = null;")
sub("{ await playerMove(u, h, t.path); return; }\n", "{ if (teamOn() && S.plan) await teamMove(); else await playerMove(u, h, t.path); return; }\n")
sub("S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null;\n    refreshHighlights(); hud(); return;\n  }\n  select(null);", "S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null; if (teamOn()) S.plan = planTeam(u, h);\n    refreshHighlights(); hud(); return;\n  }\n  select(null);")
sub("function hud() { hudDraw(); tutHud(); }", "function hud() { hudDraw(); tutHud(); teamHud(); }")
sub("nReady = S.phase === 'player' && !S.busy ? R.alive('US').filter(canAct).length : 0;", "nReady = S.phase === 'player' && !S.busy ? nextList(R.alive('US').filter(canAct)).length : 0;")
sub("const ready = R.alive('US').filter(canAct);", "const ready = nextList(R.alive('US').filter(canAct));")
sub("const i = S.sel ? ready.indexOf(S.sel) : -1, u = ready[(i + 1) % ready.length];", "const u = nextFrom(ready, S.sel);")
sub("  tickTray(); tickOdds(dt);\n", "  tickTray(); tickOdds(dt); tickEnds();\n")
sub("  if (u.dug) chip('g', 'Dug in',", "  if (R.zeroed(u)) chip('y', 'Zeroed in', mine ? 'it fired from this hex for two turns, so shots at it hit more often. Moving one hex clears it' : 'shots at it hit more often until it moves');\n  if (u.dug) chip('g', 'Dug in',")
sub("arrivals ? 'Soviet reinforcements reported' : ''", "arrivals ? 'Soviet reinforcements reported' : ((n) => n ? `${n} platoon${n > 1 ? 's' : ''} zeroed in` : '')(R.alive('US').filter(R.zeroed).length)")
sub("  if (G.over) return finish();\n  fastButton(false);", "  if (G.over) return finish();\n  makeTeams(); fastButton(false);")
# the mark on the sign
sub("return { hp: u.hp, n: Math.min(6, u.ty.n),", "return { zero: u.alive && !!R.zeroed && R.zeroed(u), hp: u.hp, n: Math.min(6, u.ty.n),")
sub("t.low = any((q) => q.low);", "t.low = any((q) => q.low); t.zero = any((q) => q.zero);")
sub("  if (t.count > 1) { box(X + w - 11, Y - 8,", "  if (t.zero) { mark(X + w / 2 - 2, P ? Y - 3 : Y, '#ffc01e'); g.beginPath(); g.arc(0, 0, 7.2, 0, 7); g.fill(); g.lineWidth = 1.6; g.stroke(); g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(a * 2.4, b * 2.4); g.lineTo(a * 8.6, b * 8.6); } g.stroke(); g.fillStyle = SG.ink; g.beginPath(); g.arc(0, 0, 1.3, 0, 7); g.fill(); g.restore(); }\n  if (t.count > 1) { box(X + w - 11, Y - 8,")
sub("window.__lt.setGrid(false);\nwindow.__lt.camera", open('tools/team_orders.js').read() + "\nwindow.__lt.setGrid(false);\nwindow.__lt.camera")
# ---- start on turn 4 ----
sub("if (sea) R.setup(M, diff); else setupMission(R, M, HX, diff, Math.random, force); if (saved)", """const real = Math.random; let seed = +(window.__seed || params.get('seed') || 5) * 7919; if (!saved) Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  R.setRandom(Math.random); try { setupMission(R, M, HX, diff, Math.random, force); while (!saved && G.turn < 4 && !G.over) { R.endSide(); if (!G.over) R.aiTurnHeadless('SU'); R.endSide(); } } finally { Math.random = real; R.setRandom(real); }
  if (saved)""")
sub("  for (const v of vis.values()) { placeVis(v); refreshBadge(v); }\n  if (sea) navStart(saved);", "  for (const v of vis.values()) { placeVis(v); if (!v.u.alive) makeWreck(v, true); else refreshBadge(v); } makeTeams();\n  if (sea) navStart(saved);")
sub("if (!saved) saveBattle(); if (sea && !saved) navOrders();", """if (!saved) saveBattle(); if (sea && !saved) navOrders(); for (const b of G.barrages || []) if (b.by === 'SU') barrTag(b);
    if (!saved) { const m = modal(`<h2>Team orders: mock-up</h2><p>Turn 4 at the Saale. Your platoons have not moved for three turns.</p><p><b>1.</b> Tap a platoon, then <b>Team</b> on its card.</p><p><b>2.</b> Tap a hex. You see where everyone goes. Then <b>Go</b>.</p><p><b>3.</b> A yellow crosshair means zeroed in: Soviet shots hit it more often until it moves.</p><p><b>4.</b> Red hexes: Soviet shells land there when you end the turn.</p><button class="go">Start</button>`); m.querySelector('.go').addEventListener('click', () => m.remove()); }""")
open(f'{out}/index.html', 'w').write(s)
# the result screen and the music, which the one-battle copy leaves out
import os, shutil
for f in ['assets/briefing/' + x for x in ('table.webp', 'paper.webp', 'stamp.png', 'sheets/saale.webp', 'sheets/saale_t.webp', 'photos/win.webp', 'photos/lose.webp')] + ['assets/snd/music/' + x for x in sorted(os.listdir('assets/snd/music'))]:
    os.makedirs(os.path.dirname(f'{out}/{f}'), exist_ok=True); shutil.copyfile(f, f'{out}/{f}')
