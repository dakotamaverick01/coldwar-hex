# ================= HOWITZERS RAISE THEIR GUNS (1 Jan 2027), runs after react.py and films.py, same rep(old, new) rules =================
rep("const SQUAD_CACHE = new Map();", open('tools/visual/guns.js').read() + "const SQUAD_CACHE = new Map();")
rep("    reactTick(v, dt);", "    gunTick(v, dt); reactTick(v, dt);")
rep("  const shots = res.shots.map(async (sh, i) => {\n    await wait(i * base", "  const lay = gunLay(a);\n  const shots = res.shots.map(async (sh, i) => {\n    await wait(lay + i * base")
rep("    const W = warAim(b, m, sh, pa, pb, kind, res, cine);", "    const up = a.gl && g.turret && !g.dmg; if (up) gunTip(a, g, pa);\n    const W = warAim(b, m, sh, pa, pb, kind, res, cine);")
rep("      if (att.ty.indirect) NFX.muzzle(", "      if (up) { NFX.muzzle(pa, { x: Math.cos(face) * 0.75, y: 0.66, z: Math.sin(face) * 0.75 }, kind); g.kick = 0.7; }\n      else if (att.ty.indirect) NFX.muzzle(")
