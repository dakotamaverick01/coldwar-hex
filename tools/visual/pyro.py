# ================= PYRO (trial, 1 Jan 2027): see tools/visual/pyro.js =================
rep("float cloudShade(vec3 wp){ vec2 p", """uniform vec4 uPL[4]; uniform vec4 uPS[3];
vec3 pyGlow(vec3 wp, vec3 n){ vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { if (uPL[i].w < 0.01) break; vec3 d = uPL[i].xyz - wp; float q = dot(d, d), l = dot(n, n) < 0.1 ? 0.8 : 0.25 + 0.75 * max(dot(n, d) / sqrt(q + 1e-3), 0.0); s += vec3(1.0, 0.40, 0.10) * (uPL[i].w * l / (1.0 + 0.55 * q)); } return min(s, vec3(5.0)); }
float pyShade(vec3 wp){ float k = 1.0; for (int i = 0; i < 3; i++) { if (uPS[i].w < 0.01) continue; vec2 g = -uSunDir.xz / max(uSunDir.y, 0.22) + vec2(0.66, 0.29), p = wp.xz - uPS[i].xy; float L = length(g); g /= L; float t = dot(p, g), w = 1.1 + 0.13 * max(t, 0.0), d = abs(dot(p, vec2(-g.y, g.x)));
  k *= 1.0 - uPS[i].w * smoothstep(w * 1.5, w * 0.3, d) * smoothstep(0.0, 3.0, t) * smoothstep(20.0 * L, 7.0 * L, t) * (0.65 + 0.5 * lt_noise(wp.xz * 0.55 - vec2(uTime * 0.9, uTime * 0.4))); } return k; }
float cloudShade(vec3 wp){ vec2 p""")
rep("  return 1.0 - uCloud * smoothstep(0.5, 0.72, n); }", "  return (1.0 - uCloud * smoothstep(0.5, 0.72, n)) * pyShade(wp); }")
rep("gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);", "gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos) + diffuseColor.rgb * pyGlow(vWPos, inverseTransformDirection(normal, viewMatrix)), vWPos);")
rep("t.rgb * t.rgb * 4.0 * cloudShade(vWPos), vWPos)", "t.rgb * t.rgb * 4.0 * (cloudShade(vWPos) + pyGlow(vWPos, vec3(0.0)) * 0.3), vWPos)")
rep("  uBurn:     { value: null },", "  uBurn:     { value: null },\n  uPL:       { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },\n  uPS:       { value: [0, 1, 2].map(() => new THREE.Vector4()) },")
rep("uMist: { value: 0 }, uFocus", "uMist: { value: 0 }, uWv: { value: new THREE.Vector4() }, uHz: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uFocus")
rep("uniform float uFocus, uDof, uRain, uMist;", "uniform float uFocus, uDof, uRain, uMist; uniform vec4 uWv; uniform vec4 uHz[2];")
rep("      vec2 uv = vUv;\n", """      vec2 uv = vUv; float asp = uRes.x / uRes.y, ring = 0.0;
      if (uWv.w > 0.0) { vec2 d = (uv - uWv.xy) * vec2(asp, 1.0); float r = length(d), w = 0.03 + uWv.z * 0.13; ring = smoothstep(w, 0.0, abs(r - uWv.z)) * smoothstep(0.0, 0.05, r); uv -= d / max(r, 1e-3) / vec2(asp, 1.0) * ring * uWv.w; ring *= uWv.w * 5.0; }
      for (int i = 0; i < 2; i++) if (uHz[i].w > 0.0) { vec2 d = (uv - uHz[i].xy) * vec2(asp, 0.7); float k = smoothstep(uHz[i].z, 0.0, length(d)); if (k > 0.0) { vec2 q = uv * vec2(asp, 1.0) / uHz[i].z * 4.0 - vec2(0.0, uTime * 2.6); uv += (vec2(vn(q), vn(q + 9.0)) - 0.5) * k * uHz[i].w * 3.0; } }
""")
rep("      c = agx(c * uExposure);", "      c *= 1.0 + ring; c = agx(c * uExposure);")
rep("  return { muzzle, tracer, impact, burn,", "  return { parts: { star, sparks, glow, flash, clods, hot, smoke }, muzzle, tracer, impact, burn,")
rep("function clearScars() {", open('tools/visual/pyro.js').read() + "\n" + open('tools/visual/volume.js').read() + "\n" + open('tools/visual/hits.js').read() + "\n" + open('tools/visual/war.js').read() + "\nfunction clearScars() { pyClear(); hitClear();")
# clouds with depth: their own pass after the scene, laid over the picture before the glow
rep("f.t = Math.min(1, f.t + dt / FALL_S *", "f.t = Math.min(1, f.t + dt / (f.r.snap ? 1.2 : FALL_S) *")      # a trunk snapped by a round comes down with weight
rep("_fp.y += 0.05 * k;", "_fp.y += 0.05 * k - (r.snap || 0) * k * k;")
rep("  renderer.render(scene, camera);\n  sceneInfo.calls", "  renderer.render(scene, camera); volPass();\n  sceneInfo.calls")
rep("uMist: { value: 0 }, uWv:", "uMist: { value: 0 }, tVol: { value: null }, uVolOn: { value: 0 }, uWv:")
rep("uniform float uFocus, uDof, uRain, uMist; uniform vec4 uWv;", "uniform sampler2D tVol; uniform float uVolOn; uniform float uFocus, uDof, uRain, uMist; uniform vec4 uWv;")
rep("    void main(){\n      vec2 uv = vUv; float asp", """    float lz(vec2 u){ float n = texture2D(tD, u).r * 2.0 - 1.0; return 2.0 * 0.2 * 1400.0 / (1400.2 - n * 1399.8); }
    vec4 volAt(vec2 u){ vec2 r = vec2(textureSize(tVol, 0)); if (texture2D(tVol, u + vec2(-0.5, -0.5) / r).a + texture2D(tVol, u + vec2(0.5, -0.5) / r).a + texture2D(tVol, u + vec2(-0.5, 0.5) / r).a + texture2D(tVol, u + vec2(0.5, 0.5) / r).a <= 0.0) return vec4(0.0); float z = lz(u), W = 0.0; vec4 s = vec4(0.0);      // four soft samples half a step apart: the four offsets of the ray steps cancel out and no block edges show. Those at the same depth count
      for (int a = 0; a < 4; a++) { vec2 q = u + (vec2(a & 1, a >> 1) - 0.5) / r; float w = 1.0 / (0.04 + abs(lz(q) - z)); s += texture2D(tVol, q) * w; W += w; } return s / W; }
    void main(){\n      vec2 uv = vUv; float asp""")
