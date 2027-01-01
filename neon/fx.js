/* ============================================================
   Battle effects: pooled particles and projectiles for Three.js.
   Same interface and budget as the first version (Neon job 1), rebuilt picture sheet and shading:
     - smoke is a lumpy puff with a baked surface direction, so the sun lights one side and the underside stays dark;
       it dissolves from its thin edges instead of fading like a disc, and fire glows inside young smoke
     - sparks, flashes, tracers and missile trails are streaks along their direction of travel
     - smoke thins out right in front of the lens and where it meets the ground (no white-out, no hard cut)
   Budget: 3 draw calls, 420 normal + 180 additive particles, one 1024x768 picture sheet made at start-up, no lights.
   ============================================================ */

const MAX_NORMAL = 420;
const MAX_ADD = 180;
const MAX_PROJ = 24;

// Gentle Hof Gap autumn breeze (+x, +z)
const WIND_X = 1.6;
const WIND_Z = 0.7;

// Picture sheet, 4 columns x 3 rows. Smoke tiles hold surface direction (red, green), hollow shading (blue), thickness (alpha).
const TILE = 256, COLS = 4, ROWS = 3;
const T_SMOKE = 0, T_FLAME = 4, T_TONGUE = 6, T_STAR = 7, T_CLOD = 8, T_STREAK = 9, T_GLOW = 10, T_TRAIL = 11;

function buildAtlasTexture(THREE) {
  const W = TILE * COLS, H = TILE * ROWS, data = new Uint8Array(W * H * 4);
  let seed = 1985; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const G = 64, lat = new Float32Array(G * G); for (let i = 0; i < lat.length; i++) lat[i] = rnd();
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = (i, j) => lat[((yi + j) & 63) * G + ((xi + i) & 63)]; return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v; };
  const fbm = (x, y, o) => { let s = 0, w = 0.5, n = 0; for (let i = 0; i < o; i++) { s += noise(x, y) * w; n += w; x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; w *= 0.52; } return s / n; };
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // tile t: f(u, v) in -1..1 (v up) gives [r, g, b, a] in 0..1
  const put = (t, x, y, c) => { const o = ((ROWS - 1 - Math.floor(t / COLS)) * TILE + y) * W * 4 + ((t % COLS) * TILE + x) * 4; for (let k = 0; k < 4; k++) data[o + k] = Math.max(0, Math.min(255, c[k] * 255)); };
  const paint = (t, f) => { for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const u = (x + 0.5) / TILE * 2 - 1, v = (y + 0.5) / TILE * 2 - 1; put(t, x, y, f(u, v)); } };

  // smoke: a heap of overlapping balls gives the cauliflower lumps, noise breaks up the rim
  for (let t = 0; t < 4; t++) {
    const balls = []; for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.56; balls.push([Math.cos(a) * d, Math.sin(a) * d * 0.94, 0.15 + rnd() * 0.24 * (1.15 - d), (0.56 - d) * 0.75 + rnd() * 0.16]); }
    const h = new Float32Array(TILE * TILE), ox = t * 13.7;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE * 2 - 1, v = (y + 0.5) / TILE * 2 - 1, wu = u + (fbm(u * 3 + ox, v * 3 + 3, 3) - 0.5) * 0.34, wv = v + (fbm(u * 3 + 9, v * 3 + ox, 3) - 0.5) * 0.34; let s = 0, n = 0;
      for (const [bx, by, r, z] of balls) { const q = r * r * 1.7 - (wu - bx) ** 2 - (wv - by) ** 2; if (q > 0) { const e = Math.sqrt(q) + z, k = Math.exp(e * 15); s += e * k; n += k; } }
      h[y * TILE + x] = (n ? s / (n + 1) : 0) + (fbm(u * 7 + ox, v * 7, 4) - 0.5) * 0.10;
    }
    const at = (x, y) => h[Math.min(TILE - 1, Math.max(0, y)) * TILE + Math.min(TILE - 1, Math.max(0, x))];
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const u = (x + 0.5) / TILE * 2 - 1, v = (y + 0.5) / TILE * 2 - 1, r = Math.hypot(u, v), hh = at(x, y);
      let nx = -(at(x + 3, y) - at(x - 3, y)) * TILE / 12 * 0.55 + u * 0.75, ny = -(at(x, y + 3) - at(x, y - 3)) * TILE / 12 * 0.55 + v * 0.75; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
      const avg = (at(x + 9, y) + at(x - 9, y) + at(x, y + 9) + at(x, y - 9)) / 4, hollow = Math.max(0, Math.min(1, 0.72 + (hh - avg) * 5));
      put(t, x, y, [nx * 0.5 + 0.5, ny * 0.5 + 0.5, hollow, sm(0.03, 0.8, hh) * (1 - sm(0.45, 0.96, r + (fbm(u * 4 + 5, v * 4 + ox, 4) - 0.5) * 0.35))]);
    }
  }
  // flames: tongues that narrow and tear toward the top
  for (let t = 0; t < 2; t++) paint(T_FLAME + t, (u, v) => {
    const y = v * 0.5 + 0.5, n = fbm(u * 2.4 + t * 17, y * 2.6 - t * 5, 4) - 0.5, w = (0.62 - 0.55 * y) * (1 + (fbm(u * 5 + t * 3, y * 4.5 + 20, 3) - 0.5) * 1.3), x = Math.abs(u + n * 0.95 * y + (t ? 0.10 : -0.08) * Math.sin(y * 5)) / Math.max(0.02, w);
    const a = (1 - sm(0.25, 1.0, x)) * sm(0.0, 0.16, y) * (1 - sm(0.66, 0.97, y + n * 0.5)) * (0.55 + 0.9 * fbm(u * 6 + t * 9, y * 5, 3)); return [1, 1, 1, a];
  });
  // a gun flash seen from the side: base at the left, ragged point at the right
  paint(T_TONGUE, (u, v) => { const x = u * 0.5 + 0.5, w = 1.15 * Math.sqrt(Math.max(0, x * 1.5)) * (1 - x) * (0.45 + 1.1 * fbm(x * 8, v * 5, 4)) + 0.02, a = (1 - sm(0.2, 1.0, Math.abs(v) / w)) * sm(0, 0.05, x) * (1 - sm(0.7, 0.98, x)); return [1, 1, 1, a]; });
  // the same flash from the front, or a hit on armour: uneven rays
  const ray = []; for (let i = 0; i < 40; i++) ray.push(0.25 + rnd() * rnd() * 0.75);
  paint(T_STAR, (u, v) => { const r = Math.hypot(u, v), a = (Math.atan2(v, u) / 6.2832 + 0.5) * 40, i = Math.floor(a), f = a - i, k = f * f * (3 - 2 * f), L = (ray[i % 40] * (1 - k) + ray[(i + 1) % 40] * k) * 0.92; return [1, 1, 1, Math.min(1, (1 - sm(L * 0.15, L, r)) * 0.9 + (1 - sm(0.04, 0.24, r)))]; });
  // clods of earth and bits of metal
  { const ch = []; for (let i = 0; i < 9; i++) ch.push([(rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2, i ? 0.07 + rnd() * 0.14 : 0.34, rnd() * 6.28]); ch[0][0] = ch[0][1] = 0;
    paint(T_CLOD, (u, v) => { let a = 0, b = 0.6; for (const [x, y, r, p] of ch) { const dx = u - x, dy = v - y, an = Math.atan2(dy, dx), q = r * (0.78 + 0.22 * Math.sin(an * 3 + p) + 0.13 * Math.sin(an * 7 + p * 3)), m = 1 - sm(q * 0.86, q, Math.hypot(dx, dy)); if (m > a) { a = m; b = 0.5 + 0.5 * (dy / r * 0.5 + 0.5); } } return [0.5, 0.5, b, a]; }); }
  paint(T_STREAK, (u, v) => { const x = u * 0.5 + 0.5, a = Math.exp(-v * v * 9) * (1 - sm(0.75, 1, Math.abs(v))) * Math.pow(x, 1.3) * (1 - sm(0.88, 0.99, x)); return [1, 1, 1, a]; });
  paint(T_GLOW, (u, v) => { const r = Math.hypot(u, v), a = Math.max(0, Math.exp(-r * r * 5) - 0.0075) * (1 - sm(0.85, 1, r)); return [1, 1, 1, a]; });
  // a stretch of missile smoke: soft at both ends so that stretches run into each other
  paint(T_TRAIL, (u, v) => { const n = fbm(u * 5 + 3, v * 3 + 40, 4) - 0.5, y = v + n * 0.5, a = (1 - sm(0.15, 0.8, Math.abs(y))) * (1 - sm(0.45, 0.98, Math.abs(u))) * (0.8 + n); return [0.5, y * 0.42 + 0.5, 0.8 + n * 0.6, a]; });

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
}

