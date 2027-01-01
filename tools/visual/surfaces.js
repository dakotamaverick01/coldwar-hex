/* ============================================================
   CONTACT SHADOWS (1 Jan 2027): a soft dark patch on the ground right under every vehicle and soldier close to the camera, so that nobody floats.
   One mesh, one draw, no picture behind it; off when the camera is far away. csPut() is called by the men (men.js) and by csTick().
   ============================================================ */
const CS = { max: 180, n: 0, m: null, off: params.has('nocs') };
if (!CS.off) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(CS.max * 3), 3).setUsage(THREE.DynamicDrawUsage));
  CS.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec3 aS; varying vec3 vS; varying vec2 vQ; void main(){ vS = aS; vQ = position.xz * aS.xy; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vS; varying vec2 vQ; void main(){ vec2 h = vS.xy * 0.5, e = (h - abs(vQ)) / min(0.5, min(h.x, h.y)); float a = smoothstep(0.0, 1.0, e.x) * smoothstep(0.0, 1.0, e.y); gl_FragColor = vec4(0.0, 0.0, 0.0, a * vS.z); }' }), CS.max);
  CS.m.frustumCulled = false; CS.m.renderOrder = 1; CS.m.count = 0; CS.m.visible = false; scene.add(CS.m);
}
const _cm = new THREE.Matrix4(), _cs = new THREE.Vector3(), _cp = new THREE.Vector3(0, 0.05, 0);
/* M: where the thing stands, w and d: how large it is on the ground, k: how dark */
function csPut(M, w, d, k, cx = 0) { if (CS.off || CS.n >= CS.max) return; _cm.compose(_cp.setX(cx), _cq, _cs.set(w, 1, d)).premultiply(M); CS.m.setMatrixAt(CS.n, _cm); CS.m.geometry.attributes.aS.setXYZ(CS.n++, w, d, k); }
const _cq = new THREE.Quaternion();
function csTick() {
  if (CS.off) return; const near = cam.dist < 60;
  if (near) for (const v of vis.values()) {
    if (v.air || v.ship || !v.near || !v.group.visible || !v.mem) continue; if (menTeam(v) && v.menOk) continue;
    for (const m of v.mem) { const l = m.hull.userData.lod; if (!l || !m.g.visible || !l.hull) continue; if (!l.cs) { const P = l.hull.attributes.position, A = l.hull.attributes.aCamo; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.count; i++) { if (P.getY(i) > 0.45 || A && A.getX(i) < -3.6) continue; x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } l.cs = x1 > x0 ? [x1 - x0, z1 - z0, (x0 + x1) / 2] : [0, 0, 0]; }
      if (l.cs[0]) csPut(m.hull.matrixWorld, l.cs[0] + 0.55, l.cs[1] + 0.6, 0.72, l.cs[2]); } }
  CS.m.count = CS.n; CS.m.visible = CS.n > 0; if (CS.n) for (const a of [CS.m.instanceMatrix, CS.m.geometry.attributes.aS]) { a.clearUpdateRanges(); a.addUpdateRange(0, CS.n * a.itemSize); a.needsUpdate = true; }
  CS.n = 0;
}
