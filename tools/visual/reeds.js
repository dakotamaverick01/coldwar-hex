/* Reeds and sedge along the banks: fixed plants in clumps, same photo tufts as the grass, only drawn when the camera is near. */
const reeds = (() => {
  const A = [], hs = (a, b) => hash2(Math.round(a * 53), Math.round(b * 53) + 7);
  for (const [n, half] of [[nRiv, RHALF * 1.18], [nStr, 0.40]]) for (let k = 0; k < n.X.length; k++) { if (n.end[k]) continue;
    const x0 = n.X[k], z0 = n.Z[k], dx = n.X[k + 1] - x0, dz = n.Z[k + 1] - z0, L = Math.hypot(dx, dz) || 1, m = Math.ceil(L * 5);
    for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const f = (i + hs(x0 + i, z0 + s)) / m, px = x0 + dx * f, pz = z0 + dz * f, clump = vnoise(px * 0.55 + s * 9, pz * 0.55), r = hs(px, pz + s * 3), big = half > 0.6; if (clump < 0.50 + 0.25 * r) continue;
      const o = half * (big ? 0.86 + 0.34 * hs(pz, px) : 1.0 + 0.8 * hs(pz, px)), x = px - dz / L * o * s, z = pz + dx / L * o * s; if (Math.abs(x) > 199 || Math.abs(z) > 219 || roadDistAt(x, z) < 0.5 || nearBridge(x, z, 0.6)) continue;
      A.push(x, Math.max(height(x, z), waterY(x, z) - 0.10) - 0.03, z, 0.30 + 0.75 * r * smooth(0.5, 0.8, clump), hs(x, z)); } }
  const src = grass.geometry, g = new THREE.InstancedBufferGeometry(); g.index = src.index; g.setAttribute('position', src.attributes.position); g.setAttribute('uv', src.attributes.uv);
  const b = new THREE.InstancedInterleavedBuffer(new Float32Array(A), 5); g.setAttribute('aP', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aR', new THREE.InterleavedBufferAttribute(b, 1, 4)); g.instanceCount = A.length / 5;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: Object.assign({}, U, { tT: grass.material.uniforms.tT, uSM: grass.material.uniforms.uSM, uSMM: grass.material.uniforms.uSMM }), fragmentShader: grass.material.fragmentShader,
    vertexShader: `${GLSL_FOG}
      uniform mat4 uSMM; varying vec4 vQ; varying vec3 vSun;
      uniform float uWind; uniform vec3 uWAmb; uniform sampler2D uGAO; attribute vec4 aP; attribute float aR; varying vec3 vCol; varying vec3 vWPos; varying vec2 vU;
      void main(){ float far = 1.0 - smoothstep(44.0, 62.0, distance(cameraPosition, aP.xyz)), h = aP.w * far; vec2 fd = normalize(aP.xz - cameraPosition.xz); float ta = (fract(aR * 97.0) - 0.5) * 1.3; fd = mat2(cos(ta), sin(ta), -sin(ta), cos(ta)) * fd; float lean = clamp((cameraPosition.y - aP.y) / distance(cameraPosition, aP.xyz), 0.0, 0.9); vec3 p = position; float side = p.x * (0.24 + 0.28 * aP.w); p.xz = vec2(-fd.y, fd.x) * side + fd * p.y * h * lean * 0.8;
        float wv = (sin(uTime * 1.5 + aP.x * 0.55 + aP.z * 0.35) + 0.4 * sin(uTime * 3.5 + aP.x * 2.1 + aR * 5.0)) * uWind * 0.16 * h; vec3 w = aP.xyz + vec3(p.x + wv * p.y, p.y * h * 1.15, p.z + wv * 0.5 * p.y); if (far < 0.02) w.y = -99.0;
        vWPos = w; vU = vec2((uv.x * 0.97 + 0.015 + (aR > 0.35 ? 2.0 : 0.0) + step(0.5, fract(aR * 7.0))) * 0.25, 1.0 - uv.y * 0.93 - 0.01);
        vec4 A = textureLod(uGAO, (w.xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0), 0.0); vec3 V = normalize(w - cameraPosition), c = mix(vec3(0.105, 0.115, 0.045), vec3(0.235, 0.180, 0.095), smoothstep(0.2, 0.6, aR)); float back = pow(max(dot(V, uSunDir), 0.0), 3.0);
        vec3 k = c * mix(0.35, 1.15, uv.y) * 1.9; vSun = k * uSunCol * (0.40 + 0.28 * uSunDir.y + 0.75 * back * uv.y) * A.r; vCol = k * uWAmb * 0.9; vQ = vec4((uSMM * vec4(w, 1.0)).xyz, A.b);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m;
})();