const FALLBACK_LOOK = {            // test page: fixed sun, no fog
  glsl: 'uniform vec3 uSunCol, uSunDir; float cloudShade(vec3 p){ return 1.0; } vec3 applyFog(vec3 c, vec3 p){ return c; }',
  uniforms: (THREE) => ({ uSunCol: { value: new THREE.Color(2.6, 2.3, 2.0) }, uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.35).normalize() } }),
};

const lin = (h) => Math.pow(h / 255, 2.2);

function createParticleLayer(THREE, capacity, extra, atlas, additive, look, camera) {
  const total = capacity + extra, baseQuad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = baseQuad.index; geo.attributes.position = baseQuad.attributes.position; geo.attributes.uv = baseQuad.attributes.uv;
  const mk = (name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const posA = mk('aPos'), colA = mk('aColor'), parA = mk('aParams'), axA = mk('aAxis');       // place + ground height; colour + heat (below 0: extra soft); width, turn, strength, tile + age; direction + length (0 = faces the camera)
  geo.instanceCount = 0;

  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uMap: { value: atlas } }, look.uniforms),
    vertexShader: /* glsl */`${look.glsl}
      attribute vec4 aPos, aColor, aParams, aAxis;
      varying vec2 vUv; varying vec4 vColor; varying vec2 vAE; varying vec3 vL, vU, vF0, vF1, vSun; varying float vGnd; varying vec2 vQ;
      void main() {
        float sz = aParams.x, rot = aParams.y, tile = floor(aParams.w + 0.001), age = fract(aParams.w + 0.001);
        vec3 c = aPos.xyz, R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), toCam = cameraPosition - c, X, Y; float len = sz, dist = length(toCam);
        if (aAxis.w > 0.0) { X = aAxis.xyz; Y = cross(toCam, X); float yl = length(Y); Y = yl > 1e-3 * dist ? Y / yl : Up; len = aAxis.w; }
        else { float cs = cos(rot), sn = sin(rot); X = R * cs + Up * sn; Y = Up * cs - R * sn; }
        vec3 w = c + X * position.x * len + Y * position.y * sz;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        vUv = (uv + vec2(mod(tile, ${COLS}.0), ${ROWS - 1}.0 - floor(tile / ${COLS}.0))) / vec2(${COLS}.0, ${ROWS}.0);
        vQ = uv; vColor = aColor; vec3 N = normalize(cross(X, Y)); if (dot(N, toCam) < 0.0) N = -N;
        vL = vec3(dot(uSunDir, X), dot(uSunDir, Y), dot(uSunDir, N)); vU = vec3(X.y, Y.y, N.y);
        ${additive ? 'vSun = vec3(1.0);' : 'float back = pow(max(dot(-toCam / dist, uSunDir), 0.0), 6.0); vSun = uSunCol * cloudShade(c) * (1.0 + 0.8 * back);'}
        vF0 = applyFog(vec3(0.0), c); vF1 = applyFog(vec3(1.0), c) - vF0;
        vAE = vec2(aParams.z * ${additive ? 'smoothstep(0.4, 1.6, dist)' : 'smoothstep(0.9, 3.4 + 0.35 * sz, dist)'}, age);
        vGnd = (w.y - aPos.w) / max(0.12, 0.22 * sz);
      }`,
    fragmentShader: additive ? /* glsl */`
      uniform sampler2D uMap; varying vec2 vUv; varying vec4 vColor; varying vec2 vAE; varying vec3 vL, vU, vF0, vF1, vSun; varying float vGnd;
      void main() {
        float d = texture2D(uMap, vUv).a, a = smoothstep(vAE.y * 0.75, vAE.y * 0.75 + 0.5, d) * d * vAE.x * clamp(vGnd + 0.6, 0.0, 1.0);
        if (a < 0.004) discard;
        vec3 c = mix(vColor.rgb, vec3(1.0, 0.86, 0.60) * max(vColor.r, 0.2), smoothstep(0.55, 1.0, a) * vColor.a);      // hotter where it is thicker
        gl_FragColor = vec4(c * a * (1.0 + vColor.a) * vF1, 1.0);
      }` : /* glsl */`
      uniform sampler2D uMap; varying vec2 vUv; varying vec4 vColor; varying vec2 vAE; varying vec3 vL, vU, vF0, vF1, vSun; varying float vGnd; varying vec2 vQ;
      float fh(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        if (vColor.a > 5.0) {                               // fire: tongues that climb, tear and cool; color = seconds alive, seed, brightness
          float T = vColor.r, sd = vColor.g * 61.0, x = vQ.x * 2.0 - 1.0, y = vQ.y;
          float n1 = fn(vec2(x * 1.3 + sd, y * 2.2 - T * 2.6)), n2 = fn(vec2(x * 3.4 - sd, y * 3.6 - T * 4.4)), n3 = fn(vec2(x * 8.0 + sd * 2.0, y * 7.0 - T * 7.0));
          x += (n1 - 0.5) * 1.25 * y + (n2 - 0.5) * 0.45 * y;
          float w = mix(0.66, 0.16, pow(y, 0.75)) * smoothstep(-0.12, 0.16, y), q = 1.0 - abs(x) / w;
          float v = q * 0.95 - y * 0.62 + (n2 - 0.52) * (0.55 + y) + (n3 - 0.5) * 0.35; float a = smoothstep(0.0, 0.24, v) * vAE.x * smoothstep(1.0, 0.82, y) * clamp(vGnd + 0.7, 0.0, 1.0); if (a < 0.01) discard;
          float k = clamp(v * 1.25, 0.0, 1.0);
          vec3 c = mix(vec3(1.05, 0.11, 0.012), vec3(2.7, 0.78, 0.09), smoothstep(0.0, 0.45, k)); c = mix(c, vec3(4.2, 2.5, 0.85), smoothstep(0.42, 0.95, k));
          gl_FragColor = vec4(c * a * vColor.b * vF1, a * 0.55); return;
        }
        vec4 t = texture2D(uMap, vUv); float old = max(smoothstep(0.05, 0.6, vAE.y), -vColor.a), a = smoothstep(vAE.y * 0.42, vAE.y * 0.42 + 0.40 + 0.30 * old, t.a) * vAE.x * clamp(vGnd + 0.25, 0.0, 1.0);
        if (a < 0.006) discard;
        vec2 q = (t.rg * 2.0 - 1.0) * (1.0 - 0.55 * old); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
        float s = clamp(dot(n, vL) * 0.62 + 0.38, 0.0, 1.0), up = dot(n, vU) * 0.5 + 0.5; s *= s; float thin = 1.0 - t.a;
        vec3 lit = vSun * (0.62 * s + 0.10 * thin) + vec3(0.30, 0.36, 0.46) * (0.35 + 0.95 * up);
        vec3 c = vColor.rgb * lit * mix(0.45 + 0.35 * old, 1.0, t.b);
        float h = max(vColor.a, 0.0) * smoothstep(0.15, 0.95, t.a * (0.55 + 0.6 * t.b) + (vColor.a - 0.5) * 0.35);                // fire inside young smoke
        c = mix(c, vec3(3.0, 0.62, 0.075) * h + vec3(1.6, 1.3, 0.55) * h * h * h, min(1.0, h * 1.5));
        gl_FragColor = vec4((c * vF1 + vF0) * a, a);
      }`,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, premultipliedAlpha: !additive,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = additive ? 10 : 8; mesh.visible = false;

  // Pre-allocated particle pool (no memory is claimed while playing)
  const pool = []; for (let i = 0; i < capacity; i++) pool.push({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, s0: 1, s1: 2, r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1, alpha: 1, fadeIn: 0.1, rot: 0, vrot: 0, drag: 0.5, grav: 0, wind: 0, tile: 0, priority: 0, heat: 0, cool: 1, gy: -99, ax: 0, ay: 0, az: 0, len: 0, streak: 0, depth: 0 });
  const order = pool.slice(); let cursor = 0, liveCount = 0;

  function spawn(o) {
    let slot = null;                                   // a free slot, or else the least important and oldest one
    for (let i = 0; i < capacity; i++) { const idx = (cursor + i) % capacity; if (!pool[idx].alive) { slot = pool[idx]; cursor = (idx + 1) % capacity; break; } }
    if (!slot) { const prio = o.priority ?? 0; let best = -1e9; for (const p of pool) { if (p.priority > prio) continue; const score = p.age / p.life - p.priority * 2; if (score > best) { best = score; slot = p; } } if (!slot) return; }
    const k = FX_SCALE.v, vk = 0.35 + 0.65 * k, c0 = o.c0 ?? 0xffffff, c1 = o.c1 ?? c0;
    slot.alive = true; slot.x = o.x; slot.y = o.y; slot.z = o.z; slot.vx = (o.vx || 0) * vk; slot.vy = (o.vy || 0) * vk; slot.vz = (o.vz || 0) * vk; slot.age = 0; slot.life = Math.max(0.03, o.life || 1);
    slot.s0 = (o.s0 ?? 1) * k; slot.s1 = (o.s1 ?? (o.s0 ?? 1) * 2) * k; const g = o.gain ?? 1;
    slot.r0 = lin((c0 >> 16) & 255) * g; slot.g0 = lin((c0 >> 8) & 255) * g; slot.b0 = lin(c0 & 255) * g; slot.r1 = lin((c1 >> 16) & 255) * g; slot.g1 = lin((c1 >> 8) & 255) * g; slot.b1 = lin(c1 & 255) * g;
    slot.alpha = o.alpha ?? 0.85; slot.fadeIn = o.fadeIn ?? 0.1; slot.rot = o.rot ?? Math.random() * Math.PI * 2; slot.vrot = o.vrot ?? (Math.random() - 0.5) * 0.7; slot.drag = o.drag ?? 0.5; slot.grav = (o.grav ?? 0) * vk; slot.wind = o.wind ?? 0;
    slot.tile = o.tile ?? (Math.random() * 4 | 0); slot.priority = o.priority ?? 0; slot.heat = o.heat ?? 0; slot.cool = o.cool ?? 1; slot.gy = o.gy ?? -99; slot.fire = o.fire ? 0.02 + Math.random() * 0.98 : 0; slot.gainF = g; slot.streak = o.streak ?? 0; slot.len = (o.len ?? 0) * (o.rawLen ? 1 : k);
    if (o.axis) { slot.ax = o.axis.x; slot.ay = o.axis.y; slot.az = o.axis.z; }
  }

  let n = 0;
  function put(x, y, z, gy, r, g, b, heat, size, rot, alpha, tile, age, ax, ay, az, len) {
    if (n >= total) return; const i = n++ * 4, P = posA.array, C = colA.array, Q = parA.array, A = axA.array;
    P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = gy; C[i] = r; C[i + 1] = g; C[i + 2] = b; C[i + 3] = heat; Q[i] = size; Q[i + 1] = rot; Q[i + 2] = alpha; Q[i + 3] = tile + Math.min(0.99, age); A[i] = ax; A[i + 1] = ay; A[i + 2] = az; A[i + 3] = len;
  }
  function step(dt) {
    n = 0; const cam = camera.matrixWorld.elements, cx = cam[12], cy = cam[13], cz = cam[14]; liveCount = 0; const e = camera.matrixWorld.elements, dx = -e[8], dy = -e[9], dz = -e[10];
    for (const p of pool) {
      if (!p.alive) { p.depth = -1e9; continue; }
      p.age += dt; if (p.age >= p.life) { p.alive = false; p.depth = -1e9; continue; }
      const k = p.age / p.life, damp = Math.exp(-p.drag * dt); p.vx *= damp; p.vy = p.vy * damp - p.grav * dt; p.vz *= damp;
      p.x += (p.vx + WIND_X * p.wind * (0.4 + k * 0.9)) * dt; p.y += p.vy * dt; p.z += (p.vz + WIND_Z * p.wind * (0.4 + k * 0.9)) * dt; p.rot += p.vrot * dt;
      p.depth = p.x * dx + p.y * dy + p.z * dz; liveCount++;
    }
    if (!additive) for (let i = 1; i < capacity; i++) { const p = order[i]; let j = i - 1; while (j >= 0 && order[j].depth < p.depth) { order[j + 1] = order[j]; j--; } order[j + 1] = p; }      // far to near, so near smoke covers far smoke
    for (const p of order) {
      if (!p.alive) continue; const k = p.age / p.life; let a = p.alpha; if (p.fadeIn > 0 && k < p.fadeIn) a *= k / p.fadeIn; a *= Math.min(1, (1 - k) * 1.6);
      const sz = p.s0 + (p.s1 - p.s0) * Math.pow(k, 0.62); if (!additive) { const q = Math.min(1, Math.max(0, (sz / Math.max(0.1, Math.hypot(p.x - cx, p.y - cy, p.z - cz)) - 0.26) / 0.6)); a *= 1 - q * q * (3 - 2 * q); if (FOCUS.k > 0) {      // smoke between the camera and what it looks at thins out too
          const fx = FOCUS.x - cx, fy = FOCUS.y - cy, fz = FOCUS.z - cz, L2 = fx * fx + fy * fy + fz * fz || 1, qx = p.x - cx, qy = p.y - cy, qz = p.z - cz, t = Math.max(0, Math.min(1, (qx * fx + qy * fy + qz * fz) / L2)), off = Math.hypot(qx - fx * t, qy - fy * t, qz - fz * t);
          a *= 1 - 0.965 * FOCUS.k * Math.min(1, Math.max(0, (1.04 - t) / 0.12)) * Math.min(1, Math.max(0, 2.1 - off / (sz * 0.55 + 1.6)));
        } if (a < 0.004) continue; }      // a puff right in front of the camera thins out, so the camera never sits inside a white wall
      let ax = p.ax, ay = p.ay, az = p.az, len = p.len;
      if (p.streak) { const v = Math.hypot(p.vx, p.vy, p.vz) || 1; ax = p.vx / v; ay = p.vy / v; az = p.vz / v; len = Math.max(sz * 1.2, v * p.streak); }
      if (p.fire) { put(p.x, p.y, p.z, p.gy, p.age, p.fire, p.gainF, 9, sz, p.rot, a, T_FLAME, k, 0, 0, 0, 0); continue; }
      put(p.x, p.y, p.z, p.gy, p.r0 + (p.r1 - p.r0) * k, p.g0 + (p.g1 - p.g0) * k, p.b0 + (p.b1 - p.b0) * k, additive || p.heat < 0 ? p.heat : p.heat * Math.max(0, 1 - k * p.cool), sz, p.rot, a, p.tile, k, ax, ay, az, len);
    }
  }
  function flush() { geo.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of [posA, colA, parA, axA]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  return { mesh, spawn, step, put, flush, get count() { return liveCount; } };
}