rep("      float ty = abs(vUv.y - uTiltCenter);", "      if (uVolOn > 0.5) { vec4 v = volAt(uv); c = c * (1.0 - v.a) + v.rgb; }\n      float ty = abs(vUv.y - uTiltCenter);")
rep("uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, vertexShader: FS_VERT,", "uniforms: { tSrc: { value: null }, tVol: { value: null }, uVolOn: { value: 0 }, uTexel: { value: new THREE.Vector2() } }, vertexShader: FS_VERT,")
rep("fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv; vec3 ok3", "fragmentShader: `uniform sampler2D tSrc, tVol; uniform float uVolOn; uniform vec2 uTexel; varying vec2 vUv; vec3 ok3")
rep("      gl_FragColor = vec4(min(c*0.25, vec3(16.0)), 1.0); }`,", "      c *= 0.25; if (uVolOn > 0.5) { vec4 v = texture2D(tVol, vUv); c = c * (1.0 - v.a) + ok3(v.rgb); } gl_FragColor = vec4(min(c, vec3(16.0)), 1.0); }`,")
rep("downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtQ);", "downMat.uniforms.tSrc.value = rtScene.texture; downMat.uniforms.uVolOn.value = post.uniforms.uVolOn.value; fsPass(downMat, rtQ); downMat.uniforms.uVolOn.value = 0;")


