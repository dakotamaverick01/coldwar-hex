/* Soviet and Polish Cold War warships (Autumn Forge, October 1985).
   Preview in neon/warships.html.
   Exports: WARSHIP_LIMITS, WARSHIP_NAMES, buildWarshipGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), bow toward +z.
   Metres, y up, waterline at y = 0, hull extends 2 m below y = 0, outward-wound faces. */

export const WARSHIP_LIMITS = {
  osa_boat: 1300,
  osa_boat_far: 120,
  osa_boat_wreck: 900,
  nanuchka: 1400,
  nanuchka_far: 120,
  krivak: 1800,
  krivak_far: 120,
  krivak_wreck: 900,
  polnocny: 1500,
  polnocny_far: 120,
  polnocny_wreck: 900,
  minesweeper_su: 1200,
  minesweeper_su_far: 120,
};

export const WARSHIP_NAMES = Object.keys(WARSHIP_LIMITS);

// Muted 1985 Baltic / Soviet & Polish naval palette
const C = {
  HULL: 0x646f74,
  HULL_M: 0x586368,
  HULL_D: 0x475156,
  HULL_L: 0x798489,
  SUPER: 0x6c777c,
  SUPER_L: 0x808b90,
  SUPER_D: 0x4f595e,
  DECK: 0x6b4237,
  DECK_D: 0x53332a,
  DECK_L: 0x7c4e41,
  WATERLINE: 0x24292c,
  BOOT: 0x4d2a24,
  STEEL: 0x474e52,
  STEEL_D: 0x2d3236,
  STEEL_L: 0x677075,
  GLASS: 0x1f2d36,
  WHITE: 0xc2c0b6,
  WHITE_D: 0x9fa097,
  RADOME: 0xaeb2ae,
  RADOME_D: 0x8a8f8c,
  RUST: 0x664131,
  RUST_D: 0x4b2e22,
  CHAR: 0x22201e,
  CHAR_L: 0x35312e,
  SCORCH: 0x403630,
  BRASS: 0x8a7954,
  LIFE_OR: 0x9b5334,
  CABLE: 0x3a3d3f,
};

