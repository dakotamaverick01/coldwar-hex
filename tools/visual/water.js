/* River, streams and ponds (22 Dec). The water mirrors what really stands on the banks without drawing the scene twice: bakeCanopy() paints every
   tree and house once from above (rgb = square root of colour, a = height above the ground / 6), and the water shader follows each mirrored
   ray across that picture until it hits something. Rays that hit nothing see the sky. */
const WATER_FRAG = /* glsl */`
  uniform vec3 uZenith, uHorizon, uWAmb; uniform sampler2D uLand, uCanopy, uGBake; uniform float uRainy;
  varying vec2 vUv; varying vec3 vWPos;
  vec2 uvM(vec2 p){ return (p + vec2(200.0, 220.0)) / vec2(400.0, 440.0); }
  vec3 mirrored(vec3 o, vec3 r, vec3 sky){
    float t = 0.25, pt = 0.0, j = 0.92 + 0.16 * lt_hash(floor(gl_FragCoord.xy));
    for (int i = 0; i < 18; i++) {
      vec3 p = o + r * t; vec2 u = uvM(p.xz); float g = textureLod(uLand, u, 0.0).r; vec4 c = textureLod(uCanopy, u, t * 0.025);
      if (p.y < g + c.a * 6.0) {
        for (int k = 0; k < 4; k++) { float m = (pt + t) * 0.5; vec3 q = o + r * m; vec2 w = uvM(q.xz); if (q.y < textureLod(uLand, w, 0.0).r + textureLod(uCanopy, w, 0.0).a * 6.0) t = m; else pt = m; }
        p = o + r * t; u = uvM(p.xz); g = textureLod(uLand, u, 0.0).r; c = textureLod(uCanopy, u, 0.0); vec3 b = textureLod(uGBake, u, 1.0).rgb;
        float up = clamp((p.y - g) / max(c.a * 6.0, 0.2), 0.0, 1.0), tree = smoothstep(0.05, 0.12, c.a);
        vec3 col = mix(b * b, c.rgb * c.rgb * (0.45 + 0.75 * up), tree), sideN = normalize(vec3(-r.x, 0.6, -r.z));
        col *= uSunCol * (0.16 + 0.55 * max(dot(sideN, uSunDir), 0.0)) + uWAmb * 0.8;
        return mix(sky, mix(col, sky, smoothstep(26.0, 60.0, t)), mix(0.50 + 0.12 * smoothstep(0.0, 6.0, t), 0.88, tree)); }
      pt = t; t += (0.22 + t * 0.21) * (i == 0 ? j : 1.0);
    }
    return sky; }
  void main(){
    bool pond = vUv.y > 5.0, brook = !pond && vUv.y > 1.5; vec2 q = pond ? vWPos.xz * vec2(1.0, 0.87) : vec2(vUv.x, (vUv.y - (brook ? 2.5 : 0.5)) * 2.0);      // a pond has no bank to measure from: how shallow it is tells how near the shore
    float edge = pond ? 1.0 - clamp((vWPos.y - textureLod(uLand, uvM(vWPos.xz), 0.0).r + 0.01) / 0.27, 0.0, 1.0) : abs(q.y), dist = distance(cameraPosition, vWPos), fw = length(fwidth(vWPos.xz));
    // surface: broad slow swells, then small wind ripples in patches with glassy water between them; the middle runs faster than the edges
    float t = uTime * (pond ? 0.12 : 1.0 - 0.6 * edge * edge); vec2 w = vec2(q.x - t * 0.30, q.y * 1.15), g = vec2(0.0), e = vec2(0.09, 0.0);
    float gust = smoothstep(0.30, 0.75, lt_noise(vec2(q.x * 0.16 - uTime * 0.05, q.y * 0.6 + 3.0)) * 0.65 + lt_noise(vWPos.xz * 0.9 + uTime * 0.12) * 0.35);
    { vec2 p = w * vec2(1.1, 1.6); float a = lt_noise(p); g += vec2(a - lt_noise(p + e), a - lt_noise(p + e.yx)) * 0.55 * (1.0 - smoothstep(0.25, 0.9, fw)); }
    { vec2 p = mat2(0.8, 0.6, -0.6, 0.8) * w * vec2(3.1, 4.2) + vec2(-uTime * 0.25, uTime * 0.18); float a = lt_noise(p); g += vec2(a - lt_noise(p + e), a - lt_noise(p + e.yx)) * (0.12 + 0.55 * gust) * (1.0 - smoothstep(0.10, 0.36, fw)); }
    { vec2 p = mat2(0.6, -0.8, 0.8, 0.6) * w * vec2(8.0, 11.0) + vec2(uTime * 0.7, -uTime * 0.5); float a = lt_noise(p); g += vec2(a - lt_noise(p + e * 1.6), a - lt_noise(p + e.yx * 1.6)) * (0.04 + 0.34 * gust + 0.5 * uRainy) * (1.0 - smoothstep(0.03, 0.14, fw)); }
    vec3 v = normalize(vWPos - cameraPosition); g *= 0.30 + 0.5 * abs(v.y); vec3 nrm = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(v, nrm); r.y = max(abs(r.y), 0.02); r = normalize(r);
    float fres = 0.025 + 0.975 * pow(1.0 - clamp(dot(-v, nrm), 0.0, 1.0), 5.0); fres = mix(fres, 0.05 + 0.5 * fres, smoothstep(0.15, 0.8, fw) * 0.6);
    vec3 sky = mix(fogColAt(r), mix(uHorizon, uZenith * 1.15, pow(r.y, 0.55)), smoothstep(0.0, 0.3, r.y));
    vec3 mir = dist < 190.0 ? mix(mirrored(vWPos + vec3(0.0, 0.02, 0.0), r, sky), sky, smoothstep(140.0, 190.0, dist)) : sky;
    if (pond) { mir *= mix(0.34, 1.0, smoothstep(0.04, 0.55, r.y)); fres = min(fres, 0.72); }
    if (brook) { mir *= mix(0.22, 0.8, smoothstep(0.1, 0.7, r.y)); fres = min(fres, 0.5); }      // a brook runs deep between grass: no bright sky and no sun glint in it      // a small pond lies in the shelter of its banks and trees: low down it mirrors those, not the bright horizon
    // body: clear brown-green water, the bed showing through near the bank
    float n = lt_noise(vec2(q.x * 1.3, q.y * 2.0)), shore = smoothstep(0.30, 0.84, edge + (n - 0.5) * 0.34); vec3 light = uSunCol * (0.30 + 0.45 * max(uSunDir.y, 0.0)) + uWAmb;
    vec3 body = mix(vec3(0.016, 0.026, 0.018), vec3(0.074, 0.060, 0.034) * (0.75 + 0.5 * lt_noise(vWPos.xz * 4.0)), shore) * light;
    vec3 c = body * (1.0 - fres) + mir * fres * (1.0 - 0.35 * smoothstep(0.7, 0.95, edge));
    float sp = max(dot(r, uSunDir), 0.0); float ro = smoothstep(0.02, 0.14, fw); c += uSunCol * (pow(sp, mix(420.0, 70.0, ro)) * mix(3.0, 0.07, ro) + pow(sp, 40.0) * mix(0.06, 0.012, ro)) * (0.3 + gust) * (brook ? 0.03 : 1.0);      // from far away the ripples are finer than a pixel: a broad soft sheen, not one white mirror
    float bank = edge + (lt_noise(vec2(q.x * 2.1, q.y * 2.0 + 3.0)) - 0.5) * 0.20 + (lt_noise(vWPos.xz * 3.3) - 0.5) * 0.10;
    float wet = smoothstep(0.80, 0.86, bank); c = mix(c, vec3(0.040, 0.030, 0.019) * light, wet);      // dark wet rim of the bank
    gl_FragColor = vec4(applyFog(c * cloudShade(vWPos), vWPos), 1.0 - smoothstep(0.86, 0.97, bank));
  }`;
