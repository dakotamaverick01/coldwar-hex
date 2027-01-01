/* ============================================================
   THE SHOWPIECE (1 Jan 2027, trial): one battle with a new picture, mission 2 "Retake the village". Off: ?plain. Wired in by tools/visual/show.py.
   SHOW is fixed when the page loads, because the land is painted and the trees are planted then.
   This file: the smoke that stands over the burning village, and the hedgerows between the fields.
   ============================================================ */
/* ---- hedgerows: the same field pattern as in ground.glsl, worked out here, so the bushes stand exactly on the painted edges ---- */
const showHedges = () => {
  const H = (a, b) => { let x = a * 123.34, y = b * 456.21; x -= Math.floor(x); y -= Math.floor(y); const d = x * (x + 45.32) + y * (y + 45.32); x += d; y += d; const v = x * y; return v - Math.floor(v); };
  const N = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(H(i, j), H(i + 1, j), u), mix(H(i, j + 1), H(i + 1, j + 1), u), v); };
  const PS = 24, bush = [], tree = [];
  const ok = (x, z) => Math.abs(x) < 196 && Math.abs(z) < 215 && forestAmount(x, z) < 0.05 && riverDist(x, z) > 3 && roadDistAt(x, z) > 0.7 && lotAmount(x, z) < 0.05 && townN(x, z) > 1.1 && slopeAt(x, z) < 0.2 && !nearLot(x, z, 0.6) && !nearBridge(x, z, 3);
  for (let z = -214; z < 214; z += 0.42) for (let x = -195; x < 195; x += 0.42) {
    const wx = x + (N(x * 0.04 + 1.7, z * 0.04 + 1.7) - 0.5) * 3, wz = z + (N(x * 0.04 - 3.1, z * 0.04 - 3.1) - 0.5) * 3, row = Math.floor(wz / PS), off = H(row, 1.7) * PS, cx = Math.floor((wx + off) / PS), lx = wx + off - cx * PS, lz = wz - row * PS;
    const ex = Math.min(lx, PS - lx), ez = Math.min(lz, PS - lz); if (Math.min(ex, ez) > 0.21) continue;
    const key = ex < ez ? hash2(Math.round((wx + off) / PS) * 7 + 1, row * 13 + 5) : hash2(Math.floor((wx + off) / 12) * 11 + 3, Math.round(wz / PS) * 17 + 9); if (key > 0.62) continue;      // not every edge has one
    const r = rand(); if (r > 0.80 || vnoise(x * 0.35 + 50, z * 0.35) < 0.27) continue; const px = x + (rand() - 0.5) * 0.4, pz = z + (rand() - 0.5) * 0.4; if (!ok(px, pz)) continue;
    (rand() < 0.045 ? tree : bush).push([px, drawnY(px, pz), pz]); }
  return { bush, tree };
};
/* ---- smoke over the village: puffs from our own simulation (the sheet of pyro.js, lit by the real sun), carried along one path per fire by the graphics chip alone ---- */
const SHOWSMOKE = SHOW ? (() => {
  const uThin = { value: 1 }, fires = [[VIL.x - 6.5, VIL.z - 4.5, 0.72, 40], [VIL.x + 8, VIL.z + 0.5, 0.46, 26], [VIL.x + 30, VIL.z - 66, 1.3, 56], [VIL.x - 70, VIL.z - 92, 1.1, 50]], PER = 15, n = fires.length * PER, aP = new Float32Array(n * 4), aT = new Float32Array(n * 4);
  // far puffs first, so the nearer and lower ones lie on top
  fires.map((f, i) => [f, i]).sort((a, b) => a[0][1] - b[0][1]).forEach(([[x, z, w, h], i], q) => { for (let k = 0; k < PER; k++) { const o = (q * PER + k) * 4; aP.set([x, height(x, z) + 0.5, z, w], o); aT.set([k / PER, hash2(k * 7 + 3, i * 11 + 5), h, i], o); } });
  const g = new THREE.InstancedBufferGeometry(), pq = new THREE.PlaneGeometry(1, 1); g.index = pq.index; g.attributes.position = pq.attributes.position; g.attributes.uv = pq.attributes.uv; g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...pyMat.uniforms, uThin }, fragmentShader: pyMat.fragmentShader,
    vertexShader: `${GLSL_FOG}
      attribute vec4 aP, aT; uniform float uThin; varying vec4 vU, vCol; varying vec3 vL, vF0, vF1, vSun, vGl; varying vec4 vM; varying float vG;
      vec2 cell(float n, vec2 q){ return (vec2(1224.0, 0.0) + (vec2(mod(n, 6.0), floor(n / 6.0)) + clamp(q, 0.008, 0.992)) * 136.0) / 2048.0; }
      void main(){ float t = fract(aT.x + uTime * 0.021), s1 = aT.y, H = aT.z; vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Uc = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        float size = aP.w * (2.2 + 13.5 * pow(t, 0.8)) * (0.85 + 0.35 * s1), an = s1 * 6.28 + t * (s1 - 0.5) * 2.4, c = cos(an), s = sin(an);
        vec3 ctr = aP.xyz + vec3(H * (0.62 * t * t + 0.05 * t), H * (0.92 * t - 0.30 * t * t), H * 0.30 * t * t) + (vec3(s1, fract(s1 * 7.0), fract(s1 * 13.0)) - 0.5) * size * 0.34, X = R * c + Uc * s, Y = Uc * c - R * s, w = ctr + (X * position.x + Y * position.y) * size, toC = cameraPosition - ctr;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); vec2 q = vec2(uv.x, 1.0 - uv.y); float fn = 4.0 + 24.0 * pow(t, 0.7), n0 = floor(fn); vU = vec4(cell(n0, q), cell(n0 + 1.0, q));
        float a = smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.42, 1.0, t)); vM = vec4(fract(fn), 3.4 * (1.0 - smoothstep(0.0, 0.10, t)), 0.10 + 0.45 * t, a * mix(0.96, 0.30 + 0.66 * (1.0 - smoothstep(0.02, 0.25, t)), uThin)); vec3 N = normalize(cross(X, Y)); if (dot(N, toC) < 0.0) N = -N;
        vL = vec3(dot(uSunDir, X), dot(uSunDir, Y), dot(uSunDir, N)); vCol = vec4(mix(vec3(0.028, 0.025, 0.024), vec3(0.105, 0.098, 0.098), smoothstep(0.0, 0.55, t)), 0.3); vSun = uSunCol * cloudShade(ctr); vGl = vec3(2.2, 0.9, 0.25) * (1.0 - smoothstep(0.0, 0.16, t)); vF0 = applyFog(vec3(0.0), ctr); vF1 = applyFog(vec3(1.0), ctr) - vF0; vG = 9.0; }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; let lit = 0; m.onBeforeRender = () => { if (PY.ready && PY.on && ++lit > 20 && !PY.fires.some((e) => e.show)) for (const [x, z, w] of fires.slice(0, 2)) for (let k = 0; k < 2; k++) { const fx = x + k * 1.1 - 0.5, fz = z + k * 0.8; pyBurn({ x: fx, y: height(fx, fz) + 1.0, z: fz }, 2.1 * w + 0.5); PY.fires[PY.fires.length - 1].show = 1; }
  uThin.value = 1 - smooth(26, 62, cam.dist);      // thin when you come down to fight among the houses
  g.instanceCount = PY.ready ? n : 0; }; scene.add(m); return m;
})() : null;
