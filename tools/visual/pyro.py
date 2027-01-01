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
rep("  return { muzzle, tracer, impact, burn,", "  return { parts: { star, sparks, glow, flash, clods }, muzzle, tracer, impact, burn,")
rep("function clearScars() {", open('tools/visual/pyro.js').read() + "\nfunction clearScars() { pyClear();")

rep("renderer.setAnimationLoop(frame);", open('tools/visual/pyro_show.js').read() + "\nrenderer.setAnimationLoop(frame);")
rep("function crater(x, z, R, kind) {", "function crater(x, z, R, kind) { if (PY.on) R *= 1.55;")
