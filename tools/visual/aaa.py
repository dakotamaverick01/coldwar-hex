# ================= THIRD PASS (22 Dec): runs after edits.py and rich.py, same rep(old, new) rules =================

# ---------- 1. trees: photo foliage needs neutral tints, no second darkening, and whole trees step aside instead of dissolving into dots ----------
rep("[lin(0x35552b), lin(0x436333), lin(0x2c4a28), lin(0x55703a), lin(0x3b5a3a), lin(0x6b7a3c)], [1.1, 2.5], 'spruce'",
    "[[0.66, 0.74, 0.86], [0.56, 0.66, 0.80], [0.76, 0.80, 0.80], [0.50, 0.60, 0.76], [0.64, 0.74, 0.92], [0.86, 0.84, 0.72]].map((c) => new THREE.Color().setRGB(...c)), [1.2, 2.6], 'spruce'")
AUT = "[[2.10, 1.10, 0.42], [2.45, 1.55, 0.50], [1.60, 0.78, 0.36], [2.70, 2.00, 0.72], [1.25, 1.25, 0.50], [1.70, 0.98, 0.42], [0.92, 1.10, 0.48], [2.30, 1.18, 0.38]].map((c) => new THREE.Color().setRGB(...c))"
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
