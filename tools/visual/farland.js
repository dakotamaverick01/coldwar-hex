/* The country beyond the map edge (22 Dec): rolling hills with fields and closed woods out to the haze, one mesh of its own.
   The woods are raised blocks with a ragged top, which is what a forest looks like from kilometres away; near the edge real trees stand in front of them. */
const farWood = (x, z) => { const e = Math.max(Math.abs(x) - 200, Math.abs(z) - 218); const n = fbm(x * 0.0105 + 40, z * 0.0105 - 20) + 0.0009 * Math.max(0, e - 120), near = Math.min(1, forestAmount(Math.max(-209, Math.min(209, x)), Math.max(-229, Math.min(229, z))) * 1.4); return mix(near, smooth(0.505, 0.525, n), smooth(4, 26, e)) * smooth(2, 6, riverDist(x, z)); };
const farHeight = (x, z) => { const c = GR - 3, qx = Math.max(-c, Math.min(c, x)), qz = Math.max(-c, Math.min(c, z)), h = height(qx, qz), out = Math.max(Math.abs(x) - 206, Math.abs(z) - 224, 0), w = smooth(10, 170, out); return mix(h, 4 + 30 * Math.pow(fbm(x * 0.0062 + 11, z * 0.0062 + 5), 1.6) + out * 0.022, w * 0.92); };
const farLand = (() => {
  const NA = 460, NR = 46, pos = [], col = [], idx = [];
  for (let j = 0; j <= NR; j++) { const t = j / NR, r = Math.pow(t, 1.55);
    for (let i = 0; i < NA; i++) { const a = (i + (j % 2) * 0.5) / NA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), R0 = Math.min(200.5 / Math.max(1e-6, Math.abs(c)), 217 / Math.max(1e-6, Math.abs(s))), R = mix(R0, 690, r), jit = j > 1 && j < NR ? (hash2(i, j + 900) - 0.5) * 1.6 : 0;
      const x = c * (R + jit), z = s * (R + jit), f = j < 2 ? 0 : farWood(x, z) > 0.5 ? 1 : 0; pos.push(x, farHeight(x, z) - (j === 0 ? 0.25 : 0) + f * (1.15 + 1.0 * hash2(i * 7 + 3, j * 13)) * Math.min(1, 0.55 + j / 24), z); col.push(f, hash2(i, j), 0); } }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; if (j % 2) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i += 97) up += n.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } g.setIndex(idx); g.computeVertexNormals(); } }
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { farland: true }), prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
    { vec2 p = vWPos.xz; float px = length(fwidth(p)), F = vColor.r, w1 = lt_noise(p * 0.9), w2 = lt_noise(p * 0.23 + 7.0), w3 = lt_noise(p * 0.035 + 3.0);
      vec2 q = p + (vec2(lt_noise(p * 0.02), lt_noise(p * 0.02 + 9.0)) - 0.5) * 22.0; float row = floor(q.y / 26.0), xo = lt_hash(vec2(row, 3.1)) * 40.0, cx = floor((q.x + xo) / 40.0), an = (lt_hash(vec2(cx, row)) - 0.5) * 1.2; vec2 l = vec2(q.x + xo, q.y);
      float st = floor(dot(l, vec2(sin(an), cos(an))) / 6.5), h = lt_hash(vec2(st + cx * 17.0, row * 5.0)), h2 = lt_hash(vec2(st * 3.0 + 1.0, cx + row * 7.0));
      vec3 fld = h < 0.20 ? vec3(0.098, 0.068, 0.046) : h < 0.40 ? vec3(0.235, 0.185, 0.104) : h < 0.62 ? vec3(0.082, 0.128, 0.040) : vec3(0.112, 0.134, 0.048); fld *= (0.85 + 0.3 * h2) * (0.86 + 0.28 * w2);
      vec3 wd = mix(vec3(0.026, 0.044, 0.020), vec3(0.046, 0.066, 0.026), w1), aut = mix(vec3(0.170, 0.080, 0.022), vec3(0.200, 0.135, 0.034), w2); wd = mix(wd, aut, smoothstep(0.60, 0.95, w3 * 0.45 + w1 * 0.5) * 0.35); wd *= 0.70 + 0.6 * lt_noise(p * 2.1);
      float m = smoothstep(0.35, 0.62, F + (w1 - 0.5) * 0.35); diffuseColor.rgb = mix(fld, wd, m); diffuseColor.rgb *= 1.0 - 0.35 * m * (1.0 - smoothstep(0.5, 1.0, F)); }`); };
  mat.customProgramCacheKey = () => 'farland'; const m = new THREE.Mesh(g, mat); m.receiveShadow = false; m.castShadow = false; scene.add(m); return m;
})();
