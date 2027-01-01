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
rep("function clearScars() {", open('tools/visual/pyro.js').read() + "\n" + open('tools/visual/volume.js').read() + "\n" + open('tools/visual/hits.js').read() + "\nfunction clearScars() { pyClear(); hitClear();")
# clouds with depth: their own pass after the scene, laid over the picture before the glow
rep("f.t = Math.min(1, f.t + dt / FALL_S *", "f.t = Math.min(1, f.t + dt / (f.r.snap ? 1.2 : FALL_S) *")      # a trunk snapped by a round comes down with weight
rep("_fp.y += 0.05 * k;", "_fp.y += 0.05 * k - (r.snap || 0) * k * k;")
rep("  renderer.render(scene, camera);\n  sceneInfo.calls", "  renderer.render(scene, camera); volPass();\n  sceneInfo.calls")
rep("uMist: { value: 0 }, uWv:", "uMist: { value: 0 }, tVol: { value: null }, uVolOn: { value: 0 }, uWv:")
rep("uniform float uFocus, uDof, uRain, uMist; uniform vec4 uWv;", "uniform sampler2D tVol; uniform float uVolOn; uniform float uFocus, uDof, uRain, uMist; uniform vec4 uWv;")
rep("    void main(){\n      vec2 uv = vUv; float asp", """    float lz(vec2 u){ float n = texture2D(tD, u).r * 2.0 - 1.0; return 2.0 * 0.2 * 1400.0 / (1400.2 - n * 1399.8); }
    vec4 volAt(vec2 u){ vec2 r = vec2(textureSize(tVol, 0)); float z = lz(u), W = 0.0; vec4 s = vec4(0.0);      // four soft samples half a step apart: the four offsets of the ray steps cancel out and no block edges show. Those at the same depth count
      for (int a = 0; a < 4; a++) { vec2 q = u + (vec2(a & 1, a >> 1) - 0.5) / r; float w = 1.0 / (0.04 + abs(lz(q) - z)); s += texture2D(tVol, q) * w; W += w; } return s / W; }
    void main(){\n      vec2 uv = vUv; float asp""")
rep("      float ty = abs(vUv.y - uTiltCenter);", "      if (uVolOn > 0.5) { vec4 v = volAt(uv); c = c * (1.0 - v.a) + v.rgb; }\n      float ty = abs(vUv.y - uTiltCenter);")
rep("uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, vertexShader: FS_VERT,", "uniforms: { tSrc: { value: null }, tVol: { value: null }, uVolOn: { value: 0 }, uTexel: { value: new THREE.Vector2() } }, vertexShader: FS_VERT,")
rep("fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv; vec3 ok3", "fragmentShader: `uniform sampler2D tSrc, tVol; uniform float uVolOn; uniform vec2 uTexel; varying vec2 vUv; vec3 ok3")
rep("      gl_FragColor = vec4(min(c*0.25, vec3(16.0)), 1.0); }`,", "      c *= 0.25; if (uVolOn > 0.5) { vec4 v = texture2D(tVol, vUv); c = c * (1.0 - v.a) + ok3(v.rgb); } gl_FragColor = vec4(min(c, vec3(16.0)), 1.0); }`,")
rep("downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtQ);", "downMat.uniforms.tSrc.value = rtScene.texture; downMat.uniforms.uVolOn.value = post.uniforms.uVolOn.value; fsPass(downMat, rtQ); downMat.uniforms.uVolOn.value = 0;")


rep("renderer.setAnimationLoop(frame);", open('tools/visual/pyro_show.js').read() + "\n" + open('tools/visual/volley_show.js').read() + "\nrenderer.setAnimationLoop(frame);")
rep("function crater(x, z, R, kind) {", "function crater(x, z, R, kind) { if (PY.on) R *= 1.55;")
