/* Standing crops and grass: one patch of photo-scanned tufts that wraps around the camera's focus point. Height and colour come from the
   picture of the ground (bake.js), so stubble grows on stubble fields, ploughed soil stays bare and every plant matches the soil under it.
   The patch has ONE fixed size: every plant keeps its place on the ground when you zoom. */
const LANDTEX = (() => {      // height, field, forest, road distance on a 1-unit grid
  const W = 400, H = 440, d = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = -200 + i + 0.5, z = -220 + j + 0.5, k = (j * W + i) * 4, fa = forestAmount(x, z), rd = riverDist(x, z), F = 0;
    const fz = (airfield(x, z) ? 0 : 1) * (1 - lotAmount(x, z)) * smooth(2.2, 3.2, rd) * (1 - smooth(0.11, 0.2, slopeAt(x, z))) * (1 - smooth(0.25, 0.5, fa)) * smooth(0.7, 1.1, townN(x, z));
    d[k] = hf(rd < 4 ? drawnY(x, z) : height(x, z)); d[k + 1] = hf(fz); d[k + 2] = hf(Math.max(fa, lotAmount(x, z), 1 - smooth(1.3, 1.8, rd))); d[k + 3] = hf(airfield(x, z, -4.2) ? 0 : roadDistAt(x, z));
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
U.uLand.value = LANDTEX;
const grass = (() => {
  const N = 32000, W = 42, pos = [], uvs = [], idx = [];
  for (let k = 0; k < 1; k++) { const a = 0, cx = 0.5, cz = 0, o = pos.length / 3;
    for (const [s, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(cx * s + 0, y, cz * s - 0); uvs.push((s + 1) / 2, y); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = N;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  const s = new Float32Array(N * 4); let sd = 4242; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N * 4; i++) s[i] = rnd(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: Object.assign({ uC: { value: new THREE.Vector2() }, uShow: { value: 1 }, uAmb: { value: new THREE.Vector3() }, tT: { value: null }, uSM: { value: null }, uSMM: { value: sun.shadow.matrix } }, U),
    vertexShader: `${GLSL_FOG}
      uniform mat4 uSMM; varying vec4 vQ; varying vec3 vSun;
      uniform float uWind, uShow; uniform vec3 uAmb, uShBox; uniform sampler2D uLand, uGBake, uGAO${HEATH ? ', uBurn' : ''}; uniform vec2 uC; attribute vec4 aS; varying vec3 vCol; varying vec3 vWPos; varying vec2 vU;
      void main(){
        const float W = ${W.toFixed(1)}; vec2 xz = uC + (fract(aS.xy - uC / W + 0.5) - 0.5) * W, guv = (xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0);
        vec4 L = texture2D(uLand, guv), B = textureLod(uGBake, guv, 0.0), A = textureLod(uGAO, guv, 0.0); vec3 c = B.rgb * B.rgb;
        float clump = lt_noise(xz * 0.7 + 11.0), dry = step(0.80, aS.z * 0.6 + clump * 0.5), hgt = B.a * (0.40 + 0.55 * aS.w) * (0.60 + 0.85 * clump) * 0.62;
        ${HEATH ? 'hgt *= 1.0 - smoothstep(0.25, 0.45, texture2D(uBurn, guv).r);' : ''} hgt *= smoothstep(0.40, 0.62, L.w) * uShow * (1.0 - smoothstep(0.70, 0.97, length(xz - uC) / (W * 0.5)));
        // every plant turns its flat side to the camera and leans back when seen from above, so it never reads as a flat cross
        vec2 fd = normalize(xz - cameraPosition.xz); float ta = (fract(aS.w * 97.0) - 0.5) * 1.3; fd = mat2(cos(ta), sin(ta), -sin(ta), cos(ta)) * fd; float lean = clamp((cameraPosition.y - L.r) / distance(cameraPosition, vec3(xz.x, L.r, xz.y)), 0.0, 0.9); vec3 p = position; float side = p.x * (0.20 + 0.20 * aS.z) * min(0.75 + hgt * 1.2, hgt * 7.0); p.xz = vec2(-fd.y, fd.x) * side + fd * p.y * hgt * lean * 0.55;
        float wv = (sin(uTime * 1.7 + xz.x * 0.55 + xz.y * 0.35) + 0.4 * sin(uTime * 3.9 + xz.x * 2.1 + aS.x * 5.0)) * uWind * 0.20 * hgt;
        vec3 w = vec3(xz.x + p.x + wv * p.y, L.r + p.y * hgt * 1.25 - 0.015, xz.y + p.z + wv * 0.5 * p.y); if (hgt < 0.035) w = vec3(0.0, -99.0, 0.0);
        vWPos = w; vU = vec2((uv.x * 0.97 + 0.015 + floor(aS.x * 2.0) + dry * 2.0) * 0.25, 1.0 - uv.y * 0.93 - 0.01); vec3 V = normalize(w - cameraPosition); float back = pow(max(dot(V, uSunDir), 0.0), 3.0);
        c = mix(c, vec3(0.215, 0.170, 0.088), dry * 0.55) * (0.85 + 0.45 * aS.z); float sh = A.r; vec3 sn = normalize(vec3(L.r - texture2D(uLand, guv + vec2(0.0025, 0.0)).r, 1.0, L.r - texture2D(uLand, guv + vec2(0.0, 1.0 / 440.0)).r)); float slopeSun = clamp(dot(sn, uSunDir) / max(uSunDir.y, 0.15), 0.0, 1.3);
        vSun = uSunCol * mix(0.36, 1.0, smoothstep(0.12, 0.46, uSunDir.y)) * (0.40 + 0.28 * uSunDir.y + 0.75 * back * uv.y) * sh * slopeSun; vec3 k = c * mix(0.50, 1.02, uv.y) * mix(1.40, 0.95, dry); vSun *= k; vCol = k * uAmb * (0.5 + 0.5 * A.r);
        vQ = vec4((uSMM * vec4(w.x, mix(L.r, w.y, 0.35), w.z, 1.0)).xyz, A.b);      // the same shadow the ground gets
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `${GLSL_FOG}
      uniform sampler2D tT; uniform highp sampler2DShadow uSM; varying vec4 vQ; varying vec3 vSun; varying vec3 vCol; varying vec3 vWPos; varying vec2 vU;
      void main(){ vec4 t = texture2D(tT, vU); vec2 tp = vU * vec2(1024.0, 256.0); float ml = 0.5 * log2(max(max(dot(dFdx(tp), dFdx(tp)), dot(dFdy(tp), dFdy(tp))), 1.0)); t.a *= 1.0 + 0.35 * ml; if (t.a < 0.25) discard;
        gl_FragColor = vec4(applyFog((vCol + vSun * mix(0.05, 1.0, max(abs(vQ.x - 0.5), abs(vQ.y - 0.5)) > 0.48 ? vQ.w : texture(uSM, vec3(vQ.xy, vQ.z - 0.0003)))) * t.rgb * t.rgb * 4.0 * cloudShade(vWPos), vWPos), clamp((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0)); }` });
  (async () => { const img = await createImageBitmap(await (await fetch('./assets/tex/tufts.webp')).blob(), { premultiplyAlpha: 'none' }), t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; mat.uniforms.tT.value = t; })();
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m;
})();
function tickGrass() {      // only drawn when the camera is low enough to see plants
  const gu = grass.material.uniforms, k = 0.45; grass.visible = cam.dist < 58 && !window.__noGrass; gu.uShow.value = 1 - smooth(40, 56, cam.dist);
  gu.uC.value.set(mix(cam.tx, camera.position.x, k), mix(cam.tz, camera.position.z, k)); gu.uAmb.value.set(...cur.hemiSky).multiplyScalar(cur.hemiI * 0.30);
  gu.uSM.value = sun.shadow.map && sun.shadow.map.depthTexture;
  U.uShBox.value.set(sun.target.position.x, sun.target.position.z, sun.shadow.camera.right);
}
