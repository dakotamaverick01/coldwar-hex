/* ============================================================
   THE COAST: sea, surf, harbor and beach of a map with a "sea" (data/maps/faxe.json, made by tools/mapmaker/make_coast_map.py).
   "bay" in the json = the map of the sea battle (data/maps/faxebay.json): only cliffs and open water, none of the harbor of Faxe.
   Pieces and ships: neon/coast.js, Soviet and Polish warships: neon/warships.js. Maps without a sea skip all of this. shipMesh and wakeMesh also serve tools/ship_show.js.
   ============================================================ */
const SEA_FRAG = WATER_FRAG.slice(0, WATER_FRAG.indexOf('  void main(){')) + `
  uniform float uCover;
  void main(){
    vec2 p = vWPos.xz; float t = uTime, fw = length(fwidth(p)), dist = distance(cameraPosition, vWPos); vec2 u = uvM(p);
    float inB = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0), land = inB > 0.5 ? texture2D(uLand, u).r : -1.4, raw = vWPos.y - land, dep = clamp(raw, 0.0, 3.0);
    // swell from the north-east, wind chop on top, both flattening close to the beach
    vec2 g = vec2(0.0), e = vec2(0.09, 0.0); vec2 w = p * vec2(0.55, 1.0) + vec2(t * 0.10, -t * 0.42);
    { vec2 q = w * 0.55; float a = lt_noise(q); g += vec2(a - lt_noise(q + e), a - lt_noise(q + e.yx)) * 0.9 * (1.0 - smoothstep(0.6, 2.4, fw)); }
    { vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * w * 1.7 + vec2(-t * 0.3, t * 0.2); float a = lt_noise(q); g += vec2(a - lt_noise(q + e), a - lt_noise(q + e.yx)) * 0.85 * (1.0 - smoothstep(0.25, 0.9, fw)); }
    { vec2 q = mat2(0.6, -0.8, 0.8, 0.6) * w * 5.2 + vec2(t * 0.7, -t * 0.5); float a = lt_noise(q); g += vec2(a - lt_noise(q + e * 1.6), a - lt_noise(q + e.yx * 1.6)) * 0.55 * (1.0 - smoothstep(0.08, 0.34, fw)); }
    vec3 v = normalize(vWPos - cameraPosition); g *= 0.45 + 0.6 * abs(v.y); vec3 nrm = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(v, nrm); r.y = max(abs(r.y), 0.03); r = normalize(r);
    float fres = 0.025 + 0.975 * pow(1.0 - clamp(dot(-v, nrm), 0.0, 1.0), 5.0); fres = mix(fres, 0.04 + 0.45 * fres, 0.35 + 0.35 * smoothstep(0.2, 1.2, fw));
    vec3 sky = mix(fogColAt(r), mix(uHorizon, uZenith * 1.15, pow(r.y, 0.55)), smoothstep(0.0, 0.3, r.y)), mir = dist < 150.0 && dep < 1.2 && inB > 0.5 ? mirrored(vWPos + vec3(0.0, 0.02, 0.0), r, sky) : sky;
    vec3 light = uSunCol * (0.30 + 0.45 * max(uSunDir.y, 0.0)) + uWAmb; float m = lt_noise(p * 0.035 + 4.0);
    vec3 body = mix(vec3(0.115, 0.118, 0.074), mix(vec3(0.034, 0.060, 0.056), vec3(0.018, 0.036, 0.042), smoothstep(0.4, 1.3, dep)), smoothstep(0.03, 0.42, dep)) * (0.85 + 0.3 * m) * light;
    vec3 c = body * (1.0 - fres) + mir * fres;
    float sp = max(dot(r, uSunDir), 0.0); c += uSunCol * (pow(sp, 300.0) * 2.0 + pow(sp, 30.0) * 0.05) * (1.0 - 0.92 * smoothstep(0.15, 0.40, uCover));      // no glitter under a closed sky
    // surf: lines of foam that run in over the shallows, and a ragged edge on the sand
    float n = lt_noise(p * 0.55 + t * 0.05), n2 = lt_noise(p * 2.6 + vec2(t * 0.2, -t * 0.15)), n3 = lt_noise(p * 7.0 + t * 0.3);
    float ph = fract(dep * 6.0 + t * 0.10 + n * 0.55), line = smoothstep(0.72, 0.95, ph) * (1.0 - smoothstep(0.95, 1.0, ph)) * smoothstep(0.22, 0.05, dep) * smoothstep(0.30, 0.6, n);
    float edge = 1.0 - smoothstep(0.012, 0.055 + 0.05 * n, dep + 0.018 * sin(t * 0.8 + n * 9.0)), foam = clamp((line * 1.1 + edge) * (0.45 + 0.9 * n2) * (0.6 + 0.7 * n3), 0.0, 1.0);
    float hb = smoothstep(50.0, 58.0, p.x) * smoothstep(100.0, 92.0, p.x) * smoothstep(-32.0, -24.0, p.y); foam *= 1.0 - 0.85 * hb;
    float cap = smoothstep(0.80, 0.90, lt_noise(w * 1.3) * 0.7 + n3 * 0.3) * 0.35 * (1.0 - smoothstep(0.5, 1.6, fw)); foam = max(foam, cap);
    c = mix(c, vec3(0.62, 0.64, 0.62) * light * 1.25, foam * 0.85);
    gl_FragColor = vec4(applyFog(c * cloudShade(vWPos), vWPos), smoothstep(0.0, 0.035, dep + foam * 0.03) * smoothstep(-0.010, 0.002, raw));      // the shore line comes from the height of the land, not from the depth test: on a flat beach that one flickered
  }`;
