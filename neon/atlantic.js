/* North Atlantic convoy ships, NATO escorts, Cold War submarines, and sea props (Autumn Forge, October 1985).
   Preview in neon/atlantic.html.
   Exports: ATLANTIC_LIMITS, ATLANTIC_NAMES, buildAtlanticGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), bow toward +z.
   Metres, y up, waterline at y = 0, hulls extend 2 m below y = 0, outward-wound faces. */

export const ATLANTIC_LIMITS = {
  perry_frigate: 1800,
  perry_frigate_far: 120,
  leander_frigate: 1800,
  leander_frigate_far: 120,
  container_ship: 1600,
  container_ship_far: 120,
  cargo_ship: 1600,
  cargo_ship_far: 120,
  tanker: 1500,
  tanker_far: 120,
  roro_ship: 1500,
  roro_ship_far: 120,
  victor_sub: 900,
  victor_sub_far: 120,
  la_sub: 900,
  la_sub_far: 120,
  periscope: 60,
  lifeboat: 120,
  torpedo: 60,
};

export const ATLANTIC_NAMES = Object.keys(ATLANTIC_LIMITS);

// Muted 1985 North Atlantic naval & merchant palette (no brand logos or bright neon)
const C = {
  US_HULL: 0x737b82,
  US_HULL_M: 0x656d74,
  US_HULL_D: 0x525a61,
  US_HULL_L: 0x879097,
  RN_HULL: 0x7e868a,
  RN_HULL_M: 0x6f777b,
  RN_HULL_D: 0x596165,
  RN_HULL_L: 0x939b9f,
  DECK_NATO: 0x4b5156,
  DECK_NATO_D: 0x3a4044,
  MERCH_DARK: 0x2e363c,
  MERCH_DARK_M: 0x39434a,
  MERCH_RED: 0x5d2e28,
  MERCH_BLU: 0x354958,
  MERCH_GRN: 0x344a40,
  MERCH_DECK: 0x535754,
  MERCH_DECK_R: 0x633b31,
  WHITE: 0xc2c0b6,
  WHITE_D: 0xa1a096,
  WHITE_M: 0xb1b0a6,
  WATERLINE: 0x22272a,
  BOOT: 0x522a24,
  STEEL: 0x4c5358,
  STEEL_D: 0x2d3236,
  STEEL_L: 0x6d757a,
  GLASS: 0x1e2c36,
  RADOME: 0xb4b8b2,
  RADOME_D: 0x8d938f,
  RUST: 0x684231,
  RUST_D: 0x4b2e22,
  CHAR: 0x22201e,
  SUB_BLACK: 0x25292c,
  SUB_DARK: 0x31363a,
  SUB_TOP: 0x3d4348,
  SUB_BOOT: 0x3f2420,
  LIFE_OR: 0xa64e2c,
  LIFE_OR_D: 0x823b20,
  CONT_R: 0x7a3d33,
  CONT_B: 0x3a5266,
  CONT_O: 0x947945,
  CONT_G: 0x455c4a,
  CONT_W: 0x8f8e86,
  ARMY_OD: 0x4e553d,
  ARMY_OD_D: 0x3b402d,
  ARMY_TAN: 0x7c7458,
  YELLOW_M: 0xb39546,
  FUNNEL_B: 0x824433,
  FUNNEL_Y: 0xa2884b,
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

  function shipHull(stations, opts = {}) {
    const boot = opts.boot ?? C.BOOT;
    const wl = opts.wl ?? C.WATERLINE;
    const hull = opts.hull ?? C.US_HULL;
    const hullM = opts.hullM ?? C.US_HULL_M;
    const hullL = opts.hullL ?? C.US_HULL_L;
    const deck = opts.deck ?? C.DECK_NATO;
    const deckD = opts.deckD ?? C.DECK_NATO_D;
    const yWl = opts.yWl ?? 0.45;
    const rings = stations.map((st) => {
      const yMid = st.yMid ?? (yWl + (st.yDeck - yWl) * 0.55);
      const wMid = st.wMid ?? (st.wWl + (st.wDeck - st.wWl) * 0.55);
      return {
        z: st.z,
        pts: [
          [-st.wBot, -2.0],
          [st.wBot, -2.0],
          [st.wWl, yWl],
          [wMid, yMid],
          [st.wDeck, st.yDeck],
          [-st.wDeck, st.yDeck],
          [-wMid, yMid],
          [-st.wWl, yWl],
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
    }, opts.sternHex ?? hullM, opts.bowHex ?? hullM);
  }

  function farHull(stations, opts = {}) {
    const wl = opts.wl ?? C.WATERLINE;
    const hull = opts.hull ?? C.US_HULL;
    const hullL = opts.hullL ?? C.US_HULL_L;
    const deck = opts.deck ?? C.DECK_NATO;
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
    }, opts.sternHex ?? hull, opts.bowHex ?? hull);
  }

  function superBlock(cx, y0, cz, sx, sy, sz, baseHex, wallHex, topTrim, roofHex) {
    const hBase = Math.min(0.35, sy * 0.14);
    const hTrim = Math.min(0.3, sy * 0.14);
    const hMid = Math.max(0.1, sy - hBase - hTrim);
    box(cx, y0, cz, sx, hBase, sz, baseHex, true);
    box(cx, y0 + hBase, cz, sx * 0.995, hMid, sz * 0.995, wallHex, true);
    box(cx, y0 + hBase + hMid, cz, sx * 1.01, hTrim, sz * 1.01, topTrim, true, roofHex);
  }

  function faceQuad(cx, y0, cz, w, h, face = '+z', hex = C.GLASS) {
    const hw = w / 2, y1 = y0 + h, eps = 0.05;
    if (face === '+z') quad([cx - hw, y0, cz + eps], [cx + hw, y0, cz + eps], [cx + hw, y1, cz + eps], [cx - hw, y1, cz + eps], hex);
    else if (face === '-z') quad([cx + hw, y0, cz - eps], [cx - hw, y0, cz - eps], [cx - hw, y1, cz - eps], [cx + hw, y1, cz - eps], hex);
    else if (face === '+x') quad([cx + eps, y0, cz + hw], [cx + eps, y0, cz - hw], [cx + eps, y1, cz - hw], [cx + eps, y1, cz + hw], hex);
    else quad([cx - eps, y0, cz - hw], [cx - eps, y0, cz + hw], [cx - eps, y1, cz + hw], [cx - eps, y1, cz - hw], hex);
  }

  function windowRow(cx, y0, cz, totalW, h, count, face = '+z', hex = C.GLASS) {
    const gap = totalW / count;
    const w = gap * 0.7;
    for (let i = 0; i < count; i++) {
      const off = -totalW / 2 + gap * (i + 0.5);
      if (face === '+z' || face === '-z') faceQuad(cx + off, y0, cz, w, h, face, hex);
      else faceQuad(cx, y0, cz + off, w, h, face, hex);
    }
  }

  function portholeRow(x, y, z0, z1, count, side = 1, r = 0.24) {
    const face = side > 0 ? '+x' : '-x';
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      faceQuad(x, y - r, z0 + (z1 - z0) * t, r * 2, r * 2, face, C.GLASS);
    }
  }

  function door(x, y0, z, side = '+x', w = 0.78, h = 1.75) {
    faceQuad(x, y0, z, w, h, side, C.STEEL_D);
  }

  function railing(p0, p1, h = 1.05, posts = 4, hex = C.STEEL_L) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    tube([p0[0], p0[1] + h, p0[2]], [p1[0], p1[1] + h, p1[2]], 0.045, 0.045, 3, hex);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const x = p0[0] + dx * t, y = p0[1] + dy * t, z = p0[2] + dz * t;
      tube([x, y, z], [x, y + h, z], 0.035, 0.03, 3, hex);
    }
  }

  function latticeMast(cx, y0, cz, baseW, topW, h, hex = C.STEEL_L) {
    const bw = baseW / 2, tw = topW / 2, y1 = y0 + h;
    const legs = [
      [[-bw, y0, -bw], [-tw, y1, -tw]],
      [[bw, y0, -bw], [tw, y1, -tw]],
      [[bw, y0, bw], [tw, y1, tw]],
      [[-bw, y0, bw], [-tw, y1, tw]],
    ];
    for (const [a, b] of legs) tube(a.map((v, i) => v + [cx, 0, cz][i]), b.map((v, i) => v + [cx, 0, cz][i]), 0.12, 0.06, 3, hex);
    const ym = y0 + h * 0.52, wm = baseW * 0.55 + topW * 0.45;
    box(cx, ym, cz, wm * 1.4, 0.18, wm * 1.4, C.STEEL, true, C.STEEL_L);
    box(cx, y1 - 0.15, cz, topW * 1.5, 0.18, topW * 1.5, C.STEEL, true, C.STEEL_L);
    tube([cx - baseW * 1.6, y0 + h * 0.76, cz], [cx + baseW * 1.6, y0 + h * 0.76, cz], 0.06, 0.045, 3, hex);
    tube([cx, y1, cz], [cx, y1 + h * 0.25, cz], 0.06, 0.025, 3, C.STEEL);
  }

  function bowAnchor(x, y, z, side = 1) {
    box(x + side * 0.14, y - 0.4, z, 0.22, 0.85, 0.48, C.STEEL_D, true);
    faceQuad(x, y - 1.9, z, 0.42, 1.55, side > 0 ? '+x' : '-x', C.RUST);
  }

  function rustStreak(x, yTop, z, side = 1, h = 1.6, w = 0.36) {
    faceQuad(x, yTop - h, z, w, h, side > 0 ? '+x' : '-x', C.RUST);
  }

  // White hull number on both bows, laid on the plating (hull = the stations of the hull function). Four strokes a side at most: only the digits 1, 4 and 7
  function hullNumber(str, hull, yBot, zMid, h) {
    const w = h * 0.55, th = h * 0.17, step = h * 0.8, wl = 0.45;
    const D = { 1: [[w * 0.4, 0, w * 0.4 + th, h]], 4: [[0, h * 0.4, th, h], [0, h * 0.3, w, h * 0.3 + th], [w - th, 0, w, h]], 7: [[0, h - th, w, h], [w - th, 0, w, h - th]] };
    const at = (y, z) => {
      let i = 0; while (i < hull.length - 2 && hull[i + 1].z < z) i++;
      const a = hull[i], c = hull[i + 1], k = (z - a.z) / (c.z - a.z), mix = (f) => f(a) + (f(c) - f(a)) * k;
      const yM = mix((q) => wl + (q.yDeck - wl) * 0.55), wM = mix((q) => q.wWl + (q.wDeck - q.wWl) * 0.55), wW = mix((q) => q.wWl), wD = mix((q) => q.wDeck), yD = mix((q) => q.yDeck);
      return (y < yM ? wW + (wM - wW) * (y - wl) / (yM - wl) : wM + (wD - wM) * (y - yM) / (yD - yM)) + 0.09;
    };
    for (const s of [-1, 1]) [...str].forEach((ch, n) => {
      for (const [u0, v0, u1, v1] of D[ch]) {      // read from outside: left is the bow on the +x side, the stern on the other
        const z = (u) => zMid - s * (n * step + u - (str.length * step - step + w) / 2), P = (u, v) => [s * at(yBot + v, z(u)), yBot + v, z(u)];
        quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), C.WHITE);
      }
    });
  }

  function lifeRaft(cx, y0, cz) {
    cylZ(cx, y0 + 0.38, cz, 0.35, 0.35, 1.2, 6, C.WHITE);
  }

  function davitBoat(cx, y0, cz, len = 7.2, w = 2.2, hex = C.LIFE_OR) {
    box(cx, y0 + 0.35, cz, w, 1.15, len, hex, true, C.WHITE);
    tube([cx, y0, cz - len * 0.36], [cx, y0 + 2.0, cz - len * 0.36], 0.09, 0.08, 3, C.WHITE_D);
    tube([cx, y0, cz + len * 0.36], [cx, y0 + 2.0, cz + len * 0.36], 0.09, 0.08, 3, C.WHITE_D);
  }

  // Mini Cold War tank on cargo deck (hull + tracks + turret + gun barrel)
  function deckTank(cx, y0, cz, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    box(cx, y0, cz, 3.3, 1.1, 6.4, C.ARMY_OD, true, C.ARMY_OD_D);
    box(cx - 1.45, y0, cz, 0.55, 0.85, 6.2, C.CHAR, true);
    box(cx + 1.45, y0, cz, 0.55, 0.85, 6.2, C.CHAR, true);
    box(cx, y0 + 1.1, cz + 0.2, 2.2, 0.85, 2.8, C.ARMY_OD_D, true, C.ARMY_OD);
    tube([cx, y0 + 1.55, cz + 1.4], [cx + s * 3.8, y0 + 1.65, cz + 1.4 + c * 3.8], 0.11, 0.08, 4, C.STEEL_D, false, true);
  }

  // Mini Cold War 2.5-ton military truck on cargo deck (chassis + cab + canvas bed)
  function deckTruck(cx, y0, cz) {
    box(cx, y0, cz, 2.35, 0.75, 6.2, C.ARMY_OD_D, true);
    box(cx, y0 + 0.75, cz + 1.6, 2.2, 1.25, 2.1, C.ARMY_OD, true, C.ARMY_OD);
    box(cx, y0 + 0.75, cz - 1.05, 2.3, 1.65, 3.6, C.ARMY_TAN, true, C.ARMY_TAN);
    faceQuad(cx, y0 + 1.25, cz + 2.66, 1.85, 0.55, '+z', C.GLASS);
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  return {
    tri, quad, box, rotBox, cylY, cylZ, tube, loftZBands,
    shipHull, farHull, superBlock, faceQuad, windowRow, portholeRow, door,
    railing, latticeMast, bowAnchor, rustStreak, hullNumber, lifeRaft,
    davitBoat, deckTank, deckTruck, finish,
  };
}

