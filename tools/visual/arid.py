# ================= ARID (31 Dec): bare mountains, runs after winter.py, same rep(old, new) rules =================
# Only maps with "arid": true in their json (ARID, tools/build_bridge_page_world.js). The word ARID is defined in the shaders only there, so every other map keeps its code.
rep("const NEON_RAIL = ", """if (ARID) THREE.ShaderChunk.common = '#define ARID\\n' + THREE.ShaderChunk.common;
const NEON_RAIL = """)
# ground: gravel instead of turf where nothing grows, gullies that run down the slope, tilted rock layers on the steep parts
rep("    base = mix(base * (0.85 + 0.3 * m2), grassC, vKind.x); plant = vKind.x * 0.42;", """    #ifdef ARID
      { vec3 gN = normalize(cross(dFdx(vWPos), dFdy(vWPos))); float st = 1.0 - abs(gN.y), steep = smoothstep(0.10, 0.30, st), ly = vWPos.y * 1.7 + 0.9 * lt_noise(xz * 0.12) + xz.x * 0.22;
        float band = lt_noise(vec2(ly * 1.1, 3.0)) * 0.75 + lt_noise(vec2(ly * 4.0, 9.0)) * 0.25; base *= mix(0.80 + 0.26 * m2 + 0.18 * n1, 0.62 + 0.62 * band, steep * 0.75);
        base = mix(base, base * vec3(1.12, 0.98, 0.82), smoothstep(0.45, 0.8, m1) * 0.6); base = mix(base, vec3(0.120, 0.122, 0.062), smoothstep(0.66, 0.80, n2 * 0.6 + m3 * 0.4) * (1.0 - steep) * 0.45);
        base = mix(base, grassC, vKind.x); plant = vKind.x * 0.42; if (vKind.x < 0.25 && vKind.z < 0.35) layer = 3.0; }
    #else
    base = mix(base * (0.85 + 0.3 * m2), grassC, vKind.x); plant = vKind.x * 0.42;
    #endif""")
rep("layer = vKind.z > 0.35 ? 2.0 : 0.0; } }\n  vec4 ga", """layer = vKind.z > 0.35 ? 2.0 : 0.0; } }
  #ifdef ARID
    if (vKind.x < 0.25 && layer < 0.5) layer = 3.0;
  #endif
  vec4 ga""")
# country beyond the board: the same bare slopes, first snow above about 4,000 m
rep("      float m = smoothstep(0.35, 0.62, F + (w1 - 0.5) * 0.35); diffuseColor.rgb = mix(fld, wd, m);", """      #ifdef ARID
        F = 0.0; float ay = vWPos.y; fld = mix(vec3(0.255, 0.205, 0.145), vec3(0.165, 0.138, 0.110), smoothstep(0.35, 0.7, w3 * 0.6 + w2 * 0.4)) * (0.72 + 0.56 * lt_noise(vec2(ay * 1.4 + p.x * 0.2, w2 * 4.0))); fld = mix(fld, vec3(0.62, 0.65, 0.70), smoothstep(126.0, 146.0, ay + (w2 - 0.5) * 16.0));
      #endif
      float m = smoothstep(0.35, 0.62, F + (w1 - 0.5) * 0.35); diffuseColor.rgb = mix(fld, wd, m);""")
rep("const broad = rand() < 0.05", "const broad = AFGHAN || rand() < 0.05")      # poplars, willows and walnuts, no spruce
# around the mud houses: trodden earth, a few green beds
rep("    vec3 yardC = mix(mix(lawn, cob,", """    #ifdef ARID
      lawn = mix(vec3(0.262, 0.196, 0.124), vec3(0.212, 0.160, 0.104), q1) * (0.86 + 0.28 * q2); cob = lawn * 1.08; slab = lawn * 1.12; lawn = mix(lawn, vec3(0.120, 0.128, 0.055), bed * 0.5);
    #endif
    vec3 yardC = mix(mix(lawn, cob,""")
# mountain streams drop too fast for the ground mesh (a corner every 1.5): the water lies on the mesh as it is drawn, not on the exact height, which is often below it (31 Dec: it showed as dashes)
rep("ribbon(nStr, 0.42, (x, z) => height(x, z) + 0.1, ", """ribbon(nStr, MAPJ.steep ? 0.6 : 0.42, MAPJ.steep || HEATH ? (x, z) => { const Y = (px, pz) => { const i = Math.floor((px + 172) / 1.5) * 1.5 - 172, j = Math.floor((pz + 189) / 1.5) * 1.5 - 189, u = (px - i) / 1.5, v = (pz - j) / 1.5; return (height(i, j) * (1 - u) + height(i + 1.5, j) * u) * (1 - v) + (height(i, j + 1.5) * (1 - u) + height(i + 1.5, j + 1.5) * u) * v; };
    return Math.max(Y(x, z), Y(x - 0.5, z), Y(x + 0.5, z), Y(x, z - 0.5), Y(x, z + 0.5)) + 0.07; } : (x, z) => height(x, z) + 0.1, """)
