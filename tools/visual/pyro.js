/* ============================================================
   PYRO (trial, 1 Jan 2027): simulated fireballs, fires, shell bursts and smoke, light from fires, shock waves, flying pieces,
   houses that fall apart, trees that go down or burn. PY.on = false brings back the effects of neon/fx.js.
   The pictures come from our own simulation (tools/pyro/): light from right, left, top and front, heat and cover, 36 steps each.
   ============================================================ */
const PY = { on: true, k: 1, list: [], lights: [], fires: [], bits: [], falls: [], later: [], burnT: [], ready: false };
const PY_N = 150, PY_SHEET = { boom: 0, puff: 1, dirt: 2, fire: 3 };
const pyTexA = new THREE.DataTexture(new Uint8Array(4), 1, 1), pyTexB = new THREE.DataTexture(new Uint8Array(2), 1, 1, THREE.RGFormat);
async function pyLoad() {
  const S = 2048, read = async (n) => { const b = await createImageBitmap(await (await fetch(`./assets/fx/pyro_${n}.webp`)).blob()), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, S, S).data; };
  const A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 2);
  for (const [n, T, w, o] of [['r', A, 4, 0], ['l', A, 4, 1], ['t', A, 4, 2], ['a', A, 4, 3], ['f', B, 2, 0], ['h', B, 2, 1]]) { const d = await read(n); for (let i = 0, j = o; i < d.length; i += 4, j += w) T[j] = d[i]; }
  for (const [t, d] of [[pyTexA, A], [pyTexB, B]]) { t.dispose(); t.image = { data: d, width: S, height: S }; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
  PY.ready = true;
}
pyLoad().catch((e) => { console.warn('pyro pictures', e); PY.on = false; });

/* ---- the sprites: one draw call ---- */
const pyGeo = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1, 1); pyGeo.index = q.index; pyGeo.attributes.position = q.attributes.position; pyGeo.attributes.uv = q.attributes.uv; }
const pyA = ['aP', 'aQ', 'aF', 'aC'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(PY_N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); pyGeo.setAttribute(n, a); return a; });
const pyMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: Object.assign({ tA: { value: pyTexA }, tB: { value: pyTexB } }, U),
  vertexShader: `${GLSL_FOG}
    attribute vec4 aP, aQ, aF, aC; varying vec4 vU, vCol; varying vec3 vL, vF0, vF1, vSun, vGl; varying vec4 vM; varying float vG;      // aQ: width, height/width, turn, strength; aF: sheet, step, mirrored, heat; aC: color, how much of the thin edge is gone
    vec2 cell(float s, float n, vec2 q){ vec4 r = s < 0.5 ? vec4(0.0, 0.0, 204.0, 204.0) : s < 1.5 ? vec4(1224.0, 0.0, 136.0, 136.0) : s < 2.5 ? vec4(1224.0, 816.0, 136.0, 136.0) : vec4(0.0, 1224.0, 136.0, 204.0); float c = s < 2.5 ? 6.0 : 9.0;
      return (r.xy + (vec2(mod(n, c), floor(n / c)) + clamp(q, 0.008, 0.992)) * r.zw) / 2048.0; }
    void main(){ vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Uc = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); bool stand = aF.x < 0.5 || aF.x > 1.5;
      vec3 X = R, Y = stand ? normalize(mix(Uc, vec3(0.0, 1.0, 0.0), 0.75)) : Uc; if (!stand) { float c = cos(aQ.z), s = sin(aQ.z); X = R * c + Uc * s; Y = Uc * c - R * s; }
      vec2 p = position.xy; if (stand) { p.y += 0.5; X += Y * aQ.z * p.y; } vec3 w = aP.xyz + X * p.x * aQ.x + Y * p.y * aQ.x * aQ.y; vec3 c = aP.xyz + (stand ? Y * 0.3 * aQ.x * aQ.y : vec3(0.0)), toC = cameraPosition - c; float dist = length(toC);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      vec2 q = vec2(aF.z > 0.5 ? 1.0 - uv.x : uv.x, 1.0 - uv.y); float n0 = floor(aF.y), n1 = aF.x > 2.5 ? mod(n0 + 1.0, 36.0) : min(n0 + 1.0, 35.0); vU = vec4(cell(aF.x, n0, q), cell(aF.x, n1, q)); vM = vec4(fract(aF.y), aF.w, aC.w, aQ.w * smoothstep(0.8, 3.0 + 0.2 * aQ.x, dist));
      vec3 N = normalize(cross(X, Y)); if (dot(N, toC) < 0.0) N = -N; vL = vec3(dot(uSunDir, normalize(X)) * (aF.z > 0.5 ? -1.0 : 1.0), dot(uSunDir, Y), dot(uSunDir, N)); vCol = vec4(aC.rgb, aF.x > 2.5 ? 0.25 : 1.0);
      vSun = uSunCol * cloudShade(c); vGl = pyGlow(c, vec3(0.0)); vF0 = applyFog(vec3(0.0), c); vF1 = applyFog(vec3(1.0), c) - vF0; vG = stand ? 9.0 : (w.y - aP.w) / max(0.15, 0.2 * aQ.x); }`,
  fragmentShader: `uniform sampler2D tA, tB; varying vec4 vU, vCol, vM; varying vec3 vL, vF0, vF1, vSun, vGl; varying float vG;
    void main(){ vec4 a = mix(texture2D(tA, vU.xy), texture2D(tA, vU.zw), vM.x); vec2 b = mix(texture2D(tB, vU.xy).rg, texture2D(tB, vU.zw).rg, vM.x);
      float al = clamp((a.a - vM.z * 0.9) / (1.0 - vM.z * 0.8), 0.0, 1.0) * vM.w * clamp(vG + 0.2, 0.0, 1.0); if (al < 0.004) discard;
      vec3 p = max(vL, 0.0), n = max(-vL, 0.0); p *= p; n *= n; float s = a.r * p.x + a.g * n.x + a.b * p.y + b.r * p.z + n.z * (0.10 + 0.9 * (1.0 - a.a)) + 0.1 * n.y;
      vec3 c = vCol.rgb * (vSun * s * 0.66 + vec3(0.30, 0.36, 0.46) * (0.18 + 1.0 * a.b) + min(vGl, vec3(2.2, 0.9, 0.25)) * (0.10 + 0.32 * (1.0 - a.b)) * vCol.a);
      float h = b.g * b.g * 1.6 * vM.y; h = h * h / (h + 0.22); vec3 e = vec3(1.75, 0.10 + 0.54 * h, 0.13 * h * h) * h;
      gl_FragColor = vec4((c * vF1 + vF0) * al + e * vF1 * min(1.0, al * 1.3), al); }` });
