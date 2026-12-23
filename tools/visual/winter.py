# ================= WINTER (23 Dec): runs after aaa.py and before living.py, same rep(old, new) rules =================
# Only maps with "winter": true in their json are snowy (WINTER, tools/build_bridge_page_world.js). On every other map these edits add nothing to the
# shaders: the snow code sits behind "#ifdef WINTER", and that word is only defined when the map asks for it. Snow recipe: neon/winter.js.

# ---------- snow on everything that has a surface: by the direction it faces, no extra triangles ----------
rep("const NEON_RAIL = ", """if (WINTER) {
  const sn = (s) => s.replaceAll('lt_noise', 'snN');
  THREE.ShaderChunk.common = '#define WINTER\\n' + (MAPJ.fjord ? '#define FJORD\\n' : '') + THREE.ShaderChunk.common + `
  float snH(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float snN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snH(i), snH(i + vec2(1.0, 0.0)), f.x), mix(snH(i + vec2(0.0, 1.0)), snH(i + vec2(1.0, 1.0)), f.x), f.y); }
  #ifdef SNOW_K
    float snowK = SNOW_K;
  #else
    float snowK = 0.70;
  #endif
  float snowS = 1.0;      // shade under trees, set by the ground
` + sn(NEON_WINTER.SNOW_GLSL).replace('snowCol *= 0.96 + 0.06 * nGrain;', 'snowCol *= (0.96 + 0.06 * nGrain) * snowS;') + sn(NEON_WINTER.WHITEWASH_GLSL);
  THREE.ShaderChunk.normal_fragment_maps += `
  { vec3 sN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), sP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz; diffuseColor.rgb = snowCoat(diffuseColor.rgb, sN, sP, snowK); }`;
}
const NEON_RAIL = """)
# vehicles and soldiers get a dusting, crowns a little less than the ground
rep("    sh.fragmentShader = sh.fragmentShader\n      .replace('#include <common>', `#include <common>", "    sh.fragmentShader = (!WINTER ? '' : opt.unit ? '#define SNOW_K 0.40\\n' : opt.ice ? '#define SNOW_K 0.60\\n' : opt.leaf || opt.imp ? '#define SNOW_K 0.56\\n' : '') + sh.fragmentShader\n      .replace('#include <common>', `#include <common>")

# ---------- ground: closed snow on the fields, roads ploughed and driven on, a bare dark strip along the tide line ----------
rep("  base *= 1.0 - 0.32 * uRainy;\n  #endif\n  diffuseColor.rgb = base;", """  base *= 1.0 - 0.32 * uRainy;
  #endif
  #if defined(WINTER) && !defined(GBAKE)
    { vec4 rr = texture2D(uRoadTex, guv); float wn = snN(xz * 1.7 + 9.0), wb = snN(xz * 0.35), rutM = smoothstep(0.02, 0.06, abs(rr.r - 0.13)), rutS = smoothstep(0.015, 0.05, abs(rr.g - 0.095));
      float clearM = 1.0 - smoothstep(0.24, 0.31 + wn * 0.07, rr.r), clearS = 1.0 - smoothstep(0.13, 0.22 + wn * 0.06, rr.g), bankM = smoothstep(0.26, 0.34, rr.r) * (1.0 - smoothstep(0.36, 0.52 + 0.1 * wn, rr.r));
      snowK = mix(0.80, 0.93, wb) - 0.10 * smoothstep(0.35, 0.7, vKind.z); snowK = mix(snowK, 1.0, bankM);
      snowK = mix(snowK, 0.66 - 0.10 * (1.0 - rutS) + 0.12 * wn, clearS * (1.0 - clearM)); float roadF = smoothstep(50.0, 150.0, distance(cameraPosition, vWPos)); snowK = mix(snowK, 0.40 + 0.20 * wn - 0.16 * (1.0 - rutM) - 0.22 * roadF, clearM); snowK = mix(snowK, snowK - 0.10 * roadF, clearS * (1.0 - clearM));
      base = mix(base, base * 0.7, clearM * 0.5); snowS = mix(0.60, 1.0, gShade) * (1.0 - 0.16 * (1.0 - rutS) * clearS);
      #ifdef FJORD
        float td = vWPos.y + 0.022 * (wn - 0.5) + 0.018 * (snN(xz * 7.0) - 0.5); snowK *= smoothstep(-0.006, 0.026, td); base = mix(base, vec3(0.080, 0.077, 0.069) * (0.6 + 0.8 * snN(xz * 5.0 + 3.0)), 1.0 - smoothstep(0.0, 0.03, td));
      #endif
      rowA = 0.0; gG *= 0.4; }
  #endif
  diffuseColor.rgb = base;""")