/* a fjord: sheltered water, darker and calmer than the open sea, no surf, and the mountains around it stand in the mirror (tRidge: how high the land rises in every direction, seen from the middle of the board) */
const FJORD_FRAG = !FJORD ? '' : SEA_FRAG.replace('uniform float uCover;', 'uniform float uCover; uniform sampler2D tRidge;')
  .replace('g *= 0.45 + 0.6 * abs(v.y);', 'g *= 0.16 + 0.34 * abs(v.y);')
  .replace(', mir = dist < 150.0', '; { float az = atan(r.z, r.x) / 6.28318 + 0.5, rh = texture2D(tRidge, vec2(az, 0.5)).r * 0.6, k = 1.0 - smoothstep(rh - 0.02, rh + 0.012, r.y); float lit = 0.5 + 0.5 * dot(normalize(vec2(-r.x, -r.z)), normalize(uSunDir.xz)); sky = mix(sky, mix(uFogCol * 0.62, uSunCol * 0.16 + uFogCol * 0.55, lit) * (0.80 + 0.30 * lt_noise(vec2(az * 60.0, r.y * 26.0))), k * 0.85); } vec3 mir = dist < 150.0')
  .replace('vec3(0.034, 0.060, 0.056), vec3(0.018, 0.036, 0.042)', 'vec3(0.026, 0.046, 0.050), vec3(0.010, 0.022, 0.030)').replace('vec3(0.115, 0.118, 0.074)', 'vec3(0.034, 0.042, 0.042)')
  .replace('foam *= 1.0 - 0.85 * hb;', 'foam *= 0.10;').replace('float cap = smoothstep(0.80, 0.90,', 'float cap = 0.0 * smoothstep(0.80, 0.90,');
