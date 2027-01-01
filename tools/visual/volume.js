/* ============================================================
   VOLUME (trial, 1 Jan 2027): fire, smoke and thrown soil with real depth. Three simulated clouds (tools/pyro/hull.py, soil.py, pack.py)
   are stored as small 3D pictures and looked through step by step, at half the sharpness of the screen, in one pass after the scene.
   Each ray stops at the scene's own depth, so flames wrap around the hull instead of standing in front of it.
   ============================================================ */
const VK = { kill: { n: [48, 52, 44], f: 32, s: [5.6, 6.0, 4.8], k: 5.6 }, burn: { n: [40, 48, 32], f: 24, s: [3.2, 3.73, 2.4], k: 8.5 }, dirt: { n: [52, 44, 40], f: 24, s: [5.2, 4.4, 4.0], k: 7 }, jet: { n: [28, 56, 24], f: 24, s: [2.8, 5.6, 2.4], k: 8, p: 1 }, fuel: { n: [44, 52, 36], f: 28, s: [4.8, 5.6, 4.0], k: 6 } };      // steps across, up, deep; pictures; size in vehicle units; thickness
const volScene = new THREE.Scene(), rtVol = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false }), VOLS = []; let volReady = false, volScale = 0.5;
const volNoise = (() => { const N = 32, d = new Uint8Array(N * N * N); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, lat = {}; for (const g of [4, 8, 16]) lat[g] = Float32Array.from({ length: g * g * g }, R);
  const at = (g, x, y, z) => { const L = lat[g], X = x * g / N, Y = y * g / N, Z = z * g / N, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z), q = (t) => t * t * (3 - 2 * t), u = q(X - a), v = q(Y - b), w = q(Z - c), l = (i, j, k) => L[((c + k) % g) * g * g + ((b + j) % g) * g + (a + i) % g]; let o = 0; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) o += l(i, j, k) * (i ? u : 1 - u) * (j ? v : 1 - v) * (k ? w : 1 - w); return o; };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) d[i] = 255 * Math.min(1, Math.max(0, (1 - Math.abs(at(4, x, y, z) * 2 - 1)) * 0.5 + (1 - Math.abs(at(8, x, y, z) * 2 - 1)) * 0.32 + at(16, x, y, z) * 0.18));
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
async function volLoad() {
  const read = async (n, w, h) => { const b = await createImageBitmap(await (await fetch(`./assets/fx/vol_${n}.webp`)).blob()), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, w, h).data; };
  await Promise.all(Object.entries(VK).map(async ([name, K]) => { const [nx, nz, ny] = K.n, W = nx * K.f, H = ny * nz, D = new Uint8Array(nx * nz * ny * K.f * 4);
    const P = await Promise.all(['d', 'h', 'g', 'a'].map((ch) => read(`${name}_${ch}`, W, H)));
    for (const [c, d] of P.entries()) { for (let s = 0; s < K.f; s++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) { let o = (((s * ny + y) * nz + z) * nx) * 4 + c, i = ((y * nz + nz - 1 - z) * W + s * nx) * 4; for (let x = 0; x < nx; x++, o += 4, i += 4) D[o] = d[i]; } }
    const t = K.tex = new THREE.Data3DTexture(D, nx, nz, ny * K.f); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }));
  for (const K of Object.values(VK)) renderer.initTexture(K.tex); volReady = true; { const v = vol('burn', 0, -500, 0); renderer.setRenderTarget(rtVol); renderer.compile(volScene, camera); renderer.setRenderTarget(null); v.m.material.uniforms.uFade.value = 0; volDrop(0); }      // ready before the first shot, not during it
  post.uniforms.tVol.value = downMat.uniforms.tVol.value = rtVol.texture;
}
volLoad().catch((e) => console.warn('3D clouds', e));
const volGeo = new THREE.BoxGeometry(1, 1, 1);
function volMat(K) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: Object.assign({ tV: { value: K.tex }, tN: { value: volNoise }, tD: { value: rtScene.depthTexture }, uVR: { value: new THREE.Vector2() }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunL: { value: new THREE.Vector3() }, uSz: { value: new THREE.Vector3(...K.s) }, uCell: { value: new THREE.Vector4(K.n[0], K.n[1], K.n[2], K.f) }, uStep: { value: new THREE.Vector3() }, uK: { value: K.k }, uCol: { value: new THREE.Vector3() }, uCol2: { value: new THREE.Vector3() }, uHeat: { value: 1 }, uFade: { value: 1 }, uEr: { value: 0.35 }, uMir: { value: 1 }, uSeed: { value: 0 }, uC: { value: new THREE.Vector3() }, uTop: { value: K.p ? 0.12 : 0.36 } }, U),
    vertexShader: `${GLSL_FOG} uniform vec3 uC; varying vec3 vL, vF0, vF1, vSun, vGl; varying float vZ; void main(){ vL = position; vec4 v = modelViewMatrix * vec4(position, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; vF0 = applyFog(vec3(0.0), uC); vF1 = applyFog(vec3(1.0), uC) - vF0; vSun = uSunCol * cloudShade(uC); vGl = pyGlow(uC, vec3(0.0)); }`,
    fragmentShader: `precision highp sampler3D; uniform sampler3D tV, tN; uniform highp sampler2D tD; uniform vec2 uVR; uniform vec3 uCam, uSunL, uSz, uStep, uCol, uCol2; uniform vec4 uCell; uniform float uTop, uK, uHeat, uFade, uEr, uMir, uSeed, uTime; varying vec3 vL, vF0, vF1, vSun, vGl; varying float vZ;
      vec4 S(vec3 p){ vec3 q = p + 0.5; if (uMir < 0.0) q.z = 1.0 - q.z; q.z = clamp(q.z * uCell.z, 0.5, uCell.z - 0.5); float d = uCell.z * uCell.w; return mix(texture(tV, vec3(q.xy, (q.z + uStep.x * uCell.z) / d)), texture(tV, vec3(q.xy, (q.z + uStep.y * uCell.z) / d)), uStep.z); }
      void main(){ vec3 o = uCam, d = vL - o; vec3 a = (-0.5 - o) / d, b = (0.5 - o) / d, lo = min(a, b); float t0 = max(max(max(lo.x, lo.y), lo.z), 0.02), t1 = 1.0;
        float zn = texture2D(tD, gl_FragCoord.xy / uVR).r * 2.0 - 1.0, z = 2.0 * 0.2 * 1400.0 / (1400.2 - zn * 1399.8); t1 = min(t1, z / vZ); if (t1 <= t0) discard;
        float len = length(d * uSz), N = clamp(ceil((t1 - t0) * len / 0.16), 6.0, 34.0), dt = (t1 - t0) / N, ds = dt * len, j = 0.125 + 0.25 * (mod(floor(gl_FragCoord.x), 2.0) * 2.0 + mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0)), T = 1.0; vec3 L = vec3(0.0), sl = uSunL / uSz;
        for (float i = 0.0; i < 34.0; i++) { if (i >= N || T < 0.03) break; vec3 p = o + d * (t0 + (i + j) * dt); vec3 W = p * 71.0 + uSeed * 9.0; W.y -= uTime * 7.0 * uHeat; W += 1.3 * sin(W.zxy * 0.47); p += 0.0125 * (sin(W.yzx) + 0.55 * sin(W.zxy * 1.9 + 1.0)); vec4 v = S(p); if (v.r < 0.012) continue;
          vec3 w = p * uSz; float n = texture(tN, w * vec3(0.42, 0.36, 0.42) + vec3(uSeed, uSeed * 0.7 - uTime * 0.10 * uHeat, 0.0)).r * 0.65 + texture(tN, w * 1.15 + vec3(0.0, uSeed - uTime * 0.28 * uHeat, uSeed)).r * 0.35;
          float top = smoothstep(0.49, uTop, p.y + 0.30 * (n - 0.35)); v.r *= 0.35 + 0.65 * top; float e = (n - 0.25) * uEr * 1.6, c = clamp((v.r - e * (1.0 - v.r * 0.75)) / (1.0 - e * 0.6), 0.0, 0.985); if (c < 0.01) continue; float den = -log(1.0 - c) * 1.43 * uK * uFade * top * top, al = 1.0 - exp(-den * ds);
          float s = 2.0; if (T * al > 0.004) s = -log(1.0 - min(S(p + sl * 0.22).r, 0.985)) * 0.9 + -log(1.0 - min(S(p + sl * 0.62).r, 0.985)) * 1.5;      // a wisp too thin to see needs no shadow of its own
          float sh = 0.75 * exp(-s * uK * 0.16) + 0.25 * exp(-s * uK * 0.035);
          float h = pow(v.g, 1.667) * 2.0 * clamp(1.95 - 2.3 * n, 0.10, 1.5) * uHeat; h = h * h; h = h * h / (h + 0.30); vec3 em = vec3(1.7, 0.05 + 0.46 * h, 0.07 * h * h) * min(h, 2.4) * 1.05;
          vec3 alb = mix(uCol, uCol2, smoothstep(0.5, 0.05, c)); vec3 li = alb * (vSun * sh * 0.72 + vec3(0.30, 0.36, 0.46) * (0.10 + 0.9 * v.a) + vGl * 0.12 + vec3(3.0, 0.80, 0.14) * v.b * v.b * uHeat * 0.75);
          L += T * al * (li + em); T *= 1.0 - al; }
        float A = 1.0 - T; if (A < 0.004) discard; gl_FragColor = vec4(L * vF1 + vF0 * A, A); }` });
}
/* o: yaw (heading of the vehicle or of the shot), k size, mir -1 = struck on the other side, rate steps a second (loop) or life in seconds, heat, er, c, c2 colours */
function vol(kind, x, y, z, o = {}) {
  if (!volReady) return { stop() {} }; { const L = VOLS.filter((v) => !v.loop && !v.die), max = volScale > 0.45 ? 7 : 4; if (L.length >= max) L.sort((a, b) => b.t / b.life - a.t / a.life)[0].stop(); } const K = VK[kind], m = new THREE.Mesh(volGeo, (K.pool = K.pool || []).pop() || volMat(K)), v = { kind, K, m, t: 0, k: 1, yaw: 0, mir: 1, life: 3.4, loop: 0, heat: 1, er: 0.35, in: 0, out: 0.3, a: 1, c: [0.0165, 0.0165, 0.0172], c2: [0.027, 0.026, 0.026], die: 0, tilt: 0, ...o };
  m.material.uniforms.uSeed.value = Math.random(); m.scale.set(...K.s).multiplyScalar(v.k); m.rotation.order = 'YZX'; m.rotation.set(0, -v.yaw, v.tilt); m.position.set(x, y, z).add(new THREE.Vector3(0, K.s[1] * v.k / 2, 0).applyEuler(m.rotation)); m.frustumCulled = true; m.updateMatrixWorld(); volScene.add(m); v.stop = () => { v.die = v.die || 1e-3; }; VOLS.push(v); return v;
}
function volDrop(i) { const v = VOLS[i]; volScene.remove(v.m); v.K.pool.push(v.m.material); VOLS.splice(i, 1); }
function volTick(dt) {
  for (let i = VOLS.length - 1; i >= 0; i--) { const v = VOLS[i], K = v.K; v.t += dt; if (v.die) v.die += dt; if ((!v.loop && v.t >= v.life) || v.die > 1.5) { volDrop(i); continue; }
    const f = v.loop ? (v.t * v.loop) % K.f : Math.min(K.f - 1.001, Math.pow(v.t / v.life, 1 / (K.p || 1.55)) * (K.f - 1)), a = Math.floor(f), u = v.m.material.uniforms; u.uStep.value.set(a, v.loop ? (a + 1) % K.f : a + 1, f - a);
    u.uFade.value = v.a * (v.in ? Math.min(1, v.t / v.in) : 1) * (v.loop ? 1 : Math.min(1, (1 - v.t / v.life) / v.out)) * (v.die ? Math.max(0, 1 - v.die / 1.5) : 1); u.uHeat.value = v.heat; u.uEr.value = v.er; u.uMir.value = v.mir; u.uCol.value.set(...v.c); u.uCol2.value.set(...v.c2); u.uK.value = K.k * v.k; }
}
function volPass() {      // after the scene, before the glow
  const on = VOLS.length > 0; post.uniforms.uVolOn.value = on ? 1 : 0; if (!on) return; warSpeed(); const W = Math.max(1, Math.round(rtScene.width * volScale)), H = Math.max(1, Math.round(rtScene.height * volScale)); if (rtVol.width !== W || rtVol.height !== H) rtVol.setSize(W, H);
  for (const v of VOLS) { const u = v.m.material.uniforms, m = v.m; u.uVR.value.set(W, H); u.uInv.value.copy(m.matrixWorld).invert(); u.uCam.value.copy(camera.position).applyMatrix4(u.uInv.value); u.uSunL.value.copy(sunDir).transformDirection(u.uInv.value); { const s = u.uSunL.value, q = v.K.s; s.copy(sunDir).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw); } u.uC.value.copy(m.position); m.renderOrder = -m.position.distanceTo(camera.position); }
  const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setRenderTarget(rtVol); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(volScene, camera); renderer.setClearColor(c, a);
}
function volClear() { while (VOLS.length) volDrop(VOLS.length - 1); }
