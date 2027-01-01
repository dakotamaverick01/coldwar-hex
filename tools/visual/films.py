# ================= CALMER FILMS, AIR STRIKES (1 Jan 2027): runs after men.py, same rep(old, new) rules =================
rep("const SQUAD_CACHE = new Map();", open('tools/visual/films.js').read() + "const SQUAD_CACHE = new Map();")
rep("function flyTo(to, dur = 1.6) { snapCam", "function flyTo(to, dur = 1.6) { clearTimeout(CF.tm); CF.home = null; snapCam")
rep("function glideTo(x, z) { camGoal = { x, z }; }", "function glideTo(x, z) { if (cfGo(x, z)) return; camGoal = { x, z }; }")
# the shooter's view: remembers the map camera of the first film in a chain
rep("""  const save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;""", """  const save = cfView();
  if (secs !== CUT && cfStill(b)) { clearTimeout(CF.tm); CF.home = null; FXS.focus = b; return save; }      // the same platoon again: wait with it for the next round
  if (CF.home) secs = CUT; const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;""")
rep("  flyTo(bestView(b, battleYaw(a, b), { offs: b.ship ?", "  const to = bestView(b, battleYaw(a, b), { offs: b.ship ?")
rep("b.far ? Math.min(13, 8.2 + b.far * 0.6) : 10.8,", "b.far ? Math.min(b.wide || 12.5, 7.2 + b.far * 0.6) : 9.6,")
rep("lift: b.air ? 3.2 : b.ship ? 1.5 : 0.35, pitch: 0.05 }), dur); ", "lift: b.air ? 3.2 : b.ship ? 1.5 : 0.35, pitch: 0.05 }); flyTo(to, cfDur(to, dur)); ")
# whoever shoots back does it in the picture you are in
rep("if (save) { FXS.dofGoal = 0; b.sp.visible = false; camOnShooter(b, a, CUT); }", "if (save) { FXS.dofGoal = 0; b.sp.visible = false; lvShooter(b, a); }")
rep("""  a.sp.visible = !a.wreck; b.sp.visible = !b.wreck;
  FXS.cine = false; if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }""", """  a.sp.visible = !a.wreck; b.sp.visible = !b.wreck;
  FXS.cine = false; if (save) await cfEnd(save, sm, res && !react && a.u.alive && Math.hypot(a.x - cam.tx, a.z - cam.tz) < Math.hypot(b.x - cam.tx, b.z - cam.tz) ? a : b);""")
rep("  cam.tx = Math.max(-BOARD.hx, Math.min(BOARD.hx, cam.tx)); cam.tz = Math.max(-BOARD.hz, Math.min(BOARD.hz, cam.tz));", """  if (!(jet && jet.film)) { cam.tx = Math.max(-BOARD.hx, Math.min(BOARD.hx, cam.tx)); cam.tz = Math.max(-BOARD.hz, Math.min(BOARD.hz, cam.tz)); }
  if (FXS.cine && !camAnim && cam.dist > 7 && cam.dist < 16 && !cfHit(camera.position.x - (camera.position.x - cam.tx) * 0.06, camera.position.y, camera.position.z - (camera.position.z - cam.tz) * 0.06)) cam.dist *= 1 - dt * 0.018;      // a slow push in, so a film is never a still picture""")
# ---- air strikes: along with the jet first, then close to the target when the rounds land
rep("  if (j.d > j.L + 190) {", "  cfChase(j); if (j.d > j.L + 190) {")
rep("from = { x: b.x + (Math.random() < 0.5 ? -1 : 1) * 30, z: b.z + (side === 'US' ? 104 : -104) }", "from = { x: b.x + (Math.random() < 0.5 ? -1 : 1) * 30, z: b.z + (side === 'US' ? 1 : -1) * (cinema ? 158 : 104) }")
rep("""    save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz }; camGoal = null; FXS.cine = true; FXS.focus = b; lvSay(res.strike""", """    save = cfView(); camGoal = null; FXS.cine = true; FXS.focus = null; lvSay(res.strike""")
rep("""side); setTimeout(() => FXS.cine && lvTarget(b), 2600 / sm);
    const back = battleYaw(from, b); flyTo({ tx: b.x, tz: b.z, dist: 36, lift: 4.5, pitchOff: -0.12, yaw: clearYaw(b.x, b.z, 36, back, [0.42, -0.42, 0.6, -0.6]) }, 0.8 / sm);""", """side);""")
rep("SND.radio('inbound', flyer); await wait(700); SND.gun('jet', b.x, b.z);\n", "SND.radio('inbound', flyer); await wait(save ? 250 : 700); SND.gun('jet', b.x, b.z);\n")
rep("{ x: b.x, z: b.z }, res.aborted), at = async", "{ x: b.x, z: b.z }, res.aborted), look = { x: b.x, z: b.z, of: b, far: 12, wide: 14, mem: b.mem.map((m) => ({ ox: m.ox, oz: m.oz })) }; if (save) { flyTo({ tx: from.x, tz: from.z }, CUT); j.film = { dist: 21, side: Math.random() < 0.5 ? -1 : 1, pitch: -0.02, stop: res.aborted ? j.L + 16 : 0 }; } const at = async")
rep("await wait(300); floatText(b.x, standY(b.x, b.z) + 5, b.z, `Driven off by", "await wait(300); const q = save ? j.g.position : { x: b.x, y: standY(b.x, b.z) + 3, z: b.z }; floatText(q.x + j.ux * 8, q.y + 2, q.z + j.uz * 8, `Driven off by")
rep("await at(j.L - 46); SND.gun('gau', b.x, b.z);", "await at(j.L - 52); SND.gun('gau', b.x, b.z); if (save) (async () => { await wait(330); j.film = null; FXS.focus = b; lvTarget(b); camOnTarget({ x: b.x - j.ux * 60, z: b.z - j.uz * 60 }, look, CUT); })();")
rep("if (sh.kill) loseVehicle(b, m); await wait(110);\n    }\n    holdHit(b, false); if (res.killed) makeWreck(b); everSeen.add(tgt.id);", "if (sh.kill) loseVehicle(b, m); await wait(110);\n    }\n    if (!res.killed) alarm(b, b.x, b.z, b.x - j.ux * 60, b.z - j.uz * 60);\n    holdHit(b, false); if (res.killed) makeWreck(b); everSeen.add(tgt.id);")
rep("""  holdHit(b, false); b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog();
  if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; return res;
}
/* a firefight""", """  holdHit(b, false); b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog();
  j.film = null; if (save) await cfEnd(save, sm, b);
  S.busy = false; return res;
}
/* a firefight""")
