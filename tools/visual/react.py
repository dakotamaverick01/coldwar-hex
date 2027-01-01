# ================= UNDER FIRE (1 Jan 2027): survivors react, runs after pyro.py, same rep(old, new) rules =================
rep("const SQUAD_CACHE = new Map();", open('tools/visual/react.js').read() + "const SQUAD_CACHE = new Map();")
rep("if (P || v.halt) { ox = m.ox;", "if (P || v.halt || v.react) { ox = m.ox;")
rep("if (P || v.easing) yaw = m.yaw;", "if (P || v.easing || v.react) yaw = m.yaw;")
rep("if (!v.easing || v.path || v.air) return;", "if (!v.easing || v.path || v.air || v.react) return;")
rep("    easeStand(v, dt); if (!v.air", "    reactTick(v, dt); easeStand(v, dt); if (!v.air")
# a vehicle that was struck rocks on its springs while it drives: the rocking sits on top of where it is now
rep("r.t += dt; if (r.live &&", "r.t += dt; if (r.live && r.live.react && r.live.mem.includes(r.m)) { r.p.copy(g.position); r.q.copy(g.quaternion); } if (r.live &&")
# small, slow moves still press the springs and raise dust
rep("* 14);\n    if (Math.abs(step) < 1e-4", "* 14); if (v.react) a = Math.max(-1, Math.min(1, a * 2));\n    if (Math.abs(step) < 1e-4")
rep("a = Math.max(-1, Math.min(1, (s - q.s) / dt * 0.42)); q.s +=", "a0 = Math.max(-1, Math.min(1, (s - q.s) / dt * 0.42)); let a = a0; q.s +=")
rep("(v.u.ty.truck ? 0.8 : 1);\n", "(v.u.ty.truck ? 0.8 : 1) * (v.react ? 0.75 : 1);\n")
# who is still waiting for a round, and the alarm when one has landed
rep("  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base", "  const due = new Map(); for (const m of aims) due.set(m, (due.get(m) || 0) + 1); const landed = (m, pb) => { due.set(m, due.get(m) - 1); alarm(b, pb.x, pb.z, a.x, a.z, (q) => due.get(q) > 0); };\n  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base")
rep("else if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); } return; }", "else if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); } landed(m, pb); return; }")
rep("if (gone) { everSeen.add(tgt.id); loseVehicle(b, m, false, W); refreshBadge(b);", "if (gone) { everSeen.add(tgt.id); loseVehicle(b, m, false, W); refreshBadge(b); alarm(b, pb.x, pb.z, a.x, a.z, (q) => due.get(q) > 0);")
rep("    if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); }\n  });", "    if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); } landed(m, pb);\n  });")
# rockets and bombs: away from where they fell
rep("everSeen.add(v.u.id); refreshBadge(v); }\n", "everSeen.add(v.u.id); refreshBadge(v); alarm(v, v.x, v.z, v.x - Math.cos(v.yaw) * 9, v.z - Math.sin(v.yaw) * 9); }\n")
# the film stays a moment longer, so you see what the survivors do
rep("await wait(save ? (res.dmg ? 1500 : 700) : 300);", "await wait(save ? (res.dmg ? 1700 : 1100) : 300);")
rep("else await wait(save ? (res && res.dmg ? 2500 : 1000) : 300);", "else await wait(save ? (res && res.dmg ? 2700 : 1700) : 300);")
# a knocked-out vehicle must look burnt before the film is over (John, 1 Jan): the fire eats over the whole hull within about four seconds
rep("pyLater(6, () => { if (m.dmg) { m.dmg.max = 1; m.dmg.slow = 2; } });", "pyLater(1.3, () => { if (m.dmg) { m.dmg.max = 1; m.dmg.slow = 0.9; } });")
# the camera keeps a survivor in the picture beside the vehicle that is struck
rep("  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base", "  if (cine) rePair(look, b, star, new Set(res.shots.map((s, i) => (s.kill ? aims[i] : null))), a);\n  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base")
rep("warWet(b.x, b.z) ? 16 : 10.8", "warWet(b.x, b.z) ? 16 : b.far ? Math.min(13, 8.2 + b.far * 0.6) : 10.8")
rep("if (dug) digBerms(v);", "if (dug && !v.react) digBerms(v);")
# earthworks stay while the platoon stands in them, also when it fires
rep("dug = v.u.dug && !v.path && upYet(v), P = v.path", "dug = inHole(v) && !v.path && upYet(v), P = v.path")
rep("v.berm.visible = show && u.dug && upYet(v) && !v.path;", "v.berm.visible = show && inHole(v) && upYet(v) && !v.path;")