# grass: only a few pale stalks stick out of the snow
rep("hgt *= smoothstep(0.40, 0.62, L.w) * uShow", "hgt *= ${WINTER ? '0.55 * step(0.93, aS.w) * ' : ''}smoothstep(0.40, 0.62, L.w) * uShow")
rep("c = mix(c, vec3(0.190, 0.155, 0.080), dry * 0.26)", "c = mix(c, ${WINTER ? 'vec3(0.300, 0.255, 0.170), 0.8' : 'vec3(0.190, 0.155, 0.080), dry * 0.26'})")

# ---------- woods: mostly bare birch in the north, the spruce under snow ----------
rep("    if (borderDist(jx, jz) < 4) continue;                // the border", "    if (NORWAY && !broad && vnoise(jx * 0.045 + 9, jz * 0.045 + 70) < 0.62) { treeSpots.broad.push([jx, h, jz]); continue; }      // Troms: birch woods with stands of pine and spruce\n    if (borderDist(jx, jz) < 4) continue;                // the border")
rep("const IMP_EL = [10, 38, 66], IMP_T = 256;", """/* a bare mountain birch: pale crooked stems that part near the ground, rising limbs, and a veil of fine drooping twigs (each one a slim triangle) */
function birchBare(seed) {
  let k = seed * 101; const R = () => hash2(++k, seed * 7 + 3), P = [], N = [], C = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const tube = (a, b, r0, r1, c, n = 4) => { const d = v.subVectors(b, a).normalize().clone(), u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize(), w = new THREE.Vector3().crossVectors(d, u); for (let i = 0; i < n; i++) { const p = [i, i + 1].map((q) => { const t = q / n * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); }), q = [a.clone().addScaledVector(p[0], r0), a.clone().addScaledVector(p[1], r0), b.clone().addScaledVector(p[1], r1), b.clone().addScaledVector(p[0], r1)]; for (const [m, e] of [[0, 0], [1, 1], [2, 1], [0, 0], [2, 1], [3, 0]]) { P.push(q[m].x, q[m].y, q[m].z); N.push(p[e].x, p[e].y, p[e].z); C.push(c, c, c); } } };
  const twig = (a, dir, len, w) => { const b = a.clone().addScaledVector(dir, len); b.y -= len * 0.22; const s = new THREE.Vector3(dir.z, 0, -dir.x).normalize().multiplyScalar(w); if (R() < 0.5) s.set(0, w, 0); for (const q of [a.clone().add(s), a.clone().sub(s), b]) { P.push(q.x, q.y, q.z); const n = q.clone().setY((q.y - 1.6) * 0.6).normalize(); N.push(n.x, n.y, n.z); const c = 2.3 + R() * 1.1; C.push(c, c, c); } };
  const stems = 2 + (seed % 2);
  for (let s = 0; s < stems; s++) { const a = s / stems * 6.283 + R(), H = 2.6 - s * 0.45 + R() * 0.4; let p = new THREE.Vector3(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05); const T = 5;
    for (let i = 0; i < T; i++) { const f = (i + 1) / T, q = new THREE.Vector3(Math.cos(a) * (0.08 + 0.42 * f) + (R() - 0.5) * 0.12, H * f, Math.sin(a) * (0.08 + 0.42 * f) + (R() - 0.5) * 0.12); tube(p, q, 0.042 * (1 - f * 0.8) + 0.011, 0.042 * (1 - f) + 0.009, i < 3 ? 13 : 9);
      if (i > 0) for (let b = 0; b < 3; b++) { const t = a + (R() - 0.5) * 4.6, d = new THREE.Vector3(Math.cos(t), 0.75 + R() * 0.8, Math.sin(t)).normalize(), l = 0.42 + R() * 0.42 * (1.3 - f), e = q.clone().addScaledVector(d, l); tube(q, e, 0.015, 0.006, 7.5, 3); for (let w = 0; w < 7; w++) { const o = q.clone().lerp(e, 0.25 + 0.75 * R()), g = R() * 6.283; twig(o, new THREE.Vector3(Math.cos(g) + d.x * 0.7, 0.35 + R() * 0.8, Math.sin(g) + d.z * 0.7).normalize(), 0.24 + R() * 0.26, 0.007 + R() * 0.005); } }
      p = q; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
if (WINTER) {      // leafless trees take the place of bark and leaves, so the photographed far trees are bare too: Neon's in Germany, birches in the north
  const names = ['beech_bare', 'oak_bare', 'birch_bare', 'beech_bare', 'fruit_bare'], q = new THREE.Color();
  detailSets.broad.forEach((set, i) => { const old = set.leaves.geometry; old.computeBoundingBox(); const H = old.boundingBox.max.y;
    let g = NORWAY ? birchBare(i + 1) : NEON_WINTER.buildWinterTreeGeo(THREE, names[i % names.length]); if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const s = H * (NORWAY ? 0.86 : 1) / g.boundingBox.max.y; g.scale(s, s, s);
    const n = g.attributes.position.count, C = g.attributes.color.array; if (!NORWAY) for (let k = 0; k < C.length; k += 3) { const l = 0.9 + (C[k] * 0.3 + C[k + 1] * 0.6 + C[k + 2] * 0.1) * 3.4; C[k] = C[k + 1] = C[k + 2] = l; } g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.4), 2)); g.setAttribute('aFade', set.bark.geometry.attributes.aFade); set.bark.geometry = g;
    old.setDrawRange(0, 3); });
  for (const r of lodRefs.broad) r.im.setColorAt(r.i, NORWAY ? q.setRGB(1.22, 1.34, 1.58) : q.setRGB(1, 1, 1)); for (const r of lodRefs.broad) r.im.instanceColor.needsUpdate = true; }
const IMP_EL = [10, 38, 66], IMP_T = 256;""")