// ---------------------------------------------------------------------------
// 1. US OLIVER HAZARD PERRY-CLASS FRIGATE (FFG-7, 136 m x 14.0 m)
// ---------------------------------------------------------------------------
function buildPerryFrigate(b) {
  const HULL = [
    { z: -68.0, wBot: 3.4,  wWl: 5.0,  wDeck: 5.4,  yDeck: 3.8 }, // flight deck transom
    { z: -48.0, wBot: 4.9,  wWl: 6.4,  wDeck: 6.7,  yDeck: 4.1 },
    { z: -22.0, wBot: 5.4,  wWl: 6.8,  wDeck: 7.0,  yDeck: 4.4 },
    { z: 8.0,   wBot: 5.4,  wWl: 6.8,  wDeck: 7.0,  yDeck: 4.8 },
    { z: 34.0,  wBot: 4.2,  wWl: 5.5,  wDeck: 6.0,  yDeck: 5.5 },
    { z: 54.0,  wBot: 1.8,  wWl: 2.7,  wDeck: 3.5,  yDeck: 6.4 },
    { z: 68.0,  wBot: 0.14, wWl: 0.24, wDeck: 0.36, yDeck: 7.2 },
  ];
  b.shipHull(HULL, { hull: C.US_HULL, hullM: C.US_HULL_M, hullL: C.US_HULL_L, deck: C.DECK_NATO, deckD: C.DECK_NATO_D });

  // Mk 13 single-arm SAM/Harpoon launcher on foredeck (z = +46)
  b.cylY(0, 5.95, 45.5, 2.2, 2.05, 1.3, 8, C.US_HULL_D, true, false, C.US_HULL_L);
  b.box(0, 7.25, 45.5, 1.6, 1.35, 1.8, C.US_HULL, true, C.US_HULL_L);
  b.tube([0, 8.2, 45.5], [0, 10.6, 48.2], 0.24, 0.18, 5, C.WHITE, false, true);

  // Full-width flush aluminum superstructure (signature Perry block, z: -44 to +28)
  b.superBlock(0, 4.45, -8.5, 11.4, 3.6, 68.0, C.US_HULL_D, C.US_HULL, C.US_HULL_L, C.DECK_NATO);
  // Forward bridge block (z: +11 to +26)
  b.superBlock(0, 8.05, 18.5, 9.8, 2.9, 14.5, C.US_HULL_D, C.US_HULL, C.US_HULL_L, C.DECK_NATO_D);
  b.rotBox(0, 9.8, 26.0, 9.4, 2.2, 0.85, 0.24, 0, 0, C.US_HULL, C.US_HULL_L);
  b.windowRow(0, 9.95, 26.55, 8.0, 0.65, 9, '+z');
  b.windowRow(4.9, 9.9, 21.5, 6.2, 0.58, 5, '+x');
  b.windowRow(-4.9, 9.9, 21.5, 6.2, 0.58, 5, '-x');
  // Bridge wings
  for (const s of [-1, 1]) b.box(s * 5.7, 9.1, 22.8, 1.6, 1.25, 3.2, C.US_HULL, true, C.DECK_NATO);

  // Mk 92 CAS egg-shaped radome atop bridge roof (z = +21.5)
  b.cylY(0, 10.95, 21.5, 1.5, 1.35, 1.5, 8, C.US_HULL_L);
  b.cylY(0, 12.45, 21.5, 1.65, 1.45, 2.2, 8, C.RADOME, true, true, C.WHITE);
  b.cylY(0, 14.65, 21.5, 1.45, 0.5, 0.85, 8, C.WHITE, true, false);

  // Tall tapered lattice foremast (z = +11.5) with SPS-49 large 2D radar + SPS-55
  b.latticeMast(0, 10.95, 12.0, 3.4, 1.15, 15.5);
  // SPS-49 large curved rectangular dish facing forward
  b.box(0, 22.8, 12.6, 5.2, 2.1, 0.55, C.RADOME_D, true, C.WHITE);
  b.box(0, 26.3, 12.0, 2.6, 0.45, 0.45, C.RADOME, true);

  // Compact gas-turbine exhaust stack amidships (z = -2.5)
  b.superBlock(0, 8.05, -2.5, 6.2, 3.8, 8.8, C.US_HULL_D, C.US_HULL, C.US_HULL_L, C.CHAR);
  b.box(0, 11.85, -2.5, 5.4, 0.75, 7.6, C.CHAR, true);
  // Secondary stub mast with STIR radar dish aft of stack (z = -12.5)
  b.latticeMast(0, 8.05, -12.5, 2.2, 0.85, 9.2);
  b.cylZ(0, 15.6, -11.5, 1.1, 0.95, 0.75, 7, C.RADOME);

  // SIGNATURE PERRY FEATURE: Mk 75 (OTO Melara 76 mm) gun turret mounted MIDSHIPS atop deckhouse (z = -20.5)
  b.cylY(0, 8.05, -20.5, 1.85, 1.55, 1.7, 8, C.US_HULL_L, true, false, C.WHITE);
  b.tube([0, 9.1, -19.2], [0, 9.65, -14.2], 0.13, 0.09, 5, C.STEEL_D, false, true);

  // Phalanx Mk 15 CIWS ("R2-D2") on aft hangar roof (z = -36.5)
  b.box(0, 8.05, -36.5, 1.8, 1.1, 1.8, C.US_HULL_D, true);
  b.cylY(0, 9.15, -36.5, 0.65, 0.62, 1.65, 7, C.WHITE, true, false, C.WHITE);
  b.tube([0, 9.6, -37.2], [0, 9.9, -39.2], 0.11, 0.09, 4, C.STEEL_D, false, true);

  // Twin dark LAMPS helicopter hangar doors facing aft flight deck (z = -42.5)
  b.faceQuad(-2.5, 4.5, -42.5, 4.1, 3.2, '-z', C.CHAR);
  b.faceQuad(2.5, 4.5, -42.5, 4.1, 3.2, '-z', C.CHAR);

  // Aft flight deck white landing circle & centerline markings (z = -56)
  b.box(0, 4.05, -55.5, 0.28, 0.06, 20.0, C.WHITE, true);
  b.box(0, 4.05, -56.0, 6.2, 0.06, 0.28, C.WHITE, true);
  b.box(-3.1, 4.05, -56.0, 0.28, 0.06, 5.2, C.WHITE, true);
  b.box(3.1, 4.05, -56.0, 0.28, 0.06, 5.2, C.WHITE, true);

  // Mk 32 triple ASW torpedo tubes (3 barrels per side), boats, life rafts, satcom, SRBOC, ladders, anchors, railings
  b.hullNumber('41', HULL, 3.59, 48.0, 1.62);
  for (const s of [-1, 1]) {
    // Mk 32 triple torpedo tubes
    b.box(s * 5.9, 4.5, -15.0, 0.9, 0.45, 2.2, C.STEEL, true);
    for (let t = -1; t <= 1; t++) {
      b.cylZ(s * 5.9 + t * 0.24, 5.15, -15.0, 0.14, 0.14, 3.2, 5, C.US_HULL_L);
    }
    b.davitBoat(s * 5.9, 4.6, -26.0, 5.8, 1.75, C.US_HULL_L);
    b.lifeRaft(s * 5.9, 4.6, 12.0);
    b.lifeRaft(s * 5.9, 4.6, 9.2);
    b.lifeRaft(s * 5.9, 4.6, 6.4);
    // OE-82 SATCOM dome on bridge wings + SRBOC chaff launchers + bridge alidades
    b.cylY(s * 5.4, 10.35, 22.8, 0.55, 0.55, 0.75, 6, C.WHITE, true, false);
    b.rotBox(s * 4.9, 8.65, 6.5, 0.75, 0.85, 1.35, -0.45, s * 0.3, 0, C.STEEL_L);
    b.cylY(s * 5.8, 10.35, 24.0, 0.18, 0.16, 0.65, 5, C.STEEL_D);
    // Exterior ladders up superstructure
    b.tube([s * 5.8, 4.5, 18.0], [s * 5.8, 8.1, 16.0], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 5.8, 4.5, 17.2], [s * 5.8, 8.1, 15.2], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 5.8, 4.5, -32.0], [s * 5.8, 8.1, -30.0], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 5.8, 4.5, -31.2], [s * 5.8, 8.1, -29.2], 0.06, 0.06, 3, C.STEEL_L);
    // Anchor, chain, bollards, portholes, doors, rust, railings
    b.bowAnchor(s * 3.8, 5.6, 55.5, s);
    b.box(s * 1.4, 6.0, 52.5, 0.28, 0.16, 9.0, C.CHAR, true);
    b.box(s * 3.6, 5.6, 48.0, 0.45, 0.55, 0.75, C.STEEL_D, true);
    b.box(s * 4.8, 4.1, -63.0, 0.45, 0.55, 0.75, C.STEEL_D, true);
    b.portholeRow(s * 6.9, 3.4, -36, 28, 10, s, 0.24);
    b.door(s * 5.7, 4.55, 6.0, s > 0 ? '+x' : '-x');
    b.door(s * 5.7, 4.55, -28.0, s > 0 ? '+x' : '-x');
    b.rustStreak(s * 6.85, 4.6, 22.0, s, 2.2, 0.45);
    b.rustStreak(s * 6.7, 4.2, -40.0, s, 1.9, 0.42);
    b.railing([s * 6.0, 5.4, 28.0], [s * 2.8, 6.6, 58.0], 1.05, 6);
    b.railing([s * 5.2, 8.05, -18.0], [s * 5.2, 8.05, -42.0], 0.95, 4);
    // Flight deck safety nets & landing signal officer (LSO) shack
    b.rotBox(s * 6.4, 3.9, -55.0, 1.2, 0.1, 22.0, 0, 0, s * 0.25, C.STEEL);
  }
  b.box(-4.6, 4.1, -44.2, 1.5, 2.1, 1.8, C.US_HULL_L, true, C.DECK_NATO);
  b.faceQuad(-4.6, 5.1, -45.15, 1.1, 0.65, '-z', C.GLASS);
  // Flight deck RAST haul-down track + bridge roof vents + bow breakwater & capstans
  b.box(0, 4.02, -49.5, 0.55, 0.1, 14.0, C.STEEL_D, true);
  b.rotBox(0, 6.65, 58.5, 3.6, 0.8, 0.22, 0, 0.32, 0, C.US_HULL_L);
  b.cylY(1.1, 6.2, 54.0, 0.45, 0.42, 0.85, 6, C.STEEL_D);
  b.cylY(-1.1, 6.2, 54.0, 0.45, 0.42, 0.85, 6, C.STEEL_D);
  // Foredeck vertical mast whip antennas
  for (const [ax, az] of [[4.2, 20.0], [-4.2, 20.0], [4.4, -38.0], [-4.4, -38.0]]) {
    b.tube([ax, 8.1, az], [ax, 15.5, az], 0.05, 0.025, 3, C.STEEL_L);
  }
  return b.finish();
}

