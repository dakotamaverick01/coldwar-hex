
/* ============================================================
   7b. DETAILED TREES NEAR THE CAMERA
       Shapes and pictures come from tools/art/make_trees.py (data/trees.*, assets/tex/foliage.webp, bark.webp). Close trees swap from the simple shapes to these,
       far trees stay simple so the phone keeps its frame rate. Works on any map that uses chunked().
   ============================================================ */
const TREEJ = await (await fetch('./data/trees.json')).json();
const TREEB = await (await fetch('./data/trees.bin')).arrayBuffer();
const tf32 = ([o, n]) => new Float32Array(TREEB, o, n), tu16 = ([o, n]) => new Uint16Array(TREEB, o, n);

const loadTex = async (url, wrap) => {      // pictures made by tools/art/make_trees.py from photo-scanned CC0 foliage
  const img = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', imageOrientation: 'flipY' }), t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const [leafTex, barkTex] = await Promise.all([loadTex('./assets/tex/foliage.webp'), loadTex('./assets/tex/bark.webp', true)]);
function leafMaterial() {
  const m = patch(new THREE.MeshLambertMaterial({ map: leafTex, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, alphaToCoverage: true }), { wind: true, flutter: true, leaf: true });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rr) => {     // keep the soft crown lighting on both sides of each leaf card
    prev(sh, rr);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);')
      .replace('#include <alphatest_fragment>', `{ vec2 tp = vMapUv * vec2(2048.0, 1024.0); float ml = 0.5 * log2(max(max(dot(dFdx(tp), dFdx(tp)), dot(dFdy(tp), dFdy(tp))), 1.0)); diffuseColor.a *= 1.0 + 0.28 * ml;      // small pictures of twigs lose their needles; give the cover back
        if (diffuseColor.a < 0.35) discard; diffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 0.02) + 0.5, 0.0, 1.0); }`);
  };
  return m;
}
const detailSets = { spruce: [], broad: [] };
const DETAIL_CAP = { spruce: 40, broad: 24 };   // per shape variant
{
  const barkMatS = patch(new THREE.MeshLambertMaterial({ map: barkTex, vertexColors: true, color: 0x7d6a58 }), { wind: true });
  const barkMatB = patch(new THREE.MeshLambertMaterial({ map: barkTex, vertexColors: true, color: 0x877f72 }), { wind: true });
  const leafMat = leafMaterial();
  const leafDepth = addFade(patchDepth(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.42 })));
  const barkDepth = addFade(patchDepth(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })));
  addFade(barkMatS); addFade(barkMatB); addFade(leafMat);
  for (const v of TREEJ.variants) {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(tf32(v.bark.pos), 3));
    bg.setAttribute('normal', new THREE.BufferAttribute(tf32(v.bark.nor), 3));
    bg.setAttribute('uv', new THREE.BufferAttribute(tf32(v.bark.uv), 2));
    const sh = tf32(v.bark.shade), col = new Float32Array(sh.length * 3);
    for (let i = 0; i < sh.length; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh[i];
    bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    bg.setIndex(new THREE.BufferAttribute(tu16(v.bark.idx), 1));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(tf32(v.leaves.pos), 3));
    lg.setAttribute('normal', new THREE.BufferAttribute(tf32(v.leaves.nor), 3));
    lg.setAttribute('uv', new THREE.BufferAttribute(tf32(v.leaves.uv), 2));
    { const q = tf32(v.leaves.shade), a = new Float32Array(q.length * 3); for (let i = 0; i < q.length; i++) a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = q[i]; lg.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    lg.setIndex(new THREE.BufferAttribute(tu16(v.leaves.idx), 1));
    const cap = DETAIL_CAP[v.kind];
    const bark = new THREE.InstancedMesh(bg, v.kind === 'spruce' ? barkMatS : barkMatB, cap);
    const leaves = new THREE.InstancedMesh(lg, leafMat, cap);
    bg.setAttribute('aFade', new THREE.InstancedBufferAttribute(new Float32Array(cap).fill(1), 1));
    lg.setAttribute('aFade', new THREE.InstancedBufferAttribute(new Float32Array(cap).fill(1), 1));
    leaves.customDepthMaterial = leafDepth; bark.customDepthMaterial = barkDepth;
    for (const m of [bark, leaves]) { m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; scene.add(m); }   // the simple tree keeps casting the shadow (much cheaper)
    leaves.setColorAt(0, new THREE.Color(1, 1, 1)); leaves.instanceColor.needsUpdate = true;
    detailSets[v.kind].push({ bark, leaves, cap });
  }
}
// spatial buckets of every simple tree, so the nearest ones can be found quickly
const LOD_CELL = 8, lodBuckets = new Map();
for (const kind of ['spruce', 'broad']) for (const ref of lodRefs[kind]) {
  ref.kind = kind; ref.v = Math.floor(hash2(Math.round(ref.x * 10), Math.round(ref.z * 10)) * detailSets[kind].length);
  const key = Math.floor(ref.x / LOD_CELL) + ',' + Math.floor(ref.z / LOD_CELL);
  (lodBuckets.get(key) || lodBuckets.set(key, []).get(key)).push(ref);
}
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
const lodFrustum = new THREE.Frustum(), lodPM = new THREE.Matrix4(), lodSphere = new THREE.Sphere(new THREE.Vector3(), 2.2);
let lodScale = 1;   // drops automatically if the phone struggles (see the frame loop)
let lodWant = new Set(), lodActive = new Set(), lodLast = { t: -1, x: 1e9, z: 1e9, d: 0 }, lodTris = 0, lodPrevT = 0;
const FADE_S = 0.7;     // seconds for a tree to cross-fade between its simple and detailed shape
function selectTrees(now) {
  const camX = camera.position.x, camZ = camera.position.z;
  const on = cam.dist < 44;
  const cx = mix(cam.tx, camX, 0.25), cz = mix(cam.tz, camZ, 0.25);
  if (now - lodLast.t < 250 || (Math.hypot(cx - lodLast.x, cz - lodLast.z) < 1.5 && Math.abs(cam.dist - lodLast.d) < 2 && lodLast.q && Math.abs(lodLast.q.dot(camera.quaternion)) > 0.9994 && lodLast.p.distanceToSquared(camera.position) < 1 && now - lodLast.t < 1500)) return;      // a swing of 4 degrees or a step of the lens itself counts too
  lodLast = { t: now, x: cx, z: cz, d: cam.dist, q: camera.quaternion.clone(), p: camera.position.clone() };
  const R = on ? Math.min(40, 14 + cam.dist * 0.7) : 0;
  const pick = { spruce: [], broad: [] };
  if (on) {
    camera.updateMatrixWorld(); lodPM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); lodFrustum.setFromProjectionMatrix(lodPM);
    const c0 = Math.floor((cx - R) / LOD_CELL), c1 = Math.floor((cx + R) / LOD_CELL), r0 = Math.floor((cz - R) / LOD_CELL), r1 = Math.floor((cz + R) / LOD_CELL);
    for (let a = c0; a <= c1; a++) for (let b = r0; b <= r1; b++) {
      const list = lodBuckets.get(a + ',' + b); if (!list) continue;
      for (const ref of list) { const d = Math.hypot(ref.x - cx, ref.z - cz); if (d >= R) continue; lodSphere.center.set(ref.x, height(ref.x, ref.z) + 0.8, ref.z); if (lodFrustum.intersectsSphere(lodSphere)) pick[ref.kind].push([Math.hypot(ref.x - camX, ref.z - camZ), ref]); /* nearest to the lens first */ }
    }
  }
  lodWant = new Set();
  for (const kind of ['spruce', 'broad']) {
    pick[kind].sort((p, q) => p[0] - q[0]);
    const used = detailSets[kind].map(() => 0);
    for (const [, ref] of pick[kind]) { const cap = Math.round(detailSets[kind][ref.v].cap * lodScale * 0.85); if (used[ref.v] >= cap) continue; used[ref.v]++; lodWant.add(ref); }
  }
  for (const ref of lodWant) lodActive.add(ref);
}
/* A tree that stands right in front of the lens, or between the battle camera and what it films, steps aside as a whole. */
const ghosts = new Map(), SEG = { x0: 0, z0: 0, x1: 0, z1: 0, on: false };
function selectGhosts(dt) {
  const cx = camera.position.x, cz = camera.position.z, cy = camera.position.y, want = new Set();
  const test = (x, z, r) => { for (let a = Math.floor((x - r) / LOD_CELL); a <= Math.floor((x + r) / LOD_CELL); a++) for (let b = Math.floor((z - r) / LOD_CELL); b <= Math.floor((z + r) / LOD_CELL); b++) for (const ref of lodBuckets.get(a + ',' + b) || []) {
    if (Math.hypot(ref.x - x, ref.z - z) < r && height(ref.x, ref.z) + 3.0 > mix(cy, SEG.on ? SEG.y1 : cy, SEG.on ? Math.min(1, Math.hypot(x - cx, z - cz) / SEG.len) : 0)) want.add(ref); } };
  SEG.on = false; if (cy - height(cx, cz) < 5) test(cx, cz, 3.4);
  const f = FXS.cine && FXS.focus; if (f) { SEG.on = true; SEG.y1 = standY(f.x, f.z) + 0.6; SEG.len = Math.max(1, Math.hypot(f.x - cx, f.z - cz)); for (let d = 1.5; d < SEG.len - 0.8; d += 1) test(mix(cx, f.x, d / SEG.len), mix(cz, f.z, d / SEG.len), 1.1 + 1.3 * d / SEG.len); 
    if (f.mem && f.mem.length > 1 && !f.air) for (const m of f.mem) { const mx = f.x + m.ox, mz = f.z + m.oz; SEG.y1 = standY(mx, mz) + 0.5; SEG.len = Math.max(1, Math.hypot(mx - cx, mz - cz)); for (let d = 1.5; d < SEG.len - 0.6; d += 0.8) test(mix(cx, mx, d / SEG.len), mix(cz, mz, d / SEG.len), 0.9); } }      // and in front of each of its vehicles
  const touched = new Set();
  for (const ref of want) if (!ghosts.has(ref)) ghosts.set(ref, 0);
  for (const [ref, g] of ghosts) { const t = want.has(ref) ? 1 : 0, n = Math.max(0, Math.min(1, g + (t ? 1 : -1) * dt / 0.35)); ref.g = n; if (n === g && n === 1) continue; if (!t && n <= 0) ghosts.delete(ref); else ghosts.set(ref, n);
    const a = ref.im.geometry.attributes.aFade; a.array[ref.i] = (1 - ref.f) * (1 - n); touched.add(a); }
  for (const a of touched) a.needsUpdate = true;
}
function updateTreeLOD(now) {
  selectTrees(now); selectGhosts(Math.min(0.1, (now - lodPrevT) / 1000));
  const dt = Math.min(0.1, (now - lodPrevT) / 1000); lodPrevT = now;
  const counts = { spruce: detailSets.spruce.map(() => 0), broad: detailSets.broad.map(() => 0) };
  const col = new THREE.Color(), touched = new Set(), gone = [];
  for (const ref of lodActive) {
    const target = lodWant.has(ref) ? 1 : 0;
    ref.f = Math.max(0, Math.min(1, ref.f + (target ? 1 : -1) * dt / FADE_S));
    if (!ref.saved) { ref.saved = new THREE.Matrix4(); ref.im.getMatrixAt(ref.i, ref.saved); }
    const lowFade = ref.im.geometry.attributes.aFade;
    const vis1 = 1 - (ref.g || 0), low = (1 - ref.f) * vis1; if (Math.abs(lowFade.array[ref.i] - low) > 1e-4) { lowFade.array[ref.i] = low; touched.add(lowFade); }
    if (ref.f <= 0 && !target) { gone.push(ref); continue; }
    const set = detailSets[ref.kind][ref.v], k = counts[ref.kind][ref.v];
    if (k >= set.cap) continue;
    set.bark.setMatrixAt(k, ref.saved); set.leaves.setMatrixAt(k, ref.saved);
    ref.im.getColorAt(ref.i, col); set.leaves.setColorAt(k, col);
    set.bark.geometry.attributes.aFade.array[k] = ref.f * vis1; set.leaves.geometry.attributes.aFade.array[k] = ref.f * vis1;
    counts[ref.kind][ref.v] = k + 1;
  }
  for (const ref of gone) lodActive.delete(ref);
  for (const a of touched) a.needsUpdate = true;
  lodTris = 0;
  for (const kind of ['spruce', 'broad']) detailSets[kind].forEach((set, vi) => {
    const n = counts[kind][vi];
    if (n === 0 && set.bark.count === 0) return;
    set.bark.count = set.leaves.count = n;
    set.bark.instanceMatrix.needsUpdate = set.leaves.instanceMatrix.needsUpdate = true;
    set.bark.geometry.attributes.aFade.needsUpdate = set.leaves.geometry.attributes.aFade.needsUpdate = true;
    if (set.leaves.instanceColor) set.leaves.instanceColor.needsUpdate = true;
    lodTris += n * TREEJ.variants.filter((v) => v.kind === kind)[vi].tris;
  });
}
