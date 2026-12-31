/* Farm props from neon/props.js: hay bales on the fields, telegraph poles and wires along the main road, pasture fences,
   hunting stands at the wood edge, troughs and wayside shrines. One draw call per kind, placed the same way every time. */
const propsVis = (() => {
  let sd = 1985; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const spots = {}, put = (n, x, z, yaw, s = 1) => (spots[n] = spots[n] || []).push([x, z, yaw, s]);
  const dryAt = (x, z) => !airfield(x, z, 2) && riverDist(x, z) > 2.6 && slopeAt(x, z) < 0.16 && !nearLot(x, z, 0.4) && !nearBridge(x, z, 5);
  const clear = (x, z) => dryAt(x, z) && !(REAL && (streamDist(x, z) < 1.3 || railDist(x, z) < 1.6 || borderDist(x, z) < 3)) && forestAmount(x, z) < 0.08 && roadDistAt(x, z) > 0.97 && Math.hypot(x - VIL.x, z - VIL.z) > VIL.r + 1.5;
  // bales: a dozen or two mown fields, each with a loose row of them
  for (let i = 0, f = 0; i < 900 && f < 26; i++) { const x = (R() - 0.5) * 300, z = (R() - 0.5) * 340; if (!clear(x, z) || forestAmount(x, z) > 0.01) continue; f++;
    const a = R() * Math.PI, n = 3 + Math.floor(R() * 5); for (let k = 0; k < n; k++) { const d = (k - n / 2) * 2.3 + R(), o = (k % 2 - 0.5) * 2.4 + R() * 0.8, px = x + Math.cos(a) * d - Math.sin(a) * o, pz = z + Math.sin(a) * d + Math.cos(a) * o; if (clear(px, pz)) put('bale_round', px, pz, a + (R() - 0.5) * 0.7, 0.95 + R() * 0.2); }
    if (R() < 0.45) { const px = x + 3.5 * Math.cos(a + 1.6), pz = z + 3.5 * Math.sin(a + 1.6); if (clear(px, pz)) put('bale_stack', px, pz, a); } }
  // telegraph poles with wires down one side of the main road
  const wire = []; let last = null, acc = 99;
  for (let k = 1; k < roadA.length; k++) { const [x0, z0] = roadA[k - 1], [x, z] = roadA[k], dl = Math.hypot(x - x0, z - z0) || 1; acc += dl; if (acc < 8.5) continue;
    const ux = (x - x0) / dl, uz = (z - z0) / dl, px = x - uz * 0.95, pz = z + ux * 0.95;
    if (nearLot(px, pz, 0.35) || riverDist(px, pz) < 1.9 || nearBridge(px, pz, 3)) { if (acc > 17) last = null; continue; }
    acc = 0; const yaw = -Math.atan2(uz, ux); put('pole', px, pz, yaw); const top = [px, height(px, pz) + 2.06, pz, -uz, ux];
    if (last && Math.hypot(px - last[0], pz - last[2]) < 16) for (const s of [-0.3, 0.3]) for (let q = 0; q < 6; q++) for (const t of [q / 6, (q + 1) / 6]) { const L = (i) => last[i] + (top[i] - last[i]) * t; wire.push(L(0) + L(3) * s, L(1) - 0.9 * t * (1 - t), L(2) + L(4) * s); }
    last = top; }
  // fenced pasture corners near the village and farms
  for (let i = 0, f = 0; i < 300 && f < 5; i++) { const a0 = R() * 6.283, r0 = VIL.r + 4 + R() * 26, x = VIL.x + Math.cos(a0) * r0, z = VIL.z + Math.sin(a0) * r0; if (!clear(x, z)) continue; f++; const a = R() * Math.PI, nx = 3 + Math.floor(R() * 3), nz = 2 + Math.floor(R() * 2);
    const seg = (lx, lz, y) => { const px = x + Math.cos(a) * lx - Math.sin(a) * lz, pz = z + Math.sin(a) * lx + Math.cos(a) * lz; if (clear(px, pz)) put('fence', px, pz, -(a + y)); };
    for (let k = 0; k < nx; k++) { seg(k * 2 + 1, 0, 0); if (k !== 1) seg(k * 2 + 1, nz * 2, 0); } for (let k = 0; k < nz; k++) { seg(0, k * 2 + 1, Math.PI / 2); seg(nx * 2, k * 2 + 1, Math.PI / 2); }
    { const px = x + Math.cos(a) * 1.2 - Math.sin(a) * 1.2, pz = z + Math.sin(a) * 1.2 + Math.cos(a) * 1.2; if (clear(px, pz)) put('trough', px, pz, -a); } }
  // hunting stands where wood meets field, looking out over the field
  for (let i = 0, f = 0; i < 2500 && f < 16; i++) { const x = (R() - 0.5) * 320, z = (R() - 0.5) * 360, fa = forestAmount(x, z); if (fa < 0.08 || fa > 0.3 || slopeAt(x, z) > 0.2 || riverDist(x, z) < 4 || roadDistAt(x, z) < 0.97 || nearLot(x, z, 1)) continue; f++;
    const gx = forestAmount(x + 2, z) - forestAmount(x - 2, z), gz = forestAmount(x, z + 2) - forestAmount(x, z - 2); put('raised_hide', x, z, -Math.atan2(-gz, -gx), 0.62); }
  for (let i = 0, f = 0; i < 300 && f < 5; i++) { const a = R() * 6.283, r = VIL.r + 1.5 + R() * 9, x = VIL.x + Math.cos(a) * r, z = VIL.z + Math.sin(a) * r; if (clear(x, z)) { f++; R(); } }
  for (let k = 25, f = 0; k < roadA.length && f < 4; k += 60) { const [x, z] = roadA[k], [x2, z2] = roadA[Math.min(roadA.length - 1, k + 1)], d = Math.hypot(x2 - x, z2 - z) || 1, px = x + (z2 - z) / d * 1.0, pz = z - (x2 - x) / d * 1.0; if (dryAt(px, pz)) { f++; put('shrine', px, pz, -Math.atan2(z2 - z, x2 - x) + Math.PI / 2); } }
  if (WINTER) for (const n of ['bale_round', 'bale_stack', 'trough', 'shrine', 'raised_hide']) delete spots[n];      // nothing of the harvest is left outside
  if (AFGHAN) for (const n of Object.keys(spots)) if (n !== 'pole') delete spots[n];      // no German farm things in the Hindu Kush
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xe0d2c0, vertexColors: true, roughness: 0.95 }), { prop: true }), group = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let seed = 3; for (const n in spots) { const m = new THREE.InstancedMesh(NEON_PROPS.buildPropGeo(THREE, n, seed++), mat, spots[n].length);
    spots[n].forEach(([x, z, yaw, s], i) => m.setMatrixAt(i, M.compose(P.set(x, height(x, z) - 0.03, z), Q.setFromAxisAngle(Y, yaw), n === 'fence' ? S.set(s, s * 0.8, s * 0.55) : S.setScalar(s)))); const tone = { bale_round: [0.40, 0.42, 0.42], bale_stack: [0.40, 0.42, 0.42], fence: [0.62, 0.66, 0.70], raised_hide: [0.50, 0.56, 0.52] }[n]; if (tone) { const C = new THREE.Color(); spots[n].forEach((q, i) => { const v = 0.85 + 0.3 * ((i * 0.618) % 1); m.setColorAt(i, C.setRGB(tone[0] * v, tone[1] * v, tone[2] * v)); }); } if (n === 'fence') m.name = 'fence'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const wires = new THREE.LineSegments(wg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vW; void main(){ float d = distance(vW, cameraPosition); gl_FragColor = vec4(0.02, 0.02, 0.022, 0.75 * (1.0 - smoothstep(18.0, 60.0, d))); }' })); wires.frustumCulled = false; group.add(wires);
  scene.add(group); group.userData.count = Object.fromEntries(Object.entries(spots).map(([k, v]) => [k, v.length])); return group;
})();
window.__lt.props = propsVis;