function createProjectileLayer(THREE) {                // missile and shell bodies; tracers are streaks in the additive layer
  const geo = new THREE.CylinderGeometry(0.02, 0.07, 1.0, 7); geo.rotateX(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x23241f }), MAX_PROJ); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; return mesh;
}

const FOCUS = { x: 0, y: 0, z: 0, k: 0 };      // what the battle camera looks at; k = 0 on the map
const FX_SCALE = { v: 1 };      // 0.6 for one vehicle of a platoon, 1 for big moments
export function createFx({ THREE, scene, camera, height, look }) {
  const getH = typeof height === 'function' ? height : () => 0, L = look || { glsl: FALLBACK_LOOK.glsl, uniforms: FALLBACK_LOOK.uniforms(THREE) };
  const atlas = buildAtlasTexture(THREE);
  const smoke = createParticleLayer(THREE, MAX_NORMAL, 0, atlas, false, L, camera), hot = createParticleLayer(THREE, MAX_ADD, MAX_PROJ * 3, atlas, true, L, camera), projMesh = createProjectileLayer(THREE);
  scene.add(smoke.mesh, hot.mesh, projMesh);
  const projectiles = [], emitters = [];
  const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _vRight = new THREE.Vector3(), _vUp = new THREE.Vector3(0, 1, 0), _vS = new THREE.Vector3(), _mat = new THREE.Matrix4(), _quat = new THREE.Quaternion();
  const R = Math.random, pm = (a) => (R() - 0.5) * 2 * a, rr = (a, b) => a + R() * (b - a);
  const toV3 = (p, out) => (p ? out.set(p.x || 0, p.y || 0, p.z || 0) : out.set(0, 0, 0));
  const normDir = (d, out) => { toV3(d, out); return out.lengthSq() < 1e-6 ? out.set(1, 0, 0) : out.normalize(); };
  const flash = (p, d, len, wid, life, gain = 5) => { const k = FX_SCALE.v; hot.spawn({ x: p.x + d.x * len * k * 0.47, y: p.y + d.y * len * k * 0.47, z: p.z + d.z * len * k * 0.47, life, s0: wid * 0.8, s1: wid, len, axis: d, c0: 0xffc070, c1: 0xff7a24, gain, heat: 1, alpha: 1, fadeIn: 0, tile: T_TONGUE, priority: 3 }); };
  const glow = (x, y, z, size, life, alpha, c = 0xffa040) => hot.spawn({ x, y, z, life, s0: size, s1: size * 1.15, c0: c, c1: 0xff5a18, alpha, fadeIn: 0, tile: T_GLOW, priority: 2 });
  const star = (p, s0, s1, life, gain) => hot.spawn({ x: p.x, y: p.y, z: p.z, life, s0, s1, c0: 0xffd08a, c1: 0xff7420, gain, heat: 1, alpha: 1, fadeIn: 0, tile: T_STAR, vrot: 0, priority: 3 });
  const sparks = (x, y, z, n, v0, v1, up0, up1, life) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, s = rr(v0, v1); hot.spawn({ x, y, z, vx: Math.cos(a) * s, vy: rr(up0, up1), vz: Math.sin(a) * s, life: life * rr(0.6, 1.4), s0: rr(0.07, 0.13), s1: 0.04, c0: 0xffcf80, c1: 0xff5512, gain: 4, heat: 1, alpha: 1, fadeIn: 0, drag: 0.7, grav: 14, tile: T_STREAK, streak: 0.045, priority: 2 }); } };
  const clods = (x, y, z, n, v, up0, up1, col) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, s = v * rr(0.2, 1); smoke.spawn({ x: x + pm(0.4), y, z: z + pm(0.4), vx: Math.cos(a) * s, vy: rr(up0, up1), vz: Math.sin(a) * s, life: rr(0.8, 1.5), s0: rr(0.2, 0.6), s1: 0.45, c0: col, alpha: 1, fadeIn: 0, drag: 0.25, grav: 16, vrot: pm(7), tile: T_CLOD, priority: 1 }); } };

  /* -------------------- MUZZLE -------------------- */
  function muzzle(pos, dir, kind = 'tank') {
    const p = toV3(pos, _vA).clone(), d = normDir(dir, _vB).clone(), gy = getH(p.x, p.z);
    _vRight.crossVectors(d, _vUp); if (_vRight.lengthSq() < 1e-4) _vRight.set(0, 0, 1); else _vRight.normalize();
    const jet = (n, v0, v1, s0, s1, life, alpha, c0 = 0xcfc9be, c1 = 0xaaa498, side = 2) => { for (let i = 0; i < n; i++) { const v = rr(v0, v1); smoke.spawn({ x: p.x + d.x * i * 0.22, y: p.y + d.y * i * 0.22 + pm(0.1), z: p.z + d.z * i * 0.22, vx: d.x * v + pm(side), vy: d.y * v + rr(0.2, 1.1), vz: d.z * v + pm(side), life: life * rr(0.75, 1.3), s0, s1: s1 * rr(0.8, 1.25), c0, c1, alpha, fadeIn: 0.05, drag: 2.6, wind: 0.6, gy, priority: 1, heat: i < 2 ? 0.7 : 0, cool: 9 }); } };
    const ring = (n, cx, cz, r, v, s0, s1, life, alpha) => { for (let i = 0; i < n; i++) { const a = (i + pm(0.4)) / n * 6.283, x = Math.cos(a), z = Math.sin(a), px = cx + x * r * rr(0.8, 1.3), pz = cz + z * r * rr(0.8, 1.3), g = getH(px, pz); smoke.spawn({ x: px, y: g + 0.25, z: pz, vx: x * v * rr(0.7, 1.3), vy: rr(0.3, 0.9), vz: z * v * rr(0.7, 1.3), life: life * rr(0.8, 1.3), s0, s1: s1 * rr(0.8, 1.3), c0: 0xa89373, c1: 0x9a8a70, alpha, fadeIn: 0.12, drag: 1.9, wind: 0.5, gy: g, priority: 1 }); } };
    if (kind === 'tank') {
      flash(p, d, 4.6, 2.6, 0.13, 5); flash(p, d, 2.2, 3.2, 0.09, 4); star(p, 1.4, 2.6, 0.08, 3);
      glow(p.x + d.x * 0.8, p.y, p.z + d.z * 0.8, 9, 0.16, 0.22);
      jet(6, 5, 17, 0.7, 3.6, 1.8, 0.42, 0xa8a298, 0x98928a); ring(12, p.x - d.x * 1.2, p.z - d.z * 1.2, 1.6, 5, 1.0, 3.6, 2.1, 0.34);
    } else if (kind === 'autocannon') {
      flash(p, d, 2.4, 0.9, 0.07, 5); star(p, 0.6, 1.1, 0.05, 3); jet(2, 3, 8, 0.4, 1.7, 0.9, 0.34, 0xd5d0c4, 0xb6b1a8, 0.8);
    } else if (kind === 'missile') {
      const b = d.clone().negate(); flash(p, b, 2.6, 1.0, 0.12, 4); glow(p.x, p.y, p.z, 5, 0.18, 0.22);
      for (let i = 0; i < 7; i++) { const v = rr(3, 11); smoke.spawn({ x: p.x + b.x * 0.5, y: p.y + pm(0.15), z: p.z + b.z * 0.5, vx: b.x * v + pm(1.4), vy: b.y * v + rr(0.2, 1), vz: b.z * v + pm(1.4), life: rr(1.6, 2.8), s0: 0.6, s1: rr(2.6, 3.9), c0: 0xe0ddd4, c1: 0xcfccc2, alpha: 0.55, fadeIn: 0.06, drag: 2.2, wind: 0.7, gy, priority: 1 }); }
    } else if (kind === 'mortar') {
      flash(p, _vUp, 2.6, 1.3, 0.1, 5); glow(p.x, p.y, p.z, 5, 0.14, 0.22);
      for (let i = 0; i < 7; i++) { const a = R() * 6.283; smoke.spawn({ x: p.x, y: p.y + 0.2, z: p.z, vx: Math.cos(a) * 1.6, vy: rr(2, 7), vz: Math.sin(a) * 1.6, life: rr(1.5, 2.6), s0: 0.6, s1: rr(2.4, 3.6), c0: 0xdad7cf, c1: 0xb8b4ac, alpha: 0.5, fadeIn: 0.06, drag: 2.1, wind: 0.6, gy, priority: 1 }); }
    } else {                                            // howitzer: long flash, two side jets from the muzzle brake, heavy dust
      flash(p, d, 3.6, 3.2, 0.13, 5); star(p, 2.2, 4.4, 0.11, 4.5); glow(p.x + d.x, p.y, p.z + d.z, 12, 0.2, 0.25); jet(4, 6, 20, 0.9, 4.2, 2.2, 0.5);
      for (const sgn of [-1, 1]) { const s = _vRight.clone().multiplyScalar(sgn).addScaledVector(d, -0.75).normalize(); flash(p, s, 1.5, 1.5, 0.09, 3.5); for (let i = 0; i < 3; i++) { const v = rr(4, 12); smoke.spawn({ x: p.x + s.x * 0.5, y: p.y, z: p.z + s.z * 0.5, vx: s.x * v, vy: rr(0.4, 1.4), vz: s.z * v, life: rr(1.8, 3), s0: 0.9, s1: rr(3.6, 5), c0: 0xd0cac0, c1: 0xada79b, alpha: 0.5, fadeIn: 0.06, drag: 2.3, wind: 0.6, gy, priority: 1 }); } }
      ring(14, p.x, p.z, 2.2, 6, 1.3, 4.6, 2.5, 0.4);
    }
  }

  /* -------------------- TRACER / PROJECTILE -------------------- */
  function tracer(from, to, kind = 'tank', side = 'US', seconds) {
    const a = toV3(from, new THREE.Vector3()), b = toV3(to, new THREE.Vector3()), isShell = kind === 'shell' || kind === 'mortar' || kind === 'howitzer', isMissile = kind === 'missile';
    let start = a; if (isShell) { start = b.clone(); start.y += kind === 'mortar' ? 54 : 68; start.x += (a.x - b.x) * 0.34; start.z += (a.z - b.z) * 0.34; }      // comes down steeply from high up
    const dist = start.distanceTo(b); let dur = seconds;
    if (!dur || dur <= 0) dur = isMissile ? Math.max(0.95, Math.min(3.2, dist / 46)) : isShell ? 0.95 : kind === 'autocannon' ? Math.max(0.18, Math.min(0.65, dist / 220)) : Math.max(0.22, Math.min(0.72, dist / 270));
    return new Promise((resolve) => {
      const dir = b.clone().sub(start).normalize(), right = new THREE.Vector3().crossVectors(dir, _vUp); if (right.lengthSq() < 1e-4) right.set(1, 0, 0); else right.normalize();
      projectiles.push({ start, end: b, right, kind, isMissile, isShell, su: side === 'SU', age: 0, dur, arc: isMissile ? 1.0 : isShell ? 0 : Math.min(1.2, dist * 0.01), wob: R() * 6.283, gone: 0, prevPos: start.clone(), pos: start.clone(), dir, resolve, puffs: 0 });
    });
  }

  /* -------------------- IMPACT -------------------- */
  function impact(pos, result = 'miss') {
    const p = toV3(pos, _vA), x = p.x, z = p.z, gy = getH(x, z), y = Math.max(gy + 0.15, p.y), air = y > gy + 3, q = FX_SCALE.v;
    if (result === 'miss') {                            // a round in the earth: short flash, a dark fountain of soil, dust that hangs
      star({ x, y: y + 0.2, z }, 1.2, 2.4, 0.08, 2.5); glow(x, y + 0.4, z, 5, 0.1, 0.14); clods(x, y + 0.1, z, 14, 5, 5, 15, 0x4a3826);
      for (let i = 0; i < 5; i++) { const a = R() * 6.283, s = rr(0.2, 1.5); smoke.spawn({ x: x + pm(0.2), y: y + 0.2, z: z + pm(0.2), vx: Math.cos(a) * s, vy: rr(5, 12), vz: Math.sin(a) * s, life: rr(1.1, 1.7), s0: 0.7, s1: rr(2.0, 3.0), c0: 0x57432e, c1: 0x7a664c, alpha: 0.9, fadeIn: 0.03, drag: 1.6, grav: 7, wind: 0.3, gy, priority: 1 }); }
      for (let i = 0; i < 5; i++) { const a = R() * 6.283, s = rr(1, 3.4); smoke.spawn({ x, y: y + 0.3, z, vx: Math.cos(a) * s, vy: rr(0.6, 2), vz: Math.sin(a) * s, life: rr(2.2, 3.6), s0: 1.0, s1: rr(3.4, 5.4), c0: 0x9c8462, c1: 0x9a876a, alpha: 0.42, fadeIn: 0.08, drag: 1.7, wind: 0.6, gy, priority: 1 }); }
    } else if (result === 'hit') {                      // a round on armour: hard white flash, a spray of sparks, a little smoke
      star({ x, y: y + 0.4, z }, 1.6, 4.6, 0.11, 6); glow(x, y + 0.5, z, 8, 0.16, 0.22); sparks(x, y + 0.4, z, 18, 4, 14, 1, 10, 0.42);
      for (let i = 0; i < 9; i++) smoke.spawn({ x: x + pm(0.4), y: y + rr(0.2, 0.7), z: z + pm(0.4), vx: pm(2.2), vy: rr(0.8, 3.2), vz: pm(2.2), life: rr(1.8, 3.4), s0: 0.6, s1: rr(2.2, 3.6), c0: 0x55504a, c1: 0x6b665e, alpha: 0.5, fadeIn: 0.05, drag: 1.5, wind: 0.8, gy, priority: 2 });
    } else {                                            // the vehicle goes up: flash, a fireball that rolls over into black smoke, wreckage, dust along the ground
      star({ x, y: y + 0.6, z }, 2.0, 4.2, 0.075, 7); glow(x, y + 1, z, 10, 0.24, 0.13, 0xff9030); sparks(x, y + 0.7, z, 16, 4, 14, 4, 17, 0.75);
      for (let i = 0; i < 9; i++) { const a = R() * 6.283, s = rr(0.3, 3.4); smoke.spawn({ x: x + pm(0.4), y: y + rr(0.2, 1.0), z: z + pm(0.4), vx: Math.cos(a) * s, vy: rr(2.5, 7.5), vz: Math.sin(a) * s, life: rr(1.6, 2.6), s0: 1.3, s1: rr(3.6, 5.4), c0: 0x2b2622, c1: 0x1d1a18, alpha: 0.95, fadeIn: 0.02, drag: 2.0, wind: 0.6, heat: 1, cool: rr(1.9, 3.0), gy, priority: 3 }); }
      for (let i = 0; i < 5; i++) smoke.spawn({ x: x + pm(0.8), y: y + rr(0.9, 1.5), z: z + pm(0.8), vx: pm(0.8), vy: rr(0.3, 1.1), vz: pm(0.8), life: rr(0.6, 1.0), s0: 2.2, s1: rr(3.4, 4.8), fire: 1, gain: 1.25, alpha: 0.95, fadeIn: 0.06, drag: 1.6, rot: pm(0.35), vrot: pm(0.3), priority: 3 });
      clods(x, y + 0.6, z, 14, 8, 7, 18, 0x25211e);
      if (!air) for (let i = 0; i < 6; i++) { const a = (i + R()) / 6 * 6.283; smoke.spawn({ x: x + Math.cos(a), y: gy + 0.3, z: z + Math.sin(a), vx: Math.cos(a) * rr(5, 9), vy: rr(0.2, 0.8), vz: Math.sin(a) * rr(5, 9), life: rr(1.8, 3), s0: 1.0, s1: rr(3.4, 5), c0: 0x9a8260, c1: 0x988468, alpha: 0.4, fadeIn: 0.06, drag: 2.4, wind: 0.4, gy, priority: 1 }); }
      for (let i = 0; i < 8; i++) smoke.spawn({ x: x + pm(0.6), y: y + 0.8 + i * 0.3 * q, z: z + pm(0.6), vx: pm(0.8), vy: rr(1.8, 4.6), vz: pm(0.8), life: rr(4, 6.5), s0: 1.4, s1: rr(5.5, 8.5), c0: 0x322d29, c1: 0x403b36, alpha: 0.8, fadeIn: 0.1, drag: 0.8, wind: 1.0, gy, priority: 2 });
    }
  }

  /* -------------------- BURN (WRECK FIRE + SMOKE) -------------------- */
  function burn(pos) { const p = toV3(pos, new THREE.Vector3()), g = getH(p.x, p.z), em = { kind: 'burn', x: p.x, y: Math.max(g + 0.5, p.y), gy: g, z: p.z, active: true, smokeAcc: 0.3, fireAcc: 0.1, t: R() * 9 }; emitters.push(em); return { stop() { em.active = false; } }; }

  /* -------------------- DUST (MOVING VEHICLE) -------------------- */
  function dust(pos, dir, onRoad = false) {
    const road = onRoad === true || onRoad === 'road'; if (road && R() > 0.16) return;
    const p = toV3(pos, _vA), d = normDir(dir, _vB); _vRight.crossVectors(d, _vUp); if (_vRight.lengthSq() < 1e-4) _vRight.set(0, 0, 1); else _vRight.normalize();
    for (const sgn of road ? [0] : [-0.5, 0.5]) { const x = p.x - d.x * 1.1 + _vRight.x * sgn + pm(0.15), z = p.z - d.z * 1.1 + _vRight.z * sgn + pm(0.15), g = getH(x, z);
      smoke.spawn({ x, y: g + 0.2, z, vx: -d.x * rr(0.5, 1.4) + pm(0.4), vy: rr(0.25, 0.8), vz: -d.z * rr(0.5, 1.4) + pm(0.4), life: road ? rr(0.8, 1.2) : rr(1.5, 2.6), s0: 0.5, s1: road ? 1.5 : rr(2.4, 3.8), c0: 0xa8946f, c1: 0xa39272, alpha: road ? 0.16 : 0.3, fadeIn: 0.15, drag: 1.4, wind: 0.45, gy: g }); }
  }

  /* the trail behind a driving vehicle: one soft puff low behind a track. o: size, alpha, c0, c1 (tools/visual/drive.js) */
  function roadDust(x, z, vx, vz, o) { smoke.spawn({ x: x + pm(0.2), y: getH(x, z) + 0.14 * o.size, z: z + pm(0.2), vx: vx * rr(0.5, 1) + pm(0.5), vy: rr(0.35, 0.9), vz: vz * rr(0.5, 1) + pm(0.5), life: rr(1.5, 2.6), s0: 0.55 * o.size, s1: rr(2.2, 3.4) * o.size, c0: o.c0, c1: o.c1, alpha: o.alpha * rr(0.7, 1.1), fadeIn: 0.12, drag: 1.5, wind: 0.6 }); }

  /* -------------------- SMOKE SCREEN -------------------- */
  const bank = (em, x, z, burst) => { const g = getH(x, z); smoke.spawn({ x, y: g + rr(0.2, 1.1), z, heat: -1, vx: pm(burst ? 1.2 : 0.4), vy: rr(0.3, burst ? 1.6 : 0.8), vz: pm(burst ? 1.2 : 0.4), life: rr(6, 8.5), s0: 3.6, s1: rr(7, 11), c0: 0xe4e4de, c1: 0xdadbd6, alpha: 0.7 * (em.strength ?? 1), fadeIn: 0.16, drag: 0.8, wind: 0.36, gy: g, priority: 1 }); };
  function smokeScreen(pos, radius = 9) {
    const p = toV3(pos, new THREE.Vector3()), r = Math.max(3, radius || 9), em = { kind: 'smokeScreen', x: p.x, z: p.z, radius: r, age: 0, hold: 20.0, fade: 6.0, acc: 0, active: true }; emitters.push(em);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + pm(0.2), q = Math.sqrt(R()) * r * 0.85; bank(em, p.x + Math.cos(a) * q, p.z + Math.sin(a) * q, true); }
  }

  /* -------------------- PUFF (one free puff or glow, for the page's own small effects) -------------------- */
  function puff(x, y, z, o = {}) {
    const k = FX_SCALE.v; FX_SCALE.v = 1; const s = o.size || 2, c = { x, y, z, vy: o.rise ?? 1.2, life: o.life || 2, s0: s * 0.8, s1: s * (1 + (o.grow ?? 1.5)), c0: o.color ?? 0x9a958c, alpha: (o.op ?? 0.8), drag: 0.2, wind: 0.5, priority: o.must ? 2 : 0 };
    if (o.add) hot.spawn({ ...c, s0: s * 1.5, wind: 0, tile: T_GLOW, fadeIn: 0 }); else smoke.spawn({ ...c, gy: getH(x, z) }); FX_SCALE.v = k;
  }

  /* -------------------- UPDATE LOOP -------------------- */
  function trail(pr) {                                  // the flight smoke is laid by distance, so it stays one line at any speed
    const step = pr.isMissile ? 1.3 : 2.6, d = _vB.copy(pr.pos).sub(pr.prevPos), L = d.length(); if (L < 1e-4) return; d.multiplyScalar(1 / L); pr.dir.copy(d); pr.gone += L;
    while (pr.gone >= step) { pr.gone -= step; const k = pr.gone + step * 0.5, x = pr.pos.x - d.x * k, y = pr.pos.y - d.y * k, z = pr.pos.z - d.z * k;
      smoke.spawn({ x, y, z, vx: pm(0.12), vy: rr(0.05, 0.3), vz: pm(0.12), life: pr.isMissile ? rr(1.7, 2.4) : 0.3, s0: (pr.isMissile ? 0.3 : 0.12) / FX_SCALE.v, s1: (pr.isMissile ? rr(0.9, 1.7) : 0.22) / FX_SCALE.v, len: step * rr(2, 3.2), rawLen: true, axis: R() < 0.5 ? d : _vS.copy(d).negate(), c0: 0xe2dfd6, c1: 0xd3d0c6, alpha: pr.isMissile ? rr(0.35, 0.5) : 0.14, fadeIn: 0.03, drag: 0.8, wind: 0.3, tile: T_TRAIL, priority: 1 }); }
  }
  function update(dt) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i]; pr.age += step; const k = Math.min(1, pr.age / pr.dur); pr.prevPos.copy(pr.pos); pr.pos.lerpVectors(pr.start, pr.end, k); if (pr.arc) pr.pos.y += Math.sin(k * Math.PI) * pr.arc;
      if (pr.isMissile) { const env = Math.sin(k * Math.PI); pr.pos.addScaledVector(pr.right, Math.sin(pr.age * 9 + pr.wob) * 0.22 * env); pr.pos.y += Math.cos(pr.age * 7 + pr.wob * 1.7) * 0.14 * env; }      // wire-guided wander
      if (pr.isMissile || pr.isShell) trail(pr); else if (pr.pos.distanceToSquared(pr.prevPos) > 1e-6) pr.dir.copy(pr.pos).sub(pr.prevPos).normalize();
      if (k >= 1) { projectiles.splice(i, 1); pr.resolve(); }
    }
    for (let i = emitters.length - 1; i >= 0; i--) {
      const em = emitters[i]; if (!em.active) { emitters.splice(i, 1); continue; }
      if (em.kind === 'burn') {
        em.smokeAcc += step; em.fireAcc += step; em.t += step;
        if (em.smokeAcc >= 0.24) { em.smokeAcc -= 0.24; smoke.spawn({ x: em.x + pm(0.3), y: em.y + 0.35, z: em.z + pm(0.3), vx: pm(0.25), vy: rr(1.9, 3.1), vz: pm(0.25), life: rr(5, 7.4), s0: 0.9, s1: rr(5, 7.6), c0: 0x2e2925, c1: 0x453f39, alpha: 0.78, fadeIn: 0.05, drag: 0.3, wind: 1.1, heat: 0.55, cool: 14, gy: em.gy, priority: 1 }); }
        if (em.fireAcc >= 0.2) { em.fireAcc -= 0.2; const s = 0.85 + 0.3 * Math.sin(em.t * 1.3) * Math.sin(em.t * 0.6), big = rr(1.5, 2.5) * s; smoke.spawn({ x: em.x + pm(0.42), y: em.y + big * 0.34, z: em.z + pm(0.42), vx: pm(0.1), vy: rr(0.1, 0.35), vz: pm(0.1), life: rr(0.8, 1.3), s0: big * 0.8, s1: big, fire: 1, gain: 1, alpha: 0.95, fadeIn: 0.25, drag: 0.6, wind: 0.12, rot: pm(0.16), vrot: pm(0.12), gy: em.gy, priority: 2 }); }
      } else {
        em.age += step; if (em.age >= em.hold + em.fade) { em.active = false; emitters.splice(i, 1); continue; }
        em.strength = em.age < em.hold ? 1 : Math.max(0, 1 - (em.age - em.hold) / em.fade); em.acc += step * (0.4 + 0.6 * em.strength);
        if (em.acc >= 0.28) { em.acc -= 0.28; const a = R() * 6.283, q = Math.sqrt(R()) * em.radius * 0.85; bank(em, em.x + Math.cos(a) * q, em.z + Math.sin(a) * q, false); }
      }
    }
    smoke.step(step); hot.step(step);

    // rounds in flight: a hot streak with a small glow, never thinner than a line on the screen and never a bar in front of the lens
    let n = 0; const cp = _vS.setFromMatrixPosition(camera.matrixWorld), px = Math.tan(((camera.fov || 35) * Math.PI) / 360) * 0.0032;
    for (const pr of projectiles) {
      const p = pr.pos, d = pr.dir, dist = p.distanceTo(cp), fl = 0.9 + 0.2 * R();
      if (pr.isMissile || pr.isShell) { if (n < MAX_PROJ) { _mat.lookAt(p, _vB.copy(p).sub(d), _vUp); _quat.setFromRotationMatrix(_mat); _mat.compose(p, _quat, pr.isMissile ? _vRight.set(1, 1, 0.75) : _vRight.set(1, 1, 0.5)); projMesh.setMatrixAt(n++, _mat); } }
      if (pr.isMissile) { const o = 0.75; hot.put(p.x - d.x * o, p.y - d.y * o, p.z - d.z * o, -99, 4.5, 1.9, 0.5, 1, 0.34 * fl, 0, 1, T_TONGUE, 0, -d.x, -d.y, -d.z, 1.1 * fl); hot.put(p.x - d.x * 0.5, p.y - d.y * 0.5, p.z - d.z * 0.5, -99, 1.5, 0.6, 0.15, 0, Math.max(1.5, dist * px * 9), 0, 0.3 * fl, T_GLOW, 0, 0, 0, 0, 0); }
      else if (!pr.isShell) { const ac = pr.kind === 'autocannon', L = Math.min(ac ? 2.6 : 3.8, 0.4 + p.distanceTo(pr.start)), w = Math.min(Math.max(ac ? 0.13 : 0.2, dist * px * 1.7), dist * 0.02), o = L * 0.5; const g = pr.su ? 0.55 : 0.8;
        hot.put(p.x - d.x * o, p.y - d.y * o, p.z - d.z * o, -99, 5.5, g * 2.6, 0.45, 1, w, 0, 1, T_STREAK, 0, d.x, d.y, d.z, L); hot.put(p.x, p.y, p.z, -99, 1.6, g * 0.7, 0.12, 0, Math.min((ac ? 0.7 : 1.1) + dist * px * 5, dist * 0.09), 0, 0.3, T_GLOW, 0, 0, 0, 0, 0); }
    }
    projMesh.count = n; projMesh.visible = n > 0; if (n) projMesh.instanceMatrix.needsUpdate = true;
    smoke.flush(); hot.flush();
  }

  function stats() { return { live: smoke.count + hot.count, max: MAX_NORMAL + MAX_ADD, normal: smoke.count, additive: hot.count, projectiles: projMesh.count, drawCalls: (smoke.mesh.visible ? 1 : 0) + (hot.mesh.visible ? 1 : 0) + (projMesh.visible ? 1 : 0), maxDrawCalls: 3 }; }

  return { muzzle, tracer, impact, burn, dust, roadDust, smokeScreen, puff, update, stats, atlas, setScale(k) { FX_SCALE.v = k; }, focus(x, y, z, k) { FOCUS.x = x; FOCUS.y = y; FOCUS.z = z; FOCUS.k = k; } };
}
