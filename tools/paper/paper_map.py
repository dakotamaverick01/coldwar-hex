"""Puts the paper map trial (tools/paper/paper_map.js, tips.js) into a test copy made by make_testpage.py. The live page is not touched.
   python3 tools/paper/paper_map.py <test copy folder> <saved battle .json>"""
import sys, json, os, shutil
out, save = sys.argv[1:3]; p = out + '/index.html'; s = open(p).read(); here = os.path.dirname(os.path.abspath(__file__)) + '/'
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
rep("let camAnim = null;\n", "let camAnim = null;\nconst PM = { p: 0, a: 0, turn90: 0, dir: 1 };      // the paper map (tools/paper/paper_map.js)\n")
# --- camera
rep("for (const k of ['yaw', 'pitchOff', 'dist', 'tx', 'tz', 'lift']) cam[k] = mix(camAnim.from[k], camAnim.to[k], e);", "for (const k of ['yaw', 'pitchOff', 'dist', 'tx', 'tz', 'lift']) cam[k] = mix(camAnim.from[k], camAnim.to[k], e);\n    if (Math.max(camAnim.from.dist, camAnim.to.dist) > 245) cam.dist = Math.exp(mix(Math.log(camAnim.from.dist), Math.log(camAnim.to.dist), e));")
rep("  cam.dist = Math.max(DMIN, Math.min(DMAX, cam.dist));\n", "  cam.dist = Math.max(DMIN, Math.min(PM.max(), cam.dist)); PM.step(dt);\n")
rep("  const pitch = clearPitch(cam.tx, cam.tz, ty, cam.yaw, dist, ", "  const pmYaw = PM.yaw(), pitch = PM.cam(PM.p >= 1 ? 1.5 : clearPitch(cam.tx, cam.tz, ty, pmYaw, dist, ")
rep("autoPitch(cam.dist) + cam.pitchOff)));\n  let px", "autoPitch(cam.dist) + cam.pitchOff))));\n  let px")
rep("camPitchUsed += (pitch - camPitchUsed) * (snap ? 1 : Math.min(1, dt * 5));", "camPitchUsed += (pitch - camPitchUsed) * (snap ? 1 : Math.min(1, dt * (PM.p > 0 ? 9 : 5)));")
rep("px = cam.tx + Math.cos(cam.yaw) * cp * dist; pz = cam.tz + Math.sin(cam.yaw) * cp * dist;\n    py", "px = cam.tx + Math.cos(pmYaw) * cp * dist; pz = cam.tz + Math.sin(pmYaw) * cp * dist;\n    py")
rep("function flyTo(to, dur = 1.6) { ", "function flyTo(to, dur = 1.6) { to = PM.fly(to); ")
rep("function fitView(pts, dist, o = {}) {\n", "function fitView(pts, dist, o = {}) {\n  if (PM.hold()) return PM.fit(pts);\n")
rep("for (let t = 0.3; t < 700; t += 0.3 + t * 0.012)", "for (let t = PM.p >= 1 ? 250 : 0.3; t < 1900; t += 0.3 + t * 0.012)")
# --- fingers
rep("    if (together && ", "    if (PM.p < 0.3 && together && ")
rep("      cam.dist *= zoom;\n      cam.yaw -= twist;", "      PM.pinch(a, b, zoom); cam.dist *= zoom; if (PM.p < 0.3) cam.yaw -= twist;")
rep("  lastPinch = { dist, ang, ay: a.y, by: b.y };", "  lastPinch = { dist, ang, ay: a.y, by: b.y, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };")
# --- drawing: at full map the battle costs nothing
rep("  updateTreeLOD(now); tickGrass();\n", "  PM.tickLog(rawDt); if (PM.p < 1) { updateTreeLOD(now); tickGrass(); }\n")
rep("  barsTick(now);\n  renderer.setRenderTarget(rtScene);", "  if (PM.a < 1) {\n  barsTick(now);\n  renderer.setRenderTarget(rtScene);")
rep("  fsPass(post, null);\n\n  for (const [el, wp] of tags)", "  fsPass(post, null);\n  }\n  PM.draw(rawDt); PM.meter?.(now);\n\n  for (const [el, wp] of tags)")
# --- signs: a little smaller, and in the middle of their hex instead of above it
rep("K = 1.08 - 0.16 * Math.max(0, Math.min(1, (cam.dist - 130) / 110));", "K = (1.08 - 0.16 * Math.max(0, Math.min(1, (cam.dist - 130) / 110))) * PM.small(), pmDy = PM.a * SG.h * 0.5;")
rep("* H + (v.plate ? Math.min(90, 1.5 / v.wpp) : 0); list.push(v);", "* H + (v.plate ? Math.min(90, 1.5 / v.wpp) : pmDy * v.k); list.push(v);")
rep("dy = y - v.ay + v.oy + (v.plate ? Math.min(90, 1.5 / v.wpp) : 0);", "dy = y - v.ay + v.oy + (v.plate ? Math.min(90, 1.5 / v.wpp) : pmDy * v.k);")
rep("by = v.ay - (P ? Math.min(90, 1.5 / v.wpp) : 0) + dy;", "by = v.ay - (P ? Math.min(90, 1.5 / v.wpp) : pmDy * v.k) + dy;")
rep("    if (t.pin && pinTag(t, p)) continue;\n", "    if (PM.a > 0.35) { t.el.style.display = 'none'; t.dy = undefined; continue; }\n    if (t.pin && pinTag(t, p)) continue;\n")
# --- what the pencil notes down
rep("  return new Promise((done) => {\n    const v = V(u); v.tYawGoal = 0; v.turn = null;", "  PM.move(u, path, last);\n  return new Promise((done) => {\n    const v = V(u); v.tYawGoal = 0; v.turn = null;")
rep("res = R.attack(att, tgt, react); if (!res) return null; holdHit(b);", "res = R.attack(att, tgt, react); if (!res) return null; holdHit(b); PM.shot(a, b, res);")
rep("  const u = s.u; if (u.fired) { S.undo = null; hud(); return; }\n", "  const u = s.u; if (u.fired) { S.undo = null; hud(); return; } PM.undo(u);\n")
rep("function glideTo(x, z) { ", "function glideTo(x, z) { if (PM.hold()) return; ")
rep("    if (e.heard && R.alive('US')", "    if (e.heard && side === 'SU' && R.alive('US').some((u) => u.ty.hq)) PM.heard(e);\n    if (e.heard && R.alive('US')")
# --- the enemy turn
rep("  repStart(); S.phase = 'enemy';", "  PM.turnStart(); repStart(); S.phase = 'enemy';")
rep("  banner(FOE() + ' turn');\n  await wait(900);\n  await runSide('SU');\n", "  banner(FOE() + ' turn'); PM.look();\n  await wait(900);\n  await runSide('SU');\n  PM.turnEnd();\n")
rep("window.__lt.camera = camera;", "window.__lt.PM = PM;\n" + open(here + 'paper_map.js').read() + '\n' + open(here + 'tips.js').read() + "\nwindow.__lt.camera = camera;")
rep("function turnView(home) {\n", "function turnView(home) {\n  if (PM.hold()) return;      // the map stays where it is, with the red arrows on it\n")
# --- start in the middle of a battle
d = json.load(open(save)); d['cam'].update(json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}); sv = json.dumps(d, separators=(',', ':')); mid = d['m']
q = lambda x: json.dumps(x).replace('</', '<\\/')
rep('<script src="./bins.js"></script>', f'<script>try {{ localStorage.setItem("af-battle", {q(sv)}); localStorage.setItem("af-battle-m", "{mid}"); sessionStorage.setItem("tq", "m={mid}&resume=single"); }} catch (e) {{}}</script>\n<script src="./bins.js"></script>')
s = s.replace("+ '&fps=1'", ''); open(p, 'w').write(s)
if not os.path.exists(out + '/assets/briefing/table.webp'): shutil.copyfile('assets/briefing/table.webp', out + '/assets/briefing/table.webp')
print('ok', len(s))
