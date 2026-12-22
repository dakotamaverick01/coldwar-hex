# ================= THIRD PASS (22 Dec): runs after edits.py and rich.py, same rep(old, new) rules =================

# ---------- 1. trees: photo foliage needs neutral tints, no second darkening, and whole trees step aside instead of dissolving into dots ----------
rep("[lin(0x35552b), lin(0x436333), lin(0x2c4a28), lin(0x55703a), lin(0x3b5a3a), lin(0x6b7a3c)], [1.1, 2.5], 'spruce'",
    "[[0.66, 0.74, 0.86], [0.56, 0.66, 0.80], [0.76, 0.80, 0.80], [0.50, 0.60, 0.76], [0.64, 0.74, 0.92], [0.86, 0.84, 0.72]].map((c) => new THREE.Color().setRGB(...c)), [1.2, 2.6], 'spruce'")
AUT = "[[1.70, 0.96, 0.42], [2.10, 1.45, 0.52], [1.25, 0.66, 0.36], [2.30, 1.85, 0.74], [1.10, 1.16, 0.50], [0.95, 1.05, 0.46], [0.74, 0.96, 0.46], [1.90, 0.92, 0.36], [1.35, 1.22, 0.52], [1.05, 0.80, 0.42]].map((c) => new THREE.Color().setRGB(...c))"
rep("[lin(0xb5651d), lin(0xc98a2b), lin(0x9c3d1c), lin(0xd4a73c), lin(0x6f7a2c), lin(0x8e5a22)], [1.0, 1.7], 'broad'", AUT + ", [1.05, 1.95], 'broad'")
rep("[lin(0x8e9a3a), lin(0xb5651d), lin(0xc98a2b), lin(0x6f7a2c)], [0.7, 0.95], 'broad'", AUT + ", [0.75, 1.1], 'broad'")
rep("if (opt.wind && !opt.imp) sh.fragmentShader", "if (opt.wind && !opt.imp && !opt.leaf) sh.fragmentShader")
rep("""        if (lt_ign(gl_FragCoord.xy + 5.0) > smoothstep(1.5, 5.0, 1.0 / gl_FragCoord.w)) discard;      // never fill the screen with one branch
        if (uCut.w > 1.0 && 1.0 / gl_FragCoord.w < uCut.z) { vec2 cd = (gl_FragCoord.xy - uCut.xy) / uCut.w; cd.y *= cd.y < 0.0 ? 0.36 : 1.2; if (lt_ign(gl_FragCoord.xy + 17.0) > smoothstep(0.75, 1.5, length(cd))) discard; }
""", "        if (1.0 / gl_FragCoord.w < 0.9) discard;\n")

# ---------- 2. film response: AgX (as in Blender and three.js) keeps bright and strong colours natural, where the old curve pushed greens toward neon ----------
rep("vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }", """vec3 agx(vec3 c){
      const mat3 A = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
      const mat3 B = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
      c = clamp((log2(max(A * c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0); vec3 x2 = c * c, x4 = x2 * x2;
      c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
      c = pow(max(c, 0.0), vec3(1.0 + 0.32 * uContrast)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);      // the look: a little more punch and colour
      return pow(max(B * c, 0.0), vec3(2.2)); }""")
rep("c = aces(c * uExposure);", "c = agx(c * uExposure);")
rep("""      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = toSRGB(clamp(c, 0.0, 1.0));
      c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);""", "      c = toSRGB(clamp(c, 0.0, 1.0));")
rep("exposure: 0.90, sat: 1.12, contrast: 1.12, vig: 0.22", "exposure: 1.35, sat: 1.24, contrast: 1.0, vig: 0.20")

# ---------- 3. ground: new recipe, one baked picture for the map view, soft field edges, shade and fallen leaves under trees ----------
sub(r"const GLSL_GROUND_DETAIL = /\* glsl \*/`\{.*?\n\}`;", open('tools/visual/ground.glsl').read().strip())
rep(".replace('#include <fog_fragment>', `gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);`);", ".replace('#include <fog_fragment>', opt.bake ? 'gl_FragColor = gB;' : `gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);`);")
rep("    if (opt.ground) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `", "    if (opt.ground) sh.fragmentShader = (opt.bake ? '#define GBAKE\\n' : '') + sh.fragmentShader.replace('#include <color_fragment>', `")
rep("post.uniforms.uRain.value = k.rain;", "post.uniforms.uRain.value = k.rain; bakeGround();")