function buildPerryFrigateFar(b) {
  b.farHull([
    { z: -68.0, wBot: 3.4, wWl: 5.0, wDeck: 5.4, yDeck: 3.8 },
    { z: -20.0, wBot: 5.4, wWl: 6.8, wDeck: 7.0, yDeck: 4.4 },
    { z: 32.0,  wBot: 4.2, wWl: 5.5, wDeck: 6.0, yDeck: 5.5 },
    { z: 68.0,  wBot: 0.16, wWl: 0.28, wDeck: 0.4, yDeck: 7.2 },
  ], { hull: C.US_HULL, hullL: C.US_HULL_L, deck: C.DECK_NATO });
  b.box(0, 4.45, -8.5, 11.2, 3.6, 68.0, C.US_HULL, true, C.DECK_NATO);
  b.box(0, 8.05, 18.5, 9.6, 2.9, 14.5, C.US_HULL, true, C.US_HULL_L);
  b.box(0, 10.95, 21.5, 2.6, 3.6, 2.6, C.RADOME, true, C.WHITE);
  b.box(0, 10.95, 12.0, 2.2, 15.0, 2.2, C.STEEL_L, true);
  b.box(0, 22.8, 12.6, 5.2, 2.0, 0.6, C.RADOME_D, true);
  b.box(0, 8.05, -2.5, 6.0, 4.4, 8.5, C.US_HULL_D, true, C.CHAR);
  b.box(0, 8.05, -20.5, 2.8, 2.1, 2.8, C.US_HULL_L, true);
  b.box(0, 5.95, 45.5, 2.6, 2.8, 2.8, C.US_HULL_L, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 2. BRITISH LEANDER-CLASS FRIGATE (113.4 m x 12.5 m)
// ---------------------------------------------------------------------------
function buildLeanderFrigate(b) {
  const HULL = [
    { z: -56.7, wBot: 2.9,  wWl: 4.3,  wDeck: 4.6,  yDeck: 3.5 },
    { z: -40.0, wBot: 4.4,  wWl: 5.7,  wDeck: 6.0,  yDeck: 3.8 },
    { z: -16.0, wBot: 4.8,  wWl: 6.05, wDeck: 6.25, yDeck: 4.1 },
    { z: 12.0,  wBot: 4.8,  wWl: 6.05, wDeck: 6.25, yDeck: 4.4 },
    { z: 32.0,  wBot: 3.6,  wWl: 4.8,  wDeck: 5.3,  yDeck: 5.0 },
    { z: 48.0,  wBot: 1.5,  wWl: 2.3,  wDeck: 3.0,  yDeck: 5.8 },
    { z: 56.7,  wBot: 0.12, wWl: 0.22, wDeck: 0.32, yDeck: 6.5 },
  ];
  b.shipHull(HULL, { hull: C.RN_HULL, hullM: C.RN_HULL_M, hullL: C.RN_HULL_L, deck: C.DECK_NATO, deckD: C.DECK_NATO_D });

  // Classic RN twin 4.5-inch (114 mm) Mk 6 gun turret forward (z = +34.5)
  b.box(0, 5.1, 34.5, 3.6, 0.7, 3.8, C.RN_HULL_D, true);
  b.box(0, 5.8, 34.2, 3.7, 2.1, 4.4, C.RN_HULL, true, C.RN_HULL_L);
  b.rotBox(0, 6.8, 36.5, 3.4, 1.9, 0.8, 0.22, 0, 0, C.RN_HULL_L);
  b.tube([-0.42, 6.85, 36.4], [-0.42, 7.25, 42.6], 0.14, 0.1, 5, C.STEEL_D, false, true);
  b.tube([0.42, 6.85, 36.4], [0.42, 7.25, 42.6], 0.14, 0.1, 5, C.STEEL_D, false, true);

  // Main central superstructure (z: -32 to +25)
  b.superBlock(0, 4.2, -3.5, 9.6, 3.3, 54.0, C.RN_HULL_D, C.RN_HULL, C.RN_HULL_L, C.DECK_NATO);
  // Forward bridge & ops room block (z: +11 to +24)
  b.superBlock(0, 7.5, 17.5, 8.2, 2.8, 12.8, C.RN_HULL_D, C.RN_HULL, C.RN_HULL_L, C.DECK_NATO_D);
  b.rotBox(0, 9.2, 24.1, 7.9, 2.0, 0.75, 0.22, 0, 0, C.RN_HULL, C.RN_HULL_L);
  b.windowRow(0, 9.3, 24.6, 6.8, 0.58, 8, '+z');
  b.windowRow(4.1, 9.25, 20.0, 5.2, 0.52, 5, '+x');
  b.windowRow(-4.1, 9.25, 20.0, 5.2, 0.52, 5, '-x');
  for (const s of [-1, 1]) b.box(s * 4.85, 8.6, 21.2, 1.5, 1.2, 2.8, C.RN_HULL, true, C.DECK_NATO);
  // MRS-3 gun director dome atop bridge roof
  b.cylY(0, 10.3, 20.2, 1.25, 1.15, 1.4, 7, C.RN_HULL_L);
  b.cylZ(0, 12.0, 20.7, 1.15, 1.0, 1.2, 7, C.RADOME);

  // Foremast (lattice) with Type 993 radar (z = +11.5)
  b.latticeMast(0, 10.3, 12.0, 2.8, 1.0, 13.0);
  b.box(0, 21.5, 12.3, 3.4, 0.75, 0.45, C.RADOME_D, true);

  // Classic graceful tall raked RN funnel amidships (z = -1.5)
  b.rotBox(0, 10.8, -1.5, 3.6, 7.4, 6.2, -0.16, 0, 0, C.RN_HULL, C.CHAR);
  b.rotBox(0, 14.3, -2.0, 3.75, 1.1, 6.3, -0.16, 0, 0, C.CHAR, C.CHAR);
  b.box(1.85, 9.8, -1.4, 0.14, 2.4, 3.8, C.STEEL_D, true);
  b.box(-1.85, 9.8, -1.4, 0.14, 2.4, 3.8, C.STEEL_D, true);

  // SIGNATURE LEANDER FEATURE: Mainmast (z = -14.5) with wide Type 965 "Bedstead" AKE-1 radar!
  b.latticeMast(0, 7.5, -14.5, 2.8, 1.0, 14.5);
  b.box(0, 21.8, -14.5, 7.2, 2.5, 0.42, C.STEEL_L, true);
  b.box(0, 21.8, -14.2, 6.8, 0.22, 0.55, C.WHITE, true);
  b.box(0, 22.8, -14.2, 6.8, 0.22, 0.55, C.WHITE, true);
  b.box(0, 20.8, -14.2, 6.8, 0.22, 0.55, C.WHITE, true);
  for (const bx of [-3.2, -1.6, 0, 1.6, 3.2]) b.box(bx, 20.6, -14.2, 0.2, 2.6, 0.55, C.WHITE_D, true);

  // Seacat quad SAM launcher & GWS-22 director on aft hangar roof (z = -24.5)
  b.box(0, 7.5, -24.5, 2.4, 1.2, 2.6, C.RN_HULL_D, true, C.RN_HULL_L);
  b.rotBox(0, 9.3, -24.5, 1.8, 1.2, 1.8, -0.35, 0, 0, C.WHITE, C.STEEL_L);
  b.cylY(0, 7.5, -19.8, 1.0, 0.9, 1.5, 7, C.RADOME);

  // Helicopter hangar door facing aft flight deck (z = -30.5) + Wasp/Lynx flight deck (z: -48 to -30.5)
  b.faceQuad(0, 4.3, -30.5, 5.2, 3.0, '-z', C.CHAR);
  b.box(0, 3.9, -40.5, 0.26, 0.06, 15.0, C.WHITE, true);
  b.box(0, 3.9, -41.0, 5.4, 0.06, 0.26, C.WHITE, true);
  // Recessed Limbo ASW mortar well at stern (z = -51.5)
  b.box(0, 3.55, -51.5, 4.2, 0.75, 4.4, C.DECK_NATO_D, true, C.CHAR);
  b.rotBox(0, 4.1, -51.5, 1.4, 0.85, 1.6, 0.35, 0, 0, C.STEEL_L);

  // Rich RN details: 20mm Oerlikons, Corvus chaff, satcom domes, ladders, boats, life rafts, chains, railings
  b.hullNumber('74', HULL, 3.35, 41.0, 1.5);
  for (const s of [-1, 1]) {
    // 20 mm Oerlikon guns on bridge wings
    b.cylY(s * 5.0, 9.8, 21.5, 0.45, 0.4, 0.65, 5, C.RN_HULL_L);
    b.tube([s * 5.0, 10.3, 21.5], [s * 5.9, 10.6, 22.8], 0.06, 0.04, 4, C.STEEL_D);
    // Corvus 8-barrel chaff launchers + SCOT satcom domes
    b.rotBox(s * 4.4, 8.1, 4.5, 0.8, 0.85, 1.25, -0.45, s * 0.3, 0, C.STEEL_L);
    b.cylY(s * 4.2, 7.5, -6.5, 0.72, 0.65, 1.15, 6, C.WHITE, true, false);
    // Exterior ladders
    b.tube([s * 4.9, 4.3, 14.0], [s * 4.9, 7.5, 12.2], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 4.9, 4.3, 13.2], [s * 4.9, 7.5, 11.4], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 4.9, 4.3, -24.0], [s * 4.9, 7.5, -22.2], 0.06, 0.06, 3, C.STEEL_L);
    b.tube([s * 4.9, 4.3, -23.2], [s * 4.9, 7.5, -21.4], 0.06, 0.06, 3, C.STEEL_L);
    // Boats, life rafts, anchors, chains, bollards, portholes, doors, rust, railings
    b.davitBoat(s * 5.2, 4.3, -8.5, 5.6, 1.7, C.RN_HULL_L);
    b.lifeRaft(s * 5.1, 4.4, 8.5);
    b.lifeRaft(s * 5.1, 4.4, 5.5);
    b.lifeRaft(s * 5.1, 4.4, 2.5);
    b.bowAnchor(s * 3.2, 5.1, 46.5, s);
    b.box(s * 1.2, 5.35, 44.5, 0.24, 0.14, 8.0, C.CHAR, true);
    b.box(s * 3.4, 5.1, 40.5, 0.42, 0.5, 0.7, C.STEEL_D, true);
    b.box(s * 4.2, 3.6, -53.5, 0.42, 0.5, 0.7, C.STEEL_D, true);
    b.portholeRow(s * 6.1, 3.2, -32, 28, 10, s, 0.22);
    b.door(s * 4.8, 4.3, 12.0, s > 0 ? '+x' : '-x');
    b.door(s * 4.8, 4.3, -22.0, s > 0 ? '+x' : '-x');
    b.rustStreak(s * 6.05, 4.3, 18.0, s, 1.9, 0.4);
    b.rustStreak(s * 5.9, 3.9, -35.0, s, 1.7, 0.38);
    b.railing([s * 5.5, 4.9, 25.0], [s * 2.5, 5.9, 49.5], 1.0, 6);
    b.railing([s * 5.5, 3.75, -34.0], [s * 4.5, 3.5, -55.8], 1.0, 5);
    b.railing([s * 4.4, 7.5, -18.0], [s * 4.4, 7.5, -30.0], 0.95, 3);
    // Flight deck safety nets, bridge signal lamps & mast stays
    b.rotBox(s * 6.0, 3.8, -40.0, 1.1, 0.1, 16.0, 0, 0, s * 0.25, C.STEEL);
    b.cylY(s * 5.4, 9.8, 22.4, 0.2, 0.2, 0.55, 5, C.WHITE);
    b.tube([s * 3.8, 7.5, -28.0], [s * 3.8, 14.5, -28.0], 0.05, 0.025, 3, C.STEEL_L);
    b.tube([s * 1.4, 21.0, 12.0], [s * 4.2, 10.3, 18.0], 0.04, 0.04, 3, C.STEEL);
    b.tube([s * 1.4, 20.5, -14.5], [s * 4.2, 7.5, -22.0], 0.04, 0.04, 3, C.STEEL);
  }
  b.railing([-4.5, 3.5, -56.0], [4.5, 3.5, -56.0], 1.0, 4);
  b.rotBox(0, 6.0, 49.2, 3.2, 0.75, 0.2, 0, 0.32, 0, C.RN_HULL_L);
  b.cylY(0, 5.6, 45.0, 0.45, 0.42, 0.8, 6, C.STEEL_D);
  return b.finish();
}