# ---------- vehicles: worn white over the camouflage; soldiers in white oversuits ----------
rep("          diffuseColor.rgb *= mix(0.40, 1.0, ao); uRg =", """          #ifdef WINTER
            if (vCamo > 0.5 && vCamo < 2.5) diffuseColor.rgb = whitewash(diffuseColor.rgb, vOP / 0.45, vON, step(1.5, vCamo), floor(vCamo) * 1.7);
            else if (vCamo > 5.5) diffuseColor.rgb = vec3(0.62, 0.63, 0.62) * (0.72 + 0.36 * n2) * mix(0.75, 1.0, n1);
          #endif
          diffuseColor.rgb *= mix(0.40, 1.0, ao); uRg =""")

# ---------- lakes: ice with wind-blown snow instead of open water ----------
rep("  for (const p of PONDS) { const o = pos.length / 3;", "  for (const p of WINTER ? [] : PONDS) { const o = pos.length / 3;")

# ---------- falling snow, drawn over the picture like the rain; far flakes are small, slow and many ----------
rep("uRain: { value: 0 }, uFocus", "uSnow: { value: 0 }, uRain: { value: 0 }, uFocus")
rep("uniform float uFocus, uDof, uRain;", "uniform float uSnow; uniform float uFocus, uDof, uRain;")
rep("      if (uRain > 0.01) { float s = 0.0;", """      if (uSnow > 0.01) { float s = 0.0; vec2 a = vec2(uRes.x / uRes.y, 1.0);
        for (int i = 0; i < 4; i++) { float f = float(i), k = 9.0 + f * 7.0; vec2 g = vUv * a * k + vec2(uTime * (0.55 + 0.12 * f) + 0.35 * sin(uTime * 0.7 + f * 2.1 + vUv.y * 5.0), uTime * (1.9 + 0.35 * f)), id = floor(g);
          float h = fract(sin(dot(id + f * 19.0, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 91.7); vec2 o = vec2(0.2 + 0.6 * h, 0.2 + 0.6 * h2);
          s += step(1.0 - 0.62 * uSnow, fract(h * 37.3)) * (1.0 - smoothstep(0.03, 0.10 + 0.03 * f, length((fract(g) - o) * vec2(1.0, 0.8)))) * (0.55 - 0.08 * f); }
        c = mix(c, vec3(0.86, 0.89, 0.93), clamp(s, 0.0, 0.85) * 0.8); }
      if (uRain > 0.01) { float s = 0.0;""")

# ---------- brooks are frozen and snowed over: only their shallow groove in the ground is left ----------
rep("  ribbon(nStr, 0.42,", "  if (!WINTER) ribbon(nStr, 0.42,")