# ---------- 4. earthworks: low banks that melt into the field, real soil on every slope, smaller pits for men on foot ----------
sub(r"const bermMat = \(\(\) => \{.*?return m; \}\)\(\);", r"""const bermMat = (() => { const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { berm: true }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uGTex; uniform sampler2D uGBake, uGAO; vec3 bmpG;').replace('#include <color_fragment>', `
    { vec3 k = vColor.rgb; float edge = vColor.a; vec3 gn = abs(normalize(cross(dFdx(vWPos), dFdy(vWPos)))); vec2 pu = vWPos.xz * 0.55, ps = vec2(vWPos.x * 0.7 + vWPos.z * 0.7, vWPos.y) * 0.55; float wy = smoothstep(0.35, 0.75, gn.y);
      vec4 s = mix(texture(uGTex, vec3(ps, 1.0)), texture(uGTex, vec3(pu, 1.0)), wy), t = texture(uGTex, vec3(pu * 1.3, 0.0)); vec2 gu = (vWPos.xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0); vec3 fld = texture2D(uGBake, gu).rgb; fld *= fld;
      float turf = smoothstep(0.42, 0.62, k.g + (t.a - 0.5) * 0.7), n = lt_noise(vWPos.xz * 1.7);
      vec3 soil = mix(vec3(0.150, 0.106, 0.070), vec3(0.092, 0.064, 0.043), k.b * 0.75 + (n - 0.5) * 0.5) * mix(vec3(1.0), s.rgb * 2.0, 0.75) * (0.7 + 0.6 * s.a);
      diffuseColor.rgb = mix(soil, fld * mix(vec3(1.0), t.rgb * 2.0, 0.5) * vec3(0.92, 0.88, 0.80), turf) * mix(0.55, 1.0, texture2D(uGAO, gu).r) * (1.0 - 0.3 * uRainy); diffuseColor.a = smoothstep(0.18, 0.62, edge + (s.a - 0.5) * 0.7 + (n - 0.5) * 0.25);
      float e = 0.006; bmpG = vec3(texture(uGTex, vec3(pu + vec2(e, 0.0), 1.0)).a - texture(uGTex, vec3(pu, 1.0)).a, 0.0, texture(uGTex, vec3(pu + vec2(0.0, e), 1.0)).a - texture(uGTex, vec3(pu, 1.0)).a) * 3.4 * (1.0 - turf * 0.5); }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(clamp(bmpG, -0.7, 0.7), 0.0)).xyz);').replace('uniform mediump sampler2DArray uGTex;', 'uniform mediump sampler2DArray uGTex; uniform float uRainy;'); };
  return m; })();""")
rep("const S0 = 0.86, src = bermGeo.attributes, N = src.position.count, P = new Float32Array(v.mem.length * N * 3), C = new Float32Array(v.mem.length * N * 3)", "const S0 = v.u.ty.foot ? 0.52 : 0.90, src = bermGeo.attributes, N = src.position.count, P = new Float32Array(v.mem.length * N * 3), C = new Float32Array(v.mem.length * N * 4)")
rep("P[o + 2] = wz; C[o] = src.color.getX(i); C[o + 1] = src.color.getY(i); C[o + 2] = src.color.getZ(i); }", "P[o + 2] = wz; C.set([src.color.getX(i), src.color.getY(i), src.color.getZ(i), src.color.getW(i)], (q * N + i) * 4); }")
rep("g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();\n  v.berm", "g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(idx); g.computeVertexNormals();\n  v.berm")

# ---------- 5. light: a clear, bright October morning; haze only near the horizon, never when looking straight down ----------
rep("max(dist - 150.0, 0.0)", "max(dist - max(150.0, cameraPosition.y * 1.7), 0.0)")
rep("pow(dist/680.0, 4.0)", "pow(max(dist - cameraPosition.y * 0.9, 0.0)/600.0, 4.0)")
rep("exposure: 1.35, sat: 1.24, contrast: 1.0, vig: 0.20", "exposure: 1.85, sat: 1.30, contrast: 1.15, vig: 0.16")