rep("renderer.setAnimationLoop(frame);", open('tools/visual/pyro_show.js').read() + "\n" + open('tools/visual/volley_show.js').read() + "\nrenderer.setAnimationLoop(frame);")
rep("function crater(x, z, R, kind) {", "function crater(x, z, R, kind) { const R0 = R; if (PY.on) R *= 1.55;")
rep("Math.round(z * 10) / 10, R, kind]); if (FXS.holes", "Math.round(z * 10) / 10, R0, kind]); if (FXS.holes")
# ---- the fights themselves (war.js) ----
rep("    if (!sh.hit) { pb.x += (Math.random() - 0.5) * 6;", "    const W = warAim(b, m, sh, pa, pb, kind, res, cine); if (!W && !sh.hit) { pb.x += (Math.random() - 0.5) * 6;")
rep("    const pk = pb.clone(); if (cine && sh.kill) {", "    if (W) { const gone = warLand(W, b, sh, pb, cine, i === lastKill); if (gone) { everSeen.add(tgt.id); loseVehicle(b, m, false, W); refreshBadge(b); if (m.hold && i === lastKill) await new Promise((r) => setTimeout(r, m.hold * 1000)); } else if (sh.kill) { everSeen.add(tgt.id); loseVehicle(b, m); refreshBadge(b); } return; }\n    const pk = pb.clone(); if (cine && sh.kill) {")
rep("function loseVehicle(v, m, quiet) {", "function loseVehicle(v, m, quiet, W) {")
rep("  scene.attach(m.g); m.g.visible = true; burnOut(v, m, quiet);\n}", "  scene.attach(m.g); m.g.visible = true; burnOut(v, m, quiet, W);\n}")
rep("function burnOut(v, m, quiet) {", "function burnOut(v, m, quiet, W) {")
rep("  if (!quiet) rollClear(v, m); const blown =", "  const owed = WARFX.owed; if (!quiet && !W && owed && !v.air && m.hull.userData.lod) { WARFX.owed = null; W = warFromAbove(m); }\n  if (W && !quiet && !warRoom(6)) { W = null; PY.k = 0.58; pyBang({ x: m.g.position.x, y: m.g.position.y + 0.7, z: m.g.position.z }, 'kill', true); } if (W && !quiet) { warKill(v, m, W); return; }\n  if (!quiet) rollClear(v, m); const blown =")
rep("function charMem(m, u, blown) {", "function charMem(m, u, blown) { if (m.dmg) dmgDrop(m);")
rep("wrecks.shift();\n", "wrecks.shift(); if (w.m.war) warEnd(w.m);\n")
rep("const s = near ? l.hi : l; m.hull.geometry = s.hull; if (m.turret) m.turret.geometry = s.turret; }", "const s = near ? l.hi : l; if (m.dmg) { dmgLod(m, near, s); continue; } m.hull.geometry = s.hull; if (m.turret) m.turret.geometry = s.turret; }")
rep("m.turret.position.set(f.t[0], LIE.y, f.t[1]); m.turret.rotation.set(LIE.x, f.t[2], LIE.z);", "m.turret.position.set(f.t[0], f.t[3] ? 0.02 : LIE.y, f.t[1]); m.turret.rotation.set(f.t[3] ? 0.06 : LIE.x, f.t[2], LIE.z);")
rep("ruin: ruinList(), down:", "ruin: ruinList(), snaps: HT.snaps.map((s) => [s.r.id, r2(s.r.fallTo), s.r.snap]), down:")
rep("  for (const id of sv.down || []) {", "  for (const [id, yaw, h] of sv.snaps || []) { const r = TREE_LIST[id]; if (r && !r.down) { snapTree(r, yaw, h); const i = falling.findIndex((f) => f.r === r); if (i >= 0) falling.splice(i, 1); leanTree(r, 1); } }\n  for (const id of sv.down || []) {")
rep("await wait(save ? (res && res.dmg ? 2000 : 800) : 300);", "await wait(save ? (res && res.dmg ? 2500 : 1000) : 300);")

# the film of what a round does: closer and lower than before, now that there is something to see
rep("dist: b.ship ? 34 : b.air ? 25 : 16, lift: b.air ? 3.2 : b.ship ? 1.5 : 0, pitch: 0.05 }), dur);", "dist: b.ship ? 34 : b.air ? 25 : warWet(b.x, b.z) ? 16 : 10.8, low: !b.ship && !b.air, lift: b.air ? 3.2 : b.ship ? 1.5 : 0.35, pitch: 0.05 }), dur);")
rep("NFX.setScale(sh.kill ? 0.58 : 0.6); if (!b.air", "NFX.setScale(sh.kill ? (warWet(pb.x, pb.z) ? 0.40 : 0.58) : 0.6); if (!b.air")