const pyMesh = new THREE.Mesh(pyGeo, pyMat); pyMesh.frustumCulled = false; pyMesh.renderOrder = 9; pyMesh.visible = false; scene.add(pyMesh);

const pyR = (a, b) => a + Math.random() * (b - a), pyLin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
function pySprite(sheet, x, y, z, o) {
  if (PY.list.length >= PY_N) { let w = -1, b = -1; for (let i = 0; i < PY.list.length; i++) { const p = PY.list[i], k = p.loop ? -1 : p.age / p.life; if (k > b) { b = k; w = i; } } if (w < 0) return null; PY.list.splice(w, 1); }
  const p = { s: PY_SHEET[sheet], x, y, z, gy: height(x, z), vx: 0, vy: 0, vz: 0, age: 0, life: 3, f0: 0, f1: 35, pow: 1, s0: 4, s1: 4, asp: sheet === 'fire' ? 1.5 : 1, a: 1, in: 0.0, out: 0.35, flip: Math.random() < 0.5 ? 1 : 0, rot: 0, vr: 0, heat: 1, drag: 0, wind: 0, loop: 0, lean: 0, er: 0, c: [0.05, 0.045, 0.04], ...o }; PY.list.push(p); return p;
}
const pyLight = (x, y, z, i, life, o = {}) => { const l = { x, y, z, i, life, age: 0, ...o }; PY.lights.push(l); return l; };
const pyLater = (s, f) => PY.later.push({ t: s, f });

