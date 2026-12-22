# Hooks for the battle film (tools/film.js). Runs last, same rep(old, new) rules as edits.py.
rep("window.__lt.setGrid(false);\nwindow.__lt.camera", open('tools/film.js').read() + "\nwindow.__lt.film = FILM;\nwindow.__lt.setGrid(false);\nwindow.__lt.camera")
# recording
rep("  if (att.ty.area) return rockets(att, tgt, res, targets, guns, cine);", "  if (att.ty.area) { FILM.shot(att, tgt, react, res, a, b); return rockets(att, tgt, res, targets, guns, cine); }")
rep("  const star = aims[lastKill >= 0", "  FILM.shot(att, tgt, react, res, a, b, aims);\n  const star = aims[lastKill >= 0")
rep("  const res = R.strike(side, tgt); hud();", "  const res = R.strike(side, tgt); FILM.strike(side, tgt, res, b); hud();")
rep("  const i = v.mem.indexOf(m); if (i < 0) return; v.mem.splice(i, 1);", "  const i = v.mem.indexOf(m); if (i < 0) return; FILM.loss(v, m); v.mem.splice(i, 1);")
rep("    v.path = { pts, i: 0, seg: 0, gone: 0, total, last,", "    FILM.move(v, pts);\n    v.path = { pts, i: 0, seg: 0, gone: 0, total, last,")
rep("  missionLook(M.id); clearScars();", "  missionLook(M.id); clearScars(); FILM.reset(M.id);")
# the button on the two result cards
rep("  R.updateObjectives();\n  const s = R.score();", "  R.updateObjectives(); FILM.end(R.score());\n  const s = R.score();")
rep("  const [again, choose] = m.querySelectorAll('.go');", "  const [again, choose] = m.querySelectorAll('.go'); FILM.button(m);")
rep("<button class=\"go\">See the result</button>`);", "<button class=\"go\">See the result</button>`); const seeResult = m.querySelector('.go'); FILM.button(m);")
rep("  m.querySelector('.go').addEventListener('click', () => { m.remove(); campScreen('result'); });", "  seeResult.addEventListener('click', () => { m.remove(); campScreen('result'); });")
# playing
rep("  updateCamera(rawDt); battleCamera(); battleTick(dt, rawDt);", "  updateCamera(rawDt); FILM.frame(rawDt); battleCamera(); battleTick(dt, rawDt);")
rep("const d = camera.position.distanceTo(v.group.position), near = d <", "const d = camera.position.distanceTo(v.group.position) * camera.fov / 35, near = d <")
rep(": v.u.ty.fast ? 30 : 22) * spd();", ": v.u.ty.fast ? 30 : 22) * spd() * (v.pace || 1);")