const bakeCanopy = (() => {
  const rt = new THREE.WebGLRenderTarget(1200, 1320, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); U.uCanopy.value = rt.texture;
  return (cam2) => {
    const sc = new THREE.Scene(), all = [...lodRefs.spruce.map((r) => [r, 0]), ...lodRefs.broad.map((r) => [r, 1])], geo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cone = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const mat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec2 aH; varying vec3 vC; varying float vA; void main(){ vC = instanceColor; vA = aH.x + position.y * aH.y; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(sqrt(clamp(vC, 0.0, 1.0)), clamp(vA / 6.0, 0.0, 1.0)); }' });
    const make = (g, list) => { const g2 = g.clone(), im = new THREE.InstancedMesh(g2, mat(), Math.max(1, list.length)), H = new Float32Array(list.length * 2), M = new THREE.Matrix4(); im.count = list.length; im.frustumCulled = false;
      list.forEach((q, i) => { M.makeRotationY(q.yaw || 0).scale(new THREE.Vector3(q.sx, q.h, q.sz)); M.setPosition(q.x, q.y, q.z); im.setMatrixAt(i, M); im.setColorAt(i, q.c); H[i * 2] = q.y0; H[i * 2 + 1] = q.h; }); g2.setAttribute('aH', new THREE.InstancedBufferAttribute(H, 2)); sc.add(im); };
    const T = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), C = new THREE.Color(), S = [[], []];
    for (const [r, b] of all) { if (r.saved) T.copy(r.saved); else r.im.getMatrixAt(r.i, T); T.decompose(P, Q, S3); if (r.im.instanceColor) r.im.getColorAt(r.i, C); else C.setRGB(1, 1, 1);
      const h = S3.y * (b ? 1.35 : 1.75), w = S3.x * (b ? 0.46 : 0.28), c = b ? C.clone().multiplyScalar(0.17) : new THREE.Color(C.r * 0.055, C.g * 0.085, C.b * 0.036); S[b].push({ x: P.x, y: 0, z: P.z, sx: w, sz: w, h: b ? h * 0.7 : h, y0: b ? h * 0.3 : 0, c }); }
    make(cone, S[0]); make(geo, S[1]);
    const roof = new THREE.Color(0.20, 0.075, 0.045); make(box, lots.filter((l) => !l.gone).map((l) => ({ x: l.x, y: 0, z: l.z, yaw: l.yaw, sx: l.L / MPU, sz: l.B / MPU, h: l.kind === 'church' ? 2.4 : 0.9, y0: 0, c: roof })));
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam2);
    for (const o of sc.children) { o.geometry.dispose(); o.material.dispose(); }
  };
})();