/* ---- solid pieces: one draw call ---- */
const PY_BITS = 260, pyBit = new THREE.InstancedMesh((() => { const g = new THREE.IcosahedronGeometry(0.62, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = 0.75 + 0.5 * hash2(Math.round(P.getX(i) * 50), Math.round(P.getY(i) * 50 + P.getZ(i) * 90)); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } g.computeVertexNormals(); return g; })(), patch(new THREE.MeshStandardMaterial({ roughness: 0.95 })), PY_BITS);
pyBit.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pyBit.setColorAt(0, new THREE.Color(1, 1, 1)); pyBit.frustumCulled = false; pyBit.castShadow = true; pyBit.receiveShadow = true; pyBit.count = 0; scene.add(pyBit); let pyBitN = 0;
const _pm = new THREE.Matrix4(), _pp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _ps = new THREE.Vector3(), _pc = new THREE.Color();
function pyPiece(x, y, z, vx, vy, vz, dim, col, o = {}) {
  const i = pyBitN++ % PY_BITS, old = PY.bits.findIndex((b) => b.i === i); if (old >= 0) PY.bits.splice(old, 1); pyBit.count = Math.min(PY_BITS, pyBitN); _pc.setRGB(...pyLin(col)).multiplyScalar(pyR(0.7, 1.25)); pyBit.setColorAt(i, _pc); pyBit.instanceColor.needsUpdate = true;
  PY.bits.push({ i, x, y, z, vx, vy, vz, dim, r: [pyR(0, 6), pyR(0, 6), pyR(0, 6)], w: [pyR(-9, 9), pyR(-9, 9), pyR(-9, 9)], t: 0, smoke: 0, acc: 0, ...o });
}
function pyBitTick(dt) {
  for (let n = PY.bits.length - 1; n >= 0; n--) { const b = PY.bits[n]; b.t += dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; for (let k = 0; k < 3; k++) b.r[k] += b.w[k] * dt; const g = height(b.x, b.z) + Math.min(...b.dim) * 0.35; let rest = false;
    if (b.y < g) { b.y = g; if (b.vy < -2.4) { b.vy *= -0.28; b.vx *= 0.5; b.vz *= 0.5; b.w = b.w.map((q) => q * 0.5); } else rest = true; }
    if (b.smoke && !rest) { b.acc += dt; while (b.acc > 0.035) { b.acc -= 0.035; const q = Math.min(1, b.t / 1.2); pySprite('puff', b.x, b.y, b.z, { f0: 2, f1: 16, life: pyR(0.9, 1.5), s0: 0.35, s1: pyR(0.9, 1.5) * b.smoke, a: 0.75 * (1 - 0.6 * q), heat: 1.5 * (1 - q), c: [0.06, 0.05, 0.045], rot: pyR(0, 6), wind: 0.5, out: 0.6 }); } }
    _pm.compose(_pp.set(b.x, b.y, b.z), _pq.setFromEuler(_pe.set(...b.r)), _ps.set(b.dim[0] * 0.62, b.dim[1] * 0.62, b.dim[2] * 0.62)); pyBit.setMatrixAt(b.i, _pm); if (rest) PY.bits.splice(n, 1); }
  pyBit.instanceMatrix.needsUpdate = true;
}

/* ---- a house comes apart: its own walls and roof, cut into lumps that fall one after the other ---- */
function pyHouse(i, from) {
  const l = TOWN_LOTS[i]; if (!l || !l.mesh || l.hurt > 1 || l.no) return false; const G0 = l.mesh.geometry.attributes, src = {}; let n = l.v1 - l.v0; for (const [k] of B_ATTR) src[k] = G0[k].array.slice(l.v0 * G0[k].itemSize, l.v1 * G0[k].itemSize); if (l.keep) src.position = l.keep.slice();
  { const out = {}, W = B_ATTR.map(([k]) => [k, G0[k].itemSize]); for (const [k] of W) out[k] = []; const at = (v) => { const o = {}; for (const [k, s] of W) o[k] = Array.from(src[k].subarray(v * s, v * s + s)); return o; }, mid = (a, b) => { const o = {}; for (const [k] of W) o[k] = a[k].map((q, i) => (q + b[k][i]) / 2); return o; }, len = (a, b) => Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1], a.position[2] - b.position[2]);
    const cut = (a, b, c, d) => { const x = len(a, b), y = len(b, c), z = len(c, a), m = Math.max(x, y, z); if (m < 0.34 || d > 9) { for (const v of [a, b, c]) for (const [k] of W) out[k].push(...v[k]); return; } if (m === x) { const q = mid(a, b); cut(a, q, c, d + 1); cut(q, b, c, d + 1); } else if (m === y) { const q = mid(b, c); cut(a, b, q, d + 1); cut(a, q, c, d + 1); } else { const q = mid(c, a); cut(a, b, q, d + 1); cut(q, b, c, d + 1); } };
    for (let t = 0; t < n; t += 3) cut(at(t), at(t + 1), at(t + 2), 0); for (const [k] of W) src[k] = new Float32Array(out[k]); n = src.position.length / 3; }      // big walls break into small pieces
  const g = new THREE.BufferGeometry(); for (const [k] of B_ATTR) g.setAttribute(k, new THREE.BufferAttribute(src[k], G0[k].itemSize)); const base = src.position.slice(), nor = src.normal.slice(), m = new THREE.Mesh(g, BMAT); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m);
  const lumps = new Map(), cs = Math.cos(l.yaw), sn = Math.sin(l.yaw); let top = 0; for (let v = 0; v < n * 3; v += 3) top = Math.max(top, base[v + 1] - l.y);
  for (let t = 0; t < n; t += 3) { let x = 0, y = 0, z = 0; for (let q = 0; q < 3; q++) { x += base[(t + q) * 3] / 3; y += base[(t + q) * 3 + 1] / 3; z += base[(t + q) * 3 + 2] / 3; } const dx = x - l.x, dz = z - l.z, u = dx * cs - dz * sn, w = dx * sn + dz * cs, big = 0.3, key = `${Math.round(u / big)},${Math.round((y - l.y) / big)},${Math.round(w / big)}`; let L = lumps.get(key); if (!L) lumps.set(key, L = { t: [], x, y, z }); L.t.push(t); }
  const list = [...lumps.values()]; for (const L of list) { const d = Math.hypot(L.x - from.x, L.z - from.z), hi = (L.y - l.y) / Math.max(0.5, top), a = Math.atan2(L.z - from.z, L.x - from.x), f = Math.max(0, 1.9 - d); L.at = d * 0.16 + (1 - hi) * 0.18 + pyR(0, 0.12); L.px = L.py = L.pz = 0; L.vx = Math.cos(a) * (0.4 + f * 1.7) * pyR(0.5, 1.2); L.vz = Math.sin(a) * (0.4 + f * 1.7) * pyR(0.5, 1.2); L.vy = f * pyR(1.5, 4.5); L.r = new THREE.Vector3(pyR(-1, 1), pyR(-1, 1), pyR(-1, 1)).normalize(); L.w = pyR(0.5, 3) + f * 2; L.a = 0; }
  ruinHouse(i, 2); PY.falls.push({ m, base, nor, list, t: 0, l }); return true;
}
function pyFallTick(dt) {
  for (let i = PY.falls.length - 1; i >= 0; i--) { const F = PY.falls[i]; F.t += dt; const P = F.m.geometry.attributes.position, N = F.m.geometry.attributes.normal; let live = 0;
    for (const L of F.list) { if (F.t < L.at) { live++; continue; } if (L.down) continue; live++; L.vy -= 11 * dt; L.px += L.vx * dt; L.py += L.vy * dt; L.pz += L.vz * dt; L.a += L.w * dt; if (L.y + L.py < height(L.x + L.px, L.z + L.pz) - 0.55) L.down = 1; _pq.setFromAxisAngle(L.r, L.a);
      for (const t of L.t) for (let q = 0; q < 3; q++) { const o = (t + q) * 3; if (L.down) { P.array[o] = P.array[o + 2] = 0; P.array[o + 1] = -99; continue; } _pp.set(F.base[o] - L.x, F.base[o + 1] - L.y, F.base[o + 2] - L.z).applyQuaternion(_pq); P.array[o] = L.x + L.px + _pp.x; P.array[o + 1] = L.y + L.py + _pp.y; P.array[o + 2] = L.z + L.pz + _pp.z; _pp.set(F.nor[o], F.nor[o + 1], F.nor[o + 2]).applyQuaternion(_pq); N.array[o] = _pp.x; N.array[o + 1] = _pp.y; N.array[o + 2] = _pp.z; } }
    P.needsUpdate = N.needsUpdate = true; if (!live) { scene.remove(F.m); F.m.geometry.dispose(); PY.falls.splice(i, 1); } }
}

