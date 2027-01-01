# ================= LIVING SOLDIERS (1 Jan 2027): runs after react.py, same rep(old, new) rules =================
rep("const SQUAD_CACHE = new Map();", open('tools/visual/men.js').read() + "const SQUAD_CACHE = new Map();")
rep("  if (v.u.ty.inf) {                                  //", "  if (v.u.ty.inf && !v.menOk) {                                  //")
rep("  tickFalling(dt); tickOutlines();", "  menTick(dt); tickFalling(dt); tickOutlines();")
rep("  if (!v.mem.length || !v.u.alive) return; if (upYet(v)", "  menAlarm(v, x, z, tx, tz); if (!v.mem.length || !v.u.alive) return; if (upYet(v)")
rep("  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base", "  menFire(a, b.x, b.z, (res.shots.length * base + 900) / 1000);\n  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base")
# breathing men do not make the shadows of the whole picture be drawn again, only men who go somewhere (MEN.sv)
rep("(o.instanceMatrix ? o.instanceMatrix.version * 0.53", "(o.instanceMatrix ? (o.userData.sv ?? o.instanceMatrix.version) * 0.53")