function makeBuilder(THREE) {
  const pos = [], nor = [], col = [];
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), vn = new THREE.Vector3();
  const cCache = new Map();
  const color = (hex) => {
    let c = cCache.get(hex);
    if (!c) { c = new THREE.Color(hex); cCache.set(hex, c); }
    return c;
  };

  function tri(a, b, c, hex) {
    v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    v2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vn.crossVectors(v1, v2);
    const len = vn.length();
    if (len < 1e-8) return;
    vn.divideScalar(len);
    const cc = color(hex);
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]);
      nor.push(vn.x, vn.y, vn.z);
      col.push(cc.r, cc.g, cc.b);
    }
  }

  function quad(a, b, c, d, hex) { tri(a, b, c, hex); tri(a, c, d, hex); }

  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false, topHex = null) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex ?? hex);
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }

  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex, topHex = null) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const cx0 = Math.cos(rx), sx0 = Math.sin(rx);
    const cy0 = Math.cos(ry), sy0 = Math.sin(ry);
    const cz0 = Math.cos(rz), sz0 = Math.sin(rz);
    const xf = (x, y, z) => {
      const x1 = x * cz0 - y * sz0, y1 = x * sz0 + y * cz0, z1 = z;
      const y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0, x2 = x1;
      const x3 = x2 * cy0 + z2 * sy0, z3 = -x2 * sy0 + z2 * cy0, y3 = y2;
      return [cx + x3, cy + y3, cz + z3];
    };
    const p = [
      xf(-hx, -hy, hz), xf(hx, -hy, hz), xf(hx, hy, hz), xf(-hx, hy, hz),
      xf(-hx, -hy, -hz), xf(hx, -hy, -hz), xf(hx, hy, -hz), xf(-hx, hy, -hz),
    ];
    quad(p[0], p[1], p[2], p[3], hex);
    quad(p[5], p[4], p[7], p[6], hex);
    quad(p[1], p[5], p[6], p[2], hex);
    quad(p[4], p[0], p[3], p[7], hex);
    quad(p[3], p[2], p[6], p[7], topHex ?? hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

  function cylY(cx, y0, cz, r0, r1, h, n, hex, capTop = true, capBot = false, topHex = null) {
    const y1 = y0 + h;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + r0 * c0, y0, cz + r0 * s0];
      const p10 = [cx + r0 * c1, y0, cz + r0 * s1];
      const p11 = [cx + r1 * c1, y1, cz + r1 * s1];
      const p01 = [cx + r1 * c0, y1, cz + r1 * s0];
      quad(p10, p00, p01, p11, hex);
      if (capTop && r1 > 1e-4) tri([cx, y1, cz], p11, p01, topHex ?? hex);
      if (capBot && r0 > 1e-4) tri([cx, y0, cz], p00, p10, hex);
    }
  }

  function cylZ(cx, cy, cz, r0, r1, len, n, hex, capFront = true, capBack = true) {
    const z0 = cz - len / 2, z1 = cz + len / 2;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + r0 * c0, cy + r0 * s0, z0];
      const p10 = [cx + r0 * c1, cy + r0 * s1, z0];
      const p11 = [cx + r1 * c1, cy + r1 * s1, z1];
      const p01 = [cx + r1 * c0, cy + r1 * s0, z1];
      quad(p00, p10, p11, p01, hex);
      if (capFront && r1 > 1e-4) tri([cx, cy, z1], p01, p11, hex);
      if (capBack && r0 > 1e-4) tri([cx, cy, z0], p10, p00, hex);
    }
  }

  function tube(pA, pB, rA, rB, n, hex, capA = false, capB = false) {
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(uy) > 0.9) { rx = 1; ry = 0; rz = 0; }
    let tx = uy * rz - uz * ry, ty = uz * rx - ux * rz, tz = ux * ry - uy * rx;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const v = (p, r, c, s) => [p[0] + r * (tx * c + bx * s), p[1] + r * (ty * c + by * s), p[2] + r * (tz * c + bz * s)];
      const p00 = v(pA, rA, c0, s0), p10 = v(pA, rA, c1, s1);
      const p11 = v(pB, rB, c1, s1), p01 = v(pB, rB, c0, s0);
      quad(p00, p10, p11, p01, hex);
      if (capA && rA > 1e-4) tri(pA, p10, p00, hex);
      if (capB && rB > 1e-4) tri(pB, p01, p11, hex);
    }
  }

  function loftZBands(rings, edgeColorFn, capBackHex = null, capFrontHex = null) {
    const m = rings[0].pts.length;
    let area = 0;
    for (let i = 0; i < m; i++) {
      const a = rings[0].pts[i], b = rings[0].pts[(i + 1) % m];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const rev = area < 0;
    const norm = rings.map((r) => ({ z: r.z, pts: rev ? r.pts.slice().reverse() : r.pts }));
    for (let s = 0; s < norm.length - 1; s++) {
      const r0 = norm[s], r1 = norm[s + 1];
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        const origEdge = rev ? (m - 1 - i) : i;
        const hex = typeof edgeColorFn === 'function' ? edgeColorFn(s, origEdge) : edgeColorFn;
        quad(
          [r0.pts[i][0], r0.pts[i][1], r0.z],
          [r0.pts[j][0], r0.pts[j][1], r0.z],
          [r1.pts[j][0], r1.pts[j][1], r1.z],
          [r1.pts[i][0], r1.pts[i][1], r1.z],
          hex
        );
      }
    }
    if (capBackHex !== null) {
      const r0 = norm[0];
      for (let i = 1; i < m - 1; i++) {
        tri([r0.pts[0][0], r0.pts[0][1], r0.z], [r0.pts[i + 1][0], r0.pts[i + 1][1], r0.z], [r0.pts[i][0], r0.pts[i][1], r0.z], capBackHex);
      }
    }
    if (capFrontHex !== null) {
      const rN = norm[norm.length - 1];
      for (let i = 1; i < m - 1; i++) {
        tri([rN.pts[0][0], rN.pts[0][1], rN.z], [rN.pts[i][0], rN.pts[i][1], rN.z], [rN.pts[i + 1][0], rN.pts[i + 1][1], rN.z], capFrontHex);
      }
    }
  }

  // Multi-band warship hull from aft (z[0]) to bow (z[last]), extending to y = -2.0.
  // Each station: { z, wBot, wWl, wMid, wDeck, yDeck, yMid }
  // Ring order (CCW in XY looking from +z):
  // 0: (-wBot, -2), 1: (wBot, -2), 2: (wWl, 0.35), 3: (wMid, yMid), 4: (wDeck, yDeck),
  // 5: (-wDeck, yDeck), 6: (-wMid, yMid), 7: (-wWl, 0.35)
  function warshipHull(stations, opts = {}) {
    const boot = opts.boot ?? C.BOOT;
    const wl = opts.wl ?? C.WATERLINE;
    const hull = opts.hull ?? C.HULL;
    const hullM = opts.hullM ?? C.HULL_M;
    const hullL = opts.hullL ?? C.HULL_L;
    const deck = opts.deck ?? C.DECK;
    const deckD = opts.deckD ?? C.DECK_D;
    const rings = stations.map((st) => {
      const yMid = st.yMid ?? (0.35 + (st.yDeck - 0.35) * 0.56);
      const wMid = st.wMid ?? (st.wWl + (st.wDeck - st.wWl) * 0.55);
      return {
        z: st.z,
        pts: [
          [-st.wBot, -2.0],
          [st.wBot, -2.0],
          [st.wWl, 0.38],
          [wMid, yMid],
          [st.wDeck, st.yDeck],
          [-st.wDeck, st.yDeck],
          [-wMid, yMid],
          [-st.wWl, 0.38],
        ],
      };
    });
    loftZBands(rings, (s, e) => {
      if (e === 0) return boot;
      if (e === 1 || e === 7) return wl;
      if (e === 2 || e === 6) return (s % 2 === 0) ? hull : hullM;
      if (e === 3 || e === 5) return (s % 2 === 0) ? hullL : hull;
      if (e === 4) return (s % 2 === 0) ? deck : deckD;
      return hull;
    }, opts.sternHex ?? C.HULL_D, opts.bowHex ?? C.HULL_M);
  }

  // Compact 5-point hull for _far LODs (waterline + hull side + deck)
  function farHull(stations, opts = {}) {
    const wl = opts.wl ?? C.WATERLINE;
    const hull = opts.hull ?? C.HULL;
    const hullL = opts.hullL ?? C.HULL_L;
    const deck = opts.deck ?? C.DECK;
    const rings = stations.map((st) => ({
      z: st.z,
      pts: [
        [-st.wBot, -2.0],
        [st.wBot, -2.0],
        [st.wDeck, st.yDeck],
        [-st.wDeck, st.yDeck],
      ],
    }));
    loftZBands(rings, (s, e) => {
      if (e === 0) return wl;
      if (e === 1 || e === 3) return (s % 2 === 0) ? hull : hullL;
      return deck;
    }, opts.sternHex ?? C.HULL_D, opts.bowHex ?? C.HULL_M);
  }

  // Superstructure block with dark base coaming, mid wall, lighter upper edge, and deck top
  function superBlock(cx, y0, cz, sx, sy, sz, baseHex = C.SUPER_D, wallHex = C.SUPER, topTrim = C.SUPER_L, roofHex = C.DECK_D) {
    const hBase = Math.min(0.32, sy * 0.14);
    const hTrim = Math.min(0.28, sy * 0.14);
    const hMid = Math.max(0.1, sy - hBase - hTrim);
    box(cx, y0, cz, sx, hBase, sz, baseHex, true);
    box(cx, y0 + hBase, cz, sx * 0.995, hMid, sz * 0.995, wallHex, true);
    box(cx, y0 + hBase + hMid, cz, sx * 1.01, hTrim, sz * 1.01, topTrim, true, roofHex);
  }

  // Outward-facing flat quad helper for crisp hull/bulkhead markings (2 tris each)
  function faceQuad(cx, y0, cz, w, h, face = '+z', hex = C.GLASS) {
    const hw = w / 2, y1 = y0 + h, eps = 0.045;
    if (face === '+z') quad([cx - hw, y0, cz + eps], [cx + hw, y0, cz + eps], [cx + hw, y1, cz + eps], [cx - hw, y1, cz + eps], hex);
    else if (face === '-z') quad([cx + hw, y0, cz - eps], [cx - hw, y0, cz - eps], [cx - hw, y1, cz - eps], [cx + hw, y1, cz - eps], hex);
    else if (face === '+x') quad([cx + eps, y0, cz + hw], [cx + eps, y0, cz - hw], [cx + eps, y1, cz - hw], [cx + eps, y1, cz + hw], hex);
    else quad([cx - eps, y0, cz - hw], [cx - eps, y0, cz + hw], [cx - eps, y1, cz + hw], [cx - eps, y1, cz - hw], hex);
  }

  // Thin bulkhead windows / bridge glazing strip (2 tris per pane)
  function windowRow(cx, y0, cz, totalW, h, count, face = '+z', hex = C.GLASS) {
    const gap = totalW / count;
    const w = gap * 0.7;
    for (let i = 0; i < count; i++) {
      const off = -totalW / 2 + gap * (i + 0.5);
      if (face === '+z' || face === '-z') faceQuad(cx + off, y0, cz, w, h, face, hex);
      else faceQuad(cx, y0, cz + off, w, h, face, hex);
    }
  }

  // Row of portholes on a +x or -x hull/superstructure side (2 tris each)
  function portholeRow(x, y, z0, z1, count, side = 1, r = 0.22) {
    const face = side > 0 ? '+x' : '-x';
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const z = z0 + (z1 - z0) * t;
      faceQuad(x, y - r, z, r * 2, r * 2, face, C.GLASS);
    }
  }

  // Steel watertight door on side or bulkhead (2 tris)
  function door(x, y0, z, side = '+x', w = 0.72, h = 1.65) {
    faceQuad(x, y0, z, w, h, side, C.STEEL_D);
  }

  // Deck railing run with thin posts and top rail (economical tri count)
  function railing(p0, p1, h = 1.05, posts = 4, hex = C.STEEL_L) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    tube([p0[0], p0[1] + h, p0[2]], [p1[0], p1[1] + h, p1[2]], 0.045, 0.045, 3, hex);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const x = p0[0] + dx * t, y = p0[1] + dy * t, z = p0[2] + dz * t;
      tube([x, y, z], [x, y + h, z], 0.035, 0.03, 3, hex);
    }
  }

  // White cylindrical inflatable life raft in cradle
  function lifeRaft(cx, y0, cz, axis = 'z') {
    if (axis === 'z') cylZ(cx, y0 + 0.38, cz, 0.34, 0.34, 1.15, 6, C.WHITE);
    else box(cx, y0 + 0.08, cz, 1.15, 0.62, 0.62, C.WHITE, true);
  }

  // Soviet AK-230 twin 30 mm dome turret (iconic on Osa, Polnocny, Natya)
  function ak230(cx, y0, cz, dirZ = 1, hex = C.SUPER) {
    cylY(cx, y0, cz, 0.95, 0.85, 0.85, 7, hex, true, false, C.SUPER_L);
    cylY(cx, y0 + 0.85, cz, 0.85, 0.42, 0.45, 7, C.SUPER_L, true, false);
    tube([cx - 0.16, y0 + 0.68, cz + dirZ * 0.55], [cx - 0.16, y0 + 0.78, cz + dirZ * 2.15], 0.06, 0.045, 4, C.STEEL_D, false, true);
    tube([cx + 0.16, y0 + 0.68, cz + dirZ * 0.55], [cx + 0.16, y0 + 0.78, cz + dirZ * 2.15], 0.06, 0.045, 4, C.STEEL_D, false, true);
  }

  // Soviet 76mm / 100mm naval gun turret (Krivak / Nanuchka stern)
  function sovietGun(cx, y0, cz, dirZ = -1, twin = true, scale = 1.0) {
    const s = scale;
    box(cx, y0, cz, 2.2 * s, 0.45 * s, 2.6 * s, C.SUPER_D, true);
    box(cx, y0 + 0.45 * s, cz - dirZ * 0.15 * s, 2.35 * s, 1.25 * s, 2.9 * s, C.SUPER, true, C.SUPER_L);
    rotBox(cx, y0 + 1.05 * s, cz + dirZ * 1.45 * s, 2.1 * s, 1.15 * s, 0.7 * s, dirZ * 0.35, 0, 0, C.SUPER_L);
    if (twin) {
      tube([cx - 0.28 * s, y0 + 1.1 * s, cz + dirZ * 1.3 * s], [cx - 0.28 * s, y0 + 1.45 * s, cz + dirZ * 5.2 * s], 0.11 * s, 0.075 * s, 4, C.STEEL_D, false, true);
      tube([cx + 0.28 * s, y0 + 1.1 * s, cz + dirZ * 1.3 * s], [cx + 0.28 * s, y0 + 1.45 * s, cz + dirZ * 5.2 * s], 0.11 * s, 0.075 * s, 4, C.STEEL_D, false, true);
    } else {
      tube([cx, y0 + 1.15 * s, cz + dirZ * 1.3 * s], [cx, y0 + 1.55 * s, cz + dirZ * 5.8 * s], 0.15 * s, 0.1 * s, 5, C.STEEL_D, false, true);
    }
  }

  // Soviet RBU-6000 / RBU-1200 horseshoe ASW rocket launcher
  function rbu(cx, y0, cz, scale = 1.0) {
    cylY(cx, y0, cz, 0.65 * scale, 0.55 * scale, 0.7 * scale, 6, C.STEEL);
    rotBox(cx, y0 + 1.05 * scale, cz + 0.15 * scale, 1.35 * scale, 0.65 * scale, 1.45 * scale, -0.45, 0, 0, C.SUPER_D, C.STEEL_L);
  }

  // Tapered 4-leg Soviet lattice mast with platforms and yardarms
  function latticeMast(cx, y0, cz, baseW, topW, h, hex = C.STEEL_L) {
    const bw = baseW / 2, tw = topW / 2, y1 = y0 + h, r = 0.12 + h * 0.014;      // thicker than life, or the legs vanish on a phone
    const legs = [
      [[-bw, y0, -bw], [-tw, y1, -tw]],
      [[bw, y0, -bw], [tw, y1, -tw]],
      [[bw, y0, bw], [tw, y1, tw]],
      [[-bw, y0, bw], [-tw, y1, tw]],
    ];
    for (const [a, b] of legs) tube(a.map((v, i) => v + [cx, 0, cz][i]), b.map((v, i) => v + [cx, 0, cz][i]), r, r * 0.65, 3, hex);
    const ym = y0 + h * 0.52, wm = baseW * 0.55 + topW * 0.45;
    box(cx, ym, cz, wm * 1.4, 0.18, wm * 1.4, C.SUPER_D, true, C.SUPER_L);
    box(cx, y1 - 0.15, cz, topW * 1.5, 0.18, topW * 1.5, C.SUPER_D, true, C.SUPER_L);
    tube([cx - baseW * 1.6, y0 + h * 0.76, cz], [cx + baseW * 1.6, y0 + h * 0.76, cz], r * 0.6, r * 0.4, 3, hex);
    tube([cx, y1, cz], [cx, y1 + h * 0.28, cz], 0.06, 0.025, 3, C.STEEL);
  }

  // Anchor tucked at bow hawsepipe + vertical rust streak underneath
  function bowAnchor(x, y, z, side = 1) {
    box(x + side * 0.12, y - 0.35, z, 0.18, 0.75, 0.42, C.STEEL_D, true);
    faceQuad(x, y - 1.55, z, 0.34, 1.25, side > 0 ? '+x' : '-x', C.RUST);
  }

  // Rust streak on hull side (scupper / hawsepipe weathering, 2 tris)
  function rustStreak(x, yTop, z, side = 1, h = 1.2, w = 0.28) {
    faceQuad(x, yTop - h, z, w, h, side > 0 ? '+x' : '-x', C.RUST);
  }

  // Flat white tactical hull number strips on both bow sides (3-digit Soviet style, no flags)
  // White hull number on both bows, laid on the plating (hull = the stations of the hull function). Four strokes a side at most: only the digits 1, 4 and 7
  function hullNumber(str, hull, yBot, zMid, h) {
    const w = h * 0.55, th = h * 0.17, step = h * 0.8, wl = 0.38;
    const D = { 1: [[w * 0.4, 0, w * 0.4 + th, h]], 4: [[0, h * 0.4, th, h], [0, h * 0.3, w, h * 0.3 + th], [w - th, 0, w, h]], 7: [[0, h - th, w, h], [w - th, 0, w, h - th]] };
    const at = (y, z) => {
      let i = 0; while (i < hull.length - 2 && hull[i + 1].z < z) i++;
      const a = hull[i], c = hull[i + 1], k = (z - a.z) / (c.z - a.z), mix = (f) => f(a) + (f(c) - f(a)) * k;
      const yM = mix((q) => wl + (q.yDeck - wl) * 0.56), wM = mix((q) => q.wWl + (q.wDeck - q.wWl) * 0.55), wW = mix((q) => q.wWl), wD = mix((q) => q.wDeck), yD = mix((q) => q.yDeck);
      return (y < yM ? wW + (wM - wW) * (y - wl) / (yM - wl) : wM + (wD - wM) * (y - yM) / (yD - yM)) + 0.09;
    };
    for (const s of [-1, 1]) [...str].forEach((ch, n) => {
      for (const [u0, v0, u1, v1] of D[ch]) {      // read from outside: left is the bow on the +x side, the stern on the other
        const z = (u) => zMid - s * (n * step + u - (str.length * step - step + w) / 2), P = (u, v) => [s * at(yBot + v, z(u)), yBot + v, z(u)];
        quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), C.WHITE);
      }
    });
  }

  // Ship's boat / motor launch on davits
  function shipBoat(cx, y0, cz, len = 5.2, w = 1.75) {
    box(cx, y0 + 0.25, cz, w, 0.72, len * 0.82, C.WHITE_D, true, C.DECK_D);
    box(cx, y0 + 0.92, cz + len * 0.08, w * 0.7, 0.55, len * 0.28, C.WHITE, true);
    tube([cx, y0, cz - len * 0.34], [cx, y0 + 1.5, cz - len * 0.34], 0.07, 0.06, 3, C.STEEL);
    tube([cx, y0, cz + len * 0.34], [cx, y0 + 1.5, cz + len * 0.34], 0.07, 0.06, 3, C.STEEL);
  }

  function triCount() { return pos.length / 9; }

  // Finalize BufferGeometry; optional post-transform for listing/sinking wrecks
  // Every ship here had a raked stem: below the deck edge the bow falls back toward the waterline. from = where it starts, top = height of the stem, k = metres back per metre down
  function rakeBow(from, tip, top, k) {
    for (let i = 0; i < pos.length; i += 3) { const t = Math.max(0, Math.min(1, (pos[i + 2] - from) / (tip - from))), down = top - pos[i + 1]; if (t > 0 && down > 0) pos[i + 2] -= down * k * t * t; }
    for (let i = 0; i < pos.length; i += 9) {
      v1.set(pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]); v2.set(pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]); vn.crossVectors(v1, v2).normalize();
      for (let j = 0; j < 9; j += 3) { nor[i + j] = vn.x; nor[i + j + 1] = vn.y; nor[i + j + 2] = vn.z; }
    }
  }

  function finish(xf = null) {
    if (xf) {
      const { roll = 0, pitch = 0, sinkY = 0 } = xf;
      const cr = Math.cos(roll), sr = Math.sin(roll);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let i = 0; i < pos.length; i += 3) {
        let x = pos[i], y = pos[i + 1], z = pos[i + 2];
        // Roll around Z
        let x1 = x * cr - y * sr, y1 = x * sr + y * cr, z1 = z;
        // Pitch around X
        let y2 = y1 * cp - z1 * sp, z2 = y1 * sp + z1 * cp;
        pos[i] = x1; pos[i + 1] = y2 + sinkY; pos[i + 2] = z2;

        let nx = nor[i], ny = nor[i + 1], nz = nor[i + 2];
        let nx1 = nx * cr - ny * sr, ny1 = nx * sr + ny * cr, nz1 = nz;
        let ny2 = ny1 * cp - nz1 * sp, nz2 = ny1 * sp + nz1 * cp;
        nor[i] = nx1; nor[i + 1] = ny2; nor[i + 2] = nz2;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  return {
    tri, quad, box, rotBox, cylY, cylZ, tube, loftZBands,
    warshipHull, farHull, faceQuad, superBlock, windowRow, portholeRow, door, railing,
    lifeRaft, ak230, sovietGun, rbu, latticeMast, bowAnchor, rustStreak,
    hullNumber, shipBoat, triCount, rakeBow, finish,
  };
}

// ---------------------------------------------------------------------------
// 1. OSA-CLASS MISSILE BOAT (Project 205, 38.6 m x 7.64 m)
// ---------------------------------------------------------------------------
function buildOsa(b) {
  // Hull: 38.6 m long (-19.3 to +19.3), 7.64 m beam (half-width 3.82 m)
  const HULL = [
    { z: -19.3, wBot: 2.35, wWl: 3.05, wDeck: 3.15, yDeck: 2.05 },
    { z: -12.5, wBot: 2.85, wWl: 3.55, wDeck: 3.72, yDeck: 2.15 },
    { z: -3.5,  wBot: 3.05, wWl: 3.72, wDeck: 3.82, yDeck: 2.30 },
    { z: 5.5,   wBot: 2.70, wWl: 3.40, wDeck: 3.62, yDeck: 2.55 },
    { z: 12.8,  wBot: 1.65, wWl: 2.30, wDeck: 2.70, yDeck: 2.85 },
    { z: 17.6,  wBot: 0.45, wWl: 0.85, wDeck: 1.25, yDeck: 3.15 },
    { z: 19.3,  wBot: 0.08, wWl: 0.14, wDeck: 0.22, yDeck: 3.28 },
  ];
  b.warshipHull(HULL);

  // Low, broad forward-raked bridge deckhouse (z: +0.5 to +8.5)
  b.superBlock(0, 2.35, 4.6, 4.1, 2.05, 6.8, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Sloped bridge face & recessed window brow
  b.rotBox(0, 3.65, 8.15, 3.9, 1.45, 0.9, 0.34, 0, 0, C.SUPER, C.SUPER_L);
  b.box(0, 4.35, 7.65, 4.05, 0.22, 1.35, C.SUPER_L, true);
  b.windowRow(0, 3.82, 8.72, 3.2, 0.45, 5, '+z');
  b.windowRow(2.05, 3.72, 6.2, 2.6, 0.42, 3, '+x');
  b.windowRow(-2.05, 3.72, 6.2, 2.6, 0.42, 3, '-x');
  // Open signal bridge coaming & compass binnacle
  b.box(0, 4.4, 5.4, 3.5, 0.95, 2.8, C.SUPER, true, C.SUPER_L);
  b.box(0, 4.4, 2.8, 3.2, 0.72, 2.5, C.SUPER_D, true, C.SUPER);
  b.cylY(0, 5.35, 6.1, 0.22, 0.18, 0.95, 6, C.STEEL_L);
  // Aft engine-room deckhouse / exhaust trunking
  b.superBlock(0, 2.15, -5.2, 3.2, 1.35, 7.8, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Side diesel exhaust outlets near stern waterline
  for (const s of [-1, 1]) {
    b.cylZ(s * 3.4, 1.1, -14.2, 0.28, 0.28, 0.7, 6, C.CHAR);
    b.rustStreak(s * 3.35, 1.15, -14.2, s, 0.75, 0.45);
  }

  // FOUR BIG KT-97 BOX MISSILE LAUNCHERS (Project 205 Osa-I trademark!)
  // Two forward launchers (z = +0.8), two aft launchers (z = -8.8), angled up 14 deg
  const missilePairs = [
    { z: 0.6, y: 3.45, x: 2.72 },
    { z: -8.6, y: 3.25, x: 2.68 },
  ];
  for (const mp of missilePairs) {
    for (const s of [-1, 1]) {
      const cx = s * mp.x;
      // Support cradle legs
      b.box(cx, 2.15, mp.z - 1.6, 1.35, 0.95, 0.45, C.STEEL_D, true);
      b.box(cx, 2.15, mp.z + 1.5, 1.35, 1.25, 0.45, C.STEEL_D, true);
      // Main boxy P-15 Termit hangar container (6.6 m long x 1.85 m wide x 1.85 m tall)
      b.rotBox(cx, mp.y, mp.z, 1.85, 1.85, 6.5, -0.22, 0, 0, C.SUPER, C.SUPER_L);
      // Ribbed reinforcing bands around the box
      b.rotBox(cx, mp.y + 0.06, mp.z + 1.2, 1.94, 1.94, 0.24, -0.22, 0, 0, C.SUPER_D);
      b.rotBox(cx, mp.y - 0.08, mp.z - 1.2, 1.94, 1.94, 0.24, -0.22, 0, 0, C.SUPER_D);
      // Hinged front launch door & dark seam
      b.rotBox(cx, mp.y + 0.72, mp.z + 3.22, 1.72, 1.72, 0.16, -0.22, 0, 0, C.STEEL_L);
      // Rear exhaust blast shield/deflector
      b.rotBox(cx, mp.y - 0.72, mp.z - 3.22, 1.65, 1.55, 0.22, -0.22, 0, 0, C.CHAR_L);
    }
  }

  // Pole mast with two yards and the flat Rangout (Square Tie) search antenna, as on photos of Osa I (US Navy, 1984)
  b.tube([0, 5.1, 3.6], [0, 12.6, 2.9], 0.34, 0.16, 6, C.SUPER);
  b.tube([0, 5.1, 1.7], [0, 9.2, 3.1], 0.14, 0.1, 4, C.STEEL_L);
  b.box(0, 8.3, 3.2, 3.4, 0.2, 0.2, C.STEEL, false);
  b.box(0, 9.8, 3.1, 2.6, 0.2, 0.2, C.STEEL, false);
  for (const x of [-1.5, 1.5]) b.box(x, 7.8, 3.2, 0.3, 1.1, 0.3, C.STEEL_L, false);
  b.rotBox(0, 11.4, 3.5, 2.5, 0.95, 0.35, -0.12, 0, 0, C.SUPER_L);
  // Aft Drum Tilt fire-control radar: a round drum on a pedestal
  b.cylY(0, 3.5, -6.4, 0.7, 0.5, 2.2, 6, C.SUPER);
  b.box(0, 5.6, -6.4, 1.9, 0.18, 1.9, C.SUPER_D, false);
  b.cylY(0, 5.78, -6.4, 0.55, 0.95, 0.55, 8, C.RADOME_D, false, false);
  b.cylY(0, 6.33, -6.4, 0.95, 0.95, 0.45, 8, C.RADOME_D, false, false);
  b.cylY(0, 6.78, -6.4, 0.95, 0.45, 0.55, 8, C.RADOME_D, true, false);

  // Two AK-230 twin 30 mm dome turrets (foredeck and stern)
  b.ak230(0, 2.82, 12.6, 1);
  b.ak230(0, 2.1, -15.4, -1);

  // Deck details: bow breakwater, anchor winch, anchors, portholes, doors, life rafts, railings
  b.rotBox(0, 3.12, 15.6, 2.4, 0.55, 0.16, 0, 0.4, 0, C.SUPER_L);
  b.cylY(0, 2.95, 14.5, 0.32, 0.32, 0.6, 6, C.STEEL_D);
  b.bowAnchor(2.0, 2.55, 14.6, 1);
  b.bowAnchor(-2.0, 2.55, 14.6, -1);
  b.hullNumber('41', HULL, 1.22, 12.2, 1.06);
  b.portholeRow(3.72, 1.65, -10, 6, 6, 1, 0.2);
  b.portholeRow(-3.72, 1.65, -10, 6, 6, -1, 0.2);
  b.door(2.05, 2.4, 3.4, '+x', 0.65, 1.5);
  b.door(-2.05, 2.4, 3.4, '-x', 0.65, 1.5);
  b.lifeRaft(1.35, 3.5, -2.5, 'z');
  b.lifeRaft(-1.35, 3.5, -2.5, 'z');
  b.rustStreak(3.75, 2.15, 4.5, 1, 1.1, 0.24);
  b.rustStreak(-3.75, 2.15, 4.5, -1, 1.1, 0.24);
  b.rustStreak(3.6, 2.05, -11.5, 1, 1.0, 0.24);
  b.rustStreak(-3.6, 2.05, -11.5, -1, 1.0, 0.24);
  // Foredeck and stern railings
  b.railing([3.4, 2.6, 7.8], [1.4, 3.1, 16.8], 0.92, 4);
  b.railing([-3.4, 2.6, 7.8], [-1.4, 3.1, 16.8], 0.92, 4);
  b.railing([3.3, 2.12, -13.2], [3.0, 2.05, -18.8], 0.9, 3);
  b.railing([-3.3, 2.12, -13.2], [-3.0, 2.05, -18.8], 0.9, 3);
  // Stern guard rail & bollards
  b.railing([-2.9, 2.05, -18.9], [2.9, 2.05, -18.9], 0.9, 3);
  for (const [bx, bz] of [[2.8, 9.8], [-2.8, 9.8], [2.9, -17.4], [-2.9, -17.4]]) {
    b.box(bx, 2.35, bz, 0.35, 0.38, 0.55, C.STEEL_D, true);
  }
  b.rakeBow(9, 19.3, 3.28, 0.55);
  return b.finish();
}

function buildOsaFar(b) {
  b.farHull([
    { z: -19.3, wBot: 2.35, wWl: 3.05, wDeck: 3.15, yDeck: 2.05 },
    { z: 1.0,   wBot: 3.0,  wWl: 3.7,  wDeck: 3.82, yDeck: 2.4 },
    { z: 19.3,  wBot: 0.12, wWl: 0.18, wDeck: 0.25, yDeck: 3.25 },
  ]);
  b.box(0, 2.35, 4.6, 4.0, 2.2, 6.6, C.SUPER, true, C.SUPER_L);
  b.box(0, 2.15, -5.2, 3.1, 1.3, 7.6, C.SUPER_D, true, C.SUPER);
  // Four unmistakable missile boxes
  for (const mz of [0.6, -8.6]) {
    for (const s of [-1, 1]) b.rotBox(s * 2.7, 3.35, mz, 1.85, 1.85, 6.4, -0.22, 0, 0, C.SUPER, C.SUPER_L);
  }
  // Pole mast + Square Tie antenna + fore turret silhouette
  b.box(0, 4.55, 3.2, 0.6, 7.6, 0.6, C.SUPER, true);
  b.box(0, 11.0, 3.4, 2.5, 0.95, 0.4, C.SUPER_L, true);
  b.box(0, 2.8, 12.6, 1.6, 1.1, 1.6, C.SUPER_L, true);
  b.rakeBow(9, 19.3, 3.28, 0.55);
  return b.finish();
}

function buildOsaWreck(b) {
  // Burnt, listing 18 deg to starboard and half-sunk bow-down
  b.warshipHull([
    { z: -19.3, wBot: 2.35, wWl: 3.05, wDeck: 3.15, yDeck: 2.05 },
    { z: -10.0, wBot: 2.85, wWl: 3.55, wDeck: 3.72, yDeck: 2.15 },
    { z: -1.5,  wBot: 3.0,  wWl: 3.65, wDeck: 3.55, yDeck: 1.95 }, // buckled amidships
    { z: 6.5,   wBot: 2.55, wWl: 3.2,  wDeck: 3.4,  yDeck: 2.35 },
    { z: 14.0,  wBot: 1.3,  wWl: 1.9,  wDeck: 2.3,  yDeck: 2.85 },
    { z: 19.3,  wBot: 0.08, wWl: 0.14, wDeck: 0.22, yDeck: 3.2 },
  ], { hull: C.SCORCH, hullM: C.RUST_D, hullL: C.CHAR_L, deck: C.CHAR, deckD: C.RUST_D, sternHex: C.HULL });

  // Surviving grey patch at stern
  b.box(0, 0.5, -15.5, 6.2, 1.6, 6.8, C.HULL_M, true, C.DECK_D);
  // Charred, gutted bridge
  b.superBlock(0, 2.15, 4.4, 3.9, 1.9, 6.4, C.CHAR, C.SCORCH, C.RUST_D, C.CHAR);
  b.box(0, 4.05, 5.2, 3.3, 0.85, 2.6, C.CHAR_L, true, C.CHAR);
  b.windowRow(0, 3.35, 7.65, 3.0, 0.5, 4, '+z', C.CHAR);
  b.box(0, 2.05, -5.0, 3.1, 1.25, 7.4, C.CHAR_L, true, C.SCORCH);

  // Torn hull breach amidships starboard with bent steel plates & exposed ribs
  b.box(3.55, 0.6, 1.5, 0.5, 1.6, 4.8, C.CHAR, true);
  b.rotBox(3.95, 1.6, 3.6, 0.16, 1.4, 1.8, 0.2, 0.5, -0.4, C.RUST);
  b.rotBox(3.9, 1.3, -0.6, 0.16, 1.3, 1.7, -0.25, -0.45, 0.35, C.CHAR_L);
  b.rotBox(2.2, 2.3, 0.8, 2.2, 0.14, 3.4, 0.18, 0.12, -0.24, C.RUST_D);
  for (const rz of [0.2, 1.4, 2.6]) b.box(3.45, 0.7, rz, 0.14, 1.5, 0.16, C.RUST, true);

  // Four missile boxes: front starboard blown open/collapsed, others charred/twisted
  b.rotBox(-2.7, 3.3, 0.6, 1.82, 1.82, 6.3, -0.22, 0.04, 0.05, C.SCORCH, C.RUST);
  b.rotBox(-2.7, 3.35, 1.8, 1.9, 1.9, 0.24, -0.22, 0.04, 0.05, C.CHAR);
  b.rotBox(2.8, 2.75, 0.4, 1.75, 1.2, 5.6, -0.05, 0.22, -0.35, C.CHAR, C.CHAR_L); // blown box
  b.rotBox(3.4, 3.4, 2.4, 1.4, 0.14, 2.4, 0.35, 0.5, -0.6, C.RUST); // torn roof plate
  b.rotBox(2.5, 2.9, -1.6, 1.3, 0.14, 2.1, -0.3, -0.4, 0.5, C.CHAR_L); // twisted baffle
  b.rotBox(-2.65, 3.15, -8.5, 1.82, 1.82, 6.3, -0.22, -0.03, 0, C.HULL_D, C.RUST_D);
  b.rotBox(-2.65, 3.2, -7.2, 1.9, 1.9, 0.24, -0.22, -0.03, 0, C.CHAR_L);
  b.rotBox(2.65, 3.1, -8.5, 1.82, 1.82, 6.3, -0.18, 0.08, -0.12, C.SCORCH, C.CHAR_L);
  b.rotBox(2.65, 3.15, -7.2, 1.9, 1.9, 0.24, -0.18, 0.08, -0.12, C.RUST_D);

  // Collapsed mast toppled across starboard deck with crossbars & radome
  b.tube([0, 4.1, 3.0], [3.6, 4.9, -1.8], 0.14, 0.08, 4, C.CHAR_L);
  b.tube([0.6, 4.0, 2.6], [4.1, 4.6, -1.5], 0.12, 0.07, 4, C.RUST_D);
  b.tube([-0.5, 4.0, 2.8], [3.1, 4.8, -2.1], 0.12, 0.07, 4, C.CHAR_L);
  b.tube([1.8, 4.5, 0.6], [2.8, 4.3, 0.4], 0.07, 0.07, 4, C.RUST);
  b.tube([2.8, 4.8, -0.8], [4.5, 3.8, -1.2], 0.06, 0.05, 4, C.STEEL_D);
  b.cylY(3.7, 4.2, -2.0, 0.85, 0.8, 0.9, 7, C.SCORCH, true, true);
  // Broken Drum Tilt pedestal
  b.cylY(0, 3.3, -6.4, 0.6, 0.48, 2.0, 6, C.RUST_D);
  b.rotBox(0.25, 5.4, -6.3, 1.1, 0.9, 1.1, 0.25, 0.2, -0.35, C.CHAR_L);

  // Fore & aft turrets (fore charred, aft still mostly grey)
  b.ak230(0, 2.6, 12.4, 1, C.CHAR_L);
  b.ak230(0, 2.1, -15.4, -1, C.HULL_M);

  // Bent railings, debris, rust streaks, life rafts
  b.railing([-3.3, 2.5, 7.8], [-1.5, 3.0, 16.5], 0.9, 4, C.RUST_D);
  b.railing([3.1, 2.1, -13.0], [2.9, 2.05, -18.6], 0.85, 3, C.STEEL);
  b.railing([-3.1, 2.1, -13.0], [-2.9, 2.05, -18.6], 0.85, 3, C.STEEL);
  b.railing([-2.9, 2.05, -18.8], [2.9, 2.05, -18.8], 0.85, 3, C.STEEL);
  b.lifeRaft(-1.3, 3.3, -2.6, 'z');
  b.lifeRaft(1.2, 3.1, -3.2, 'x');
  b.bowAnchor(-2.0, 2.4, 14.5, -1);
  b.bowAnchor(2.0, 2.4, 14.5, 1);
  b.portholeRow(-3.65, 1.55, -10, 5, 5, -1, 0.2);
  b.portholeRow(3.55, 1.55, -14, -4, 4, 1, 0.2);
  b.rotBox(0.6, 2.7, 9.2, 1.6, 0.18, 2.2, 0.12, 0.4, -0.15, C.CHAR);
  b.rotBox(-0.8, 3.4, -4.8, 1.9, 0.16, 1.5, -0.15, 0.6, 0.2, C.RUST);
  b.rotBox(1.1, 2.3, -11.5, 1.5, 0.22, 1.8, 0.2, -0.35, -0.25, C.CHAR_L);

  // List 18 deg to starboard, pitch bow down, sink 1.35 m so bow/starboard rail are awash
  b.rakeBow(9, 19.3, 3.28, 0.55);
  return b.finish({ roll: -0.31, pitch: 0.065, sinkY: -1.35 });
}

// ---------------------------------------------------------------------------
// 2. NANUCHKA-CLASS MISSILE CORVETTE (Project 1234, 59.3 m x 12.6 m)
// ---------------------------------------------------------------------------
function buildNanuchka(b) {
  // Broad, beamy hull: 59.3 m (-29.65 to +29.65), beam 12.6 m (half-width 6.3 m)
  const HULL = [
    { z: -29.65, wBot: 3.4,  wWl: 4.5,  wDeck: 4.7,  yDeck: 3.1 },
    { z: -20.0,  wBot: 4.5,  wWl: 5.7,  wDeck: 5.95, yDeck: 3.25 },
    { z: -6.0,   wBot: 4.9,  wWl: 6.1,  wDeck: 6.3,  yDeck: 3.45 },
    { z: 7.0,    wBot: 4.6,  wWl: 5.8,  wDeck: 6.15, yDeck: 3.75 },
    { z: 18.0,   wBot: 3.1,  wWl: 4.2,  wDeck: 4.9,  yDeck: 4.2 },
    { z: 25.8,   wBot: 1.0,  wWl: 1.75, wDeck: 2.5,  yDeck: 4.65 },
    { z: 29.65,  wBot: 0.12, wWl: 0.2,  wDeck: 0.3,  yDeck: 4.95 },
  ];
  b.warshipHull(HULL);

  // Main central deckhouse (2-tier boxy block)
  b.superBlock(0, 3.45, -1.5, 7.6, 2.75, 22.5, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Upper bridge block (z: +2.0 to +10.2)
  b.superBlock(0, 6.2, 6.0, 6.4, 2.45, 8.2, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  b.rotBox(0, 7.6, 10.25, 6.2, 1.75, 0.8, 0.25, 0, 0, C.SUPER, C.SUPER_L);
  b.windowRow(0, 7.65, 10.65, 5.4, 0.52, 7, '+z');
  b.windowRow(3.2, 7.65, 7.6, 3.6, 0.48, 4, '+x');
  b.windowRow(-3.2, 7.65, 7.6, 3.6, 0.48, 4, '-x');
  // Bridge wings
  b.box(3.85, 7.1, 8.4, 1.4, 1.15, 2.4, C.SUPER, true, C.SUPER_L);
  b.box(-3.85, 7.1, 8.4, 1.4, 1.15, 2.4, C.SUPER, true, C.SUPER_L);

  // ICONIC MASSIVE BAND STAND (TITANIT) RADOME atop bridge superstructure
  b.cylY(0, 8.65, 5.2, 2.45, 2.35, 1.9, 10, C.SUPER_L, true, false);
  b.cylY(0, 10.55, 5.2, 2.35, 2.45, 2.1, 10, C.RADOME, true, false, C.WHITE);
  b.cylY(0, 12.65, 5.2, 2.45, 1.4, 0.95, 10, C.WHITE, true, false);

  // Aft deckhouse & mast base behind Band Stand
  b.superBlock(0, 6.2, -4.8, 5.6, 2.1, 10.8, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Tall lattice mast with Muff Cob / Bass Tilt radar behind Band Stand
  b.latticeMast(0, 8.3, -2.5, 2.4, 0.95, 8.8);
  b.box(0, 15.8, -2.5, 2.8, 0.45, 0.55, C.RADOME_D, true); // search radar bar
  // Aft fire control radar (Muff Cob / Bass Tilt) on aft deckhouse
  b.cylY(0, 8.3, -8.5, 0.95, 0.8, 1.65, 8, C.SUPER_L);
  b.cylZ(0, 10.3, -8.8, 0.85, 0.8, 1.35, 8, C.RADOME_D);

  // TWO HUGE TRIPLE KT-15M (SS-N-9 SIREN) MISSILE LAUNCHERS flanking the bridge!
  for (const s of [-1, 1]) {
    const bx = s * 4.75;
    // Armored cradle & blast deck
    b.box(bx, 3.55, 3.8, 2.3, 1.35, 7.6, C.SUPER_D, true, C.STEEL);
    // 3 large angled missile tubes per side (stacked triangular/side-by-side cluster)
    const offsets = [
      [-0.58, 0.0],
      [0.58, 0.0],
      [0.0, 0.92],
    ];
    for (const [ox, oy] of offsets) {
      b.rotBox(bx + ox * s, 5.35 + oy, 4.2, 0.98, 0.98, 9.2, -0.25, 0, 0, C.SUPER, C.SUPER_L);
      // Front cap & rear exhaust door
      b.rotBox(bx + ox * s, 6.48 + oy, 8.68, 0.86, 0.86, 0.22, -0.25, 0, 0, C.STEEL_L);
      b.rotBox(bx + ox * s, 4.22 + oy, -0.28, 0.88, 0.88, 0.22, -0.25, 0, 0, C.CHAR_L);
    }
    // Side stiffening frames
    b.rotBox(bx, 5.55, 6.2, 2.32, 2.05, 0.28, -0.25, 0, 0, C.SUPER_D);
    b.rotBox(bx, 4.95, 2.2, 2.32, 2.05, 0.28, -0.25, 0, 0, C.SUPER_D);
  }

  // Forward SA-N-4 (Osa-M) retractable silo bin + Pop Group radar forward of bridge
  b.cylY(0, 4.1, 17.5, 1.7, 1.6, 0.95, 8, C.SUPER_D, true, false, C.STEEL_L);
  b.box(0, 5.05, 17.5, 1.3, 0.22, 1.3, C.STEEL_D, true);
  b.cylY(0, 6.2, 11.4, 0.85, 0.72, 1.45, 7, C.SUPER_L);
  b.cylY(0, 7.65, 11.4, 0.95, 0.85, 0.8, 7, C.RADOME);

  // Stern gun turret: AK-725 twin 57 mm (or Nanuchka III AK-176 76 mm + AK-630 CIWS)
  b.sovietGun(0, 3.2, -21.8, -1, true, 0.95);
  // AK-630 CIWS aft of deckhouse (Nanuchka III, in service 1978)
  b.cylY(0, 6.2, -13.8, 0.85, 0.75, 1.25, 8, C.SUPER_L);
  b.tube([0, 6.85, -14.3], [0, 6.95, -16.1], 0.1, 0.08, 5, C.STEEL_D, false, true);

  // Exhaust vents on hull sides, life rafts, winches, anchors, hull number, railings
  for (const s of [-1, 1]) {
    b.portholeRow(s * 6.05, 2.55, -18, 12, 7, s, 0.22);
    b.door(s * 3.8, 3.55, -4.2, s > 0 ? '+x' : '-x');
    b.door(s * 3.8, 3.55, -10.5, s > 0 ? '+x' : '-x');
    b.lifeRaft(s * 4.5, 3.55, -6.5, 'z');
    b.lifeRaft(s * 4.5, 3.55, -9.2, 'z');
    b.bowAnchor(s * 3.4, 3.85, 22.8, s);
    b.rustStreak(s * 6.0, 3.35, 8.5, s, 1.6, 0.35);
    b.rustStreak(s * 5.7, 3.2, -16.0, s, 1.5, 0.35);
    // Fore & aft railings
    b.railing([s * 5.6, 3.85, 11.0], [s * 2.3, 4.65, 26.2], 1.0, 5);
    b.railing([s * 5.5, 3.25, -14.0], [s * 4.5, 3.1, -28.8], 1.0, 4);
  }
  b.railing([-4.5, 3.1, -28.9], [4.5, 3.1, -28.9], 1.0, 4);
  b.hullNumber('471', HULL, 2.25, 19.2, 1.31);
  // Foredeck capstan & breakwater
  b.cylY(0, 4.45, 23.2, 0.45, 0.42, 0.8, 6, C.STEEL_D);
  b.rotBox(0, 4.75, 24.8, 3.2, 0.65, 0.18, 0, 0.35, 0, C.SUPER_L);
  b.rakeBow(14, 29.6, 4.9, 0.7);
  return b.finish();
}

function buildNanuchkaFar(b) {
  b.farHull([
    { z: -29.65, wBot: 3.4, wWl: 4.5, wDeck: 4.7, yDeck: 3.1 },
    { z: -4.0,   wBot: 4.8, wWl: 6.0, wDeck: 6.3, yDeck: 3.5 },
    { z: 18.0,   wBot: 3.0, wWl: 4.1, wDeck: 4.8, yDeck: 4.2 },
    { z: 29.65,  wBot: 0.15, wWl: 0.25, wDeck: 0.35, yDeck: 4.95 },
  ]);
  b.box(0, 3.45, -1.5, 7.5, 2.75, 22.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 6.2, 5.8, 6.2, 2.45, 8.4, C.SUPER, true, C.SUPER_L);
  // Iconic huge Band Stand dome
  b.cylY(0, 8.65, 5.2, 2.4, 2.35, 4.2, 7, C.RADOME, true, false, C.WHITE);
  // Triple missile boxes port & starboard
  for (const s of [-1, 1]) b.rotBox(s * 4.8, 5.4, 4.2, 2.2, 2.1, 9.2, -0.25, 0, 0, C.SUPER, C.SUPER_L);
  // Lattice mast silhouette & stern gun
  b.box(0, 6.2, -2.5, 1.5, 10.5, 1.5, C.STEEL_L, true);
  b.box(0, 3.2, -21.8, 2.4, 1.8, 3.2, C.SUPER_L, true);
  b.rakeBow(14, 29.6, 4.9, 0.7);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 3. KRIVAK-CLASS FRIGATE (Project 1135 / 1135M, 123.5 m x 14.1 m)
// ---------------------------------------------------------------------------
function buildKrivak(b) {
  // Long, sleek frigate hull: 123.5 m (-61.75 to +61.75), beam 14.1 m (half-width 7.05 m)
  const HULL = [
    { z: -61.75, wBot: 2.8,  wWl: 4.2,  wDeck: 4.5,  yDeck: 3.6 },
    { z: -48.0,  wBot: 4.3,  wWl: 5.7,  wDeck: 6.0,  yDeck: 3.85 },
    { z: -26.0,  wBot: 5.2,  wWl: 6.65, wDeck: 6.95, yDeck: 4.1 },
    { z: -2.0,   wBot: 5.4,  wWl: 6.85, wDeck: 7.05, yDeck: 4.35 },
    { z: 22.0,   wBot: 4.9,  wWl: 6.3,  wDeck: 6.65, yDeck: 4.7 },
    { z: 42.0,   wBot: 3.0,  wWl: 4.2,  wDeck: 4.85, yDeck: 5.35 },
    { z: 54.5,   wBot: 1.0,  wWl: 1.75, wDeck: 2.4,  yDeck: 6.1 },
    { z: 61.75,  wBot: 0.12, wWl: 0.22, wDeck: 0.32, yDeck: 6.65 },
  ];
  b.warshipHull(HULL);

  // Transom VDS (Variable Depth Sonar) door recess at stern
  b.box(0, 0.8, -61.85, 3.2, 2.4, 0.3, C.STEEL_D, true);

  // ICONIC FOREHEAD: Quadruple KT-100 (SS-N-14 Silex) "Hot Dog Pack" missile launcher on foredeck
  b.box(0, 5.1, 41.5, 4.9, 1.15, 7.6, C.SUPER_D, true, C.STEEL);
  for (let i = 0; i < 4; i++) {
    const tx = -1.65 + i * 1.1;
    b.rotBox(tx, 6.75, 41.8, 0.92, 1.05, 8.6, -0.22, 0, 0, C.SUPER, C.SUPER_L);
    b.rotBox(tx, 7.7, 46.05, 0.82, 0.92, 0.22, -0.22, 0, 0, C.STEEL_L);
    b.rotBox(tx, 5.8, 37.55, 0.84, 0.92, 0.22, -0.22, 0, 0, C.CHAR_L);
  }

  // Forward SA-N-4 (Osa-M) silo & two RBU-6000 ASW rocket launchers in front of bridge
  b.cylY(0, 4.85, 31.2, 1.85, 1.75, 1.1, 8, C.SUPER_D, true, false, C.STEEL_L);
  b.rbu(2.9, 4.75, 25.5, 1.15);
  b.rbu(-2.9, 4.75, 25.5, 1.15);

  // Forward main superstructure & tiered bridge (z: +2.0 to +23.5)
  b.superBlock(0, 4.45, 12.2, 9.6, 3.2, 21.5, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Second tier (bridge deck, z: +7.5 to +20.0)
  b.superBlock(0, 7.65, 14.0, 8.2, 2.75, 12.5, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Sloped bridge front & glazing
  b.rotBox(0, 9.35, 20.5, 7.8, 2.1, 0.95, 0.26, 0, 0, C.SUPER, C.SUPER_L);
  b.windowRow(0, 9.5, 20.95, 6.8, 0.62, 9, '+z');
  b.windowRow(4.1, 9.45, 16.5, 5.0, 0.55, 5, '+x');
  b.windowRow(-4.1, 9.45, 16.5, 5.0, 0.55, 5, '-x');
  // Bridge wings
  b.box(4.9, 8.8, 17.8, 1.7, 1.3, 3.0, C.SUPER, true, C.SUPER_L);
  b.box(-4.9, 8.8, 17.8, 1.7, 1.3, 3.0, C.SUPER, true, C.SUPER_L);
  // Forward Eye Bowl (SS-N-14 guidance) radar dome on bridge roof
  b.cylY(0, 10.4, 17.2, 1.35, 1.2, 1.8, 8, C.SUPER_L);
  b.cylZ(0, 12.6, 17.6, 1.25, 1.15, 1.5, 8, C.RADOME);
  // Forward Pop Group radar
  b.cylY(0, 7.65, 22.0, 1.0, 0.85, 1.5, 7, C.SUPER_L);
  b.cylY(0, 9.15, 22.0, 1.1, 0.95, 0.85, 7, C.RADOME_D);

  // Tall tapered pyramid/lattice mainmast (z = +8.5) with Head Net-C (MR-310A) radar
  b.latticeMast(0, 10.4, 8.8, 3.2, 1.2, 14.5);
  // Head Net-C back-to-back radar dishes on masthead
  b.rotBox(0, 25.1, 8.8, 4.6, 1.25, 0.45, 0, 0.22, 0, C.RADOME_D);
  b.rotBox(0, 20.4, 10.0, 2.2, 0.45, 0.45, 0, 0, 0, C.RADOME);

  // Broad, raked-back midships gas-turbine funnel ("Stack", z = -9.5)
  b.superBlock(0, 4.2, -9.2, 8.6, 3.1, 17.5, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Raked funnel casing
  b.rotBox(0, 9.8, -8.5, 4.8, 5.8, 8.4, -0.18, 0, 0, C.SUPER, C.CHAR);
  b.rotBox(0, 12.6, -9.1, 4.95, 0.9, 8.5, -0.18, 0, 0, C.CHAR_L, C.CHAR);
  // Side intake louvers on funnel
  b.box(2.45, 8.5, -8.2, 0.14, 2.4, 5.2, C.STEEL_D, true);
  b.box(-2.45, 8.5, -8.2, 0.14, 2.4, 5.2, C.STEEL_D, true);

  // Quad 533 mm torpedo tube banks amidships (port & starboard)
  for (const s of [-1, 1]) {
    b.rotBox(s * 5.4, 4.9, -2.5, 1.9, 1.25, 7.6, 0, s * 0.12, 0, C.STEEL, C.STEEL_L);
    b.shipBoat(s * 5.2, 4.5, -16.5, 5.6, 1.85);
  }

  // Aft deckhouse (z: -28.0 to -18.5) with second Eye Bowl, Pop Group & Kite/Owl Screech gun radar
  b.superBlock(0, 4.0, -24.5, 7.6, 2.9, 13.0, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Secondary aft mast / radar tower
  b.latticeMast(0, 6.9, -21.0, 2.2, 0.85, 8.6);
  // Aft Pop Group + Kite Screech gun director
  b.cylY(0, 6.9, -28.5, 1.15, 1.0, 1.8, 8, C.SUPER_L);
  b.cylZ(0, 9.1, -29.0, 1.1, 1.0, 1.5, 8, C.RADOME_D);
  // Aft SA-N-4 silo
  b.cylY(0, 4.0, -33.2, 1.75, 1.65, 1.0, 8, C.SUPER_D, true, false, C.STEEL_L);

  // TWO SUPERFIRING GUN TURRETS AT THE STERN ("Guns in back" — Krivak signature!)
  // Upper superfiring turret on aft barbette + lower stern turret
  b.box(0, 3.85, -40.5, 4.6, 2.1, 5.4, C.SUPER_D, true, C.SUPER);
  b.sovietGun(0, 5.95, -40.5, -1, true, 1.08);
  b.sovietGun(0, 3.75, -50.2, -1, true, 1.08);

  // Details: bow anchors, hull number, portholes, doors, life rafts, rust streaks, railings
  b.hullNumber('711', HULL, 2.82, 44.5, 1.56);
  for (const s of [-1, 1]) {
    b.bowAnchor(s * 3.2, 4.8, 50.5, s);
    b.portholeRow(s * 6.85, 3.2, -32, 30, 10, s, 0.24);
    b.door(s * 4.8, 4.55, 14.0, s > 0 ? '+x' : '-x');
    b.door(s * 4.8, 4.55, 6.0, s > 0 ? '+x' : '-x');
    b.door(s * 3.8, 4.1, -24.0, s > 0 ? '+x' : '-x');
    b.lifeRaft(s * 5.2, 4.5, 19.5, 'z');
    b.lifeRaft(s * 5.2, 4.5, 16.5, 'z');
    b.lifeRaft(s * 4.6, 4.15, -28.0, 'z');
    b.rustStreak(s * 6.8, 4.3, 24.0, s, 2.0, 0.45);
    b.rustStreak(s * 6.95, 4.1, -6.0, s, 1.9, 0.45);
    b.rustStreak(s * 5.8, 3.8, -46.0, s, 1.7, 0.42);
    // Fore & stern railings
    b.railing([s * 6.2, 4.85, 24.0], [s * 2.4, 6.1, 54.5], 1.05, 6);
    b.railing([s * 6.0, 3.9, -32.0], [s * 4.4, 3.6, -60.5], 1.05, 5);
  }
  b.railing([-4.4, 3.6, -60.6], [4.4, 3.6, -60.6], 1.05, 4);
  // Bow breakwater & anchor capstans
  b.rotBox(0, 6.1, 53.5, 3.6, 0.85, 0.2, 0, 0.35, 0, C.SUPER_L);
  b.cylY(1.1, 5.7, 50.0, 0.42, 0.4, 0.8, 6, C.STEEL_D);
  b.cylY(-1.1, 5.7, 50.0, 0.42, 0.4, 0.8, 6, C.STEEL_D);
  b.rakeBow(36, 61.75, 6.65, 0.8);
  return b.finish();
}

function buildKrivakFar(b) {
  b.farHull([
    { z: -61.75, wBot: 2.8, wWl: 4.2, wDeck: 4.5, yDeck: 3.6 },
    { z: -20.0,  wBot: 5.2, wWl: 6.7, wDeck: 7.0, yDeck: 4.15 },
    { z: 24.0,   wBot: 4.8, wWl: 6.2, wDeck: 6.6, yDeck: 4.75 },
    { z: 61.75,  wBot: 0.15, wWl: 0.25, wDeck: 0.35, yDeck: 6.65 },
  ]);
  // Hot dog pack forward
  b.rotBox(0, 6.5, 41.5, 4.6, 1.8, 8.2, -0.2, 0, 0, C.SUPER, C.SUPER_L);
  // Bridge + tall mainmast
  b.box(0, 4.45, 12.2, 9.4, 3.2, 21.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 7.65, 14.2, 8.0, 2.8, 12.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 10.45, 8.8, 2.0, 14.5, 2.0, C.STEEL_L, true);
  // Funnel ("stack")
  b.rotBox(0, 9.6, -8.5, 4.8, 5.8, 8.4, -0.18, 0, 0, C.SUPER, C.CHAR);
  // Aft deckhouse + superfiring stern guns
  b.box(0, 4.0, -24.5, 7.4, 2.9, 13.0, C.SUPER_D, true, C.SUPER_L);
  b.box(0, 3.85, -40.5, 4.4, 3.6, 5.2, C.SUPER, true, C.SUPER_L);
  b.box(0, 3.75, -50.2, 2.8, 2.0, 3.8, C.SUPER_L, true);
  b.rakeBow(36, 61.75, 6.65, 0.8);
  return b.finish();
}

function buildKrivakWreck(b) {
  // Burnt, listing 19 deg to port and half-sunk bow-down
  b.warshipHull([
    { z: -61.75, wBot: 2.8,  wWl: 4.2,  wDeck: 4.5,  yDeck: 3.6 },
    { z: -40.0,  wBot: 4.6,  wWl: 6.0,  wDeck: 6.3,  yDeck: 3.9 },
    { z: -12.0,  wBot: 5.2,  wWl: 6.5,  wDeck: 6.6,  yDeck: 3.8 }, // sagging amidships
    { z: 12.0,   wBot: 5.1,  wWl: 6.4,  wDeck: 6.2,  yDeck: 3.7 }, // buckled breach
    { z: 36.0,   wBot: 3.7,  wWl: 4.9,  wDeck: 5.4,  yDeck: 5.0 },
    { z: 54.0,   wBot: 1.0,  wWl: 1.8,  wDeck: 2.4,  yDeck: 6.0 },
    { z: 61.75,  wBot: 0.12, wWl: 0.22, wDeck: 0.32, yDeck: 6.5 },
  ], { hull: C.SCORCH, hullM: C.CHAR_L, hullL: C.RUST_D, deck: C.CHAR, deckD: C.SCORCH, sternHex: C.HULL });

  // Surviving grey hull section at stern (kept inside tapered stern beam)
  b.box(0, 1.0, -49.5, 7.6, 2.75, 15.0, C.HULL_M, true, C.DECK_D);
  // Torn amidships breach (port side) with jagged bent hull plates & exposed ribs
  b.box(-6.2, 1.2, 6.0, 1.2, 2.9, 14.0, C.CHAR, true);
  b.rotBox(-7.1, 2.6, 12.5, 0.22, 2.6, 3.8, 0.25, -0.5, 0.4, C.RUST);
  b.rotBox(-7.0, 2.1, -0.5, 0.22, 2.4, 3.5, -0.2, 0.45, -0.35, C.CHAR_L);
  b.rotBox(-3.8, 4.1, 5.5, 4.2, 0.22, 8.5, 0.14, 0.1, 0.26, C.RUST_D);
  for (const rz of [1.5, 4.5, 7.5, 10.5]) b.box(-6.1, 1.2, rz, 0.2, 2.7, 0.22, C.RUST, true);

  // Shattered Silex launcher at bow (tubes crooked/burnt) + charred RBU mounts
  b.box(0, 4.9, 41.5, 4.8, 1.1, 7.2, C.CHAR, true);
  b.rotBox(-1.4, 6.5, 41.8, 0.92, 1.05, 8.4, -0.22, 0.08, 0.1, C.SCORCH, C.RUST);
  b.rotBox(-0.2, 6.3, 41.2, 0.92, 1.05, 7.6, -0.1, -0.15, -0.25, C.CHAR_L);
  b.rotBox(1.2, 6.6, 41.8, 0.92, 1.05, 8.4, -0.24, -0.05, 0, C.RUST_D, C.SCORCH);
  b.rbu(2.9, 4.7, 25.5, 1.05);
  b.rotBox(-2.9, 5.1, 25.5, 1.4, 0.7, 1.4, 0.2, 0.4, 0.45, C.CHAR_L);

  // Gutted bridge & superstructure
  b.superBlock(0, 4.0, 12.2, 9.4, 3.0, 21.0, C.CHAR, C.SCORCH, C.RUST_D, C.CHAR);
  b.superBlock(0, 7.0, 14.2, 8.0, 2.5, 11.8, C.CHAR, C.CHAR_L, C.RUST, C.CHAR);
  b.windowRow(0, 8.5, 20.15, 6.2, 0.65, 6, '+z', C.CHAR);
  b.box(4.8, 8.0, 17.5, 1.6, 1.2, 2.8, C.SCORCH, true, C.CHAR);
  b.rotBox(-4.6, 7.8, 17.5, 1.5, 1.1, 2.6, 0.1, -0.2, 0.35, C.CHAR_L);

  // Collapsed mainmast pitched over port side with broken yardarm & radar
  b.tube([0, 9.5, 8.8], [-8.5, 10.2, 2.5], 0.2, 0.1, 4, C.CHAR_L);
  b.tube([1.2, 9.4, 8.2], [-7.6, 9.8, 3.1], 0.18, 0.09, 4, C.RUST_D);
  b.tube([-1.0, 9.4, 9.2], [-9.2, 9.6, 2.0], 0.18, 0.09, 4, C.CHAR_L);
  b.tube([-4.2, 9.8, 5.5], [-6.5, 11.4, 4.0], 0.1, 0.07, 3, C.RUST);
  b.rotBox(-8.6, 10.0, 2.4, 3.8, 1.0, 0.4, 0.4, 0.5, -0.3, C.RUST);
  b.rotBox(-4.8, 10.1, 5.2, 2.2, 0.25, 2.2, 0.2, 0.3, 0.4, C.CHAR_L);

  // Shattered/tilted funnel & twisted torpedo bank + hanging boat
  b.superBlock(0, 3.9, -9.2, 8.4, 2.9, 17.0, C.CHAR_L, C.SCORCH, C.RUST_D, C.CHAR);
  b.rotBox(-0.5, 8.8, -8.8, 4.6, 4.8, 7.8, -0.12, 0.08, 0.24, C.SCORCH, C.CHAR);
  b.rotBox(1.8, 7.4, -7.2, 2.4, 0.2, 3.2, 0.2, 0.5, -0.3, C.RUST);
  b.rotBox(5.3, 4.8, -2.5, 1.9, 1.2, 7.4, 0.05, 0.18, -0.15, C.RUST_D);
  b.rotBox(-5.6, 4.1, -16.5, 1.8, 1.1, 5.2, 0.25, -0.2, 0.55, C.SCORCH);

  // Aft deckhouse & superfiring stern guns (partially intact grey + rust)
  b.superBlock(0, 3.9, -24.5, 7.4, 2.8, 12.5, C.HULL_D, C.HULL_M, C.RUST_D, C.SCORCH);
  b.tube([0, 6.7, -21.0], [-4.5, 8.4, -24.5], 0.15, 0.08, 4, C.RUST_D);
  b.box(0, 3.85, -40.5, 4.6, 2.1, 5.4, C.HULL_D, true, C.DECK_D);
  b.sovietGun(0, 5.95, -40.5, -1, true, 1.05);
  b.sovietGun(0, 3.75, -50.2, -1, true, 1.05);

  // Surviving railings, life rafts & portholes
  b.railing([6.1, 4.7, 24.0], [2.5, 6.0, 53.5], 1.0, 5, C.RUST_D);
  b.railing([5.8, 3.9, -32.0], [4.4, 3.6, -60.0], 1.0, 4, C.STEEL);
  b.railing([-5.8, 3.9, -32.0], [-4.4, 3.6, -60.0], 1.0, 4, C.STEEL);
  b.railing([-4.4, 3.6, -60.2], [4.4, 3.6, -60.2], 1.0, 3, C.STEEL);
  b.portholeRow(6.6, 3.1, -30, 26, 8, 1, 0.24);
  b.portholeRow(-6.2, 3.1, -34, -10, 4, -1, 0.24);
  b.lifeRaft(4.6, 4.1, -28.0, 'z');
  b.bowAnchor(3.2, 4.7, 50.2, 1);

  // List 19 deg to port (+roll), pitch bow down, sink 2.4 m so foredeck is half-submerged
  b.rakeBow(36, 61.75, 6.65, 0.8);
  return b.finish({ roll: 0.33, pitch: 0.055, sinkY: -2.4 });
}

// ---------------------------------------------------------------------------
// 4. POLNOCNY-CLASS LANDING SHIP (Project 771 Polnocny-B, Polish-built, 73 m x 9.6 m)
// ---------------------------------------------------------------------------
function buildPolnocny(b) {
  // 73.0 m long (-36.5 to +36.5), 9.6 m beam (half-width 4.8 m), blunt beaching bow
  const HULL = [
    { z: -36.5, wBot: 2.9, wWl: 3.7, wDeck: 3.9, yDeck: 2.85 },
    { z: -26.0, wBot: 3.8, wWl: 4.5, wDeck: 4.7, yDeck: 3.0 },
    { z: -10.0, wBot: 4.1, wWl: 4.7, wDeck: 4.8, yDeck: 3.15 },
    { z: 10.0,  wBot: 4.1, wWl: 4.7, wDeck: 4.8, yDeck: 3.25 },
    { z: 25.0,  wBot: 3.6, wWl: 4.3, wDeck: 4.55, yDeck: 3.55 },
    { z: 33.5,  wBot: 2.5, wWl: 3.1, wDeck: 3.55, yDeck: 4.05 },
    { z: 36.5,  wBot: 2.0, wWl: 2.35, wDeck: 2.6, yDeck: 4.25 }, // blunt bow doors
  ];
  b.warshipHull(HULL);

  // Closed clam-shell bow doors with vertical seam, hinges, and reinforced ribs
  b.box(0, 0.4, 36.6, 4.4, 3.85, 0.22, C.HULL_M, true, C.HULL_L);
  b.box(0, 0.4, 36.74, 0.14, 3.85, 0.14, C.STEEL_D, true);
  for (const s of [-1, 1]) {
    b.box(s * 2.15, 0.9, 36.68, 0.24, 0.55, 0.22, C.STEEL_D, true);
    b.box(s * 2.15, 2.8, 36.68, 0.24, 0.55, 0.22, C.STEEL_D, true);
    b.rustStreak(s * 2.15, 2.75, 36.65, s, 1.5, 0.28);
  }

  // Long foredeck tank-deck trunk & raised cargo hatches with locking ribs (z: -4 to +30)
  b.box(0, 3.2, 13.5, 5.8, 0.85, 33.0, C.SUPER_D, true, C.DECK);
  for (const hz of [24.5, 17.5, 10.5, 3.5]) {
    b.box(0, 4.05, hz, 4.4, 0.35, 5.4, C.SUPER, true, C.DECK_L);
    b.box(0, 4.4, hz - 1.4, 4.5, 0.1, 0.22, C.STEEL_D, true);
    b.box(0, 4.4, hz + 1.4, 4.5, 0.1, 0.22, C.STEEL_D, true);
  }
  // Low side bulwarks & ventilation cowls along tank deck
  for (const s of [-1, 1]) {
    b.box(s * 4.68, 3.2, 13.0, 0.22, 0.95, 34.0, C.HULL_L, true);
    for (const vz of [21.0, 13.5, 6.5]) {
      b.box(s * 3.5, 3.3, vz, 0.55, 0.85, 0.55, C.SUPER_D, true, C.STEEL_L);
    }
  }

  // TWO WM-18 140 mm MULTIPLE ROCKET LAUNCHERS with visible tube rows flanking foredeck
  for (const s of [-1, 1]) {
    b.cylY(s * 3.55, 3.25, 2.5, 0.65, 0.58, 0.95, 6, C.SUPER_D);
    b.rotBox(s * 3.55, 4.65, 2.75, 1.38, 0.76, 2.35, -0.32, 0, 0, C.STEEL, C.STEEL_L);
    for (let r = -1; r <= 1; r++) {
      b.tube([s * 3.55 + r * 0.36, 4.55, 1.85], [s * 3.55 + r * 0.36, 5.25, 3.95], 0.12, 0.12, 4, C.STEEL_D, false, true);
    }
  }

  // AFT-PLACED TALL BRIDGE & DECKHOUSE (Polnocny signature, z: -29.5 to -7.0)
  b.superBlock(0, 3.05, -18.2, 7.6, 3.1, 22.0, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Second tier bridge (z: -18.0 to -8.0)
  b.superBlock(0, 6.15, -12.8, 6.4, 2.65, 10.2, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  b.rotBox(0, 7.75, -7.5, 6.2, 1.9, 0.75, 0.25, 0, 0, C.SUPER, C.SUPER_L);
  b.windowRow(0, 7.8, -7.1, 5.2, 0.55, 7, '+z');
  b.windowRow(3.2, 7.75, -10.5, 3.8, 0.5, 4, '+x');
  b.windowRow(-3.2, 7.75, -10.5, 3.8, 0.5, 4, '-x');
  // Bridge wings + signal lamps
  for (const s of [-1, 1]) {
    b.box(s * 3.85, 7.3, -9.2, 1.4, 1.1, 2.4, C.SUPER, true, C.SUPER_L);
    b.cylY(s * 4.2, 8.4, -8.5, 0.2, 0.2, 0.55, 5, C.STEEL_L);
    // Exterior ladder from main deck to bridge deck
    b.tube([s * 3.95, 3.1, -15.5], [s * 3.95, 6.2, -13.5], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 3.95, 3.1, -14.8], [s * 3.95, 6.2, -12.8], 0.06, 0.06, 3, C.STEEL_L);
  }

  // Distinctive raked-back angled funnel integrated right behind bridge (z = -21.5)
  b.rotBox(0, 8.6, -21.5, 3.2, 5.4, 5.2, -0.28, 0, 0, C.SUPER, C.CHAR);
  b.rotBox(0, 11.2, -22.2, 3.35, 0.75, 5.3, -0.28, 0, 0, C.CHAR_L, C.CHAR);
  b.box(1.65, 7.4, -21.2, 0.14, 1.8, 3.2, C.STEEL_D, true);
  b.box(-1.65, 7.4, -21.2, 0.14, 1.8, 3.2, C.STEEL_D, true);

  // Tall lattice mast atop bridge roof + Drum Tilt fire-control radar
  b.latticeMast(0, 8.8, -13.2, 2.1, 0.85, 8.6);
  b.box(0, 16.0, -13.2, 2.4, 0.4, 0.45, C.RADOME_D, true);
  b.cylY(0, 6.15, -26.5, 0.75, 0.6, 1.75, 7, C.SUPER_L);
  b.cylZ(0, 8.25, -26.7, 0.72, 0.68, 1.15, 7, C.RADOME_D);

  // Two AK-230 twin 30 mm dome turrets (forward of bridge on raised barbette + aft stern)
  b.box(0, 4.05, -4.5, 2.8, 1.2, 2.8, C.SUPER_D, true, C.SUPER);
  b.ak230(0, 5.25, -4.5, 1);
  b.ak230(0, 2.95, -32.2, -1);

  // Details: bow anchors, hull number, portholes, doors, life rafts, dual ship boats, winches, railings
  b.hullNumber('114', HULL, 1.99, 27.5, 1.31);
  for (const s of [-1, 1]) {
    b.bowAnchor(s * 3.7, 3.45, 31.2, s);
    b.portholeRow(s * 4.72, 2.35, -26, 20, 8, s, 0.22);
    b.door(s * 3.8, 3.15, -12.0, s > 0 ? '+x' : '-x');
    b.door(s * 3.8, 3.15, -22.0, s > 0 ? '+x' : '-x');
    b.lifeRaft(s * 4.2, 3.15, -28.0, 'z');
    b.lifeRaft(s * 4.2, 3.15, -25.2, 'z');
    b.rustStreak(s * 4.75, 3.15, 14.0, s, 1.5, 0.32);
    b.rustStreak(s * 4.7, 3.05, -18.0, s, 1.5, 0.32);
    b.railing([s * 4.65, 4.15, -4.0], [s * 3.55, 4.15, 33.0], 0.85, 6);
    b.railing([s * 4.4, 3.0, -29.0], [s * 3.8, 2.85, -36.0], 0.95, 3);
    b.shipBoat(s * 3.9, 6.2, -23.5, 4.8, 1.55);
    // Foredeck bollards & anchor chain strips
    b.box(s * 3.6, 3.65, 28.5, 0.4, 0.45, 0.65, C.STEEL_D, true);
    b.box(s * 1.4, 3.95, 31.8, 0.22, 0.14, 4.2, C.CABLE, true);
  }
  b.railing([-3.8, 2.85, -36.1], [3.8, 2.85, -36.1], 0.95, 3);
  b.cylY(0, 2.9, -34.0, 0.45, 0.42, 0.85, 6, C.STEEL_D);
  b.box(0, 3.95, 31.5, 1.4, 0.75, 1.2, C.STEEL_D, true);
  b.rakeBow(28, 36.5, 4.6, 0.25);
  return b.finish();
}

function buildPolnocnyFar(b) {
  b.farHull([
    { z: -36.5, wBot: 2.9, wWl: 3.7, wDeck: 3.9, yDeck: 2.85 },
    { z: -10.0, wBot: 4.1, wWl: 4.7, wDeck: 4.8, yDeck: 3.15 },
    { z: 24.0,  wBot: 3.6, wWl: 4.3, wDeck: 4.5, yDeck: 3.55 },
    { z: 36.5,  wBot: 2.0, wWl: 2.35, wDeck: 2.6, yDeck: 4.25 },
  ]);
  b.box(0, 3.2, 13.5, 5.6, 0.95, 32.0, C.SUPER_D, true, C.DECK);
  b.box(0, 3.05, -18.2, 7.5, 3.1, 22.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 6.15, -12.8, 6.3, 2.65, 10.0, C.SUPER, true, C.SUPER_L);
  b.rotBox(0, 8.6, -21.5, 3.2, 5.4, 5.2, -0.28, 0, 0, C.SUPER, C.CHAR);
  b.box(0, 8.8, -13.2, 1.5, 8.8, 1.5, C.STEEL_L, true);
  b.box(0, 4.05, -4.5, 2.2, 2.0, 2.2, C.SUPER_L, true);
  b.box(3.55, 3.5, 2.5, 1.3, 1.3, 2.2, C.STEEL, true);
  b.box(-3.55, 3.5, 2.5, 1.3, 1.3, 2.2, C.STEEL, true);
  b.rakeBow(28, 36.5, 4.6, 0.25);
  return b.finish();
}

function buildPolnocnyWreck(b) {
  // Burnt, listing 16 deg to starboard and half-sunk bow-down with torn open bow doors
  b.warshipHull([
    { z: -36.5, wBot: 2.9, wWl: 3.7, wDeck: 3.9, yDeck: 2.85 },
    { z: -18.0, wBot: 4.0, wWl: 4.6, wDeck: 4.75, yDeck: 3.05 },
    { z: 2.0,   wBot: 4.0, wWl: 4.6, wDeck: 4.5, yDeck: 2.75 }, // buckled foredeck
    { z: 22.0,  wBot: 3.7, wWl: 4.3, wDeck: 4.4, yDeck: 3.35 },
    { z: 34.0,  wBot: 2.4, wWl: 3.0, wDeck: 3.4, yDeck: 3.95 },
    { z: 36.5,  wBot: 2.0, wWl: 2.35, wDeck: 2.6, yDeck: 4.15 },
  ], { hull: C.SCORCH, hullM: C.CHAR_L, hullL: C.RUST_D, deck: C.CHAR, deckD: C.SCORCH, sternHex: C.HULL });

  // Surviving grey patch at stern
  b.box(0, 0.8, -30.5, 8.0, 2.1, 11.5, C.HULL_M, true, C.DECK_D);

  // Torn open bow doors with inner stiffening ribs + dark tank deck opening
  b.box(0, 0.8, 35.8, 3.8, 3.1, 1.4, C.CHAR, true);
  b.rotBox(-2.8, 2.2, 37.2, 2.2, 3.6, 0.24, 0.1, -0.85, 0.15, C.RUST_D, C.CHAR_L);
  b.rotBox(-2.6, 1.5, 37.0, 2.0, 0.18, 0.35, 0.1, -0.85, 0.15, C.CHAR_L);
  b.rotBox(-2.6, 2.8, 37.0, 2.0, 0.18, 0.35, 0.1, -0.85, 0.15, C.CHAR_L);
  b.rotBox(2.9, 2.0, 36.8, 2.1, 3.4, 0.24, -0.15, 0.65, -0.2, C.SCORCH, C.RUST);
  b.rotBox(2.7, 1.4, 36.6, 1.9, 0.18, 0.35, -0.15, 0.65, -0.2, C.CHAR_L);
  b.rotBox(2.7, 2.6, 36.6, 1.9, 0.18, 0.35, -0.15, 0.65, -0.2, C.CHAR_L);

  // Buckled foredeck hatches & charred debris
  b.box(0, 3.0, 14.0, 5.5, 0.8, 30.0, C.CHAR, true, C.SCORCH);
  b.rotBox(-0.4, 4.0, 22.0, 4.2, 0.3, 5.2, 0.08, 0.14, -0.12, C.RUST_D);
  b.rotBox(0.8, 3.9, 10.5, 4.0, 0.3, 5.0, -0.1, -0.18, 0.16, C.CHAR_L);
  b.rotBox(-0.5, 3.85, 16.5, 3.8, 0.28, 4.5, 0.14, -0.25, -0.18, C.SCORCH);
  b.rotBox(0.4, 4.05, 4.2, 3.6, 0.25, 4.2, -0.08, 0.22, 0.15, C.RUST);
  // Torn hull breach starboard foredeck with exposed ribs & bent plating
  b.box(4.45, 1.2, 12.0, 0.6, 2.0, 7.5, C.CHAR, true);
  b.rotBox(4.9, 2.2, 15.5, 0.18, 1.8, 2.4, 0.2, 0.5, -0.35, C.RUST);
  b.rotBox(4.85, 1.9, 8.2, 0.18, 1.7, 2.2, -0.25, -0.45, 0.4, C.CHAR_L);
  for (const rz of [9.5, 11.5, 13.5]) b.box(4.35, 1.2, rz, 0.18, 1.9, 0.18, C.RUST, true);

  // One intact-ish rocket launcher, one smashed
  b.cylY(-3.5, 3.1, 2.5, 0.6, 0.55, 0.9, 6, C.CHAR_L);
  b.rotBox(-3.5, 4.4, 2.6, 1.3, 0.7, 2.2, -0.25, 0.2, 0.15, C.RUST_D);
  b.rotBox(3.4, 3.8, 2.2, 1.2, 0.6, 2.0, 0.3, -0.4, -0.45, C.CHAR);

  // Gutted aft bridge, wings & tilted funnel
  b.superBlock(0, 3.0, -18.2, 7.4, 3.0, 21.5, C.CHAR_L, C.SCORCH, C.RUST_D, C.CHAR);
  b.superBlock(0, 6.0, -12.8, 6.2, 2.5, 9.8, C.CHAR, C.SCORCH, C.RUST, C.CHAR);
  b.box(3.8, 7.0, -9.2, 1.3, 1.0, 2.2, C.CHAR_L, true, C.CHAR);
  b.box(-3.8, 7.0, -9.2, 1.3, 1.0, 2.2, C.SCORCH, true, C.RUST_D);
  b.windowRow(0, 7.5, -7.8, 5.0, 0.55, 5, '+z', C.CHAR);
  b.rotBox(0.3, 8.2, -21.5, 3.1, 5.0, 5.0, -0.2, 0.1, -0.22, C.SCORCH, C.CHAR);
  // Broken ship's boat hanging off starboard davit
  b.rotBox(4.3, 5.6, -23.5, 1.5, 0.95, 4.4, 0.25, -0.18, -0.55, C.SCORCH, C.RUST_D);
  b.shipBoat(-3.9, 6.1, -23.5, 4.6, 1.5);

  // Collapsed mast angled across starboard side with crossbars
  b.tube([0, 8.5, -13.2], [6.2, 9.2, -18.5], 0.16, 0.08, 4, C.CHAR_L);
  b.tube([0.8, 8.4, -12.8], [6.8, 8.8, -18.0], 0.14, 0.08, 4, C.RUST_D);
  b.tube([-0.8, 8.4, -13.6], [5.5, 8.9, -19.0], 0.14, 0.08, 4, C.CHAR_L);
  b.tube([3.2, 8.8, -15.8], [4.5, 10.2, -14.8], 0.08, 0.06, 3, C.RUST);
  b.rotBox(6.2, 9.0, -18.4, 2.4, 0.38, 0.45, 0.3, 0.4, -0.4, C.RUST);
  // Broken Drum Tilt pedestal
  b.cylY(0, 6.0, -26.5, 0.7, 0.55, 1.6, 6, C.RUST_D);
  b.rotBox(0.3, 7.9, -26.7, 1.1, 0.9, 1.1, 0.2, -0.3, -0.4, C.CHAR_L);

  // Turrets (fore charred, aft still mostly grey)
  b.ak230(0, 4.9, -4.5, 1, C.CHAR_L);
  b.ak230(0, 2.95, -32.2, -1, C.HULL_M);

  // Bent railings, life rafts, anchors, portholes
  b.railing([-4.5, 3.2, -4.0], [-3.4, 3.9, 32.0], 0.95, 5, C.RUST_D);
  b.railing([4.2, 2.95, -28.0], [3.7, 2.85, -35.8], 0.9, 3, C.STEEL);
  b.railing([-4.2, 2.95, -28.0], [-3.7, 2.85, -35.8], 0.9, 3, C.STEEL);
  b.railing([-3.7, 2.85, -36.0], [3.7, 2.85, -36.0], 0.9, 3, C.STEEL);
  b.lifeRaft(-4.1, 3.1, -27.5, 'z');
  b.bowAnchor(-3.6, 3.4, 31.0, -1);
  b.portholeRow(-4.6, 2.25, -26, 18, 6, -1, 0.22);
  b.portholeRow(4.5, 2.25, -28, -10, 4, 1, 0.22);

  // List 16 deg to starboard (-roll), pitch bow down, sink 1.65 m
  b.rakeBow(28, 36.5, 4.6, 0.25);
  return b.finish({ roll: -0.28, pitch: 0.055, sinkY: -1.65 });
}

// ---------------------------------------------------------------------------
// 5. SOVIET OCEAN MINESWEEPER (Project 266M Natya-class, 61 m x 10.2 m)
// ---------------------------------------------------------------------------
function buildMinesweeperSu(b) {
  // 61.0 m long (-30.5 to +30.5), 10.2 m beam (half-width 5.1 m), low aft working deck
  const HULL = [
    { z: -30.5, wBot: 2.9,  wWl: 3.9,  wDeck: 4.1,  yDeck: 2.45 }, // low sweep deck
    { z: -18.5, wBot: 3.9,  wWl: 4.75, wDeck: 4.95, yDeck: 2.6 },
    { z: -6.0,  wBot: 4.2,  wWl: 4.95, wDeck: 5.1,  yDeck: 3.35 }, // raised forecastle step
    { z: 10.0,  wBot: 4.0,  wWl: 4.85, wDeck: 5.05, yDeck: 3.65 },
    { z: 21.0,  wBot: 2.5,  wWl: 3.4,  wDeck: 4.0,  yDeck: 4.15 },
    { z: 27.5,  wBot: 0.85, wWl: 1.45, wDeck: 2.05, yDeck: 4.55 },
    { z: 30.5,  wBot: 0.1,  wWl: 0.18, wDeck: 0.26, yDeck: 4.75 },
  ];
  b.warshipHull(HULL);

  // Compact 2-level bridge & central deckhouse (z: -12.0 to +11.5)
  b.superBlock(0, 3.4, 0.5, 6.8, 2.65, 22.5, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  // Upper bridge (z: +2.0 to +10.2)
  b.superBlock(0, 6.05, 6.2, 5.6, 2.35, 8.0, C.SUPER_D, C.SUPER, C.SUPER_L, C.SUPER);
  b.rotBox(0, 7.5, 10.35, 5.4, 1.75, 0.7, 0.26, 0, 0, C.SUPER, C.SUPER_L);
  b.windowRow(0, 7.55, 10.7, 4.6, 0.5, 6, '+z');
  b.windowRow(2.8, 7.5, 7.5, 3.4, 0.48, 4, '+x');
  b.windowRow(-2.8, 7.5, 7.5, 3.4, 0.48, 4, '-x');
  // Open bridge wings
  b.box(3.45, 7.0, 8.6, 1.35, 1.05, 2.2, C.SUPER, true, C.SUPER_L);
  b.box(-3.45, 7.0, 8.6, 1.35, 1.05, 2.2, C.SUPER, true, C.SUPER_L);

  // Tall lattice mast with Don-2 navigation & Drum Tilt fire-control radar
  b.latticeMast(0, 8.4, 4.0, 2.0, 0.8, 8.8);
  b.box(0, 15.8, 4.0, 2.3, 0.38, 0.45, C.RADOME_D, true);
  b.cylY(0, 8.4, 8.6, 0.7, 0.58, 1.2, 6, C.SUPER_L);
  b.cylZ(0, 9.95, 8.9, 0.65, 0.6, 1.0, 6, C.RADOME_D);

  // Distinctive wide single funnel amidships (z = -4.2)
  b.rotBox(0, 8.1, -4.2, 2.8, 4.5, 4.8, -0.14, 0, 0, C.SUPER, C.CHAR);
  b.rotBox(0, 10.35, -4.5, 2.95, 0.7, 4.9, -0.14, 0, 0, C.CHAR_L, C.CHAR);

  // Armament: 2x RBU-1200 on foredeck, 2x AK-230 twin 30mm (fore & aft), 2x 2M-3M twin 25mm midships
  b.rbu(2.1, 4.05, 20.8, 0.78);
  b.rbu(-2.1, 4.05, 20.8, 0.78);
  b.ak230(0, 3.85, 15.2, 1);
  b.ak230(0, 6.05, -9.2, -1);
  for (const s of [-1, 1]) {
    b.cylY(s * 3.85, 3.45, -6.5, 0.58, 0.52, 0.9, 5, C.SUPER_L);
    b.tube([s * 3.85, 4.15, -6.5], [s * 4.85, 4.45, -6.5], 0.06, 0.04, 3, C.STEEL_D);
  }

  // MINESWEEPING GEAR ON LOW QUARTERDECK (z: -30 to -12) — key silhouette!
  b.box(0, 2.55, -15.8, 4.2, 1.35, 2.6, C.STEEL, true, C.STEEL_L);
  b.cylZ(-1.3, 3.55, -15.8, 0.75, 0.75, 1.6, 6, C.CABLE);
  b.cylZ(1.3, 3.55, -15.8, 0.75, 0.75, 1.6, 6, C.CABLE);
  for (const s of [-1, 1]) {
    b.cylZ(s * 3.25, 3.35, -21.5, 0.45, 0.35, 4.6, 5, C.LIFE_OR);
    b.box(s * 3.25, 2.55, -20.2, 0.9, 0.65, 0.3, C.STEEL_D, true);
    b.box(s * 3.25, 2.55, -22.8, 0.9, 0.65, 0.3, C.STEEL_D, true);
    b.box(s * 1.9, 2.55, -23.5, 0.16, 0.22, 13.0, C.STEEL_D, true);
  }
  // Prominent stern A-frame / sweep crane gantry over the transom
  b.tube([-3.2, 2.45, -27.5], [-1.9, 7.6, -29.8], 0.15, 0.12, 4, C.STEEL_L);
  b.tube([3.2, 2.45, -27.5], [1.9, 7.6, -29.8], 0.15, 0.12, 4, C.STEEL_L);
  b.tube([-2.0, 7.6, -29.8], [2.0, 7.6, -29.8], 0.14, 0.14, 4, C.STEEL_L);
  b.tube([0, 7.6, -29.8], [0, 5.2, -29.8], 0.05, 0.05, 3, C.CABLE);
  b.box(0, 2.45, -30.3, 3.6, 0.42, 0.5, C.STEEL_D, true);

  // Details: bow anchors, hull number, portholes, doors, life rafts, ship boat, rust, railings
  b.hullNumber('417', HULL, 2.25, 21.8, 1.19);
  for (const s of [-1, 1]) {
    b.bowAnchor(s * 2.85, 3.65, 25.2, s);
    b.portholeRow(s * 4.95, 2.5, -14, 14, 7, s, 0.22);
    b.door(s * 3.4, 3.5, 2.5, s > 0 ? '+x' : '-x');
    b.door(s * 3.4, 3.5, -4.5, s > 0 ? '+x' : '-x');
    b.lifeRaft(s * 4.0, 3.5, 1.5, 'z');
    b.lifeRaft(s * 4.0, 3.5, -1.2, 'z');
    b.rustStreak(s * 4.95, 3.4, 10.0, s, 1.5, 0.3);
    b.rustStreak(s * 4.85, 2.6, -20.0, s, 1.2, 0.3);
    b.railing([s * 4.8, 3.65, 11.5], [s * 2.0, 4.55, 27.5], 1.0, 4);
    b.railing([s * 4.8, 2.65, -14.0], [s * 4.1, 2.45, -28.0], 0.95, 3);
  }
  b.shipBoat(3.55, 6.1, -0.5, 4.4, 1.45);
  b.cylY(0, 4.3, 25.2, 0.4, 0.38, 0.75, 5, C.STEEL_D);
  b.rakeBow(15, 30.5, 4.75, 0.6);
  return b.finish();
}

function buildMinesweeperSuFar(b) {
  b.farHull([
    { z: -30.5, wBot: 2.9, wWl: 3.9, wDeck: 4.1, yDeck: 2.45 },
    { z: -6.0,  wBot: 4.2, wWl: 4.95, wDeck: 5.1, yDeck: 3.35 },
    { z: 18.0,  wBot: 2.8, wWl: 3.7, wDeck: 4.2, yDeck: 4.05 },
    { z: 30.5,  wBot: 0.12, wWl: 0.2, wDeck: 0.28, yDeck: 4.75 },
  ]);
  b.box(0, 3.4, 0.5, 6.7, 2.65, 22.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 6.05, 6.2, 5.5, 2.35, 8.0, C.SUPER, true, C.SUPER_L);
  b.box(0, 8.4, 4.0, 1.4, 8.6, 1.4, C.STEEL_L, true);
  b.rotBox(0, 8.1, -4.2, 2.8, 4.5, 4.8, -0.14, 0, 0, C.SUPER, C.CHAR);
  b.box(0, 2.55, -15.8, 4.0, 1.4, 2.5, C.STEEL, true);
  b.tube([-3.0, 2.45, -27.5], [-1.8, 7.5, -29.6], 0.16, 0.14, 3, C.STEEL_L);
  b.tube([3.0, 2.45, -27.5], [1.8, 7.5, -29.6], 0.16, 0.14, 3, C.STEEL_L);
  b.tube([-1.9, 7.5, -29.6], [1.9, 7.5, -29.6], 0.15, 0.15, 3, C.STEEL_L);
  b.box(0, 3.85, 15.2, 1.8, 1.2, 1.8, C.SUPER_L, true);
  b.rakeBow(15, 30.5, 4.75, 0.6);
  return b.finish();
}

const BUILDERS = {
  osa_boat: buildOsa,
  osa_boat_far: buildOsaFar,
  osa_boat_wreck: buildOsaWreck,
  nanuchka: buildNanuchka,
  nanuchka_far: buildNanuchkaFar,
  krivak: buildKrivak,
  krivak_far: buildKrivakFar,
  krivak_wreck: buildKrivakWreck,
  polnocny: buildPolnocny,
  polnocny_far: buildPolnocnyFar,
  polnocny_wreck: buildPolnocnyWreck,
  minesweeper_su: buildMinesweeperSu,
  minesweeper_su_far: buildMinesweeperSuFar,
};

export function buildWarshipGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown warship piece: ${name}`);
  return fn(makeBuilder(THREE));
}
