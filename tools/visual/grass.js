/* Standing crops and grass: one patch of plants that wraps around the camera's focus point, planted by the same
   field pattern the ground shader paints, so stubble grows on stubble fields and ploughed soil stays bare. */
const LANDTEX = (() => {      // height, field, forest, road distance on a 1-unit grid
  const W = 400, H = 440, d = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = -200 + i + 0.5, z = -220 + j + 0.5, k = (j * W + i) * 4, fa = forestAmount(x, z), rd = riverDist(x, z), F = 0;
    const fz = (airfield(x, z) ? 0 : 1) * (1 - lotAmount(x, z)) * smooth(2.2, 3.2, rd) * (1 - smooth(0.11, 0.2, slopeAt(x, z))) * (1 - smooth(0.25, 0.5, fa)) * smooth(0.7, 1.1, townN(x, z));
    d[k] = hf(height(x, z)); d[k + 1] = hf(fz); d[k + 2] = hf(Math.max(fa, lotAmount(x, z), 1 - smooth(1.3, 1.8, rd))); d[k + 3] = hf(airfield(x, z, -4.2) ? 0 : roadDistAt(x, z));
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const grass = (() => {
  const N = 18000, BL = 7, pos = [], idx = [];
  for (let b = 0; b < BL; b++) { const a = b / BL * 6.283 + 0.4, r = 0.05 + 0.10 * ((b * 5) % 7) / 6, w = 0.013, cx = Math.cos(a), cz = Math.sin(a), o = pos.length / 3;
    pos.push(cx * r - cz * w, 0, cz * r + cx * w, cx * r + cz * w, 0, cz * r - cx * w, cx * (r + 0.12), 0.75 + 0.25 * ((b * 7) % 5) / 4 * 1.0, cz * (r + 0.12)); idx.push(o, o + 1, o + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = N;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = rand(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
  U.uLand.value = LANDTEX;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({ uC: { value: new THREE.Vector2() }, uW: { value: 40 }, uAmb: { value: new THREE.Vector3(0.34, 0.42, 0.52) } }, U),
    vertexShader: `${GLSL_FOG}
      uniform float uWind; uniform vec3 uAmb; uniform sampler2D uLand; uniform vec2 uC; uniform float uW; attribute vec4 aS; varying vec3 vCol; varying vec3 vWPos;
      void main(){
        vec2 xz = uC + (fract(aS.xy - uC / uW + 0.5) - 0.5) * uW;
        // ---- same field pattern as the ground shader ----
        vec2 wq = xz + (vec2(lt_noise(xz*0.04 + 1.7), lt_noise(xz*0.04 - 3.1)) - 0.5) * 3.0;
        float PS = 24.0, prow = floor(wq.y / PS), poff = lt_hash(vec2(prow, 1.7)) * PS;
        vec2 pid = vec2(floor((wq.x + poff) / PS), prow), pl = vec2(fract((wq.x + poff) / PS), fract(wq.y / PS)) * PS;
        float pEdge = min(min(pl.x, PS - pl.x), min(pl.y, PS - pl.y)), ang = (lt_hash(pid + 2.3) - 0.5) * 1.4 + 0.35;
        vec2 dir = vec2(cos(ang), sin(ang)), per = vec2(-dir.y, dir.x); float sw = 1.6 + 2.6 * lt_hash(pid + 5.1);
        float sA = dot(wq, per) / sw, sid = floor(sA), sl = 7.0 + 9.0 * lt_hash(vec2(sid, pid.x + pid.y * 13.0));
        float sL = dot(wq, dir) / sl + lt_hash(vec2(sid, pid.y)) * 3.0; vec2 fidv = vec2(sid + pid.x * 31.0, floor(sL) + pid.y * 17.0);
        float mead = step(lt_hash(pid + 9.9), 0.28), h1 = mix(lt_hash(fidv + 0.37), 0.75, mead);
        float ed = mix(min(min(min(fract(sA), 1.0 - fract(sA)) * sw, min(fract(sL), 1.0 - fract(sL)) * sl), pEdge), pEdge, mead);
        vec4 L = texture2D(uLand, (xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0));
        bool field = L.y > 0.4 && ed > 0.10; float hgt; vec3 c;
        if (!field) { hgt = 0.26; c = vec3(0.105, 0.150, 0.045); if (aS.z > 0.8) { c = vec3(0.26, 0.20, 0.09); hgt = 0.34; } }
        else if (h1 < 0.18) { hgt = 0.0; c = vec3(0.0); }
        else if (h1 < 0.36) { hgt = 0.20; c = vec3(0.44, 0.33, 0.15); }
        else if (h1 < 0.58) { hgt = 0.17; c = vec3(0.10, 0.19, 0.045); }
        else if (h1 < 0.85) { hgt = aS.z > 0.6 ? 0.24 : 0.12; c = vec3(0.14, 0.185, 0.065); }
        else { hgt = 0.42; c = vec3(0.27, 0.21, 0.10); }
        if (field && h1 < 0.58) { float al = dot(wq, dir), t = (floor(al * 4.77 + 0.5) / 4.77 - al); xz += dir * t * 0.9; }   // sow in rows
        hgt *= (0.65 + 0.7 * aS.w) * (1.0 - smoothstep(0.35, 0.6, L.z)) * smoothstep(0.32, 0.55, L.w);
        float d = distance(cameraPosition.xz, xz), e = length(xz - uC) / (uW * 0.5); hgt *= 1.0 - smoothstep(0.72, 0.98, e);
        float a = aS.w * 6.283; vec3 p = position; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
        float wv = (sin(uTime*1.9 + xz.x*0.7 + xz.y*0.4) + 0.5*sin(uTime*3.7 + xz.x*1.9)) * uWind * 0.09;
        vec3 w = vec3(xz.x + p.x + wv * p.y * hgt * 3.0, texture2D(uLand, (xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0)).r + p.y * hgt - 0.02, xz.y + p.z);
        if (hgt < 0.02) w = vec3(0.0, -99.0, 0.0);
        vWPos = w; vec3 V = normalize(w - cameraPosition); float back = pow(max(dot(V, uSunDir), 0.0), 3.0);
        vCol = c * (0.75 + 0.5 * aS.z) * mix(0.35, 1.15, position.y) * (uSunCol * (0.42 + 0.7 * back * position.y) + uAmb);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `${GLSL_FOG}
      varying vec3 vCol; varying vec3 vWPos; void main(){ gl_FragColor = vec4(applyFog(vCol * cloudShade(vWPos), vWPos), 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m;
})();
function tickGrass() {      // only drawn when the camera is low enough to see plants
  grass.visible = cam.dist < 60 && !window.__noGrass; const cx = camera.position.x, cz = camera.position.z, k = 0.45;
  grass.material.uniforms.uW.value = 26 + Math.min(34, cam.dist * 0.8);
  grass.material.uniforms.uC.value.set(mix(cam.tx, cx, k), mix(cam.tz, cz, k));
}
