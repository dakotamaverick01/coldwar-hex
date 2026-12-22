/* ============================================================
   Neon Visual Job 1: Battle Effects Module (Autumn Forge 1985)
   Drop-in pooled particle & projectile FX for Three.js.

   Budget:
     - <= 4 draw calls total (uses 3: normal particles, additive particles, projectiles)
     - <= 600 live particles total (420 normal + 180 additive)
     - Single procedural 256x256 2x2 texture atlas, zero external assets, zero real-time lights.
   ============================================================ */

const MAX_NORMAL = 420;
const MAX_ADD = 180;
const MAX_PROJ = 24;

// Gentle Hof Gap autumn breeze (+x, +z)
const WIND_X = 1.6;
const WIND_Z = 0.7;

function buildAtlasTexture(THREE) {
  const size = 256;
  const half = 128;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Tile 0 (top-left: 0,0 -> UV y 0.5..1): Billowy layered smoke/dust puff
  {
    const cx = 64, cy = 64;
    const blobs = [
      [0, 0, 44, 0.55],
      [-18, -10, 32, 0.45],
      [20, -8, 30, 0.45],
      [-12, 16, 32, 0.42],
      [16, 14, 28, 0.42],
      [2, -20, 26, 0.38],
      [-22, 6, 24, 0.32],
      [24, 4, 22, 0.32],
    ];
    for (const [ox, oy, r, a] of blobs) {
      const g = ctx.createRadialGradient(cx + ox - r * 0.15, cy + oy - r * 0.15, r * 0.1, cx + ox, cy + oy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(232,232,232,${a * 0.72})`);
      g.addColorStop(1, 'rgba(200,200,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tile 1 (top-right: 128,0 -> UV y 0.5..1): Sharp starburst flash (muzzle / sparks / fireball core)
  {
    const cx = half + 64, cy = 64;
    ctx.save();
    ctx.translate(cx, cy);
    // Spiky radial blast rays
    const rays = 10;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2 + (i % 2) * 0.14;
      const len = i % 2 === 0 ? 58 : 42;
      const w = i % 2 === 0 ? 11 : 7;
      ctx.save();
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.45, 'rgba(255,235,190,0.45)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.5);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, w * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Hot circular center
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.4, 'rgba(255,250,225,0.9)');
    core.addColorStop(0.8, 'rgba(255,205,120,0.3)');
    core.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tile 2 (bottom-left: 0,128 -> UV y 0..0.5): Angular dirt clod / debris cluster
  {
    const cx = 64, cy = half + 64;
    ctx.save();
    ctx.translate(cx, cy);
    const drawChunk = (x, y, r, sides, rot, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(245,245,245,${alpha})`;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const rr = r * (0.72 + ((i * 37) % 10) * 0.04);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawChunk(-6, 2, 24, 7, 0.3, 0.96);
    drawChunk(22, -14, 14, 6, 1.1, 0.9);
    drawChunk(-24, -20, 12, 5, 2.2, 0.85);
    drawChunk(16, 22, 13, 6, 0.8, 0.88);
    drawChunk(-20, 24, 10, 5, 1.7, 0.8);
    ctx.restore();
  }

  // Tile 3 (bottom-right: 128,128 -> UV y 0..0.5): Soft radial glow / wisp
  {
    const cx = half + 64, cy = half + 64;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createParticleLayer(THREE, capacity, atlas, additive) {
  const baseQuad = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = baseQuad.index;
  geo.attributes.position = baseQuad.attributes.position;
  geo.attributes.uv = baseQuad.attributes.uv;

  const aPos = new Float32Array(capacity * 3);
  const aColor = new Float32Array(capacity * 3);
  const aParams = new Float32Array(capacity * 4); // size, rot, alpha, tile

  const posAttr = new THREE.InstancedBufferAttribute(aPos, 3);
  const colAttr = new THREE.InstancedBufferAttribute(aColor, 3);
  const parAttr = new THREE.InstancedBufferAttribute(aParams, 4);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  parAttr.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute('aPos', posAttr);
  geo.setAttribute('aColor', colAttr);
  geo.setAttribute('aParams', parAttr);
  geo.instanceCount = 0;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: atlas },
    },
    vertexShader: /* glsl */`
      attribute vec3 aPos;
      attribute vec3 aColor;
      attribute vec4 aParams;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float sz = aParams.x;
        float rot = aParams.y;
        vAlpha = aParams.z;
        float tile = floor(aParams.w + 0.5);
        float c = cos(rot), s = sin(rot);
        vec2 offset = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * sz;
        vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 worldPos = aPos + camRight * offset.x + camUp * offset.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        // Atlas 2x2: tile 0=TL, 1=TR, 2=BL, 3=BR
        float col = mod(tile, 2.0);
        float row = 1.0 - floor(tile * 0.5);
        vUv = (uv + vec2(col, row)) * 0.5;
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float a = tex.a * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(tex.rgb * vColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: !additive,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = additive ? 10 : 8;
  mesh.visible = false;

  // Pre-allocated particle pool (zero per-frame allocations)
  const pool = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      alive: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      age: 0, life: 1,
      s0: 1, s1: 2,
      r0: 1, g0: 1, b0: 1,
      r1: 1, g1: 1, b1: 1,
      alpha: 1, fadeIn: 0.1,
      rot: 0, vrot: 0,
      drag: 0.5, grav: 0, wind: 0,
      tile: 0,
      priority: 0,
    });
  }

  let cursor = 0;

  function spawn(o) {
    // Find dead slot first, else recycle lowest-priority / oldest slot
    let slot = null;
    for (let i = 0; i < capacity; i++) {
      const idx = (cursor + i) % capacity;
      if (!pool[idx].alive) {
        slot = pool[idx];
        cursor = (idx + 1) % capacity;
        break;
      }
    }
    if (!slot) {
      const prio = o.priority ?? 0;
      let bestIdx = -1, bestScore = -1e9;
      for (let i = 0; i < capacity; i++) {
        const p = pool[i];
        if (p.priority > prio) continue;
        const score = (p.age / p.life) - p.priority * 2;
        if (score > bestScore) { bestScore = score; bestIdx = i; }
      }
      if (bestIdx < 0) return;
      slot = pool[bestIdx];
    }

    slot.alive = true;
    slot.x = o.x; slot.y = o.y; slot.z = o.z;
    slot.vx = o.vx || 0; slot.vy = o.vy || 0; slot.vz = o.vz || 0;
    slot.age = 0;
    slot.life = Math.max(0.03, o.life || 1);
    slot.s0 = (o.s0 ?? 1) * FX_SCALE.v;
    slot.s1 = (o.s1 ?? (o.s0 ?? 1) * 2) * FX_SCALE.v;
    const c0 = o.c0 ?? 0xffffff;
    const c1 = o.c1 ?? c0;
    slot.r0 = ((c0 >> 16) & 255) / 255;
    slot.g0 = ((c0 >> 8) & 255) / 255;
    slot.b0 = (c0 & 255) / 255;
    slot.r1 = ((c1 >> 16) & 255) / 255;
    slot.g1 = ((c1 >> 8) & 255) / 255;
    slot.b1 = (c1 & 255) / 255;
    slot.alpha = o.alpha ?? 0.85;
    slot.fadeIn = o.fadeIn ?? 0.1;
    slot.rot = o.rot ?? Math.random() * Math.PI * 2;
    slot.vrot = o.vrot ?? (Math.random() - 0.5) * 1.0;
    slot.drag = o.drag ?? 0.5;
    slot.grav = o.grav ?? 0;
    slot.wind = o.wind ?? 0;
    slot.tile = o.tile ?? 0;
    slot.priority = o.priority ?? 0;
  }

  let liveCount = 0;

  function update(dt) {
    let n = 0;
    for (let i = 0; i < capacity; i++) {
      const p = pool[i];
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        continue;
      }
      const k = p.age / p.life;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp - p.grav * dt;
      p.vz *= damp;

      p.x += (p.vx + WIND_X * p.wind * (0.4 + k * 0.9)) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + WIND_Z * p.wind * (0.4 + k * 0.9)) * dt;
      p.rot += p.vrot * dt;

      // Smooth fade in & out
      let a = p.alpha;
      if (p.fadeIn > 0 && k < p.fadeIn) a *= k / p.fadeIn;
      const out = 1 - k;
      a *= out * (0.5 + 0.5 * out);

      const sz = p.s0 + (p.s1 - p.s0) * Math.pow(k, 0.72);
      const i3 = n * 3, i4 = n * 4;
      aPos[i3] = p.x; aPos[i3 + 1] = p.y; aPos[i3 + 2] = p.z;
      aColor[i3] = p.r0 + (p.r1 - p.r0) * k;
      aColor[i3 + 1] = p.g0 + (p.g1 - p.g0) * k;
      aColor[i3 + 2] = p.b0 + (p.b1 - p.b0) * k;
      aParams[i4] = sz;
      aParams[i4 + 1] = p.rot;
      aParams[i4 + 2] = a;
      aParams[i4 + 3] = p.tile;
      n++;
    }
    liveCount = n;
    geo.instanceCount = n;
    mesh.visible = n > 0;
    if (n > 0) {
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      parAttr.needsUpdate = true;
    }
    return n;
  }

  return { mesh, spawn, update, get count() { return liveCount; } };
}

function createProjectileLayer(THREE) {
  // Elongated diamond bolt oriented along +Z (for Matrix4.lookAt)
  const geo = new THREE.CylinderGeometry(0.03, 0.07, 1.0, 5);   // Claude: halved, read too fat in the close battle cam
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX_PROJ);
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  mesh.count = 0;
  mesh.visible = false;
  // Initialize instanceColor buffer
  const c = new THREE.Color(0xffffff);
  for (let i = 0; i < MAX_PROJ; i++) mesh.setColorAt(i, c);
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

const FX_SCALE = { v: 1 };      // Claude: 0.6 for one vehicle of a platoon, 1 for big moments
export function createFx({ THREE, scene, camera, height }) {
  const getH = typeof height === 'function' ? height : () => 0;
  const atlas = buildAtlasTexture(THREE);
  const normalLayer = createParticleLayer(THREE, MAX_NORMAL, atlas, false);
  const addLayer = createParticleLayer(THREE, MAX_ADD, atlas, true);
  const projMesh = createProjectileLayer(THREE);

  scene.add(normalLayer.mesh);
  scene.add(addLayer.mesh);
  scene.add(projMesh);

  const projectiles = [];
  const emitters = [];

  // Reusable scratch math objects
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _vRight = new THREE.Vector3();
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _vScale = new THREE.Vector3();
  const _mat = new THREE.Matrix4();
  const _quat = new THREE.Quaternion();
  const _col = new THREE.Color();

  const toV3 = (p, out) => {
    if (!p) return out.set(0, 0, 0);
    return out.set(p.x || 0, p.y || 0, p.z || 0);
  };

  const normDir = (d, out) => {
    toV3(d, out);
    if (out.lengthSq() < 1e-6) out.set(1, 0, 0);
    else out.normalize();
    return out;
  };

  /* -------------------- MUZZLE -------------------- */
  function muzzle(pos, dir, kind = 'tank') {
    const p = toV3(pos, _vA);
    const d = normDir(dir, _vB);
    _vRight.crossVectors(d, _vUp);
    if (_vRight.lengthSq() < 1e-4) _vRight.set(0, 0, 1);
    else _vRight.normalize();
    const gy = getH(p.x, p.z);

    if (kind === 'tank') {
      // Sharp yellow-white flash + fake glow
      addLayer.spawn({
        x: p.x + d.x * 0.4, y: p.y + d.y * 0.4, z: p.z + d.z * 0.4,
        vx: d.x * 4, vy: d.y * 4, vz: d.z * 4,
        life: 0.14, s0: 2.2, s1: 5.4, c0: 0xffffe8, c1: 0xff9a28,
        alpha: 1.0, fadeIn: 0.05, tile: 1, drag: 6, priority: 3,
      });
      addLayer.spawn({
        x: p.x + d.x * 1.4, y: p.y + d.y * 1.4, z: p.z + d.z * 1.4,
        vx: d.x * 12, vy: d.y * 12, vz: d.z * 12,
        life: 0.12, s0: 1.5, s1: 3.2, c0: 0xfff5cc, c1: 0xff6e18,
        alpha: 0.95, fadeIn: 0.05, tile: 1, drag: 5, priority: 3,
      });
      // Fake additive ground/turret glow
      addLayer.spawn({
        x: p.x + d.x * 0.8, y: Math.max(gy + 0.6, p.y - 0.2), z: p.z + d.z * 0.8,
        life: 0.18, s0: 6.5, s1: 9.0, c0: 0xffc864, c1: 0xff6818,
        alpha: 0.45, fadeIn: 0.05, tile: 3, drag: 2, priority: 2,
      });
      // Propellant gunsmoke forward
      for (let i = 0; i < 6; i++) {
        const sp = 6 + Math.random() * 10;
        normalLayer.spawn({
          x: p.x + d.x * (0.6 + i * 0.35), y: p.y + (Math.random() - 0.5) * 0.3, z: p.z + d.z * (0.6 + i * 0.35),
          vx: d.x * sp + (Math.random() - 0.5) * 2.5,
          vy: 0.6 + Math.random() * 1.4,
          vz: d.z * sp + (Math.random() - 0.5) * 2.5,
          life: 1.5 + Math.random() * 1.0, s0: 1.2, s1: 4.5 + Math.random() * 2,
          c0: 0xcfc9be, c1: 0x9b9589, alpha: 0.58, fadeIn: 0.08, drag: 2.2, wind: 0.6, tile: 0, priority: 1,
        });
      }
      // Ring of dust kicked up around the firing tank
      const ringCount = 12;
      const cx = p.x - d.x * 1.6, cz = p.z - d.z * 1.6;
      for (let i = 0; i < ringCount; i++) {
        const ang = (i / ringCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const rx = Math.cos(ang), rz = Math.sin(ang);
        const rad = 2.2 + Math.random() * 1.2;
        const px = cx + rx * rad, pz = cz + rz * rad;
        normalLayer.spawn({
          x: px, y: getH(px, pz) + 0.45, z: pz,
          vx: rx * (4.5 + Math.random() * 2.5), vy: 0.7 + Math.random() * 0.8, vz: rz * (4.5 + Math.random() * 2.5),
          life: 2.1 + Math.random() * 1.1, s0: 1.8, s1: 5.2 + Math.random() * 1.8,
          c0: 0xb6a384, c1: 0x9b8c72, alpha: 0.52, fadeIn: 0.12, drag: 1.7, wind: 0.5, tile: 0, priority: 1,
        });
      }
    } else if (kind === 'autocannon') {
      addLayer.spawn({
        x: p.x + d.x * 0.3, y: p.y + d.y * 0.3, z: p.z + d.z * 0.3,
        vx: d.x * 3, vy: d.y * 3, vz: d.z * 3,
        life: 0.09, s0: 1.2, s1: 2.5, c0: 0xfff5c0, c1: 0xff8020,
        alpha: 0.95, fadeIn: 0.05, tile: 1, drag: 6, priority: 2,
      });
      for (let i = 0; i < 2; i++) {
        normalLayer.spawn({
          x: p.x + d.x * 0.5, y: p.y, z: p.z + d.z * 0.5,
          vx: d.x * (4 + Math.random() * 4) + (Math.random() - 0.5),
          vy: 0.5 + Math.random() * 0.8,
          vz: d.z * (4 + Math.random() * 4) + (Math.random() - 0.5),
          life: 0.8 + Math.random() * 0.5, s0: 0.7, s1: 2.1,
          c0: 0xd5d0c4, c1: 0xa6a198, alpha: 0.42, fadeIn: 0.1, drag: 2.4, wind: 0.5, tile: 0,
        });
      }
    } else if (kind === 'missile') {
      // Launch igniter flash + heavy white-grey backblast puff
      addLayer.spawn({
        x: p.x, y: p.y, z: p.z,
        life: 0.16, s0: 1.8, s1: 3.4, c0: 0xfff0c0, c1: 0xff7a20,
        alpha: 0.9, fadeIn: 0.05, tile: 3, drag: 3, priority: 2,
      });
      for (let i = 0; i < 7; i++) {
        const back = -(2.5 + Math.random() * 6);
        normalLayer.spawn({
          x: p.x - d.x * (0.4 + Math.random() * 0.6), y: p.y + (Math.random() - 0.5) * 0.3, z: p.z - d.z * (0.4 + Math.random() * 0.6),
          vx: d.x * back + (Math.random() - 0.5) * 2.2,
          vy: 0.6 + Math.random() * 1.4,
          vz: d.z * back + (Math.random() - 0.5) * 2.2,
          life: 2.0 + Math.random() * 1.2, s0: 1.1, s1: 4.4,
          c0: 0xe6e4dc, c1: 0xbcbab0, alpha: 0.68, fadeIn: 0.08, drag: 1.8, wind: 0.7, tile: 0, priority: 1,
        });
      }
    } else if (kind === 'mortar') {
      addLayer.spawn({
        x: p.x, y: p.y + 0.5, z: p.z,
        vy: 6, life: 0.14, s0: 1.6, s1: 3.8, c0: 0xfff2c0, c1: 0xff8c28,
        alpha: 0.95, fadeIn: 0.05, tile: 1, drag: 4, priority: 2,
      });
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        normalLayer.spawn({
          x: p.x + Math.cos(ang) * 0.5, y: p.y + 0.4, z: p.z + Math.sin(ang) * 0.5,
          vx: Math.cos(ang) * 2.4, vy: 3.5 + Math.random() * 2.5, vz: Math.sin(ang) * 2.4,
          life: 1.8 + Math.random() * 0.9, s0: 1.0, s1: 3.8,
          c0: 0xdad7cf, c1: 0xa8a49c, alpha: 0.58, fadeIn: 0.1, drag: 1.9, wind: 0.6, tile: 0,
        });
      }
    } else {
      // 'howitzer': huge flash, side muzzle-brake jets, heavy dust ring
      addLayer.spawn({
        x: p.x + d.x * 0.6, y: p.y + d.y * 0.6, z: p.z + d.z * 0.6,
        vx: d.x * 5, vy: d.y * 5, vz: d.z * 5,
        life: 0.2, s0: 3.0, s1: 7.4, c0: 0xffffe8, c1: 0xff7018,
        alpha: 1.0, fadeIn: 0.05, tile: 1, drag: 5, priority: 3,
      });
      // Side muzzle-brake blasts
      for (const sgn of [-1, 1]) {
        addLayer.spawn({
          x: p.x + _vRight.x * sgn * 0.8, y: p.y, z: p.z + _vRight.z * sgn * 0.8,
          vx: _vRight.x * sgn * 10, vy: 0.5, vz: _vRight.z * sgn * 10,
          life: 0.14, s0: 1.8, s1: 4.2, c0: 0xffefc0, c1: 0xff6e18,
          alpha: 0.9, fadeIn: 0.05, tile: 1, drag: 5, priority: 3,
        });
        for (let i = 0; i < 4; i++) {
          normalLayer.spawn({
            x: p.x + _vRight.x * sgn * 1.0, y: p.y, z: p.z + _vRight.z * sgn * 1.0,
            vx: _vRight.x * sgn * (7 + Math.random() * 6) + d.x * 2,
            vy: 0.8 + Math.random() * 1.5,
            vz: _vRight.z * sgn * (7 + Math.random() * 6) + d.z * 2,
            life: 2.2 + Math.random() * 1.2, s0: 1.6, s1: 5.8,
            c0: 0xd0cac0, c1: 0x999286, alpha: 0.6, fadeIn: 0.08, drag: 2.0, wind: 0.6, tile: 0, priority: 1,
          });
        }
      }
      // Heavy ground dust ring
      const ringCount = 14;
      for (let i = 0; i < ringCount; i++) {
        const ang = (i / ringCount) * Math.PI * 2;
        const rx = Math.cos(ang), rz = Math.sin(ang);
        const px = p.x + rx * 2.8, pz = p.z + rz * 2.8;
        normalLayer.spawn({
          x: px, y: getH(px, pz) + 0.5, z: pz,
          vx: rx * 6.5, vy: 1.0 + Math.random() * 0.9, vz: rz * 6.5,
          life: 2.5 + Math.random() * 1.2, s0: 2.2, s1: 6.8,
          c0: 0xb6a180, c1: 0x98886e, alpha: 0.56, fadeIn: 0.12, drag: 1.6, wind: 0.5, tile: 0, priority: 1,
        });
      }
    }
  }

  /* -------------------- TRACER / PROJECTILE -------------------- */
  function tracer(from, to, kind = 'tank', side = 'US', seconds) {
    const a = toV3(from, new THREE.Vector3());
    const b = toV3(to, new THREE.Vector3());
    const isShell = kind === 'shell' || kind === 'mortar' || kind === 'howitzer';
    const isMissile = kind === 'missile';

    let start = a;
    if (isShell) {
      // Drop steeply from high altitude onto target
      start = b.clone();
      start.y += kind === 'mortar' ? 54 : 68;
      start.x += (a.x - b.x) * 0.14;
      start.z += (a.z - b.z) * 0.14;
    }

    const dist = start.distanceTo(b);
    let dur = seconds;
    if (!dur || dur <= 0) {
      if (isMissile) dur = Math.max(0.95, Math.min(3.2, dist / 46));
      else if (isShell) dur = 0.95;
      else if (kind === 'autocannon') dur = Math.max(0.18, Math.min(0.65, dist / 220));
      else dur = Math.max(0.22, Math.min(0.72, dist / 270));
    }

    return new Promise((resolve) => {
      const dir = b.clone().sub(start).normalize();
      const right = new THREE.Vector3().crossVectors(dir, _vUp);
      if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
      else right.normalize();

      const color = isMissile
        ? 0x454a3e
        : isShell
          ? 0xffe29a
          : (side === 'SU' ? 0xff5a22 : 0xff7b29);

      const scale = isMissile
        ? new THREE.Vector3(1.1, 1.1, 1.35)
        : isShell
          ? new THREE.Vector3(1.1, 1.1, 3.2)
          : kind === 'autocannon'
            ? new THREE.Vector3(0.75, 0.75, Math.min(5.2, dist * 0.22))
            : new THREE.Vector3(1.05, 1.05, Math.min(8.5, dist * 0.28));

      projectiles.push({
        start,
        end: b,
        right,
        kind,
        isMissile,
        isShell,
        color,
        scale,
        age: 0,
        dur,
        arc: isMissile ? 1.4 : isShell ? 0 : Math.min(1.8, dist * 0.012),
        wobblePhase: Math.random() * Math.PI * 2,
        trailAcc: 0,
        prevPos: start.clone(),
        pos: start.clone(),
        resolve,
      });
    });
  }

  /* -------------------- IMPACT -------------------- */
  function impact(pos, result = 'miss') {
    const p = toV3(pos, _vA);
    const gy = getH(p.x, p.z);
    const iy = Math.max(gy + 0.15, p.y);

    if (result === 'miss') {
      // Brief ground flash + dirt spray fountain + billowing tan dust
      addLayer.spawn({
        x: p.x, y: iy + 0.4, z: p.z,
        life: 0.14, s0: 2.0, s1: 4.0, c0: 0xffe8b0, c1: 0xd98a3c,
        alpha: 0.8, fadeIn: 0.05, tile: 1, drag: 3, priority: 2,
      });
      // Dirt clods arcing upward with gravity
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 5.2;
        normalLayer.spawn({
          x: p.x + (Math.random() - 0.5) * 0.8, y: iy + 0.3, z: p.z + (Math.random() - 0.5) * 0.8,
          vx: Math.cos(ang) * spd, vy: 6.5 + Math.random() * 8.5, vz: Math.sin(ang) * spd,
          life: 1.0 + Math.random() * 0.65, s0: 0.55 + Math.random() * 0.45, s1: 0.9,
          c0: 0x5c4732, c1: 0x463626, alpha: 0.92, fadeIn: 0.04, drag: 0.35, grav: 16, tile: 2, priority: 1,
        });
      }
      // Tan earth dust plume
      for (let i = 0; i < 10; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * 1.4;
        normalLayer.spawn({
          x: p.x + Math.cos(ang) * r, y: iy + 0.5 + i * 0.25, z: p.z + Math.sin(ang) * r,
          vx: Math.cos(ang) * (1.2 + Math.random() * 2.4),
          vy: 2.2 + Math.random() * 3.8,
          vz: Math.sin(ang) * (1.2 + Math.random() * 2.4),
          life: 2.4 + Math.random() * 1.4, s0: 1.6, s1: 5.8 + Math.random() * 2.2,
          c0: 0xa68e6c, c1: 0x8d7b60, alpha: 0.66, fadeIn: 0.08, drag: 1.3, wind: 0.6, tile: 0, priority: 1,
        });
      }
    } else if (result === 'hit') {
      // Armor-piercing hit: hot flash + bright metal sparks + dark smoke
      addLayer.spawn({
        x: p.x, y: iy + 0.6, z: p.z,
        life: 0.22, s0: 2.6, s1: 6.4, c0: 0xffffe0, c1: 0xff6a14,
        alpha: 1.0, fadeIn: 0.05, tile: 1, drag: 4, priority: 3,
      });
      addLayer.spawn({
        x: p.x, y: iy + 0.6, z: p.z,
        life: 0.28, s0: 5.5, s1: 9.0, c0: 0xffb850, c1: 0xff4808,
        alpha: 0.55, fadeIn: 0.05, tile: 3, drag: 2, priority: 2,
      });
      // Shower of hot sparks
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 5.0 + Math.random() * 11.0;
        addLayer.spawn({
          x: p.x, y: iy + 0.6, z: p.z,
          vx: Math.cos(ang) * spd, vy: 3.5 + Math.random() * 8.0, vz: Math.sin(ang) * spd,
          life: 0.4 + Math.random() * 0.45, s0: 0.45 + Math.random() * 0.3, s1: 0.18,
          c0: 0xfff2b0, c1: 0xff5a12, alpha: 1.0, fadeIn: 0.03, drag: 0.6, grav: 15, tile: 1, priority: 2,
        });
      }
      // Dark impact smoke
      for (let i = 0; i < 9; i++) {
        normalLayer.spawn({
          x: p.x + (Math.random() - 0.5) * 1.4, y: iy + 0.6 + Math.random() * 0.8, z: p.z + (Math.random() - 0.5) * 1.4,
          vx: (Math.random() - 0.5) * 2.6, vy: 2.0 + Math.random() * 2.8, vz: (Math.random() - 0.5) * 2.6,
          life: 2.8 + Math.random() * 1.4, s0: 1.4, s1: 5.4,
          c0: 0x3b3835, c1: 0x262422, alpha: 0.78, fadeIn: 0.08, drag: 1.1, wind: 0.7, tile: 0, priority: 2,
        });
      }
    } else {
      // 'kill': short orange fireball, flying debris, dust ring, rising black smoke column
      addLayer.spawn({
        x: p.x, y: iy + 1.0, z: p.z,
        vy: 1.8, life: 0.48, s0: 3.2, s1: 9.8, c0: 0xffffd8, c1: 0xff4c08,
        alpha: 1.0, fadeIn: 0.05, tile: 1, drag: 2.2, priority: 3,
      });
      for (let i = 0; i < 5; i++) {
        addLayer.spawn({
          x: p.x + (Math.random() - 0.5) * 1.8, y: iy + 0.8 + Math.random() * 1.4, z: p.z + (Math.random() - 0.5) * 1.8,
          vx: (Math.random() - 0.5) * 3.5, vy: 2.5 + Math.random() * 3.8, vz: (Math.random() - 0.5) * 3.5,
          life: 0.55 + Math.random() * 0.45, s0: 2.2, s1: 6.4, c0: 0xffc850, c1: 0xc82800,
          alpha: 0.92, fadeIn: 0.06, tile: 0, drag: 1.8, priority: 3,
        });
      }
      // Fake additive illumination halo
      addLayer.spawn({
        x: p.x, y: iy + 1.2, z: p.z,
        life: 0.55, s0: 10.0, s1: 15.0, c0: 0xff9a30, c1: 0xb82200,
        alpha: 0.55, fadeIn: 0.05, tile: 3, drag: 1.5, priority: 2,
      });
      // Hot sparks & embers
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4.5 + Math.random() * 10.5;
        addLayer.spawn({
          x: p.x, y: iy + 1.0, z: p.z,
          vx: Math.cos(ang) * spd, vy: 5.5 + Math.random() * 9.5, vz: Math.sin(ang) * spd,
          life: 0.6 + Math.random() * 0.65, s0: 0.55, s1: 0.2,
          c0: 0xffea9a, c1: 0xff4008, alpha: 1.0, fadeIn: 0.04, drag: 0.5, grav: 14, tile: 1, priority: 2,
        });
      }
      // Flying dark debris chunks
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 3.2 + Math.random() * 7.8;
        normalLayer.spawn({
          x: p.x + (Math.random() - 0.5) * 1.2, y: iy + 0.9, z: p.z + (Math.random() - 0.5) * 1.2,
          vx: Math.cos(ang) * spd, vy: 7.5 + Math.random() * 10.0, vz: Math.sin(ang) * spd,
          life: 1.2 + Math.random() * 0.8, s0: 0.55 + Math.random() * 0.5, s1: 0.65,
          c0: 0x262422, c1: 0x181716, alpha: 0.96, fadeIn: 0.03, drag: 0.25, grav: 16, vrot: (Math.random() - 0.5) * 8, tile: 2, priority: 2,
        });
      }
      // Thick black rising smoke column
      for (let i = 0; i < 14; i++) {
        normalLayer.spawn({
          x: p.x + (Math.random() - 0.5) * 1.8, y: iy + 0.8 + i * 0.45, z: p.z + (Math.random() - 0.5) * 1.8,
          vx: (Math.random() - 0.5) * 1.8, vy: 2.8 + Math.random() * 2.4, vz: (Math.random() - 0.5) * 1.8,
          life: 4.5 + Math.random() * 2.5, s0: 2.2, s1: 8.6 + Math.random() * 3.0,
          c0: 0x22201e, c1: 0x141312, alpha: 0.88, fadeIn: 0.08, drag: 0.7, wind: 0.95, tile: 0, priority: 2,
        });
      }
    }
  }

  /* -------------------- BURN (WRECK FIRE + SMOKE) -------------------- */
  function burn(pos) {
    const p = toV3(pos, new THREE.Vector3());
    const em = {
      kind: 'burn',
      x: p.x,
      y: Math.max(getH(p.x, p.z) + 0.5, p.y),
      z: p.z,
      active: true,
      smokeAcc: 0.3,
      fireAcc: 0.1,
    };
    emitters.push(em);
    return {
      stop() { em.active = false; },
    };
  }

  /* -------------------- DUST (MOVING VEHICLE) -------------------- */
  function dust(pos, dir, onRoad = false) {
    // Almost none on roads, light billowing trail on fields
    if (onRoad === true || onRoad === 'road') {
      if (Math.random() > 0.16) return;
      const p = toV3(pos, _vA);
      const d = normDir(dir, _vB);
      normalLayer.spawn({
        x: p.x - d.x * 1.2 + (Math.random() - 0.5) * 0.6,
        y: getH(p.x, p.z) + 0.35,
        z: p.z - d.z * 1.2 + (Math.random() - 0.5) * 0.6,
        vx: -d.x * 0.8, vy: 0.35, vz: -d.z * 0.8,
        life: 0.9 + Math.random() * 0.4, s0: 0.7, s1: 1.9,
        c0: 0xb0a99c, c1: 0x9c968a, alpha: 0.22, fadeIn: 0.15, drag: 1.5, wind: 0.35, tile: 0,
      });
      return;
    }

    const p = toV3(pos, _vA);
    const d = normDir(dir, _vB);
    _vRight.crossVectors(d, _vUp);
    if (_vRight.lengthSq() < 1e-4) _vRight.set(0, 0, 1);
    else _vRight.normalize();

    // Two light track-wake puffs
    for (const sgn of [-0.65, 0.65]) {
      const px = p.x - d.x * 1.3 + _vRight.x * sgn + (Math.random() - 0.5) * 0.35;
      const pz = p.z - d.z * 1.3 + _vRight.z * sgn + (Math.random() - 0.5) * 0.35;
      normalLayer.spawn({
        x: px, y: getH(px, pz) + 0.4, z: pz,
        vx: -d.x * (0.9 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6,
        vy: 0.45 + Math.random() * 0.55,
        vz: -d.z * (0.9 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6,
        life: 1.8 + Math.random() * 1.0, s0: 1.0, s1: 3.6 + Math.random() * 1.2,
        c0: 0xb9a482, c1: 0x9f8f74, alpha: 0.42, fadeIn: 0.14, drag: 1.3, wind: 0.45, tile: 0,
      });
    }
  }

  /* -------------------- SMOKE SCREEN -------------------- */
  function smokeScreen(pos, radius = 9) {
    const p = toV3(pos, new THREE.Vector3());
    const r = Math.max(3, radius || 9);
    const em = {
      kind: 'smokeScreen',
      x: p.x,
      z: p.z,
      radius: r,
      age: 0,
      hold: 20.0,
      fade: 6.0,
      acc: 0,
      active: true,
    };
    emitters.push(em);

    // Initial white-grey mortar burst so screen blooms quickly
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const rr = Math.sqrt(Math.random()) * r * 0.85;
      const px = p.x + Math.cos(ang) * rr;
      const pz = p.z + Math.sin(ang) * rr;
      normalLayer.spawn({
        x: px, y: getH(px, pz) + 1.0 + Math.random() * 1.2, z: pz,
        vx: Math.cos(ang) * 1.4, vy: 1.0 + Math.random() * 1.0, vz: Math.sin(ang) * 1.4,
        life: 5.5 + Math.random() * 2.5, s0: 2.8, s1: 9.2 + Math.random() * 2.5,
        c0: 0xe8e8e2, c1: 0xd0d2cc, alpha: 0.72, fadeIn: 0.14, drag: 1.1, wind: 0.35, tile: 0, priority: 1,
      });
    }
  }

  /* -------------------- UPDATE LOOP -------------------- */
  function update(dt) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);

    // 1. Update active projectiles
    let projCount = 0;
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.age += step;
      const k = Math.min(1, pr.age / pr.dur);
      pr.prevPos.copy(pr.pos);
      pr.pos.lerpVectors(pr.start, pr.end, k);

      if (pr.arc) {
        pr.pos.y += Math.sin(k * Math.PI) * pr.arc;
      }
      if (pr.isMissile) {
        // Subtle wire-guided ATGM wobble (damped at launch & terminal approach)
        const env = Math.sin(k * Math.PI);
        const w1 = Math.sin(pr.age * 13.0 + pr.wobblePhase) * 0.48 * env;
        const w2 = Math.cos(pr.age * 9.5 + pr.wobblePhase * 1.7) * 0.28 * env;
        pr.pos.addScaledVector(pr.right, w1);
        pr.pos.y += w2;

        // Thin smoke trail + bright rocket exhaust glow
        pr.trailAcc += step;
        while (pr.trailAcc >= 0.025) {
          pr.trailAcc -= 0.025;
          normalLayer.spawn({
            x: pr.pos.x, y: pr.pos.y, z: pr.pos.z,
            vx: (Math.random() - 0.5) * 0.4, vy: 0.25 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.4,
            life: 1.6 + Math.random() * 0.7, s0: 0.42, s1: 1.85,
            c0: 0xe6e4dc, c1: 0xc2c0b8, alpha: 0.54, fadeIn: 0.08, drag: 0.8, wind: 0.4, tile: 0, priority: 1,
          });
          addLayer.spawn({
            x: pr.pos.x, y: pr.pos.y, z: pr.pos.z,
            life: 0.08, s0: 1.05, s1: 0.4, c0: 0xfff0b0, c1: 0xff6e18,
            alpha: 0.95, fadeIn: 0.05, tile: 3, drag: 2, priority: 2,
          });
        }
      } else if (!pr.isShell) {
        // Fast tracer subtle warm glow wake
        pr.trailAcc += step;
        if (pr.trailAcc >= 0.025) {
          pr.trailAcc = 0;
          addLayer.spawn({
            x: pr.pos.x, y: pr.pos.y, z: pr.pos.z,
            life: 0.09, s0: 0.95, s1: 0.35, c0: pr.color, c1: 0xff4510,
            alpha: 0.65, fadeIn: 0.05, tile: 3, drag: 2,
          });
        }
      } else {
        // Falling shell faint streak wisp
        pr.trailAcc += step;
        if (pr.trailAcc >= 0.04) {
          pr.trailAcc = 0;
          normalLayer.spawn({
            x: pr.pos.x, y: pr.pos.y, z: pr.pos.z,
            life: 0.7, s0: 0.45, s1: 1.4, c0: 0xd8d5cd, c1: 0xb0ada5,
            alpha: 0.35, fadeIn: 0.1, drag: 0.8, wind: 0.3, tile: 0,
          });
        }
      }

      if (k >= 1) {
        projectiles.splice(i, 1);
        pr.resolve();
        continue;
      }

      if (projCount < MAX_PROJ) {
        // Orient bolt along instantaneous travel direction
        const look = _vA.copy(pr.pos).sub(pr.prevPos);
        if (look.lengthSq() < 1e-6) look.copy(pr.end).sub(pr.start);
        look.normalize();
        _mat.lookAt(pr.pos, _vB.copy(pr.pos).sub(look), _vUp);
        _quat.setFromRotationMatrix(_mat);
        _vScale.copy(pr.scale);
        _mat.compose(pr.pos, _quat, _vScale);
        projMesh.setMatrixAt(projCount, _mat);
        _col.setHex(pr.color);
        projMesh.setColorAt(projCount, _col);
        projCount++;
      }
    }
    projMesh.count = projCount;
    projMesh.visible = projCount > 0;
    if (projCount > 0) {
      projMesh.instanceMatrix.needsUpdate = true;
      if (projMesh.instanceColor) projMesh.instanceColor.needsUpdate = true;
    }

    // 2. Update long-lived emitters (wreck burns & mortar smoke screens)
    for (let i = emitters.length - 1; i >= 0; i--) {
      const em = emitters[i];
      if (!em.active) {
        emitters.splice(i, 1);
        continue;
      }
      if (em.kind === 'burn') {
        em.smokeAcc += step;
        em.fireAcc += step;
        if (em.smokeAcc >= 0.24) {
          em.smokeAcc -= 0.24;
          // Thick black smoke column leaning with wind
          normalLayer.spawn({
            x: em.x + (Math.random() - 0.5) * 0.9,
            y: em.y + 0.5,
            z: em.z + (Math.random() - 0.5) * 0.9,
            vx: (Math.random() - 0.5) * 0.4,
            vy: 2.3 + Math.random() * 1.1,
            vz: (Math.random() - 0.5) * 0.4,
            life: 5.5 + Math.random() * 2.2,
            s0: 1.5, s1: 7.4 + Math.random() * 2.4,
            c0: 0x1e1c1a, c1: 0x101010,
            alpha: 0.84, fadeIn: 0.1, drag: 0.35, wind: 1.15, tile: 0, priority: 1,
          });
        }
        if (em.fireAcc >= 0.11) {
          em.fireAcc -= 0.11;
          addLayer.spawn({
            x: em.x + (Math.random() - 0.5) * 0.75,
            y: em.y + 0.35 + Math.random() * 0.35,
            z: em.z + (Math.random() - 0.5) * 0.75,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 1.8 + Math.random() * 1.8,
            vz: (Math.random() - 0.5) * 0.6,
            life: 0.35 + Math.random() * 0.3,
            s0: 1.3 + Math.random() * 0.7, s1: 2.6,
            c0: 0xffd260, c1: 0xd93608,
            alpha: 0.85, fadeIn: 0.1, drag: 0.8, wind: 0.3, tile: 0, priority: 1,
          });
        }
      } else if (em.kind === 'smokeScreen') {
        em.age += step;
        const total = em.hold + em.fade;
        if (em.age >= total) {
          em.active = false;
          emitters.splice(i, 1);
          continue;
        }
        const strength = em.age < em.hold ? 1.0 : Math.max(0, 1 - (em.age - em.hold) / em.fade);
        em.acc += step * (0.4 + 0.6 * strength);
        const interval = 0.28;
        if (em.acc >= interval) {
          em.acc -= interval;
          const ang = Math.random() * Math.PI * 2;
          const rr = Math.sqrt(Math.random()) * em.radius * 0.85;
          const px = em.x + Math.cos(ang) * rr;
          const pz = em.z + Math.sin(ang) * rr;
          normalLayer.spawn({
            x: px, y: getH(px, pz) + 0.8 + Math.random() * 1.4, z: pz,
            vx: (Math.random() - 0.5) * 0.7,
            vy: 0.65 + Math.random() * 0.55,
            vz: (Math.random() - 0.5) * 0.7,
            life: 6.2 + Math.random() * 2.5,
            s0: 3.2, s1: 9.8 + Math.random() * 2.6,
            c0: 0xe6e7e0, c1: 0xc8cbc5,
            alpha: 0.68 * strength, fadeIn: 0.18, drag: 0.6, wind: 0.38, tile: 0, priority: 1,
          });
        }
      }
    }

    // 3. Update particle pools
    normalLayer.update(step);
    addLayer.update(step);
  }

  function stats() {
    const live = normalLayer.count + addLayer.count;
    const drawCalls = (normalLayer.mesh.visible ? 1 : 0) + (addLayer.mesh.visible ? 1 : 0) + (projMesh.visible ? 1 : 0);
    return {
      live,
      max: MAX_NORMAL + MAX_ADD,
      normal: normalLayer.count,
      additive: addLayer.count,
      projectiles: projMesh.count,
      drawCalls,
      maxDrawCalls: 3,
    };
  }

  return {
    muzzle,
    tracer,
    impact,
    burn,
    dust,
    smokeScreen,
    update,
    stats,
    setScale(k) { FX_SCALE.v = k; },
  };
}
