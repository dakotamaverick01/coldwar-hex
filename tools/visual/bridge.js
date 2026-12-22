/* The Saale bridge (22 Dec): a real sandstone arch bridge like the ones in Upper Franconia. Round arches with wedge stones, courses of dressed blocks,
   pointed piers in the stream, coping stones, a cobbled roadway. Same call as NEON_SCENE.buildStoneBridge: centred at 0, running along z, deck at y = deckY. */
function stoneArchBridge({ length: L, width: W, deckY: Y }) {
  const n = L >= 4 ? 3 : 2, parts = [], E = 0.75, pier = 0.30, span = (L - 0.9 - pier * (n - 1)) / n, R = span / 2, top = Y - 0.13, rise = Math.min(R, top - 0.22), spr = top - rise, H = L / 2 + E, pH = 0.17, pw = 0.085;
  const add = (g, kind) => { g = g.index ? g.toNonIndexed() : g; const c = g.attributes.position.count; g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(c).fill(kind), 1)); if (!g.attributes.aQ) g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(c * 2), 2)); g.deleteAttribute('uv'); parts.push(g); };
  const cs = Array.from({ length: n }, (_, i) => -L / 2 + 0.45 + R + i * (span + pier)), arc = (i, a, r) => [cs[i] + Math.cos(a) * R * r, spr + Math.sin(a) * rise * r];
  const sh = new THREE.Shape(); sh.moveTo(-H, Y - 0.02); sh.lineTo(-H, -0.6);
  for (let i = 0; i < n; i++) { sh.lineTo(cs[i] - R, -0.6); for (let k = 0; k <= 18; k++) sh.lineTo(...arc(i, Math.PI * (1 - k / 18), 1)); sh.lineTo(cs[i] + R, -0.6); }
  sh.lineTo(H, -0.6); sh.lineTo(H, Y - 0.02); sh.closePath();
  const body = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false, curveSegments: 1 }); body.translate(0, 0, -W / 2); add(body, 0);
  for (let i = 0; i < n; i++) for (const s of [1, -1]) {      // ring of wedge stones, standing a little proud of the wall
    const p = [], q = [], z = s * (W / 2 + 0.022), K = 18, V = (a, r, zz) => { const [x, y] = arc(i, a, 1), f = (r - 1) * R; p.push(x + Math.cos(a) * f, y + Math.sin(a) * f, zz); q.push(a / Math.PI, (r - 1) / 0.17); };
    for (let k = 0; k < K; k++) { const a = Math.PI * k / K, b = Math.PI * (k + 1) / K, o = 1.17; const f = (A) => { const t = s > 0 ? A : [A[0], A[2], A[1]]; for (const v of t) V(...v); };
      f([[a, 1, z], [a, o, z], [b, o, z]]); f([[a, 1, z], [b, o, z], [b, 1, z]]); f([[a, o, z], [a, o, z - s * 0.05], [b, o, z - s * 0.05]]); f([[a, o, z], [b, o, z - s * 0.05], [b, o, z]]); f([[a, 1, z - s * 0.05], [a, 1, z], [b, 1, z]]); f([[a, 1, z - s * 0.05], [b, 1, z], [b, 1, z - s * 0.05]]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.computeVertexNormals(); add(g, 1); }
  const box = (a, b, c, x, y, z, k) => { const g = new THREE.BoxGeometry(a, b, c); g.translate(x, y, z); add(g, k); };
  box(2 * H, 0.03, W - 2 * pw, 0, Y, 0, 2);
  for (const s of [1, -1]) { box(2 * H, pH, pw, 0, Y + pH / 2 - 0.02, s * (W / 2 - pw / 2), 0); box(2 * H + 0.03, 0.04, pw + 0.045, 0, Y + pH, s * (W / 2 - pw / 2), 3); box(2 * H, 0.035, 0.05, 0, Y - 0.045, s * (W / 2 + 0.012), 3);
    for (const e of [1, -1]) { box(0.17, pH + 0.10, 0.17, e * (H - 0.05), Y + pH / 2 + 0.02, s * (W / 2 - pw / 2), 0); box(0.21, 0.045, 0.21, e * (H - 0.05), Y + pH + 0.09, s * (W / 2 - pw / 2), 3); }
    for (let i = 1; i < n; i++) {               // pointed pier in the stream with a sloping cap
      const x = cs[i] - R - pier / 2, hw = pier / 2 + 0.02, d = 0.30, z0 = s * W / 2, z1 = s * (W / 2 + d), y1 = spr + rise * 0.35, y2 = y1 + 0.20, p = [], tri = (a, b, c) => { for (const v of s > 0 ? [a, b, c] : [a, c, b]) p.push(...v); };
      const A = [x - hw, -0.6, z0], B = [x, -0.6, z1], C = [x + hw, -0.6, z0], A1 = [x - hw, y1, z0], B1 = [x, y1, z1], C1 = [x + hw, y1, z0], T = [x, y2, z0]; tri(A, B, B1); tri(A, B1, A1); tri(B, C, C1); tri(B, C1, B1); 
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); add(g, 0); p.length = 0; tri(A1, B1, T); tri(B1, C1, T); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p.slice(), 3)); h.computeVertexNormals(); add(h, 3); } }
  const out = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['aM', 1], ['aQ', 2]]) { const A = new Float32Array(parts.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of parts) { A.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(A, w)); }
  out.rotateY(Math.PI / 2);
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.95 }), { sandstone: true }), prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM; attribute vec2 aQ; varying float vM; varying vec2 vQ; varying vec3 vL, vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vQ = aQ; vL = position; vLN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM; varying vec2 vQ; varying vec3 vL, vLN; uniform mediump sampler2DArray uGTex; vec3 bmpS = vec3(0.0);').replace('#include <color_fragment>', `
    { vec3 an = abs(vLN); vec2 p = an.y > 0.7 ? vL.xz : an.x > an.z ? vec2(vL.z, vL.y) : vec2(vL.x, vL.y); float px = length(fwidth(p)) + 1e-4, n1 = lt_noise(p * 9.0 + 3.0), n2 = lt_noise(p * 31.0), n3 = lt_noise(p * 2.1 + 8.0), joint = 0.0, id;
      float grain = texture(uGTex, vec3(p * 2.2, 3.0)).a;
      if (vM > 1.5 && vM < 2.5) { vec2 c = p / vec2(0.055, 0.045); c.x += 0.5 * mod(floor(c.y), 2.0); id = lt_hash(floor(c)); vec2 f = abs(fract(c) - 0.5); joint = smoothstep(0.36, 0.48, max(f.x, f.y)); diffuseColor.rgb = mix(vec3(0.115, 0.108, 0.098), vec3(0.185, 0.170, 0.148), id); joint *= 0.8; }
      else { float hh = vM > 2.5 ? 0.13 : 0.078, ww = vM > 2.5 ? 0.21 : 0.18; vec2 c; if (vM > 0.5 && vM < 1.5) c = vec2(vQ.x * 15.0, 0.5); else { c = p / vec2(ww, hh); float r = floor(c.y); c.x += lt_hash(vec2(r, 4.0)) + 0.35 * sin(floor(c.x) * 2.3 + r); }
        id = lt_hash(floor(c) + 5.0); vec2 f = min(fract(c), 1.0 - fract(c)) * (vM > 0.5 && vM < 1.5 ? vec2(0.13, 1.0) : vec2(ww, hh)); float m = min(f.x, f.y); joint = (1.0 - smoothstep(0.004, 0.009 + px, m)) * min(1.0, 0.012 / px + 0.25);
        diffuseColor.rgb = mix(vec3(0.205, 0.165, 0.112), vec3(0.310, 0.262, 0.190), id * 0.75 + n1 * 0.25); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.270, 0.170, 0.112), step(0.80, lt_hash(floor(c) + 19.0)) * 0.6);
        float wet = 1.0 - smoothstep(0.55, 1.05, vL.y + (n3 - 0.5) * 0.3), streak = smoothstep(0.55, 0.9, lt_noise(vec2(p.x * 7.0, p.y * 0.9))) * smoothstep(0.0, 0.5, n3);
        diffuseColor.rgb *= 1.0 - 0.42 * streak * (1.0 - an.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.060, 0.066, 0.034), wet * 0.7 + 0.30 * smoothstep(0.62, 0.85, n3 * 0.6 + n1 * 0.4)); }
      diffuseColor.rgb *= (0.72 + 0.40 * grain + 0.16 * n2) * (1.0 - 0.55 * joint); if (an.y > 0.7 && vLN.y < 0.0) diffuseColor.rgb *= 0.5; }`); };
  mat.customProgramCacheKey = () => 'sandstone'; const m = new THREE.Mesh(out, mat); m.castShadow = m.receiveShadow = true; return m;
}