function buildLeanderFrigateFar(b) {
  b.farHull([
    { z: -56.7, wBot: 2.9, wWl: 4.3, wDeck: 4.6, yDeck: 3.5 },
    { z: -15.0, wBot: 4.8, wWl: 6.0, wDeck: 6.25, yDeck: 4.1 },
    { z: 30.0,  wBot: 3.8, wWl: 4.9, wDeck: 5.4, yDeck: 4.95 },
    { z: 56.7,  wBot: 0.14, wWl: 0.24, wDeck: 0.35, yDeck: 6.5 },
  ], { hull: C.RN_HULL, hullL: C.RN_HULL_L, deck: C.DECK_NATO });
  b.box(0, 4.2, -3.5, 9.4, 3.3, 53.0, C.RN_HULL, true, C.DECK_NATO);
  b.box(0, 7.5, 17.5, 8.0, 2.8, 12.5, C.RN_HULL, true, C.RN_HULL_L);
  b.box(0, 10.3, 12.0, 1.8, 12.5, 1.8, C.STEEL_L, true);
  b.box(0, 21.5, 12.3, 3.4, 0.8, 0.5, C.RADOME_D, true);
  b.rotBox(0, 10.8, -1.5, 3.6, 7.4, 6.2, -0.16, 0, 0, C.RN_HULL, C.CHAR);
  b.box(0, 7.5, -14.5, 1.8, 14.0, 1.8, C.STEEL_L, true);
  b.box(0, 21.5, -14.5, 7.0, 2.4, 0.55, C.WHITE, true);
  b.box(0, 5.1, 34.5, 3.6, 2.5, 4.2, C.RN_HULL_L, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 3. 1970s-80s NORTH ATLANTIC CONTAINER SHIP (156 m x 23 m)
// ---------------------------------------------------------------------------
function buildContainerShip(b) {
  b.shipHull([
    { z: -78.0, wBot: 6.5, wWl: 8.8,  wDeck: 9.6,  yDeck: 8.2 },
    { z: -60.0, wBot: 9.6, wWl: 11.2, wDeck: 11.5, yDeck: 8.4 },
    { z: -10.0, wBot: 9.8, wWl: 11.4, wDeck: 11.5, yDeck: 8.4 },
    { z: 42.0,  wBot: 9.2, wWl: 10.8, wDeck: 11.2, yDeck: 8.6 },
    { z: 62.0,  wBot: 5.5, wWl: 7.2,  wDeck: 8.4,  yDeck: 9.8 },
    { z: 73.0,  wBot: 1.6, wWl: 2.5,  wDeck: 3.8,  yDeck: 11.2 },
    { z: 78.0,  wBot: 0.2, wWl: 0.35, wDeck: 0.6,  yDeck: 12.0 },
  ], { hull: C.MERCH_DARK, hullM: C.MERCH_DARK_M, hullL: C.STEEL, deck: C.MERCH_DECK_R, deckD: C.MERCH_DECK, yWl: 1.2 });

  // Forecastle breakwater & anchor winches (z = +65..+74)
  b.box(0, 9.8, 66.5, 12.5, 1.4, 1.8, C.WHITE_D, true, C.WHITE);
  b.box(0, 10.4, 71.0, 3.8, 1.1, 2.6, C.STEEL_D, true);

  // Tall white 3/4-aft accommodation tower & bridge (z = -56 to -40)
  b.superBlock(0, 8.4, -48.0, 17.5, 12.2, 14.5, C.WHITE_D, C.WHITE, C.WHITE_M, C.MERCH_DECK);
  // Sweeping navigation bridge & wide wings
  b.superBlock(0, 20.6, -45.5, 22.8, 3.1, 6.2, C.WHITE_D, C.WHITE, C.WHITE, C.MERCH_DECK);
  b.windowRow(0, 21.8, -42.35, 18.5, 0.95, 11, '+z');
  b.windowRow(0, 17.5, -40.7, 13.5, 0.75, 8, '+z');
  b.windowRow(0, 14.2, -40.7, 13.5, 0.75, 8, '+z');
  b.windowRow(0, 11.0, -40.7, 13.5, 0.75, 8, '+z');
  b.windowRow(8.75, 14.5, -48.0, 10.5, 0.72, 6, '+x');
  b.windowRow(-8.75, 14.5, -48.0, 10.5, 0.72, 6, '-x');
  // Funnel & radar mast behind bridge
  b.box(0, 20.6, -52.8, 5.2, 6.8, 6.4, C.FUNNEL_B, true, C.CHAR);
  b.box(0, 26.2, -52.8, 5.35, 1.35, 6.5, C.CHAR, true);
  b.latticeMast(0, 23.7, -45.5, 2.0, 0.7, 7.5, C.WHITE_D);
  b.box(0, 30.2, -45.5, 3.4, 0.4, 0.45, C.RADOME_D, true);

  // Multi-tiered stacks of 40-ft muted containers (foredeck & aft of bridge, no logos!)
  const contColors = [C.CONT_R, C.CONT_B, C.CONT_O, C.CONT_G, C.CONT_W];
  const bays = [
    { z: 46.5, cols: 4, rows: 3 },
    { z: 32.5, cols: 5, rows: 4 },
    { z: 18.5, cols: 5, rows: 4 },
    { z: 4.5,  cols: 5, rows: 4 },
    { z: -9.5, cols: 5, rows: 4 },
    { z: -23.5, cols: 5, rows: 3 },
    { z: -64.5, cols: 4, rows: 2 },
  ];
  let ci = 0;
  for (const bay of bays) {
    b.box(0, 8.4, bay.z, bay.cols * 3.5 + 0.8, 0.9, 12.6, C.MERCH_DECK, true);
    for (let c = 0; c < bay.cols; c++) {
      const cx = (c - (bay.cols - 1) / 2) * 3.55;
      const hStacks = Math.max(1, bay.rows - ((c + ci) % 3 === 0 ? 1 : 0));
      for (let r = 0; r < hStacks; r++) {
        const hex = contColors[(ci++) % contColors.length];
        b.box(cx, 9.3 + r * 2.65, bay.z, 3.25, 2.55, 12.1, hex, true);
      }
    }
  }

  // Details: lifeboats in davits, anchors, rust streaks, railings
  for (const s of [-1, 1]) {
    b.davitBoat(s * 9.8, 12.2, -49.5, 7.6, 2.2, C.LIFE_OR);
    b.bowAnchor(s * 6.5, 8.5, 66.5, s);
    b.rustStreak(s * 11.45, 8.2, 32.0, s, 3.2, 0.7);
    b.rustStreak(s * 11.45, 8.2, -12.0, s, 3.0, 0.65);
    b.rustStreak(s * 11.1, 8.1, -58.0, s, 2.8, 0.6);
    b.railing([s * 10.6, 8.6, 54.0], [s * 3.8, 11.2, 73.0], 1.1, 4, C.WHITE_D);
  }
  return b.finish();
}

function buildContainerShipFar(b) {
  b.farHull([
    { z: -78.0, wBot: 6.5, wWl: 8.8, wDeck: 9.6, yDeck: 8.2 },
    { z: -45.0, wBot: 9.6, wWl: 11.2, wDeck: 11.5, yDeck: 8.4 },
    { z: 45.0,  wBot: 9.2, wWl: 10.8, wDeck: 11.2, yDeck: 8.6 },
    { z: 78.0,  wBot: 0.25, wWl: 0.4, wDeck: 0.7, yDeck: 12.0 },
  ], { hull: C.MERCH_DARK, hullL: C.STEEL, deck: C.MERCH_DECK_R });
  b.box(0, 8.4, -48.0, 17.5, 12.5, 14.5, C.WHITE, true, C.MERCH_DECK);
  b.box(0, 20.9, -45.5, 22.5, 3.0, 6.0, C.WHITE, true);
  b.box(0, 20.9, -52.8, 5.2, 7.2, 6.2, C.FUNNEL_B, true, C.CHAR);
  b.box(0, 23.9, -45.5, 1.4, 7.2, 1.4, C.WHITE_D, true);
  b.box(0, 8.5, 32.0, 18.2, 9.8, 25.0, C.CONT_R, true, C.CONT_O);
  b.box(0, 8.5, 4.0,  18.8, 10.4, 26.0, C.CONT_B, true, C.CONT_G);
  b.box(0, 8.5, -22.0, 18.0, 8.0, 22.0, C.CONT_W, true, C.CONT_R);
  b.box(0, 8.5, -64.5, 15.5, 5.4, 12.5, C.CONT_G, true, C.CONT_O);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 4. 1960s BREAKBULK CARGO SHIP WITH TANKS & TRUCKS ON DECK (136 m x 19 m)
// ---------------------------------------------------------------------------
function buildCargoShip(b) {
  b.shipHull([
    { z: -68.0, wBot: 4.8, wWl: 6.6, wDeck: 7.4, yDeck: 6.4 },
    { z: -50.0, wBot: 7.5, wWl: 9.1, wDeck: 9.4, yDeck: 6.2 },
    { z: -8.0,  wBot: 7.9, wWl: 9.3, wDeck: 9.5, yDeck: 6.2 },
    { z: 34.0,  wBot: 7.4, wWl: 8.8, wDeck: 9.1, yDeck: 6.6 },
    { z: 54.0,  wBot: 4.2, wWl: 5.6, wDeck: 6.6, yDeck: 7.8 },
    { z: 63.5,  wBot: 1.2, wWl: 1.9, wDeck: 2.9, yDeck: 8.8 },
    { z: 68.0,  wBot: 0.16, wWl: 0.28, wDeck: 0.45, yDeck: 9.4 },
  ], { hull: C.MERCH_BLU, hullM: C.MERCH_DARK_M, hullL: C.STEEL_L, deck: C.MERCH_DECK_R, deckD: C.MERCH_DECK, yWl: 1.0 });

  // Classic 1960s midships-aft white bridgehouse (z: -32 to -12)
  b.superBlock(0, 6.2, -22.0, 15.2, 6.8, 19.0, C.WHITE_D, C.WHITE, C.WHITE_M, C.MERCH_DECK);
  b.superBlock(0, 13.0, -19.5, 16.8, 3.1, 9.0, C.WHITE_D, C.WHITE, C.WHITE, C.MERCH_DECK);
  b.windowRow(0, 14.3, -14.95, 13.5, 0.85, 9, '+z');
  b.windowRow(0, 10.6, -12.45, 11.5, 0.7, 7, '+z');
  b.windowRow(0, 7.6, -12.45, 11.5, 0.7, 7, '+z');
  b.windowRow(7.6, 10.2, -22.0, 13.5, 0.65, 6, '+x');
  b.windowRow(-7.6, 10.2, -22.0, 13.5, 0.65, 6, '-x');
  // Tall 1960s tapered funnel with muted ochre band
  b.rotBox(0, 16.4, -26.2, 3.8, 6.8, 5.2, -0.1, 0, 0, C.FUNNEL_Y, C.CHAR);
  b.rotBox(0, 19.5, -26.5, 3.95, 1.3, 5.3, -0.1, 0, 0, C.CHAR, C.CHAR);
  // Signal mast on bridge
  b.tube([0, 16.1, -18.5], [0, 24.5, -19.5], 0.22, 0.1, 4, C.WHITE_D);
  b.tube([-3.2, 21.8, -19.2], [3.2, 21.8, -19.2], 0.08, 0.08, 3, C.WHITE_D);

  // Raised cargo hatches (3 forward, 1 aft)
  const hatches = [
    { z: 38.0, w: 10.2, l: 13.5 },
    { z: 18.0, w: 11.0, l: 15.0 },
    { z: -2.0, w: 11.0, l: 14.5 },
    { z: -48.0, w: 10.0, l: 14.5 },
  ];
  for (const h of hatches) b.box(0, 6.2, h.z, h.w, 1.25, h.l, C.STEEL, true, C.MERCH_DECK);

  // 4 PAIRS OF 1960s CARGO KINGPOSTS (goalpost derricks) + angled cargo booms + guy stays!
  for (const kz of [47.0, 28.0, 8.0, -37.5]) {
    b.box(0, 6.2, kz, 11.2, 1.4, 2.2, C.WHITE_D, true, C.STEEL);
    for (const s of [-1, 1]) {
      b.cylY(s * 4.6, 7.6, kz, 0.42, 0.3, 13.5, 5, C.WHITE_M);
      const dir = kz > 0 ? -1 : 1;
      b.tube([s * 4.2, 8.4, kz + dir * 0.5], [s * 2.2, 15.5, kz + dir * 10.5], 0.15, 0.1, 4, C.ARMY_TAN);
      b.tube([s * 4.6, 19.6, kz], [s * 2.2, 15.5, kz + dir * 10.5], 0.04, 0.04, 3, C.STEEL_D);
    }
    b.tube([-4.6, 19.6, kz], [4.6, 19.6, kz], 0.24, 0.24, 4, C.WHITE_M);
  }

  // MILITARY DECK CARGO: TANKS AND TRUCKS LASHED ON HATCHES & SIDE DECKS!
  b.deckTank(-2.6, 7.45, 21.5, 0);
  b.deckTank(2.6, 7.45, 21.5, 0);
  b.deckTank(-2.6, 7.45, 1.5, 0);
  b.deckTank(2.6, 7.45, 1.5, 0);
  b.deckTank(0, 7.45, -49.5, 0);
  b.deckTruck(-2.4, 7.45, 38.0);
  b.deckTruck(2.4, 7.45, 38.0);
  b.deckTruck(-6.8, 6.2, 18.0);
  b.deckTruck(6.8, 6.2, 18.0);
  b.deckTruck(-6.8, 6.2, -2.0);
  b.deckTruck(6.8, 6.2, -2.0);

  // Details: lifeboats, life rafts, anchors, bollards, rust streaks, railings, forecastle winch
  b.box(0, 8.2, 59.5, 3.4, 1.1, 2.4, C.STEEL_D, true);
  for (const s of [-1, 1]) {
    b.davitBoat(s * 8.2, 10.2, -23.5, 6.8, 2.0, C.LIFE_OR);
    b.lifeRaft(s * 8.2, 10.2, -16.5);
    b.bowAnchor(s * 5.2, 7.2, 56.5, s);
    b.box(s * 4.2, 7.6, 56.0, 0.45, 0.55, 0.75, C.STEEL_D, true);
    b.rustStreak(s * 9.45, 6.2, 24.0, s, 2.5, 0.55);
    b.rustStreak(s * 9.45, 6.2, -16.0, s, 2.4, 0.55);
    b.rustStreak(s * 8.8, 6.3, -52.0, s, 2.2, 0.5);
    b.railing([s * 8.8, 6.6, 36.0], [s * 3.0, 8.8, 63.0], 1.05, 5, C.WHITE_D);
    b.railing([s * 9.0, 6.2, -34.0], [s * 7.2, 6.4, -67.0], 1.05, 4, C.WHITE_D);
  }
  b.railing([-7.2, 6.4, -67.2], [7.2, 6.4, -67.2], 1.05, 4, C.WHITE_D);
  return b.finish();
}

function buildCargoShipFar(b) {
  b.farHull([
    { z: -68.0, wBot: 4.8, wWl: 6.6, wDeck: 7.4, yDeck: 6.4 },
    { z: -20.0, wBot: 7.8, wWl: 9.2, wDeck: 9.5, yDeck: 6.2 },
    { z: 36.0,  wBot: 7.2, wWl: 8.6, wDeck: 9.0, yDeck: 6.6 },
    { z: 68.0,  wBot: 0.2, wWl: 0.35, wDeck: 0.55, yDeck: 9.4 },
  ], { hull: C.MERCH_BLU, hullL: C.STEEL_L, deck: C.MERCH_DECK_R });
  b.box(0, 6.2, -22.0, 15.2, 9.6, 18.5, C.WHITE, true, C.MERCH_DECK);
  b.box(0, 15.8, -26.2, 3.8, 6.2, 5.2, C.FUNNEL_Y, true, C.CHAR);
  for (const kz of [46.0, 26.0, 6.0, -38.0]) b.box(0, 6.2, kz, 9.8, 13.5, 1.4, C.WHITE_D, true);
  b.box(0, 6.3, 18.0, 9.4, 2.8, 12.0, C.ARMY_OD, true);
  b.box(0, 6.3, -2.0, 9.4, 2.8, 12.0, C.ARMY_OD, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 5. 1970s-80s NORTH ATLANTIC OIL TANKER (164 m x 24.5 m)
// ---------------------------------------------------------------------------
function buildTanker(b) {
  b.shipHull([
    { z: -82.0, wBot: 7.2,  wWl: 9.5,  wDeck: 10.4, yDeck: 6.4 },
    { z: -60.0, wBot: 10.4, wWl: 12.0, wDeck: 12.25, yDeck: 5.4 },
    { z: 0.0,   wBot: 10.6, wWl: 12.1, wDeck: 12.25, yDeck: 5.2 },
    { z: 50.0,  wBot: 9.8,  wWl: 11.4, wDeck: 11.8, yDeck: 5.5 },
    { z: 68.0,  wBot: 5.6,  wWl: 7.4,  wDeck: 8.6,  yDeck: 7.6 },
    { z: 78.0,  wBot: 1.6,  wWl: 2.6,  wDeck: 3.9,  yDeck: 9.2 },
    { z: 82.0,  wBot: 0.2,  wWl: 0.35, wDeck: 0.65, yDeck: 9.9 },
  ], { hull: C.MERCH_DARK, hullM: C.MERCH_RED, hullL: C.MERCH_DARK_M, deck: C.MERCH_DECK_R, deckD: C.MERCH_DECK, yWl: 1.3 });

  // Tall white aft accommodation & bridge tower (z: -74 to -56)
  b.superBlock(0, 6.0, -65.0, 17.5, 11.5, 17.5, C.WHITE_D, C.WHITE, C.WHITE_M, C.MERCH_DECK);
  b.superBlock(0, 17.5, -61.5, 22.8, 3.2, 6.8, C.WHITE_D, C.WHITE, C.WHITE, C.MERCH_DECK);
  b.windowRow(0, 18.8, -58.05, 18.0, 0.9, 11, '+z');
  b.windowRow(0, 14.5, -56.2, 13.5, 0.72, 8, '+z');
  b.windowRow(0, 11.2, -56.2, 13.5, 0.72, 8, '+z');
  b.windowRow(0, 8.0, -56.2, 13.5, 0.72, 8, '+z');
  b.windowRow(8.75, 12.2, -65.0, 12.5, 0.7, 6, '+x');
  b.windowRow(-8.75, 12.2, -65.0, 12.5, 0.7, 6, '-x');
  // Funnel & radar mast behind bridge
  b.rotBox(0, 21.0, -70.5, 4.6, 7.6, 6.8, -0.12, 0, 0, C.MERCH_RED, C.CHAR);
  b.rotBox(0, 24.4, -70.9, 4.75, 1.4, 6.9, -0.12, 0, 0, C.CHAR, C.CHAR);
  b.latticeMast(0, 20.7, -61.5, 2.0, 0.7, 7.8, C.WHITE_D);

  // SIGNATURE TANKER DECK: Raised central fore-and-aft catwalk (z: -56 to +66)
  b.box(0, 6.8, 5.0, 1.85, 0.25, 120.0, C.STEEL_L, true);
  for (let z = -50; z <= 60; z += 10) {
    b.box(-0.8, 5.2, z, 0.16, 1.65, 0.16, C.STEEL_D, true);
    b.box(0.8, 5.2, z, 0.16, 1.65, 0.16, C.STEEL_D, true);
  }
  b.railing([0.9, 7.05, -55.0], [0.9, 7.05, 64.0], 1.0, 8, C.WHITE_D);
  b.railing([-0.9, 7.05, -55.0], [-0.9, 7.05, 64.0], 1.0, 8, C.WHITE_D);

  // Longitudinal cargo oil pipelines + cross-deck header pipes
  for (const px of [-3.4, -2.2, 2.2, 3.4]) {
    b.cylZ(px, 5.65, 4.0, 0.32, 0.32, 112.0, 5, C.STEEL_L);
  }
  for (const cz of [38, -20]) b.box(0, 5.3, cz, 18.0, 0.48, 0.9, C.STEEL_L, true);
  // Foam fire-monitor towers along the catwalk
  for (const fz of [42, 18, -16, -40]) {
    b.cylY(0, 7.05, fz, 0.26, 0.22, 3.2, 5, C.MERCH_RED);
    b.box(0, 10.1, fz, 0.65, 0.25, 0.95, C.WHITE, true);
  }

  // Midships manifold station & twin hose-handling derrick cranes (z = +2)
  b.box(0, 5.3, 2.0, 21.5, 1.4, 5.2, C.STEEL, true, C.STEEL_L);
  for (const s of [-1, 1]) {
    b.cylY(s * 6.5, 5.3, 5.5, 0.5, 0.36, 12.5, 6, C.WHITE_M);
    b.tube([s * 6.5, 7.0, 5.5], [s * 10.8, 15.0, 2.0], 0.18, 0.12, 4, C.FUNNEL_Y);
  }

  // Tank deck access hatches / ullage domes (2 rows along tank deck)
  for (const hz of [46, 30, 14, -12, -28, -44]) {
    for (const s of [-1, 1]) {
      b.cylY(s * 6.8, 5.25, hz, 1.15, 1.1, 0.95, 6, C.WHITE_D, true, false, C.STEEL_L);
    }
  }

  // Forecastle mast, winches, lifeboats, life rafts, ladders, anchors, rust streaks, railings
  b.tube([0, 8.6, 74.0], [0, 17.0, 74.0], 0.24, 0.12, 4, C.WHITE_D);
  b.box(0, 8.2, 71.0, 4.2, 1.1, 2.6, C.STEEL_D, true);
  for (const s of [-1, 1]) {
    b.davitBoat(s * 9.8, 10.0, -66.5, 7.8, 2.2, C.LIFE_OR);
    b.lifeRaft(s * 9.6, 10.0, -59.0);
    b.bowAnchor(s * 6.6, 7.2, 70.0, s);
    b.box(s * 5.2, 8.2, 70.0, 0.55, 0.65, 0.85, C.STEEL_D, true);
    b.rustStreak(s * 12.2, 5.2, 35.0, s, 2.8, 0.75);
    b.rustStreak(s * 12.2, 5.2, -5.0, s, 2.8, 0.75);
    b.rustStreak(s * 12.1, 5.3, -45.0, s, 2.6, 0.7);
    b.railing([s * 11.4, 5.6, 52.0], [s * 4.2, 9.2, 77.5], 1.1, 5, C.WHITE_D);
  }
  return b.finish();
}

function buildTankerFar(b) {
  b.farHull([
    { z: -82.0, wBot: 7.2,  wWl: 9.5,  wDeck: 10.4, yDeck: 6.4 },
    { z: -55.0, wBot: 10.4, wWl: 12.0, wDeck: 12.25, yDeck: 5.3 },
    { z: 52.0,  wBot: 9.8,  wWl: 11.4, wDeck: 11.8, yDeck: 5.5 },
    { z: 82.0,  wBot: 0.25, wWl: 0.4,  wDeck: 0.7,  yDeck: 9.9 },
  ], { hull: C.MERCH_DARK, hullL: C.MERCH_RED, deck: C.MERCH_DECK_R });
  b.box(0, 6.0, -65.0, 17.5, 11.5, 17.5, C.WHITE, true, C.MERCH_DECK);
  b.box(0, 17.5, -61.5, 22.5, 3.2, 6.5, C.WHITE, true);
  b.box(0, 17.5, -70.5, 4.8, 7.5, 6.5, C.MERCH_RED, true, C.CHAR);
  b.box(0, 20.7, -61.5, 1.4, 7.2, 1.4, C.WHITE_D, true);
  b.box(0, 5.5, 5.0, 2.2, 1.6, 118.0, C.STEEL_L, true);
  b.box(0, 5.3, 2.0, 20.5, 1.8, 5.0, C.STEEL, true);
  b.box(-6.5, 5.3, 5.5, 1.1, 12.5, 1.1, C.WHITE_M, true);
  b.box(6.5, 5.3, 5.5, 1.1, 12.5, 1.1, C.WHITE_M, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 6. 1970s-80s TRANSATLANTIC RO-RO VEHICLE CARRIER (150 m x 24 m)
// ---------------------------------------------------------------------------
function buildRoroShip(b) {
  b.shipHull([
    { z: -75.0, wBot: 7.5,  wWl: 10.0, wDeck: 11.4, yDeck: 12.2 },
    { z: -55.0, wBot: 10.2, wWl: 11.8, wDeck: 12.0, yDeck: 12.4 },
    { z: 32.0,  wBot: 10.2, wWl: 11.8, wDeck: 12.0, yDeck: 12.4 },
    { z: 58.0,  wBot: 6.2,  wWl: 8.2,  wDeck: 9.8,  yDeck: 13.0 },
    { z: 70.0,  wBot: 1.8,  wWl: 2.8,  wDeck: 4.5,  yDeck: 13.8 },
    { z: 75.0,  wBot: 0.2,  wWl: 0.4,  wDeck: 0.7,  yDeck: 14.4 },
  ], { hull: C.MERCH_GRN, hullM: C.MERCH_DARK_M, hullL: C.STEEL_L, deck: C.MERCH_DECK, deckD: C.DECK_NATO_D, yWl: 1.4 });

  // Aft-set white superstructure & bridge with wide wings (z: -56 to -36)
  b.superBlock(0, 12.4, -46.0, 19.5, 8.8, 18.0, C.WHITE_D, C.WHITE, C.WHITE_M, C.MERCH_DECK);
  b.superBlock(0, 21.2, -41.5, 24.4, 3.2, 6.5, C.WHITE_D, C.WHITE, C.WHITE, C.MERCH_DECK);
  b.windowRow(0, 22.5, -38.2, 19.5, 0.9, 11, '+z');
  b.windowRow(0, 18.2, -36.95, 15.0, 0.72, 9, '+z');
  b.windowRow(0, 15.0, -36.95, 15.0, 0.72, 9, '+z');
  b.windowRow(9.75, 16.5, -46.0, 13.0, 0.7, 6, '+x');
  b.windowRow(-9.75, 16.5, -46.0, 13.0, 0.7, 6, '-x');
  // Twin side-by-side Ro-Ro exhaust funnels
  for (const s of [-1, 1]) {
    b.box(s * 6.5, 21.2, -52.0, 3.2, 6.2, 5.8, C.FUNNEL_B, true, C.CHAR);
    b.box(s * 6.5, 26.4, -52.0, 3.35, 1.1, 5.9, C.CHAR, true);
  }
  b.latticeMast(0, 24.4, -41.5, 2.0, 0.7, 7.6, C.WHITE_D);

  // SIGNATURE RO-RO FEATURE: Massive folded stern quarter-ramp & hydraulic gantry!
  b.box(3.5, 3.5, -75.3, 9.6, 8.2, 0.65, C.STEEL_D, true);
  b.rotBox(4.2, 16.5, -75.6, 8.4, 15.5, 1.2, 0.08, -0.22, 0, C.STEEL, C.STEEL_L);
  b.rotBox(4.4, 16.5, -76.3, 7.8, 14.5, 0.25, 0.08, -0.22, 0, C.RUST_D);
  b.box(-1.0, 12.2, -73.8, 1.2, 12.8, 1.6, C.WHITE_D, true);
  b.box(9.5, 12.2, -73.8, 1.2, 12.8, 1.6, C.WHITE_D, true);
  b.box(4.2, 24.4, -73.8, 11.6, 1.0, 1.4, C.WHITE_D, true);
  // Hydraulic lifting cables & cross-braces on gantry
  b.tube([-0.6, 24.2, -73.8], [0.2, 19.5, -75.2], 0.1, 0.1, 3, C.STEEL_D);
  b.tube([9.0, 24.2, -73.8], [8.2, 19.5, -75.2], 0.1, 0.1, 3, C.STEEL_D);

  // Weather-deck vehicle ramp hood + ventilation trunks + lashed containers, tanks & trucks!
  b.rotBox(0, 14.1, -24.5, 7.6, 3.4, 14.0, -0.18, 0, 0, C.WHITE_D, C.MERCH_DECK);
  for (const vz of [42.0, 18.0, -8.0]) {
    for (const s of [-1, 1]) b.box(s * 10.6, 12.4, vz, 1.8, 2.6, 3.2, C.WHITE_D, true, C.STEEL_L);
  }
  const rCols = [C.CONT_O, C.CONT_B, C.CONT_R, C.CONT_W];
  let ri = 0;
  for (const bz of [44.0, 28.0, 12.0]) {
    for (let c = -2; c <= 2; c++) {
      const hex = rCols[(ri++) % rCols.length];
      b.box(c * 3.1, 12.4, bz, 2.55, 2.6, 12.2, hex, true);
      if (Math.abs(c) <= 1) b.box(c * 3.1, 15.0, bz, 2.55, 2.55, 12.2, rCols[(ri++) % rCols.length], true);
    }
  }
  // Tanks & military trucks on the open weather deck
  b.deckTank(-6.6, 12.4, -6.0, 0);
  b.deckTank(6.6, 12.4, -6.0, 0);
  b.deckTank(-6.6, 12.4, -20.0, 0);
  b.deckTank(6.6, 12.4, -20.0, 0);
  b.deckTruck(-7.0, 12.4, -64.0);
  b.deckTruck(-3.5, 12.4, -64.0);
  b.deckTruck(-7.0, 12.4, 57.5);
  b.deckTruck(7.0, 12.4, 57.5);

  // Details: forecastle winch, lifeboats, life rafts, anchors, vents, rust streaks, railings
  b.box(0, 13.4, 65.5, 4.2, 1.2, 2.8, C.STEEL_D, true);
  for (const s of [-1, 1]) {
    b.davitBoat(s * 10.8, 16.0, -47.5, 7.4, 2.2, C.LIFE_OR);
    b.lifeRaft(s * 10.5, 16.0, -40.5);
    b.bowAnchor(s * 6.8, 10.5, 62.0, s);
    b.portholeRow(s * 11.95, 9.6, -30, 38, 10, s, 0.42);
    b.rustStreak(s * 11.95, 12.2, 26.0, s, 4.2, 0.8);
    b.rustStreak(s * 11.95, 12.2, -18.0, s, 4.0, 0.75);
    b.railing([s * 11.4, 12.5, 36.0], [s * 4.5, 13.8, 69.5], 1.1, 5, C.WHITE_D);
    b.railing([s * 11.6, 12.4, -56.0], [s * 11.3, 12.2, -74.0], 1.1, 3, C.WHITE_D);
  }
  return b.finish();
}

function buildRoroShipFar(b) {
  b.farHull([
    { z: -75.0, wBot: 7.5,  wWl: 10.0, wDeck: 11.4, yDeck: 12.2 },
    { z: -45.0, wBot: 10.2, wWl: 11.8, wDeck: 12.0, yDeck: 12.4 },
    { z: 45.0,  wBot: 8.8,  wWl: 10.5, wDeck: 11.2, yDeck: 12.6 },
    { z: 75.0,  wBot: 0.25, wWl: 0.45, wDeck: 0.8,  yDeck: 14.4 },
  ], { hull: C.MERCH_GRN, hullL: C.STEEL_L, deck: C.MERCH_DECK });
  b.box(0, 12.4, -46.0, 19.5, 8.8, 18.0, C.WHITE, true, C.MERCH_DECK);
  b.box(0, 21.2, -41.5, 24.0, 3.2, 6.2, C.WHITE, true);
  b.box(0, 24.4, -41.5, 1.4, 7.2, 1.4, C.WHITE_D, true);
  b.box(-6.5, 21.2, -52.0, 3.2, 6.8, 5.6, C.FUNNEL_B, true, C.CHAR);
  b.box(6.5, 21.2, -52.0, 3.2, 6.8, 5.6, C.FUNNEL_B, true, C.CHAR);
  b.rotBox(4.2, 16.5, -75.6, 8.6, 15.5, 1.4, 0.08, -0.22, 0, C.STEEL, C.STEEL_L);
  b.box(0, 12.4, 28.0, 16.0, 5.2, 42.0, C.CONT_O, true, C.CONT_B);
  b.box(0, 12.4, -20.0, 16.0, 2.8, 16.0, C.ARMY_OD, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 7. SOVIET VICTOR III-CLASS SSN SUBMARINE, SURFACED (Project 671RTM, 107.1 m x 10.0 m)
// ---------------------------------------------------------------------------
function buildSubHull(b, stations, nSeg = 16) {
  const rings = stations.map((st) => {
    const pts = [];
    for (let i = 0; i < nSeg; i++) {
      const a = -Math.PI * 0.12 + (Math.PI * 1.24) * (i / (nSeg - 1));
      const x = Math.cos(a) * st.rx;
      const y = st.yc + Math.sin(a) * st.ry;
      pts.push([x, Math.max(-2.0, y)]);
    }
    pts.push([-st.rx * 0.72, -2.0]);
    pts.push([st.rx * 0.72, -2.0]);
    return { z: st.z, pts };
  });
  b.loftZBands(rings, (s, e) => {
    if (e === nSeg || e === nSeg - 1 || e === nSeg + 1) return C.SUB_BOOT;
    if (e >= 4 && e <= nSeg - 5) return (s % 2 === 0) ? C.SUB_TOP : C.SUB_DARK;
    return (s % 2 === 0) ? C.SUB_BLACK : C.SUB_DARK;
  }, C.SUB_BLACK, C.SUB_DARK);
}

function buildVictorSub(b) {
  // 107.1 m (-53.55 to +53.55), beam 10.0 m (rx = 5.0 m), smooth 16-seg teardrop hull
  buildSubHull(b, [
    { z: -53.55, rx: 0.45, ry: 0.55, yc: 0.2 },
    { z: -44.0,  rx: 2.1,  ry: 2.0,  yc: -0.2 },
    { z: -30.0,  rx: 3.9,  ry: 3.2,  yc: -0.5 },
    { z: -12.0,  rx: 4.9,  ry: 3.6,  yc: -0.6 },
    { z: 18.0,   rx: 5.0,  ry: 3.6,  yc: -0.6 },
    { z: 36.0,   rx: 4.7,  ry: 3.5,  yc: -0.6 },
    { z: 47.0,   rx: 3.2,  ry: 2.7,  yc: -0.4 },
    { z: 52.0,   rx: 1.5,  ry: 1.5,  yc: -0.2 },
    { z: 53.55,  rx: 0.4,  ry: 0.5,  yc: -0.1 },
  ], 16);

  // Flat casing deck walkway, hatches, bollards, and bow sonar line
  b.box(0, 2.75, 4.0, 3.6, 0.35, 68.0, C.SUB_TOP, true, C.SUB_DARK);
  for (const hz of [34.0, 2.0, -14.0, -32.0]) b.cylY(0, 3.1, hz, 0.9, 0.85, 0.3, 8, C.STEEL);
  for (const cz of [40.0, 28.0, -24.0, -38.0]) {
    b.box(-1.2, 3.1, cz, 0.28, 0.32, 0.48, C.STEEL_D, true);
    b.box(1.2, 3.1, cz, 0.28, 0.32, 0.48, C.STEEL_D, true);
  }
  for (const s of [-1, 1]) {
    b.box(s * 4.5, 0.8, 38.5, 1.4, 0.26, 2.8, C.SUB_DARK, true);
    b.faceQuad(s * 4.95, 0.2, 20.0, 28.0, 0.35, s > 0 ? '+x' : '-x', C.WHITE_D);
  }

  // Long streamlined Soviet conning tower (sail) set forward (z: +11.5 to +28.2)
  b.loftZBands([
    { z: 11.5, pts: [[-0.25, 2.8], [0.25, 2.8], [0.22, 8.6], [-0.22, 8.6]] },
    { z: 15.0, pts: [[-1.55, 2.8], [1.55, 2.8], [1.25, 8.8], [-1.25, 8.8]] },
    { z: 24.5, pts: [[-1.65, 2.8], [1.65, 2.8], [1.35, 8.8], [-1.35, 8.8]] },
    { z: 28.2, pts: [[-0.55, 2.8], [0.55, 2.8], [0.45, 8.4], [-0.45, 8.4]] },
  ], C.SUB_DARK, C.SUB_BLACK, C.SUB_TOP);
  b.box(0, 8.75, 22.8, 2.1, 0.45, 4.8, C.SUB_TOP, true, C.CHAR);
  b.windowRow(0, 7.6, 28.1, 0.85, 0.45, 2, '+z', C.GLASS);
  b.windowRow(1.42, 7.55, 24.5, 3.2, 0.42, 3, '+x', C.GLASS);
  b.windowRow(-1.42, 7.55, 24.5, 3.2, 0.42, 3, '-x', C.GLASS);
  // Periscope, radar, ESM, and snorkel masts on sail
  b.cylY(0, 8.8, 23.2, 0.16, 0.12, 4.8, 6, C.STEEL_L);
  b.box(0, 13.3, 23.4, 0.28, 0.42, 0.65, C.STEEL_D, true);
  b.cylY(0.38, 8.8, 20.6, 0.2, 0.16, 3.6, 6, C.STEEL);
  b.box(0.38, 12.2, 20.6, 0.65, 0.35, 0.45, C.RADOME_D, true);
  b.cylY(-0.38, 8.8, 18.2, 0.24, 0.22, 2.8, 6, C.SUB_TOP);
  b.cylY(0, 8.8, 15.8, 0.14, 0.1, 4.2, 5, C.STEEL_L);

  // UNMISTAKABLE VICTOR III SIGNATURE: Tall vertical tailfin topped by the huge towed-sonar POD!
  b.loftZBands([
    { z: -53.2, pts: [[-0.2, 0.2], [0.2, 0.2], [0.16, 7.2], [-0.16, 7.2]] },
    { z: -47.5, pts: [[-0.55, 0.8], [0.55, 0.8], [0.42, 7.2], [-0.42, 7.2]] },
    { z: -43.5, pts: [[-0.18, 1.4], [0.18, 1.4], [0.16, 5.8], [-0.16, 5.8]] },
  ], C.SUB_DARK, C.SUB_BLACK, C.SUB_TOP);
  // Huge streamlined torpedo-shaped towed array sonar pod atop the tailfin!
  b.loftZBands([
    { z: -55.4, pts: [[-0.15, 7.2], [0.15, 7.2], [0.15, 7.5], [-0.15, 7.5]] },
    { z: -52.2, pts: [[-0.95, 6.7], [0.95, 6.7], [0.95, 8.1], [-0.95, 8.1]] },
    { z: -46.8, pts: [[-0.95, 6.7], [0.95, 6.7], [0.95, 8.1], [-0.95, 8.1]] },
    { z: -43.6, pts: [[-0.18, 7.2], [0.18, 7.2], [0.18, 7.5], [-0.18, 7.5]] },
  ], C.SUB_TOP, C.SUB_BLACK, C.SUB_BLACK);
  for (const s of [-1, 1]) {
    b.box(s * 3.4, 0.3, -49.0, 5.4, 0.35, 2.8, C.SUB_DARK, true);
    b.cylZ(s * 5.6, 0.48, -49.0, 0.32, 0.28, 2.2, 6, C.STEEL_D);
  }
  return b.finish();
}

function buildVictorSubFar(b) {
  b.farHull([
    { z: -53.5, wBot: 0.5, wWl: 0.6, wDeck: 0.5, yDeck: 0.9 },
    { z: -26.0, wBot: 3.6, wWl: 4.5, wDeck: 3.8, yDeck: 2.9 },
    { z: 26.0,  wBot: 4.2, wWl: 5.0, wDeck: 4.1, yDeck: 3.0 },
    { z: 53.5,  wBot: 0.5, wWl: 0.7, wDeck: 0.5, yDeck: 1.5 },
  ], { hull: C.SUB_BLACK, hullL: C.SUB_DARK, deck: C.SUB_TOP, wl: C.SUB_BOOT });
  b.box(0, 2.8, 4.0, 3.2, 0.35, 62.0, C.SUB_TOP, true);
  b.box(0, 2.9, 20.0, 2.8, 5.8, 15.0, C.SUB_DARK, true, C.SUB_TOP);
  b.box(0, 8.7, 23.0, 2.0, 0.55, 4.2, C.SUB_TOP, true, C.CHAR);
  b.box(0, 8.7, 22.4, 0.45, 4.0, 0.7, C.STEEL_L, true);
  b.box(0, 8.7, 19.6, 0.45, 3.0, 0.6, C.STEEL, true);
  // Iconic tailfin + towed array pod + stern planes
  b.box(0, 0.8, -48.5, 0.8, 6.4, 7.5, C.SUB_DARK, true);
  b.box(0, 6.7, -49.2, 1.85, 1.45, 10.5, C.SUB_TOP, true);
  b.box(0, 0.3, -49.0, 10.8, 0.4, 2.6, C.SUB_DARK, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 8. US LOS ANGELES-CLASS SSN SUBMARINE, SURFACED (SSN-688, 110.3 m x 10.0 m)
// ---------------------------------------------------------------------------
function buildLaSub(b) {
  // 110.3 m (-55.15 to +55.15), beam 10.0 m (rx = 5.0 m), smooth 16-seg cylindrical mid-body
  buildSubHull(b, [
    { z: -55.15, rx: 0.45, ry: 0.55, yc: 0.1 },
    { z: -45.0,  rx: 2.2,  ry: 2.1,  yc: -0.2 },
    { z: -32.0,  rx: 4.2,  ry: 3.3,  yc: -0.5 },
    { z: -16.0,  rx: 5.0,  ry: 3.6,  yc: -0.6 },
    { z: 28.0,   rx: 5.0,  ry: 3.6,  yc: -0.6 },
    { z: 42.0,   rx: 4.5,  ry: 3.3,  yc: -0.5 },
    { z: 50.5,   rx: 2.8,  ry: 2.4,  yc: -0.3 },
    { z: 54.0,   rx: 1.3,  ry: 1.3,  yc: -0.1 },
    { z: 55.15,  rx: 0.35, ry: 0.45, yc: 0.0 },
  ], 16);

  // Flat non-skid deck strip, escape hatches, bollards, towed-array fairing along starboard hull
  b.box(0, 2.78, 2.0, 3.4, 0.32, 72.0, C.SUB_TOP, true, C.SUB_DARK);
  b.cylZ(4.85, 0.65, -8.0, 0.35, 0.32, 54.0, 6, C.SUB_DARK); // TB-16 towed array fairing tube
  for (const hz of [36.0, 2.0, -14.0, -28.0]) b.cylY(0, 3.1, hz, 0.85, 0.8, 0.28, 8, C.STEEL);
  for (const cz of [42.0, 30.0, -20.0, -36.0]) {
    b.box(-1.2, 3.1, cz, 0.28, 0.3, 0.48, C.STEEL_D, true);
    b.box(1.2, 3.1, cz, 0.28, 0.3, 0.48, C.STEEL_D, true);
  }
  for (const s of [-1, 1]) {
    b.faceQuad(s * 4.75, 0.4, 38.0, 0.45, 1.1, s > 0 ? '+x' : '-x', C.WHITE_D);
    b.faceQuad(s * 3.8, 0.4, -36.0, 0.45, 1.1, s > 0 ? '+x' : '-x', C.WHITE_D);
  }

  // Tall, clean US sail (z: +16 to +27) with FAIRWATER DIVING PLANES! (Flight I/II SSN-688)
  b.loftZBands([
    { z: 16.0, pts: [[-0.4, 2.8], [0.4, 2.8], [0.35, 9.6], [-0.35, 9.6]] },
    { z: 18.2, pts: [[-1.55, 2.8], [1.55, 2.8], [1.45, 9.6], [-1.45, 9.6]] },
    { z: 25.0, pts: [[-1.55, 2.8], [1.55, 2.8], [1.45, 9.6], [-1.45, 9.6]] },
    { z: 27.2, pts: [[-0.5, 2.8], [0.5, 2.8], [0.45, 9.4], [-0.45, 9.4]] },
  ], C.SUB_DARK, C.SUB_BLACK, C.SUB_TOP);
  for (const s of [-1, 1]) {
    b.box(s * 3.45, 6.25, 22.8, 4.1, 0.36, 2.3, C.SUB_TOP, true, C.SUB_DARK);
    b.box(s * 5.45, 6.28, 22.8, 0.35, 0.28, 1.9, C.SUB_BLACK, true);
    b.cylZ(s * 1.65, 6.42, 22.8, 0.42, 0.42, 2.6, 6, C.SUB_DARK); // root fairing
  }
  // Open bridge cockpit coaming & raised periscope/ESM/radar masts
  b.box(0, 9.6, 24.4, 1.8, 0.55, 2.4, C.SUB_TOP, true, C.CHAR);
  b.cylY(0, 9.6, 22.2, 0.16, 0.12, 4.8, 6, C.STEEL_L);
  b.box(0, 14.1, 22.4, 0.26, 0.4, 0.62, C.STEEL_D, true);
  b.cylY(0.38, 9.6, 20.0, 0.18, 0.15, 3.8, 6, C.STEEL);
  b.box(0.38, 13.2, 20.0, 0.55, 0.32, 0.4, C.RADOME_D, true);
  b.cylY(-0.38, 9.6, 18.2, 0.16, 0.14, 3.0, 6, C.SUB_TOP);
  b.cylY(0, 9.6, 16.8, 0.12, 0.08, 4.2, 5, C.STEEL_L);

  // Clean vertical upper rudder fin & horizontal stern stabilizers (NO pod!)
  b.loftZBands([
    { z: -54.2, pts: [[-0.18, 0.1], [0.18, 0.1], [0.15, 5.8], [-0.15, 5.8]] },
    { z: -49.0, pts: [[-0.45, 0.6], [0.45, 0.6], [0.35, 5.8], [-0.35, 5.8]] },
    { z: -45.5, pts: [[-0.18, 1.2], [0.18, 1.2], [0.15, 4.6], [-0.15, 4.6]] },
  ], C.SUB_DARK, C.SUB_BLACK, C.SUB_TOP);
  for (const s of [-1, 1]) {
    b.box(s * 3.6, 0.25, -50.2, 5.8, 0.36, 2.6, C.SUB_DARK, true);
    b.box(s * 6.3, 0.15, -50.2, 0.28, 1.3, 2.2, C.SUB_TOP, true);
  }
  return b.finish();
}

function buildLaSubFar(b) {
  b.farHull([
    { z: -55.1, wBot: 0.5, wWl: 0.6, wDeck: 0.5, yDeck: 0.8 },
    { z: -28.0, wBot: 3.8, wWl: 4.7, wDeck: 4.0, yDeck: 2.9 },
    { z: 30.0,  wBot: 4.2, wWl: 5.0, wDeck: 4.1, yDeck: 3.0 },
    { z: 55.1,  wBot: 0.5, wWl: 0.7, wDeck: 0.5, yDeck: 1.4 },
  ], { hull: C.SUB_BLACK, hullL: C.SUB_DARK, deck: C.SUB_TOP, wl: C.SUB_BOOT });
  b.box(0, 2.8, 2.0, 3.2, 0.32, 66.0, C.SUB_TOP, true);
  b.box(0, 2.9, 21.6, 2.8, 6.6, 10.8, C.SUB_DARK, true, C.SUB_TOP);
  b.box(0, 9.5, 24.0, 1.9, 0.55, 2.8, C.SUB_TOP, true, C.CHAR);
  b.box(0, 6.25, 22.8, 10.6, 0.42, 2.3, C.SUB_TOP, true);
  b.box(0, 9.5, 22.2, 0.45, 4.0, 0.7, C.STEEL_L, true);
  b.box(0, 9.5, 19.6, 0.45, 3.0, 0.6, C.STEEL, true);
  b.box(0, 0.6, -50.0, 0.75, 5.1, 6.8, C.SUB_DARK, true);
  b.box(0, 0.25, -50.2, 11.4, 0.4, 2.5, C.SUB_DARK, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 9. SMALL SEA PROPS: PERISCOPE (60), LIFEBOAT (120), TORPEDO (60)
// ---------------------------------------------------------------------------
function buildPeriscope(b) {
  b.cylY(0, -1.2, 0, 0.22, 0.18, 2.8, 6, C.SUB_DARK, false, false);
  b.cylY(0, 1.6, 0, 0.16, 0.12, 1.35, 6, C.STEEL, true, false);
  b.box(0, 2.65, 0.08, 0.24, 0.42, 0.48, C.SUB_TOP, true, C.STEEL_L);
  b.faceQuad(0, 2.74, 0.33, 0.18, 0.24, '+z', C.GLASS);
  b.cylY(0, -0.05, 0, 0.38, 0.3, 0.18, 6, C.WHITE_D, true, false);
  return b.finish();
}

function buildLifeboat(b) {
  const rings = [
    { z: -4.3, pts: [[-0.08, -0.45], [0.08, -0.45], [0.14, 1.15], [-0.14, 1.15]] },
    { z: -2.8, pts: [[-0.65, -0.65], [0.65, -0.65], [1.18, 0.95], [-1.18, 0.95]] },
    { z: 0.0,  pts: [[-0.85, -0.65], [0.85, -0.65], [1.4, 0.9],   [-1.4, 0.9]] },
    { z: 2.8,  pts: [[-0.65, -0.65], [0.65, -0.65], [1.18, 0.95], [-1.18, 0.95]] },
    { z: 4.3,  pts: [[-0.08, -0.45], [0.08, -0.45], [0.14, 1.2],  [-0.14, 1.2]] },
  ];
  b.loftZBands(rings, (s, e) => {
    if (e === 0) return C.LIFE_OR_D;
    if (e === 2) return C.WHITE_D;
    return C.LIFE_OR;
  }, C.LIFE_OR_D, C.LIFE_OR);
  b.box(0, 0.92, 2.25, 1.42, 0.62, 1.85, C.LIFE_OR, true, C.WHITE);
  b.faceQuad(0, 1.08, 3.18, 1.0, 0.28, '+z', C.GLASS);
  for (const tz of [-2.1, -0.7, 0.7]) b.box(0, 0.65, tz, 2.1, 0.14, 0.38, C.ARMY_TAN, true);
  b.box(0, 0.78, -3.55, 0.14, 0.35, 1.25, C.STEEL_D, true);
  b.box(1.24, 0.85, 0, 0.1, 0.12, 3.2, C.WHITE, true);
  b.box(-1.24, 0.85, 0, 0.1, 0.12, 3.2, C.WHITE, true);
  return b.finish();
}

function buildTorpedo(b) {
  // 533 mm Cold War heavyweight torpedo (5.8 m long, y = 0 centerline) — 58 tris
  b.cylZ(0, 0, 0.1, 0.27, 0.27, 4.1, 5, C.ARMY_OD, false, false);
  b.cylZ(0, 0, 2.5, 0.27, 0.1, 0.7, 5, C.STEEL_D, true, false);
  b.cylZ(0, 0, 1.8, 0.285, 0.285, 0.35, 5, C.YELLOW_M, false, false);
  b.cylZ(0, 0, -2.4, 0.12, 0.27, 0.9, 5, C.STEEL, false, true);
  // Cruciform tail fins (outward-paired double quads -> 8 tris total)
  b.quad([0, -0.36, -2.75], [0, 0.36, -2.75], [0, 0.36, -2.25], [0, -0.36, -2.25], C.STEEL_D);
  b.quad([0, -0.36, -2.25], [0, 0.36, -2.25], [0, 0.36, -2.75], [0, -0.36, -2.75], C.STEEL_D);
  b.quad([-0.36, 0, -2.75], [0.36, 0, -2.75], [0.36, 0, -2.25], [-0.36, 0, -2.25], C.STEEL_D);
  b.quad([-0.36, 0, -2.25], [0.36, 0, -2.25], [0.36, 0, -2.75], [-0.36, 0, -2.75], C.STEEL_D);
  return b.finish();
}

const BUILDERS = {
  perry_frigate: buildPerryFrigate,
  perry_frigate_far: buildPerryFrigateFar,
  leander_frigate: buildLeanderFrigate,
  leander_frigate_far: buildLeanderFrigateFar,
  container_ship: buildContainerShip,
  container_ship_far: buildContainerShipFar,
  cargo_ship: buildCargoShip,
  cargo_ship_far: buildCargoShipFar,
  tanker: buildTanker,
  tanker_far: buildTankerFar,
  roro_ship: buildRoroShip,
  roro_ship_far: buildRoroShipFar,
  victor_sub: buildVictorSub,
  victor_sub_far: buildVictorSubFar,
  la_sub: buildLaSub,
  la_sub_far: buildLaSubFar,
  periscope: buildPeriscope,
  lifeboat: buildLifeboat,
  torpedo: buildTorpedo,
};

export function buildAtlanticGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown atlantic piece: ${name}`);
  return fn(makeBuilder(THREE));
}
