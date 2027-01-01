# ================= HEATH (31 Dec): the open heath of the British training area, runs after arid.py, same rep(old, new) rules =================
# Only maps with "heath" in their json (HEATH, tools/build_bridge_page_world.js). vKind.w holds how much heath there is; on every other map it means city.
rep("const NEON_RAIL = ", """if (HEATH) THREE.ShaderChunk.common = '#define HEATH\\n' + THREE.ShaderChunk.common;
const NEON_RAIL = """)
rep("    // ---- city: paved squares and yards, gardens only where the houses thin out", """    #ifdef HEATH
    if (vKind.w > 0.02) {      // October: the blossom is over, rust and purple brown; straw-colored moor grass in the hollows; pale sand where thirty years of tanks have turned
      float a1 = lt_noise(xz * 0.045 + 9.0), b1 = lt_noise(xz * 0.16 - 4.0), hw = smoothstep(0.15, 0.55, vKind.w + (n1 - 0.5) * 0.4);
      vec3 hea = mix(vec3(0.098, 0.060, 0.046), vec3(0.128, 0.074, 0.066), smoothstep(0.35, 0.65, b1 * 0.6 + m3 * 0.4)); hea = mix(hea, vec3(0.074, 0.062, 0.034), smoothstep(0.60, 0.80, n1 * 0.5 + m3 * 0.5) * 0.7); hea *= 0.72 + 0.34 * n2 + 0.26 * n1;
      vec3 moor = mix(vec3(0.205, 0.160, 0.082), vec3(0.150, 0.128, 0.056), n1) * (0.84 + 0.28 * n2);
      vec3 sand = mix(vec3(0.330, 0.268, 0.182), vec3(0.262, 0.204, 0.134), m3) * (0.88 + 0.16 * n2 + 0.10 * n1);
      float gr = smoothstep(0.54, 0.66, a1 * 0.62 + m3 * 0.38 + (n1 - 0.5) * 0.10); vec3 hc = mix(hea, moor, gr * 0.85);
      float sdT = texture2D(uRoadTex, guv).g, open = smoothstep(0.64, 0.74, lt_noise(xz * 0.055 + 31.0) * 0.60 + b1 * 0.25 + m3 * 0.15 + (n1 - 0.5) * 0.10);
      open = max(open, 1.0 - smoothstep(0.25, 1.3, sdT + (m3 - 0.5) * 1.4 + (n1 - 0.5) * 0.5));
      float ruts = 0.0; for (int i = 0; i < 4; i++) {      // twin tracks along the level lines of a slow noise: long, curved, never crossing themselves
        float s = 0.018 + 0.007 * float(i); vec2 q = xz * s + vec2(17.3, -9.1) * float(i); float v = lt_noise(q), e = 0.5; vec2 g = vec2(lt_noise(q + vec2(e * s, 0.0)) - v, lt_noise(q + vec2(0.0, e * s)) - v) / e;
        float d = abs(v - 0.5) / max(length(g), 0.0025), w = 0.045 + 0.4 * px; ruts = max(ruts, (1.0 - smoothstep(w, w + 0.03 + px, abs(d - 0.115))) * min(1.0, 0.10 / px) * smoothstep(0.38, 0.52, lt_noise(xz * 0.03 + 5.0 * float(i)))); }
      hc = mix(hc, sand, open * 0.86); hc = mix(hc, mix(sand * 0.86, vec3(0.150, 0.112, 0.074), open * 0.8), ruts * 0.80);
      base = mix(base, hc, hw); plant = mix(plant, mix(0.42, 0.62, gr) * (1.0 - open) * (1.0 - ruts), hw); rowA *= 1.0 - hw; if (hw > 0.5) layer = open > 0.5 || ruts > 0.5 ? 1.0 : 2.0;
    }
    #define CITY_K 0.0
    #else
    #define CITY_K 1.0
    #endif
    // ---- city: paved squares and yards, gardens only where the houses thin out""")
rep("    if (vKind.w > 0.02) { float cv", "    if (vKind.w * CITY_K > 0.02) { float cv")
rep("smoothstep(0.30, 0.55, vKind.w + (q1 - 0.5) * 0.4)); float hardT", "smoothstep(0.30, 0.55, vKind.w * CITYK + (q1 - 0.5) * 0.4)); float hardT")
rep("  // ---- Ground of every map.", """  #ifdef HEATH
  const float CITYK = 0.0;
  #else
  const float CITYK = 1.0;
  #endif
  // ---- Ground of every map.""")
rep("const broad = AFGHAN || rand() < 0.05", "const broad = AFGHAN || rand() < (HEATH ? 0.30 : 0.05)")      # birch and oak between the pines
rep("  if (WINTER) for (const n of ['bale_round'", "  if (HEATH) for (const n in spots) spots[n] = spots[n].filter((s) => heathAt(s[0], s[1]) < 0.2);      // no farm things on the open heath\n  if (WINTER) for (const n of ['bale_round'")
# British Army of the Rhine: black over green, no brown (a JS switch, not #ifdef: the vehicles' program does not see the define)
rep("cm = mix(cm, br, smoothstep(-w1, w1, f1 - (su ? 0.80 : 0.56)));", "${HEATH ? 'if (!su) br = vec3(0.020, 0.021, 0.021);' : ''} cm = mix(cm, br, smoothstep(-w1, w1, f1 - (su ? 0.80 : ${HEATH ? '0.52' : '0.56'})));")
