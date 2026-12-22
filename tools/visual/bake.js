/* One picture of the whole battlefield from straight above, painted once per mission by the ground's own shader (GBAKE), so the map view is
   crisp without jagged field edges and costs the phone one texture read instead of the full field recipe. rgb = square root of colour, a = plant height.
   A second, smaller picture holds the shade under trees and houses (r), fallen leaves (g) and long tree shadows for the current sun (b). */
const bakeGround = (() => {
  const rtB = new THREE.WebGLRenderTarget(3072, 3392, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const rtS = new THREE.WebGLRenderTarget(1600, 1760, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  U.uGBake.value = rtB.texture; U.uGAO.value = rtS.texture;
  const oc = new THREE.OrthographicCamera(-200, 200, 220, -220, 1, 1000); oc.up.set(0, 0, 1); oc.position.set(0, 500, 0); oc.lookAt(0, 0, 0); oc.up.set(0, 0, -1);
  oc.matrixAutoUpdate = false; oc.matrix.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)); oc.matrix.setPosition(0, -500, 0); oc.matrixWorld.copy(oc.matrix); oc.matrixWorldInverse.copy(oc.matrix).invert();      // seen from below with x to the right and z up, so the picture lines up with (x + 200) / 400, (z + 220) / 440
  const gm = patch(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), { ground: true, bake: true }); let first = true;
  const quadG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), n = lodRefs.spruce.length + lodRefs.broad.length + lots.length, blobs = new THREE.InstancedMesh(quadG, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    vertexShader: 'attribute vec3 aK; varying vec3 vK; varying vec2 vQ; void main(){ vK = aK; vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vK; varying vec2 vQ; void main(){ float d = length(vQ), f = 1.0 - smoothstep(0.15, 1.0, d); gl_FragColor = vec4(1.0 - vK * f, 1.0); }' }), n * 2);
  const K = new Float32Array(n * 6); quadG.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 3)); blobs.frustumCulled = false; blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3();
  // the fourth channel: distance to the nearest house wall, 0 to 1.2 units. The ground draws yards, gardens and pavements from it (ground.glsl)
  const own = lots.filter((l) => !l.gone && l.kind !== 'post' && l.kind !== 'tower' && l.kind !== 'hangar'), aH = new Float32Array(own.length * 2), wG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); wG.setAttribute('aH', new THREE.InstancedBufferAttribute(aH, 2));
  const wide = new THREE.InstancedMesh(wG, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquationAlpha: THREE.MinEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec2 aH; varying vec2 vH, vQ; void main(){ vH = aH; vQ = position.xz * (aH + 1.2); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vH, vQ; void main(){ vec2 q = abs(vQ) - vH; gl_FragColor = vec4(1.0, 1.0, 1.0, clamp(length(max(q, 0.0)) / 1.2, 0.0, 1.0)); }' }), Math.max(1, own.length)); wide.frustumCulled = false; wide.count = own.length;
  own.forEach((l, i) => { const a = l.L ? l.L / 2 / MPU : 0.95, b = l.L ? l.B / 2 / MPU : 0.85, c = Math.cos(l.yaw), s = Math.sin(l.yaw); aH[i * 2] = a; aH[i * 2 + 1] = b; M.makeBasis(new THREE.Vector3(c * (a + 1.2), 0, -s * (a + 1.2)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s * (b + 1.2), 0, c * (b + 1.2))); M.setPosition(l.x, 0, l.z); wide.setMatrixAt(i, M); });
  return () => {
    const keep = renderer.getRenderTarget(), kc = renderer.getClearColor(new THREE.Color()), ka = renderer.getClearAlpha(), km = terrain.material, sc1 = new THREE.Scene(), par = terrain.parent;
    if (first) { sc1.add(terrain); terrain.material = gm; renderer.setRenderTarget(rtB); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sc1, oc); terrain.material = km; par.add(terrain); first = false; }
    const el = Math.max(0.12, THREE.MathUtils.degToRad(cur.sunEl)), az = THREE.MathUtils.degToRad(cur.sunAz), sx = -Math.cos(az), sz = -Math.sin(az); let i = 0;
    const put = (x, z, lenA, lenB, ux, uz, a, b, c) => { M.makeBasis(new THREE.Vector3(ux * lenA, 0, uz * lenA), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-uz * lenB, 0, ux * lenB)); M.setPosition(x, 0, z); blobs.setMatrixAt(i, M); K[i * 3] = a; K[i * 3 + 1] = b; K[i * 3 + 2] = c; i++; };
    for (const kind of ['spruce', 'broad']) for (const r of lodRefs[kind]) { if (r.saved) T.copy(r.saved); else r.im.getMatrixAt(r.i, T); T.decompose(P, Q, S3); const br = kind === 'broad', h = S3.y * (br ? 1.0 : 1.2), w = S3.x * (br ? 0.46 : 0.26), L = Math.min(9, h / Math.tan(el)) * 0.5;
      put(r.x, r.z, w * 1.5, w * 1.5, 1, 0, br ? 0.42 : 0.50, br ? 0.55 : 0, 0); put(r.x + sx * L * 1.05, r.z + sz * L * 1.05, L * 1.15, w * 1.05, sx, sz, 0, 0, 0.62); }
    for (const l of lots) { if (l.gone) continue; const w = l.kind === 'church' ? 1.5 : 1.35; put(l.x, l.z, w, w, 1, 0, 0.35, 0, 0); }
    blobs.count = i; blobs.instanceMatrix.needsUpdate = quadG.attributes.aK.needsUpdate = true; const sc2 = new THREE.Scene(); sc2.add(blobs, wide);
    renderer.setRenderTarget(rtS); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(sc2, oc); renderer.setRenderTarget(keep); renderer.setClearColor(kc, ka);
  };
})();