/* ---- trees: the blast lays them down pointing away, some catch fire and end as black trunks ---- */
const pyTrunk = new THREE.InstancedMesh((() => { const P = [], tri = (a, b, r0, r1) => { const d = b.clone().sub(a).normalize(), u = new THREE.Vector3(0.3, 0.1, 1).cross(d).normalize(), w = d.clone().cross(u), at = (c, r, q) => c.clone().addScaledVector(u, Math.cos(q * 1.2566) * r).addScaledVector(w, Math.sin(q * 1.2566) * r); for (let q = 0; q < 5; q++) { const A = at(a, r0, q), B = at(a, r0, q + 1), C = at(b, r1, q + 1), D = at(b, r1, q); for (const v of [A, C, B, A, D, C]) P.push(v.x, v.y, v.z); } }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  tri(V3(0, -0.1, 0), V3(0.02, 1, 0.01), 0.045, 0.012); for (let i = 0; i < 13; i++) { const y = 0.2 + i * 0.058, a = i * 2.4, r = 0.20 * (1.15 - y) * (0.6 + 0.7 * hash2(i, 4)); tri(V3(0, y, 0), V3(Math.cos(a) * r, y + 0.02 - 0.05 * hash2(i, 9), Math.sin(a) * r), 0.010, 0.003); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; })(), patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.016, 0.014, 0.013), roughness: 1, side: THREE.DoubleSide })), 90);
pyTrunk.count = 0; pyTrunk.frustumCulled = false; pyTrunk.castShadow = true; scene.add(pyTrunk);
const pyTreesAt = (x, z, R) => { const o = []; for (let a = Math.floor((x - R) / LOD_CELL); a <= Math.floor((x + R) / LOD_CELL); a++) for (let b = Math.floor((z - R) / LOD_CELL); b <= Math.floor((z + R) / LOD_CELL); b++) for (const r of lodBuckets.get(a + ',' + b) || []) if (!r.down && !r.char) { const d = Math.hypot(r.x - x, r.z - z); if (d < R) o.push([d, r]); } return o.sort((p, q) => p[0] - q[0]); };
function pyFell(x, z, R) { const L = pyTreesAt(x, z, R); for (const [d, r] of L) { const a = Math.atan2(r.z - z, r.x - x) + pyR(-0.3, 0.3); pyLater(d * 0.03, () => { fellTree(r, a, x, z); r.fallTo = a; }); if (Math.random() < 0.4) pySprite('puff', r.x, height(r.x, r.z) + 1, r.z, { f0: 4, f1: 20, life: 2, s0: 1, s1: 2.6, a: 0.35, heat: 0, c: [0.16, 0.13, 0.08], rot: pyR(0, 6), wind: 0.5 }); } return L.length; }
function pyChar(r) { if (r.char || r.down || pyTrunk.count >= 90) return; r.char = 1; r.down = 1; if (!r.up) { r.up = new THREE.Matrix4(); if (r.saved) r.up.copy(r.saved); else r.im.getMatrixAt(r.i, r.up); } if (!r.saved) r.saved = new THREE.Matrix4(); r.up.decompose(_pp, _pq, _ps); lowTree(r, _pm.compose(_pp, _pq, _ps.clone().multiplyScalar(0.001))); r.saved.copy(_pm); const h = (r.kind === 'broad' ? 1.7 : 2.3) * pyR(0.85, 1.15); pyTrunk.setMatrixAt(pyTrunk.count++, _pm.compose(_pp.set(r.x, height(r.x, r.z), r.z), _pq.setFromEuler(_pe.set(pyR(-0.06, 0.06), pyR(0, 6), pyR(-0.06, 0.06))), _ps.set(h, h, h))); pyTrunk.instanceMatrix.needsUpdate = true; PY.chars = PY.chars || []; PY.chars.push(r); }
function pyTorch(r, secs) {      // one tree burns from the bottom up, then only the trunk stands
  const y = height(r.x, r.z), s = pyR(1.7, 2.5), f = pySprite('fire', r.x, y + 0.1, r.z, { s0: s * 0.3, s1: s, asp: 1.9, life: 1e9, loop: pyR(13, 18), f0: pyR(0, 35), heat: 1.5, a: 0.9, lean: 0.10 }), l = pyLight(r.x, y + 1.4, r.z, 2.2, 1e9, { fire: 1 }); if (!f) return;
  pyLater(secs * 0.45, () => pyChar(r)); pyLater(secs, () => { f.die = 1; l.life = l.age + 1; }); for (let t = 0.6; t < secs; t += 0.9) pyLater(t, () => pySmoke(r.x, y + 2.2, r.z, 0.8));
}