const RIDGE_TEX = !FJORD ? null : (() => { const N = 720, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const a = (i / N - 0.5) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let m = 0; for (let r = 60; r < 680; r += 8) { const x = c * r, z = s * r, h = Math.abs(x) < 240 && Math.abs(z) < 240 ? height(x, z) : farHeight(x, z); m = Math.max(m, h / r); } d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.min(255, m / 0.6 * 255); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, N, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; })();
let coastGeo = null, coastMat = null;
const shoreZ = (x) => { let z = -70; while (z < 20 && height(x, z) < 0.03) z += 0.25; return z; };
if (SEA) {
  const g = new THREE.CircleGeometry(880, 96).rotateX(-Math.PI / 2), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign(FJORD ? { tRidge: { value: RIDGE_TEX } } : {}, U), vertexShader: 'varying vec2 vUv; varying vec3 vWPos; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z += projectionMatrix[3][2] * 0.0004; }', fragmentShader: GLSL_FOG + (FJORD ? FJORD_FRAG : MAPJ.bay ? SEA_FRAG.replace('dep < 1.2', 'dep < -1.0').replace('foam *= 1.0 - 0.85 * hb;', '') : SEA_FRAG) });      // the bay is mostly open water: no mirror image of the shore, which would cost a lot there
  const sea = new THREE.Mesh(g, mat); sea.position.y = SEAY; sea.renderOrder = 0.5; scene.add(sea);
  const CK = new Map(); coastGeo = (name) => { let q = CK.get(name); if (!q) { q = NEON_WARSHIPS.WARSHIP_LIMITS[name] ? NEON_WARSHIPS.buildWarshipGeo(THREE, name) : NEON_COAST.buildCoastGeo(THREE, name); if (q.index) q = q.toNonIndexed(); const c = q.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const m = c[i] * 0.3 + c[i + 1] * 0.55 + c[i + 2] * 0.15; for (let k = 0; k < 3; k++) c[i + k] = (m + (c[i + k] - m) * 0.8) * 0.8; } CK.set(name, q); } return q; };
  const cmat = coastMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  const S = pieceSink(), H1 = 1.45, seaAt = (x, z) => height(x, z) < 0.02;
  // toward the water: the direction in which the land falls
  const down = (x, z) => { const e = 3, a = height(x + e, z) - height(x - e, z), b = height(x, z + e) - height(x, z - e), L = Math.hypot(a, b) || 1; return [-a / L, -b / L]; };
  for (const l of MAPJ.front) { const r = hash2(Math.round(l[0] * 7), Math.round(l[1] * 7)), n = l[3] > 22 ? 'house_thatch' : r < 0.55 ? 'house_danish' : r < 0.8 ? 'house_brick' : 'house_thatch', q = coastGeo(n); if (!q.boundingBox) q.computeBoundingBox(); const w = q.boundingBox.max.x - q.boundingBox.min.x, d = q.boundingBox.max.z - q.boundingBox.min.z; S.put(q, l[0], height(l[0], l[1]) - 0.03, l[1], l[2] + (w > d ? 0 : Math.PI / 2), Math.max(0.75, Math.min(1.35, l[3] / Math.max(w, d)))); }
  // quays and breakwaters along the traced lines
  const along = (l, st, f) => { for (let i = 0; i + 1 < l.length; i++) { const dx = l[i + 1][0] - l[i][0], dz = l[i + 1][1] - l[i][1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / st)); for (let k = 0; k < n; k++) f(l[i][0] + dx * (k + 0.5) / n, l[i][1] + dz * (k + 0.5) / n, dx / L, dz / L, L / n / st); } };
  const U12 = 12 / MPU;
  if (!FJORD) for (const l of MAPJ.coast) along(l, U12, (x, z, ux, uz) => { if (Math.abs(x) > 199 || z < -199 || z > 199 || sandAt(x, z) > 0.25) return; let nx = -uz, nz = ux; if (!seaAt(x + nx * 2.5, z + nz * 2.5)) { nx = -nx; nz = -nz; } if (!seaAt(x + nx * 2.5, z + nz * 2.5)) return; const inner = x > 58 && x < 100; S.put(coastGeo(inner ? 'quay_12' : 'breakwater_12'), x, inner ? 0.02 : 0, z, Math.atan2(nx, nz), 1.06); });
  for (const [k, ls] of MAPJ.harbor) for (const l of ls) along(l, U12, (x, z, ux, uz) => { if (Math.abs(x) > 199) return; S.put(coastGeo(k === 'pier' ? 'pier_12' : 'breakwater_12'), x, FJORD ? 0.06 : 0, z, Math.atan2(ux, uz) + (k === 'pier' ? 0 : Math.PI / 2), 1.06); });
  const put = (name, x, z, yaw, s = 1, y) => S.put(coastGeo(name), x, y === undefined ? Math.max(0, height(x, z)) : y, z, yaw, s);
  if (!MAPJ.bay && !FJORD) {
    for (let x = -96; x < 34; x += 1.9) { if (hash2(Math.round(x * 9), 3) < 0.22) continue; const z = shoreZ(x) - 1.5 + (hash2(Math.round(x * 5), 8) - 0.5) * 0.7; put('beach_steel', x, z, (hash2(Math.round(x * 3), 5) - 0.5) * 0.5, 1.9, Math.max(-0.12, height(x, z))); }
    for (const x of [-72, -38, -12, 18]) { const z = shoreZ(x) + 5.6; put('beach_bunker', x, z, Math.PI, 1.9, height(x, z) - 0.02); }
    for (const x of [-88, 8, 27]) for (let k = 0; k < 4; k++) put('groyne_12', x, shoreZ(x) + 0.3 - k * 0.96, 0, 1, -0.05);
    const H = (n, x, z, yaw, s = 1.5) => put(n, x, z, yaw, s, Math.max(0.15, height(x, z)));
    for (const q of [['harbor_crane', 58.6, -17.5, 1.57], ['harbor_crane', 57.4, -13.6, 1.57], ['warehouse', 54.6, -16, 1.57], ['warehouse', 52.4, -21, 1.57], ['grain_silo', 50.4, -14.5, 0], ['grain_silo', 50.4, -11.6, 0], ['fish_hall', 66, 3.6, 0], ['warehouse', 49.5, -25.5, 1.57], ['warehouse', 58.4, -22.6, 1.57], ['lighthouse', 67.4, -34.5, 0], ['harbor_light', 62.4, -20.6, 0]]) H(...q);
    for (const [n, x, z, yaw, r] of [['lime_shed', 57.4, -30.6, 0.5, 0], ['lime_heap', 58.4, -5.2, 0.3, 0.7], ['lime_heap', 60.2, -6.1, 1.7, 0.7], ['lime_heap', 61, -4.4, 2.6, 0.7], ['lime_loader', 62.2, -7.2, 2.52, 0], ['harbor_office', 53.4, -12.9, 1.57, 0.7], ['fuel_tank', 62.2, -30.9, 0, 0.5], ['fuel_tank', 63.3, -31.6, 0.8, 0.5], ['quay_clutter', 63.2, -21.8, 0.9, 0], ['quay_clutter', 56.4, -19.6, 1.6, 0], ['quay_clutter', 60, -12.9, 2.2, 0], ['quay_clutter', 60.4, -25.4, 0.2, 0]]) { H(n, x, z, yaw); if (r) STREET_SOLIDS.push({ x, z, r }); }      // the limestone harbor, set between the middles of the hexes
    put('coaster', 63.9, -9.4, 0.95, 1.9, 0);
    for (const [n, x, z, y] of [['boat_fishing_a', 71, -6.5, 0.4], ['boat_fishing_b', 73.4, -5.2, 0.5], ['boat_fishing_a', 79, -3.5, 1.9], ['boat_row', 76, -3.4, 1.2], ['net_rack', 69.2, 1.6, 0.4], ['net_rack', 71, 2.2, 0.2]]) if (n === 'net_rack' || n === 'barge') H(n, x, z, y); else put(n, x, z, y, 1.5, 0); }
  const M = S.mesh(cmat); if (M) M.name = 'coast';
}
/* the ferry berth on the outer quay: FERRY_AT = foot of the ramp, out = the way to the water. Drawn by tools/ship_show.js, because it can be blown up */
const FERRY_AT = { x: 68.6, z: -26.6, ox: 0.81, oz: 0.58 };
function berthMeshes() {
  const { x, z, ox, oz } = FERRY_AT, yaw = Math.atan2(ox, oz), at = (o, s) => [x + ox * o + oz * s, z + oz * o - ox * s], ok = [], bad = [];
  for (const s of [-0.62, 0, 0.62]) for (const o of [0.1, 1.3]) { const [a, b] = at(o, s); ok.push(['pier_12', a, b, yaw + Math.PI / 2, 2, 0.02]); }
  for (const s of [-1.3, 1.3]) { const [a, b] = at(1.9, s); ok.push(['harbor_light', a, b, 0, 1, 0.1]); }
  for (const [o, s, y, w, n] of [[0.2, -0.7, -0.10, 0.4, 'pier_12'], [1.2, 0.5, -0.16, -0.5, 'pier_12'], [2.0, -0.9, -0.22, 1.1, 'pier_12'], [-0.2, 0.2, 0, 1.2, 'breakwater_12'], [-0.4, -1.4, 0.02, 0.2, 'breakwater_12'], [0.5, 1.2, -0.04, 2.1, 'breakwater_12'], [0.9, -0.2, -0.1, 0.9, 'breakwater_12']]) { const [a, b] = at(o, s); bad.push([n, a, b, yaw + w, n === 'pier_12' ? 1.5 : 1.25, y]); }
  const A = coastMesh(ok), B = coastMesh(bad); A.name = 'berth'; B.name = 'berth broken'; B.visible = false; return { ok: A, bad: B };
}
/* one mesh for one or more pieces, standing at the origin: list of [name, x, z, yaw, size, y] */
const coastMesh = (list) => { const T = pieceSink(); for (const [n, x, z, yaw, s, y] of list) T.put(coastGeo(n), x, y || 0, z, yaw, s); return T.mesh(coastMat); };
/* a bow wave and a wake for ships under way, behind a ship at the origin that points along +z */
function wakeMesh(len, wid) { const gg = new THREE.PlaneGeometry(wid * 3.4, len * 2.4, 1, 1).rotateX(-Math.PI / 2); const m = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({}, U, { uWk: { value: wid / 1.7 } }), vertexShader: 'varying vec2 vUv; varying vec3 vWPos; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: GLSL_FOG + `varying vec2 vUv; varying vec3 vWPos; void main(){ float s = vUv.y, x = abs(vUv.x * 2.0 - 1.0), n = lt_noise(vWPos.xz * 2.2), n2 = lt_noise(vWPos.xz * 6.5 + uTime * 0.4), w = 0.30 + 0.62 * s;
        float arm = (1.0 - smoothstep(0.0, 0.07 + 0.06 * n, abs(x - w))) * (1.0 - smoothstep(0.35, 0.95, s)), mid = (1.0 - smoothstep(0.16, 0.34, x + 0.12 * n)) * smoothstep(0.34, 0.46, s) * (1.0 - smoothstep(0.6, 1.0, s)), a = clamp((arm * 0.9 + mid * 0.75) * (0.35 + 0.8 * n2), 0.0, 0.85) * smoothstep(0.0, 0.03, s);
        gl_FragColor = vec4(applyFog(vec3(0.62, 0.64, 0.62) * (uSunCol * 0.32 + 0.35), vWPos), a); }` }));
    m.position.set(0, 0.03, -len * 0.72); m.renderOrder = 0.8; return m;
}