/* ---- the events ---- */
const PY_SOOT = [0.034, 0.032, 0.031], PY_SOIL = WINTER ? [0.20, 0.20, 0.205] : ARID ? [0.12, 0.094, 0.066] : [0.072, 0.054, 0.038], PY_DUST = WINTER ? [0.50, 0.52, 0.55] : ARID ? [0.36, 0.30, 0.21] : [0.30, 0.245, 0.17], PY_BRICK = [0.25, 0.215, 0.18];
function pySmoke(x, y, z, k = 1, c = PY_SOOT) { pySprite('puff', x + pyR(-0.2, 0.2), y, z + pyR(-0.2, 0.2), { f0: 3, f1: 24, pow: 0.8, life: pyR(8, 11), s0: 1.9 * k, s1: pyR(6.5, 9) * k, a: 0.86, in: 0.05, out: 0.75, heat: 0.25, c, vy: pyR(2.4, 3.1), vx: pyR(-0.2, 0.2), vz: pyR(-0.2, 0.2), drag: 0.10, wind: 1.25, rot: pyR(0, 6), vr: pyR(-0.12, 0.12) }); }
function pySkirt(x, z, R, n, c, a = 0.5, life = 2.6) { for (let i = 0; i < n; i++) { const q = (i + Math.random()) / n * 6.283, v = R * pyR(1.5, 2.3), y = height(x, z); pySprite('puff', x + Math.cos(q) * R * 0.25, y + 0.3, z + Math.sin(q) * R * 0.25, { f0: 5, f1: 27, life: life * pyR(0.8, 1.3), s0: R * 0.35, s1: R * pyR(0.85, 1.25), vx: Math.cos(q) * v, vz: Math.sin(q) * v, vy: 0.5, drag: 2.3, a, heat: 0, c, rot: pyR(0, 6), vr: pyR(-0.4, 0.4), wind: 0.5, out: 0.7, ground: 1 }); } }
function pyWave(x, y, z, a, R) { PY.wave = { x, y, z, a, R, t: 0 }; }
function pyBang(p, result, sure) {
  if (result === 'kill' && !sure && warOwe(p)) { NFX.parts.star({ x: p.x, y: p.y + 0.5, z: p.z }, 1.6, 4, 0.07, 6); return; }
  const k = PY.k, x = p.x, z = p.z, gy = height(x, z), y = Math.max(gy, p.y || gy), air = y > gy + 3, at = { x, y: y + 0.5, z };
  if (result === 'hit') { NFX.old(p, 'hit'); pyLight(x, y + 1, z, 7, 0.22); for (let i = 0; i < 6; i++) { const a = pyR(0, 6.28), v = pyR(3, 9); pyPiece(x, y + 0.5, z, Math.cos(a) * v, pyR(3, 8), Math.sin(a) * v, [0.09, 0.05, 0.13], 0x3a3a34); } return; }
  if (result === 'miss') {
    NFX.parts.star(at, 1.6, 3.2, 0.07, 4); pyLight(x, y + 0.6, z, 8 * k, 0.18); if (!air) { NFX.parts.clods(x, gy + 0.2, z, 16, 4, 9, 21, 0x3a2b1c); for (let q = 0; q < 2; q++) pySprite('dirt', x + pyR(-0.3, 0.3), gy - 0.15, z + pyR(-0.3, 0.3), { f0: 2, f1: 30, life: pyR(2.2, 3.0), pow: 0.7, s0: pyR(5.5, 7) * k, s1: pyR(7.5, 9) * k, asp: pyR(0.85, 1.2), rot: pyR(-0.25, 0.25), flip: q, c: PY_SOIL, heat: 0, a: 0.95, er: 0.6, out: 0.7, wind: 0.25 }); pySkirt(x, z, 2.6 * k, 7, PY_DUST, 0.42, 2.4); } pySprite('boom', x, gy - 0.1, z, { life: 0.5, f0: 1, f1: 14, s0: 3.4 * k, s1: 4.4 * k, c: PY_SOIL, heat: 1.2, out: 0.5 });
    for (let i = 0; i < 20; i++) { const a = pyR(0, 6.28), v = pyR(0.6, 4.6) * (0.5 + k), s = pyR(0.05, 0.19) * (0.5 + k * 0.7); pyPiece(x + Math.cos(a) * 0.3, gy + 0.3, z + Math.sin(a) * 0.3, Math.cos(a) * v, pyR(6, 15) * (0.45 + k * 0.6), Math.sin(a) * v, [s, s * 0.8, s * 1.1], 0x4a3a28); }
    pyWave(x, gy + 0.5, z, 0.35 * k, 9 * k); return; }
  /* a vehicle goes up */
  NFX.parts.star(at, 2.4, 6.0, 0.08, 9); NFX.parts.sparks(x, y + 0.7, z, 26, 5, 17, 3, 19, 0.9); pyLight(x, y + 1.6, z, 26 * k, 0.9, { pow: 2 }); pyWave(x, y + 0.8, z, 1.0 * k, 17 * k);
  pySprite('boom', x, y - 0.25, z, { life: 3.9, pow: 0.85, s0: 11 * k, s1: 14 * k, c: PY_SOOT, heat: 1.15, out: 0.45, wind: 0.5 }); if (!air) pySkirt(x, z, 4.2 * k, 11, PY_DUST, 0.5, 3.2);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + pyR(0, 0.6), v = pyR(4, 10) * (0.4 + k); pyPiece(x, y + 0.7, z, Math.cos(a) * v, pyR(6, 13), Math.sin(a) * v, [0.16, 0.07, 0.2], 0x24211e, { smoke: pyR(0.7, 1.2) }); }
  for (let i = 0; i < 16; i++) { const a = pyR(0, 6.28), v = pyR(2, 9) * (0.4 + k), s = pyR(0.05, 0.17); pyPiece(x, y + 0.6, z, Math.cos(a) * v, pyR(4, 13), Math.sin(a) * v, [s, s * 0.35, s * 1.5], i % 3 ? 0x35342c : 0x1a1816); }
  if (!air) pyLater(0.62, () => { pyLight(x, y + 1.8, z, 13 * k, 0.5); NFX.parts.sparks(x, y + 1, z, 18, 1, 5, 9, 22, 1.0); pySprite('boom', x + 0.15, y + 0.15, z, { life: 2.1, f0: 2, f1: 30, s0: 5.5 * k, s1: 8 * k, asp: 1.45, c: PY_SOOT, heat: 1.35, out: 0.4 }); });      // the ammunition follows
}
function pyBurn(p, K = 1) { const gy = height(p.x, p.z), y = Math.max(gy + 0.25, p.y - 0.35), e = { x: p.x, y, z: p.z, acc: 0.2, K, f: pySprite('fire', p.x, y, p.z, { s0: 2.0 * K, s1: 3.3 * K, asp: 1.5, life: 1e9, grow: 1.6, loop: 15, f0: pyR(0, 35), heat: 1.35, a: 0.95, lean: 0.10 }), l: pyLight(p.x, y + 0.9, p.z, 3.4, 1e9, { fire: 1 }), on: true, t: 0 }; PY.fires.push(e); return { stop() { e.on = false; if (e.f) e.f.die = 1; e.l.life = e.l.age + 1.5; } }; }
function pyShellHouse(i, from) { const l = TOWN_LOTS[i], x = l.x, z = l.z, y = l.y; if (!pyHouse(i, from)) return; const R = Math.max(l.o.L, l.o.B) * MU / 2;
  NFX.parts.star({ x: from.x, y: y + 0.9, z: from.z }, 1.6, 4, 0.08, 6); pyLight(from.x, y + 1.2, from.z, 12, 0.35); pyWave(from.x, y + 0.9, from.z, 0.5, 9); pySprite('boom', from.x, y, from.z, { life: 0.8, f0: 1, f1: 15, s0: 3.2, s1: 4.6, heat: 1.1, c: PY_SOOT, out: 0.5 });
  pySprite('dirt', from.x, y - 0.1, from.z, { f0: 2, f1: 30, life: 1.7, s0: 2.4, s1: 3.6, asp: 1.0, c: PY_BRICK, heat: 0, a: 0.8, er: 0.7, out: 0.8 });
  for (let n = 0; n < 46; n++) { const a = pyR(0, 6.28), v = pyR(0.5, 5.5), s = pyR(0.04, 0.12), t = n % 4; pyPiece(x + pyR(-R, R) * 0.6, y + pyR(0.3, 1.3), z + pyR(-R, R) * 0.6, Math.cos(a) * v, pyR(2, 9), Math.sin(a) * v, t === 0 ? [s * 0.5, s * 0.5, s * 5] : t === 1 ? [s * 1.5, s * 0.3, s * 1.2] : [s, s * 0.8, s * 1.3], [0x3a2a1c, 0x8a3f26, 0x9a8c78, 0x7a3a26][t]); }
  for (let n = 0; n < 4; n++) pyLater(0.45 + n * 0.22, () => { for (let q = 0; q < 3; q++) pySprite('puff', x + pyR(-R, R) * 0.7, y + pyR(0.4, 1.0), z + pyR(-R, R) * 0.7, { f0: 3, f1: 26, life: pyR(4, 6.5), s0: 1.4, s1: pyR(4, 5.6), vy: pyR(0.5, 1.3), vx: pyR(-1, 1), vz: pyR(-1, 1), drag: 1.0, in: 0.12, a: 0.75, heat: 0, c: PY_BRICK, rot: pyR(0, 6), wind: 0.7, out: 0.7 }); });
  pyLater(0.55, () => { pySkirt(x, z, R * 2.0 + 1, 13, PY_BRICK, 0.6, 4.2); FXS.shake = Math.max(FXS.shake, 0.3); }); pyLater(1.3, () => emitters.push({ kind: 'wreck', house: 1, fire: pyBurn({ x, y: y + 0.5, z }, 0.72), until: U.uTime.value + 60 })); }

/* ---- once per picture ---- */
const _pv = new THREE.Vector3();
function pyTick(dt) {
  for (let i = PY.later.length - 1; i >= 0; i--) { const l = PY.later[i]; if ((l.t -= dt) <= 0) { PY.later.splice(i, 1); l.f(); } }
  pyBitTick(dt); pyFallTick(dt);
  for (let i = PY.fires.length - 1; i >= 0; i--) { const e = PY.fires[i]; if (!e.on) { PY.fires.splice(i, 1); continue; } e.acc += dt; e.t += dt; if (e.acc > 0.42 && e.t > 0) { e.acc -= 0.42; pySmoke(e.x + 0.3, e.y + (e.low || 2.9 * e.K), e.z + 0.1, (e.low ? 0.72 : 0.85 * e.K)); } }
  /* light: the four strongest */
  for (let i = PY.lights.length - 1; i >= 0; i--) { const l = PY.lights[i]; l.age += dt; if (l.age >= l.life) { PY.lights.splice(i, 1); continue; } l.now = l.fire ? l.i * (0.75 + 0.25 * Math.sin(l.age * 11 + l.x) * Math.sin(l.age * 17.3)) * Math.min(1, l.age * 2, (l.life - l.age)) : l.i * Math.pow(1 - l.age / l.life, l.pow || 2); }
  PY.lights.sort((a, b) => b.now - a.now); for (let i = 0; i < 4; i++) { const l = PY.lights[i], q = U.uPL.value[i]; if (l && PY.on) q.set(l.x, l.y, l.z, l.now); else q.w = 0; }
  const sun = sunDir, sh = PY.fires.slice(0, 3); for (let i = 0; i < 3; i++) { const e = sh[i], q = U.uPS.value[i]; if (e && PY.on) q.set(e.x, e.z, e.y, Math.min(0.55, e.t * 0.1)); else q.w = 0; }
  const w = PY.wave; post.uniforms.uWv.value.w = 0; if (w) { w.t += dt; const R = w.R * (1 - Math.exp(-w.t * 4.2)), k = Math.max(0, 1 - w.t / 0.5); if (k <= 0) PY.wave = null; else { _pv.set(w.x, w.y, w.z); const d = _pv.distanceTo(camera.position); _pv.project(camera); if (_pv.z < 1) post.uniforms.uWv.value.set(_pv.x * 0.5 + 0.5, _pv.y * 0.5 + 0.5, R / d / (2 * Math.tan(camera.fov * Math.PI / 360)), w.a * k * 0.020); } }
  for (let i = 0; i < 2; i++) { const e = PY.fires[i], q = post.uniforms.uHz.value[i]; q.w = 0; if (e) { _pv.set(e.x, e.y + 2.2, e.z); const d = _pv.distanceTo(camera.position); _pv.project(camera); if (_pv.z < 1 && d < 60) q.set(_pv.x * 0.5 + 0.5, _pv.y * 0.5 + 0.5, 2.6 / d / (2 * Math.tan(camera.fov * Math.PI / 360)), 0.0016 * Math.min(1, 14 / d)); } }
  /* sprites, far to near */
  const e = camera.matrixWorld.elements, L = PY.list; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.age += dt; if (p.die) { p.die += dt; if (p.die > 2) { L.splice(i, 1); continue; } } if (p.age >= p.life) { L.splice(i, 1); continue; }
    const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; const k = Math.min(1, p.age * 0.5); p.x += (p.vx + 1.6 * p.wind * k) * dt; p.y += p.vy * dt; p.z += (p.vz + 0.7 * p.wind * k) * dt; p.rot += p.vr * dt; if (p.ground) { p.gy = height(p.x, p.z); p.y = Math.max(p.y, p.gy + 0.25); } p.dep = -(p.x - e[12]) * e[8] - (p.y - e[13]) * e[9] - (p.z - e[14]) * e[10]; }
  L.sort((a, b) => b.dep - a.dep); let n = 0; const [P, Q, F, C] = pyA;
  for (const p of L) { if (p.dep < 0.5 || !PY.ready) continue; const k = p.loop ? 1 : p.age / p.life, g = p.loop ? Math.min(1, p.age / (p.grow || 0.9)) : Math.pow(k, 0.6), s = p.s0 + (p.s1 - p.s0) * g, fr = p.loop ? (p.f0 + p.age * p.loop) % 36 : p.f0 + (p.f1 - p.f0) * Math.pow(k, p.pow); let a = p.a * (p.in ? Math.min(1, k / p.in) : 1) * (p.loop ? Math.min(1, p.age * 3) : Math.min(1, (1 - k) / p.out)) * (p.die ? Math.max(0, 1 - p.die / 2) : 1); if (!p.loop) a = a * a * (3 - 2 * a);
    const near = s / Math.max(0.5, p.dep); if (p.s === 1) a *= 1 - Math.min(1, Math.max(0, (near - 0.5) / 0.7)); if (a < 0.01) continue; const o = n++;
    P.setXYZW(o, p.x, p.y, p.z, p.gy); Q.setXYZW(o, s, p.asp, p.lean || p.rot * (p.s === 1 ? 1 : 0), a); F.setXYZW(o, p.s, fr, p.flip, p.heat); C.setXYZW(o, p.c[0], p.c[1], p.c[2], p.loop ? 0 : (p.er || 0.35) * k * k); }
  pyGeo.instanceCount = n; pyMesh.visible = n > 0; if (n) for (const a of pyA) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
}
function pyClear() { PY.list.length = PY.lights.length = PY.fires.length = PY.bits.length = PY.later.length = 0; PY.wave = null; for (const F of PY.falls) { scene.remove(F.m); F.m.geometry.dispose(); } PY.falls.length = 0; pyBitN = 0; pyBit.count = 0; pyTrunk.count = 0; for (const r of PY.chars || []) { r.char = 0; r.down = 1; raiseTree(r); } PY.chars = []; }
/* the game calls NFX as before */
{ const o = { impact: NFX.impact, burn: NFX.burn, scale: NFX.setScale, update: NFX.update }; NFX.old = o.impact; NFX.drain = () => { for (let i = 0; i < 120; i++) o.update(0.1); }; NFX.setScale = (k) => { PY.k = k; o.scale(k); }; NFX.impact = (p, r = 'miss') => (PY.on ? pyBang(p, r) : o.impact(p, r)); NFX.burn = (p) => (PY.on ? pyBurn(p) : o.burn(p)); NFX.update = (dt) => { o.update(dt); pyTick(dt); hitTick(dt); }; }
