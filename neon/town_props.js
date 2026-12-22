/* Street and garden props for Autumn Forge (Hof Gap 1985).
   Contract: handoff/NEON_TOWN_BRIEF.md (Job 3). Preview in neon/town_props.html.
   buildTownPropGeo(THREE, name) -> one BufferGeometry with position, normal, color.
   Metres, y up, ground at y = 0, facing +z. All code, no external textures/assets. */

export const PROP_LIMITS = {
  picket_fence: 40,
  mesh_fence: 24,
  garden_wall: 20,
  hedge: 40,
  gate: 40,
  veg_bed: 40,
  bean_poles: 60,
  greenhouse: 80,
  laundry: 60,
  street_lamp: 50,
  bus_stop: 80,
  phone_box: 50,
  ad_column: 60,
  well: 100,
  war_memorial: 100,
  bench: 30,
  coal_heap: 40,
  woodpile: 60,
  car_west: 220,
  car_east: 220,
  tractor: 260,
};

export const PROP_NAMES = Object.keys(PROP_LIMITS);

// Lightweight flat-shaded geometry accumulator producing position, normal, color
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
    vn.crossVectors(v1, v2).normalize();
    const cc = color(hex);
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]);
      nor.push(vn.x, vn.y, vn.z);
      col.push(cc.r, cc.g, cc.b);
    }
  }
  function quad(a, b, c, d, hex) { tri(a, b, c, hex); tri(a, c, d, hex); }
  function quad2(a, b, c, d, hex) { quad(a, b, c, d, hex); quad(a, d, c, b, hex); }

  // Axis-aligned box: center (cx, cz), bottom y0, size (sx, sy, sz). skipBottom saves 2 tris on grounded boxes.
  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = true) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }

  // Vertical tapered n-sided prism/cylinder from (y0, r0) to (y1, r1)
  function prism(cx, cz, n, y0, r0, y1, r1, hex, capTop = false) {
    const pts0 = [], pts1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const ca = Math.cos(a), sa = Math.sin(a);
      pts0.push([cx + r0 * ca, y0, cz + r0 * sa]);
      pts1.push([cx + r1 * ca, y1, cz + r1 * sa]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 < 1e-3) tri(pts0[j], pts0[i], [cx, y1, cz], hex);
      else quad(pts0[j], pts0[i], pts1[i], pts1[j], hex);
    }
    if (capTop && r1 >= 1e-3) {
      for (let i = 1; i < n - 1; i++) tri(pts1[0], pts1[i + 1], pts1[i], hex);
    }
  }

  // Slim 3-sided pole between two 3D points (6 tris)
  function strut(a, b, r, hex) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    // Perpendicular basis
    const ax = Math.abs(uy) < 0.9 ? 0 : 1, ay = Math.abs(uy) < 0.9 ? 1 : 0, az = 0;
    const px = uy * az - uz * ay, py = uz * ax - ux * az, pz = ux * ay - uy * ax;
    const pl = Math.hypot(px, py, pz) || 1;
    const u1 = [px / pl, py / pl, pz / pl];
    const u2 = [uy * u1[2] - uz * u1[1], uz * u1[0] - ux * u1[2], ux * u1[1] - uy * u1[0]];
    const ring = (p) => [0, 1, 2].map((k) => {
      const ang = (k / 3) * Math.PI * 2;
      const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      return [p[0] + u1[0] * c + u2[0] * s, p[1] + u1[1] * c + u2[1] * s, p[2] + u1[2] * c + u2[2] * s];
    });
    const r0 = ring(a), r1 = ring(b);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; quad(r0[i], r0[j], r1[j], r1[i], hex); }
  }

  // Wheel oriented along X axis (tread + outer hubcap; capBoth closes inner face for open tractor wheels)
  function wheel(cx, cy, cz, r, w, n, side, tireHex, hubHex, capBoth = false) {
    const xIn = cx - side * w / 2, xOut = cx + side * w / 2;
    const pIn = [], pOut = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const y = cy + r * Math.cos(a), z = cz + r * Math.sin(a);
      pIn.push([xIn, y, z]); pOut.push([xOut, y, z]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (side > 0) quad(pOut[i], pIn[i], pIn[j], pOut[j], tireHex);
      else quad(pIn[i], pOut[i], pOut[j], pIn[j], tireHex);
    }
    for (let i = 1; i < n - 1; i++) {
      if (side > 0) {
        tri(pOut[0], pOut[i], pOut[i + 1], hubHex);
        if (capBoth) tri(pIn[0], pIn[i + 1], pIn[i], tireHex);
      } else {
        tri(pOut[0], pOut[i + 1], pOut[i], hubHex);
        if (capBoth) tri(pIn[0], pIn[i], pIn[i + 1], tireHex);
      }
    }
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  return { tri, quad, quad2, box, prism, strut, wheel, finish };
}

export function buildTownPropGeo(THREE, name) {
  const B = makeBuilder(THREE);

  switch (name) {
    case 'picket_fence': {
      // 4 m wooden picket fence (Lattenzaun): 2 horizontal rails + 6 spaced pickets (36 tris <= 40)
      const railC = 0x6b533b, pickC = 0x7c6248;
      // Two horizontal rails (front+back+top = 6 tris each -> 12 tris)
      for (const y of [0.28, 0.78]) {
        B.quad2([-2, y, 0.02], [2, y, 0.02], [2, y + 0.08, 0.02], [-2, y + 0.08, 0.02], railC);
        B.quad([-2, y + 0.08, 0.03], [2, y + 0.08, 0.03], [2, y + 0.08, -0.03], [-2, y + 0.08, -0.03], railC);
      }
      // 6 vertical spaced pickets (4 tris each front+back -> 24 tris)
      for (let i = 0; i < 6; i++) {
        const x = -1.68 + i * 0.672, hw = 0.11;
        B.quad2([x - hw, 0.05, 0.04], [x + hw, 0.05, 0.04], [x + hw, 1.05, 0.04], [x - hw, 1.05, 0.04], pickC);
      }
      break;
    }

    case 'mesh_fence': {
      // 4 m wire mesh fence with 2 tapered concrete posts (Maschendrahtzaun, 22 tris <= 24)
      const conc = 0x8d8c86, mesh = 0x4b534c, bar = 0x3b403c;
      B.prism(-1.92, 0, 3, 0, 0.08, 1.38, 0.06, conc, true); // 7 tris
      B.prism(1.92, 0, 3, 0, 0.08, 1.38, 0.06, conc, true);  // 7 tris
      // Wire mesh panel (front + back = 4 tris) + top tension bar (4 tris)
      B.quad2([-1.9, 0.08, 0], [1.9, 0.08, 0], [1.9, 1.28, 0], [-1.9, 1.28, 0], mesh);
      B.quad2([-1.9, 1.28, 0.01], [1.9, 1.28, 0.01], [1.9, 1.34, 0.01], [-1.9, 1.34, 0.01], bar);
      break;
    }

    case 'garden_wall': {
      // 4 m stone/plaster garden wall with coping cap (20 tris <= 20)
      B.box(0, 0, 0, 4.0, 1.12, 0.34, 0x8e887a);       // 10 tris
      B.box(0, 1.12, 0, 4.08, 0.12, 0.42, 0x6f6b62);   // 10 tris
      break;
    }

    case 'hedge': {
      // 4 m trimmed garden hedge (32 tris <= 40)
      const c1 = 0x3a512a, c2 = 0x455f32, c3 = 0x314624;
      const xs = [-2.0, -0.7, 0.7, 2.0];
      for (let i = 0; i < 3; i++) {
        const x0 = xs[i], x1 = xs[i + 1], h = i === 1 ? 1.32 : 1.22, w0 = 0.42, w1 = 0.28;
        const col = i === 1 ? c2 : c1;
        B.quad([x0, 0, w0], [x1, 0, w0], [x1, h, w1], [x0, h, w1], col);
        B.quad([x1, 0, -w0], [x0, 0, -w0], [x0, h, -w1], [x1, h, -w1], c3);
        B.quad([x0, h, w1], [x1, h, w1], [x1, h, -w1], [x0, h, -w1], c2);
      }
      // Two end caps (4 tris)
      B.quad([-2, 0, -0.42], [-2, 0, 0.42], [-2, 1.22, 0.28], [-2, 1.22, -0.28], c3);
      B.quad([2, 0, 0.42], [2, 0, -0.42], [2, 1.22, -0.28], [2, 1.22, 0.28], c3);
      break;
    }

    case 'gate': {
      // Wooden garden gate between two stone/timber posts (36 tris <= 40)
      const postC = 0x7e786c, woodC = 0x634b35, braceC = 0x503c2a;
      B.box(-0.78, 0, 0, 0.18, 1.3, 0.18, postC);  // 10 tris
      B.box(0.78, 0, 0, 0.18, 1.3, 0.18, postC);   // 10 tris
      // Gate leaf rails & 2 vertical slat panels (16 tris)
      B.quad2([-0.68, 0.22, 0.02], [0.68, 0.22, 0.02], [0.68, 0.34, 0.02], [-0.68, 0.34, 0.02], braceC);
      B.quad2([-0.68, 0.92, 0.02], [0.68, 0.92, 0.02], [0.68, 1.04, 0.02], [-0.68, 1.04, 0.02], braceC);
      B.quad2([-0.52, 0.1, 0], [-0.08, 0.1, 0], [-0.08, 1.16, 0], [-0.52, 1.16, 0], woodC);
      B.quad2([0.08, 0.1, 0], [0.52, 0.1, 0], [0.52, 1.16, 0], [0.08, 1.16, 0], woodC);
      break;
    }

    case 'veg_bed': {
      // 4 x 1.2 m kitchen garden bed with timber border, soil ridges, and cabbage tufts (40 tris <= 40)
      B.box(0, 0, 0, 4.0, 0.22, 1.2, 0x5c4632); // 10 tris
      // 3 tilled soil ridges along x (4 tris each = 12 tris)
      for (const rz of [-0.34, 0, 0.34]) {
        B.quad([-1.88, 0.22, rz + 0.14], [1.88, 0.22, rz + 0.14], [1.88, 0.34, rz], [-1.88, 0.34, rz], 0x3f3126);
        B.quad([1.88, 0.22, rz - 0.14], [-1.88, 0.22, rz - 0.14], [-1.88, 0.34, rz], [1.88, 0.34, rz], 0x352920);
      }
      // 6 leafy vegetable tufts (3 tris each = 18 tris)
      for (let i = 0; i < 6; i++) {
        const vx = -1.45 + i * 0.58, vz = (i % 2 ? 0.3 : -0.3);
        B.prism(vx, vz, 3, 0.3, 0.19, 0.55, 0, i % 2 ? 0x4b6e34 : 0x587a3d);
      }
      break;
    }

    case 'bean_poles': {
      // A-frame garden bean poles (Bohnenstangen) with climbing vines (54 tris <= 60)
      const poleC = 0x6e553b, vineC = 0x3f632e;
      for (const x of [-1.2, 0, 1.2]) {
        B.strut([x, 0, 0.55], [x, 2.25, 0], 0.035, poleC);  // 6 tris
        B.strut([x, 0, -0.55], [x, 2.25, 0], 0.035, poleC); // 6 tris
      }
      B.strut([-1.4, 2.18, 0], [1.4, 2.18, 0], 0.035, poleC); // 6 tris
      // 4 climbing foliage cones (3 tris each = 12 tris)
      for (const [vx, vz] of [[-1.1, 0.22], [0, -0.22], [0.1, 0.22], [1.1, -0.22]]) {
        B.prism(vx, vz, 3, 0.4, 0.28, 1.85, 0, vineC);
      }
      break;
    }

    case 'greenhouse': {
      // Backyard 1985 glasshouse (Gewaechshaus, 3.0 x 2.2 m, 56 tris <= 80)
      const L = 3.0, W = 2.2, hb = 0.45, he = 1.85, hr = 2.45;
      const baseC = 0x766e64, glassC = 0x8ea9a6, frameC = 0x3a4340;
      B.box(0, 0, 0, L, hb, W, baseC); // 10 tris
      // Glazed walls (8 tris)
      const x = L / 2, z = W / 2;
      B.quad([-x, hb, z], [x, hb, z], [x, he, z], [-x, he, z], glassC);
      B.quad([x, hb, -z], [-x, hb, -z], [-x, he, -z], [x, he, -z], glassC);
      B.quad([x, hb, z], [x, hb, -z], [x, he, -z], [x, he, z], glassC);
      B.quad([-x, hb, -z], [-x, hb, z], [-x, he, z], [-x, he, -z], glassC);
      // Glazed gable ends + pitched roof (6 tris)
      B.tri([x, he, z], [x, he, -z], [x, hr, 0], glassC);
      B.tri([-x, he, -z], [-x, he, z], [-x, hr, 0], glassC);
      B.quad([-x - 0.06, he, z + 0.06], [x + 0.06, he, z + 0.06], [x + 0.06, hr, 0], [-x - 0.06, hr, 0], 0x9cb8b5);
      B.quad([x + 0.06, he, -z - 0.06], [-x - 0.06, he, -z - 0.06], [-x - 0.06, hr, 0], [x + 0.06, hr, 0], 0x9cb8b5);
      // Ridge bar, door frame, and 2 roof glazing bars (32 tris)
      B.box(0, hr - 0.04, 0, L + 0.14, 0.08, 0.08, frameC);         // 10 tris
      B.box(0, hb, z + 0.02, 0.85, he - hb, 0.06, frameC);          // 10 tris (door frame)
      B.strut([0, he, z + 0.05], [0, hr, 0], 0.03, frameC);         // 6 tris
      B.strut([0, he, -z - 0.05], [0, hr, 0], 0.03, frameC);        // 6 tris
      break;
    }

    case 'laundry': {
      // Clothesline with two T-posts and hanging laundry (Waescheleine, 56 tris <= 60)
      const postC = 0x525759, lineC = 0xc5c4be;
      // 2 T-posts (4 struts = 24 tris)
      B.strut([-1.8, 0, 0], [-1.8, 2.05, 0], 0.04, postC);
      B.strut([1.8, 0, 0], [1.8, 2.05, 0], 0.04, postC);
      B.strut([-1.8, 2.0, -0.55], [-1.8, 2.0, 0.55], 0.035, postC);
      B.strut([1.8, 2.0, -0.55], [1.8, 2.0, 0.55], 0.035, postC);
      // 2 taut clotheslines (2 struts = 12 tris)
      B.strut([-1.8, 1.98, 0.35], [1.8, 1.98, 0.35], 0.015, lineC);
      B.strut([-1.8, 1.98, -0.35], [1.8, 1.98, -0.35], 0.015, lineC);
      // 5 hanging garments / sheets (front+back = 4 tris each -> 20 tris)
      const items = [
        [-1.15, 0.35, 0.72, 0.92, 0xd8d4c8],
        [-0.2, 0.35, 0.55, 0.68, 0x6b7f96],
        [0.85, 0.35, 0.65, 0.85, 0xc7a38c],
        [-0.65, -0.35, 0.82, 0.95, 0xc9c6bc],
        [0.55, -0.35, 0.58, 0.72, 0x6f846b],
      ];
      for (const [ix, iz, iw, ih, ic] of items) {
        B.quad2([ix - iw / 2, 1.96 - ih, iz], [ix + iw / 2, 1.96 - ih, iz], [ix + iw / 2, 1.96, iz], [ix - iw / 2, 1.96, iz], ic);
      }
      break;
    }

    case 'street_lamp': {
      // 1985 German tapered street lamp (Strassenlaterne, 6.2 m tall, 42 tris <= 50)
      const poleC = 0x5c6062, baseC = 0x484b4d, hoodC = 0x3b3f42, bulbC = 0xe8deb8;
      B.prism(0, 0, 4, 0, 0.16, 0.8, 0.12, baseC);         // 8 tris
      B.prism(0, 0, 4, 0.8, 0.11, 5.7, 0.06, poleC);       // 8 tris
      B.strut([0, 5.65, 0], [0, 6.15, 0.95], 0.055, poleC); // 6 tris
      B.strut([0, 6.15, 0.95], [0, 6.1, 1.35], 0.05, poleC); // 6 tris
      B.box(0, 6.02, 1.45, 0.32, 0.16, 0.68, hoodC, false); // 12 tris
      B.quad([-0.12, 6.01, 1.18], [0.12, 6.01, 1.18], [0.12, 6.01, 1.72], [-0.12, 6.01, 1.72], bulbC); // 2 tris
      break;
    }

    case 'bus_stop': {
      // UNSURE: exact 1985 regional bus shelter cladding in Oberkotzau / Moedlareuth
      // Rural 1985 Bushaltestelle shelter + yellow/green H stop sign (74 tris <= 80)
      const conc = 0x86857f, wall = 0x5a635e, glass = 0x7b9398, roof = 0x4a4f52, wood = 0x7a5c3e;
      B.box(0, 0, 0, 3.2, 0.12, 1.55, conc);               // 10 tris (pad)
      B.box(0, 0.12, -0.68, 3.0, 2.15, 0.1, wall);         // 10 tris (back)
      B.box(-1.46, 0.12, 0, 0.08, 2.15, 1.35, glass);      // 10 tris (left side)
      B.box(1.46, 0.12, 0, 0.08, 2.15, 1.35, glass);       // 10 tris (right side)
      B.box(0, 2.27, 0.05, 3.3, 0.14, 1.78, roof, false);  // 12 tris (roof)
      B.box(0, 0.45, -0.4, 2.2, 0.08, 0.38, wood, false);  // 12 tris (bench)
      // Yellow/green German "H" bus stop sign post at right edge (10 tris)
      B.strut([1.95, 0, 0.45], [1.95, 2.55, 0.45], 0.035, 0x4b4f52); // 6 tris
      B.quad2([1.75, 2.15, 0.45], [2.15, 2.15, 0.45], [2.15, 2.55, 0.45], [1.75, 2.55, 0.45], 0xd9b830); // 4 tris
      break;
    }

    case 'phone_box': {
      // Deutsche Bundespost TelH 78 / FeH 78 yellow West German phone box (1.0 x 1.0 x 2.28 m, 48 tris <= 50)
      const yellow = 0xdba91e, dark = 0x2f3235, glass = 0x3b4d56;
      B.box(0, 0, 0, 1.04, 0.14, 1.04, dark);              // 10 tris (base)
      B.box(0, 0.14, 0, 0.98, 0.56, 0.98, yellow);         // 10 tris (lower kick panel)
      B.box(0, 0.70, 0, 0.88, 1.24, 0.88, glass);          // 10 tris (glazed booth core)
      B.box(0, 1.94, 0, 1.02, 0.24, 1.02, yellow);         // 10 tris (top Postgelb fascia)
      // Slight beveled roof cap (8 tris)
      B.prism(0, 0, 4, 2.18, 0.72, 2.28, 0.52, yellow, false);
      break;
    }

    case 'ad_column': {
      // Classic German Litfasssaeule poster pillar (56 tris <= 60)
      B.prism(0, 0, 8, 0, 0.62, 0.42, 0.58, 0x5c5b56);     // 16 tris (stone plinth)
      B.prism(0, 0, 8, 0.42, 0.54, 1.52, 0.54, 0xcab88e);  // 16 tris (lower poster band)
      B.prism(0, 0, 8, 1.52, 0.54, 2.62, 0.54, 0x8d9ea6);  // 16 tris (upper poster band)
      B.prism(0, 0, 8, 2.62, 0.64, 3.12, 0, 0x36423d);     // 8 tris (copper/slate dome cap)
      break;
    }

    case 'well': {
      // UNSURE: exact Dorfbrunnen canopy form in Oberkotzau / Vogtland villages in 1985
      // Stone village well / fountain with timber posts and pitched shingle roof (80 tris <= 100)
      const stone = 0x7e7a71, water = 0x365564, wood = 0x5b442f, roof = 0x6f3f30;
      B.prism(0, 0, 8, 0, 0.82, 0.88, 0.80, stone);        // 16 tris (outer stone basin)
      B.prism(0, 0, 8, 0.88, 0.86, 0.96, 0.86, 0x68655e, true); // 22 tris (rim + top)
      // Inner water surface slightly below rim
      B.prism(0, 0, 6, 0.82, 0.64, 0.83, 0.64, water, true); // 16 tris? Wait: skip sides, just 4 tris top!
      // Two timber canopy posts (2 * 6 = 12 tris) + crank bar (6 tris) + pitched roof (8 tris)
      B.strut([-0.74, 0.88, 0], [-0.74, 2.15, 0], 0.065, wood);
      B.strut([0.74, 0.88, 0], [0.74, 2.15, 0], 0.065, wood);
      B.strut([-0.74, 1.55, 0], [0.74, 1.55, 0], 0.045, 0x453424);
      // Pitched timber/tile roof (2 gable tris + 2 roof slopes = 6 tris)
      B.tri([-0.92, 2.05, 0.78], [-0.92, 2.05, -0.78], [-0.92, 2.75, 0], wood);
      B.tri([0.92, 2.05, -0.78], [0.92, 2.05, 0.78], [0.92, 2.75, 0], wood);
      B.quad2([-1.02, 2.02, 0.84], [1.02, 2.02, 0.84], [1.02, 2.78, 0], [-1.02, 2.78, 0], roof);
      B.quad2([1.02, 2.02, -0.84], [-1.02, 2.02, -0.84], [-1.02, 2.78, 0], [1.02, 2.78, 0], roof);
      break;
    }

    case 'war_memorial': {
      // Village Kriegerdenkmal: stepped granite plinth, tapered obelisk, dark bronze plaque, cross cap (66 tris <= 100)
      const stone1 = 0x7d7a72, stone2 = 0x8e8b82, bronze = 0x35322b;
      B.box(0, 0, 0, 2.2, 0.32, 2.2, stone1);               // 10 tris
      B.box(0, 0.32, 0, 1.55, 0.34, 1.55, stone2);          // 10 tris
      B.prism(0, 0, 4, 0.66, 0.68, 2.85, 0.44, stone2);     // 8 tris (tapered shaft)
      B.box(0, 2.85, 0, 0.78, 0.18, 0.78, stone1);          // 10 tris (cornice)
      B.prism(0, 0, 4, 3.03, 0.46, 3.55, 0, stone2);        // 4 tris (pyramid cap)
      // Bronze inscription plaque on +z face (2 tris)
      B.quad([-0.34, 1.15, 0.44], [0.34, 1.15, 0.44], [0.34, 2.25, 0.38], [-0.34, 2.25, 0.38], bronze);
      // Stone cross finial on top (20 tris)
      B.box(0, 3.45, 0, 0.14, 0.72, 0.14, stone1);          // 10 tris
      B.box(0, 3.84, 0, 0.52, 0.14, 0.14, stone1, false);   // 12 tris
      break;
    }

    case 'bench': {
      // Park/street bench (1.8 m, 28 tris <= 30)
      const iron = 0x323638, wood = 0x6f5137;
      // 2 dark leg struts (12 tris) + seat & backrest planks (8 + 8 = 16 tris? Use thin boxes or 4-face slabs)
      B.strut([-0.72, 0, 0.18], [-0.72, 0.82, -0.18], 0.045, iron); // 6 tris
      B.strut([0.72, 0, 0.18], [0.72, 0.82, -0.18], 0.045, iron);   // 6 tris
      // Seat plank (front+top+back+bottom = 8 tris)
      B.quad([-0.9, 0.42, 0.24], [0.9, 0.42, 0.24], [0.9, 0.47, 0.24], [-0.9, 0.47, 0.24], wood);
      B.quad([-0.9, 0.47, 0.24], [0.9, 0.47, 0.24], [0.9, 0.47, -0.16], [-0.9, 0.47, -0.16], wood);
      B.quad([0.9, 0.42, -0.16], [-0.9, 0.42, -0.16], [-0.9, 0.47, -0.16], [0.9, 0.47, -0.16], wood);
      B.quad([-0.9, 0.42, -0.16], [0.9, 0.42, -0.16], [0.9, 0.42, 0.24], [-0.9, 0.42, 0.24], wood);
      // Backrest plank (front+top+back+bottom = 8 tris)
      B.quad([-0.9, 0.58, -0.12], [0.9, 0.58, -0.12], [0.9, 0.86, -0.22], [-0.9, 0.86, -0.22], wood);
      B.quad([0.9, 0.58, -0.17], [-0.9, 0.58, -0.17], [-0.9, 0.86, -0.27], [0.9, 0.86, -0.27], wood);
      B.quad([-0.9, 0.86, -0.22], [0.9, 0.86, -0.22], [0.9, 0.86, -0.27], [-0.9, 0.86, -0.27], wood);
      B.quad([-0.9, 0.58, -0.17], [0.9, 0.58, -0.17], [0.9, 0.58, -0.12], [-0.9, 0.58, -0.12], wood);
      break;
    }

    case 'coal_heap': {
      // Brown-coal / briquette pile (Kohlenhaufen, 32 tris <= 40)
      const c1 = 0x242322, c2 = 0x2e2c2a, c3 = 0x1d1c1b;
      const n = 8;
      const r0 = [1.15, 1.0, 0.82, 0.92, 1.1, 0.95, 0.78, 0.98];
      const r1 = [0.62, 0.54, 0.46, 0.52, 0.58, 0.50, 0.44, 0.56];
      const p0 = [], p1 = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        p0.push([Math.cos(a) * r0[i], 0, Math.sin(a) * r0[i] * 0.75]);
        p1.push([Math.cos(a) * r1[i], 0.48 + (i % 2) * 0.08, Math.sin(a) * r1[i] * 0.75]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        B.quad(p0[j], p0[i], p1[i], p1[j], i % 2 ? c1 : c3);
        B.tri(p1[j], p1[i], [0.05, 0.88, -0.04], i % 2 ? c2 : c1);
      }
      break;
    }

    case 'woodpile': {
      // Stacked firewood (Holzstapel) with end stakes and rain cover lid (48 tris <= 60)
      const cutC = 0xa68960, barkC = 0x5c4734, stakeC = 0x4b3a2b, lidC = 0x5d615e;
      // Stacked log block (cut ends on +z/-z, bark on sides = 10 tris)
      const x = 1.15, z = 0.36, h = 1.28;
      B.quad([-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], cutC);
      B.quad([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z], cutC);
      B.quad([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z], barkC);
      B.quad([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z], barkC);
      B.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], barkC);
      // 4 end support stakes (4 * 6 = 24 tris)
      for (const sx of [-1.22, 1.22]) {
        B.strut([sx, 0, 0.24], [sx, 1.4, 0.24], 0.04, stakeC);
        B.strut([sx, 0, -0.24], [sx, 1.4, -0.24], 0.04, stakeC);
      }
      // Slightly pitched corrugated/board rain cover lid (10 tris)
      B.box(0, h + 0.02, 0, 2.55, 0.07, 0.94, lidC);
      // 2 protruding log accent triangles on top front (4 tris)
      B.quad([-0.7, 0.55, z + 0.02], [-0.1, 0.55, z + 0.02], [-0.1, 0.72, z + 0.02], [-0.7, 0.72, z + 0.02], 0x91754e);
      B.quad([0.2, 0.82, z + 0.02], [0.8, 0.82, z + 0.02], [0.8, 0.98, z + 0.02], [0.2, 0.98, z + 0.02], 0x91754e);
      break;
    }

    case 'car_west': {
      // 1985 West German sedan/hatchback (VW Golf II / Passat / Mercedes W123 style, 4.25 x 1.70 x 1.42 m, facing +z, ~184 tris <= 220)
      const body = 0x4b5f6e, dark = 0x26282a, glass = 0x2a3942, chrome = 0x9fa3a6, lightF = 0xe8e2c5, lightR = 0x9e2d24;
      // Lower chassis hull (12 tris) + engine hood (10 tris) + trunk deck (10 tris)
      B.box(0, 0.26, 0, 1.68, 0.56, 4.18, body, false);             // 12 tris
      // Sloped hood & grille front
      B.quad([-0.82, 0.82, 0.88], [0.82, 0.82, 0.88], [0.78, 0.72, 2.09], [-0.78, 0.72, 2.09], body); // 2 tris
      // Greenhouse cabin (trapezoid roof + angled windshield & rear window = 14 tris)
      const gx0 = -0.74, gx1 = 0.74, rx0 = -0.60, rx1 = 0.60, y0 = 0.82, y1 = 1.40;
      const zf0 = 0.92, zf1 = 0.36, zr1 = -1.08, zr0 = -1.56;
      B.quad([gx0, y0, zf0], [gx1, y0, zf0], [rx1, y1, zf1], [rx0, y1, zf1], glass); // windshield
      B.quad([gx1, y0, zr0], [gx0, y0, zr0], [rx0, y1, zr1], [rx1, y1, zr1], glass); // rear window
      B.quad([gx1, y0, zf0], [gx1, y0, zr0], [rx1, y1, zr1], [rx1, y1, zf1], glass); // right glass
      B.quad([gx0, y0, zr0], [gx0, y0, zf0], [rx0, y1, zf1], [rx0, y1, zr1], glass); // left glass
      B.quad([rx0, y1, zf1], [rx1, y1, zf1], [rx1, y1, zr1], [rx0, y1, zr1], body);  // roof
      // Front & rear rubber/chrome bumpers (2 * 10 = 20 tris)
      B.box(0, 0.28, 2.13, 1.72, 0.16, 0.14, dark);
      B.box(0, 0.28, -2.13, 1.72, 0.16, 0.14, dark);
      // Black radiator grille + 2 rectangular headlights + 2 taillights (10 tris)
      B.quad([-0.52, 0.48, 2.11], [0.52, 0.48, 2.11], [0.52, 0.70, 2.11], [-0.52, 0.70, 2.11], dark);
      B.quad([-0.78, 0.50, 2.11], [-0.54, 0.50, 2.11], [-0.54, 0.70, 2.11], [-0.78, 0.70, 2.11], lightF);
      B.quad([0.54, 0.50, 2.11], [0.78, 0.50, 2.11], [0.78, 0.70, 2.11], [0.54, 0.70, 2.11], lightF);
      B.quad([0.78, 0.50, -2.11], [0.46, 0.50, -2.11], [0.46, 0.68, -2.11], [0.78, 0.68, -2.11], lightR);
      B.quad([-0.46, 0.50, -2.11], [-0.78, 0.50, -2.11], [-0.78, 0.68, -2.11], [-0.46, 0.68, -2.11], lightR);
      // 4 hexagonal wheels (4 * 16 = 64 tris)
      for (const wz of [1.28, -1.26]) {
        B.wheel(0.82, 0.31, wz, 0.31, 0.22, 6, 1, dark, chrome);
        B.wheel(-0.82, 0.31, wz, 0.31, 0.22, 6, -1, dark, chrome);
      }
      break;
    }

    case 'car_east': {
      // 1985 East German Trabant 601 / Wartburg 353 boxy 3-box silhouette (3.56 x 1.50 x 1.44 m, facing +z, ~160 tris <= 220)
      const body = 0xb9c5c4; // classic GDR pale glacier-blue / papyrus tone
      const roofC = 0xd6d2c4, dark = 0x252729, glass = 0x2a3840, chrome = 0xa8aba8, lightF = 0xe6deb8, lightR = 0x992c24;
      // Boxy main lower body (12 tris)
      B.box(0, 0.25, 0, 1.50, 0.56, 3.50, body, false);
      // Distinct protruding front fender ridges / round headlight pods (2 * 10 = 20 tris)
      B.box(-0.60, 0.72, 1.24, 0.28, 0.14, 0.96, body);
      B.box(0.60, 0.72, 1.24, 0.28, 0.14, 0.96, body);
      // Upright boxy greenhouse with contrast roof (10 tris)
      const gx = 0.68, rx = 0.58, y0 = 0.81, y1 = 1.42, zf0 = 0.72, zf1 = 0.44, zr1 = -0.92, zr0 = -1.16;
      B.quad([-gx, y0, zf0], [gx, y0, zf0], [rx, y1, zf1], [-rx, y1, zf1], glass);
      B.quad([gx, y0, zr0], [-gx, y0, zr0], [-rx, y1, zr1], [rx, y1, zr1], glass);
      B.quad([gx, y0, zf0], [gx, y0, zr0], [rx, y1, zr1], [rx, y1, zf1], glass);
      B.quad([-gx, y0, zr0], [-gx, y0, zf0], [-rx, y1, zf1], [-rx, y1, zr1], glass);
      B.quad([-rx, y1, zf1], [rx, y1, zf1], [rx, y1, zr1], [-rx, y1, zr1], roofC);
      // Thin bumpers (20 tris) + slatted grille & round-ish headlights/taillights (10 tris)
      B.box(0, 0.28, 1.80, 1.54, 0.11, 0.11, chrome);
      B.box(0, 0.28, -1.80, 1.54, 0.11, 0.11, chrome);
      B.quad([-0.46, 0.48, 1.76], [0.46, 0.48, 1.76], [0.46, 0.68, 1.76], [-0.46, 0.68, 1.76], dark);
      B.quad([-0.70, 0.56, 1.76], [-0.50, 0.56, 1.76], [-0.50, 0.76, 1.76], [-0.70, 0.76, 1.76], lightF);
      B.quad([0.50, 0.56, 1.76], [0.70, 0.56, 1.76], [0.70, 0.76, 1.76], [0.50, 0.76, 1.76], lightF);
      B.quad([0.70, 0.48, -1.76], [0.54, 0.48, -1.76], [0.54, 0.76, -1.76], [0.70, 0.76, -1.76], lightR);
      B.quad([-0.54, 0.48, -1.76], [-0.70, 0.48, -1.76], [-0.70, 0.76, -1.76], [-0.54, 0.76, -1.76], lightR);
      // 4 hexagonal wheels (64 tris)
      for (const wz of [1.05, -1.02]) {
        B.wheel(0.73, 0.28, wz, 0.28, 0.18, 6, 1, dark, chrome);
        B.wheel(-0.73, 0.28, wz, 0.28, 0.18, 6, -1, dark, chrome);
      }
      break;
    }

    case 'tractor': {
      // 1985 agricultural tractor (Fendt / Deutz / Fortschritt ZT-300 style, 3.5 x 1.85 x 2.38 m, facing +z, ~214 tris <= 260)
      const green = 0x3b6334, chassis = 0x34383a, tire = 0x222325, rim = 0x9b372b, glass = 0x354852, roofC = 0xc9c4b4;
      // Chassis spine & front axle (24 tris)
      B.box(0, 0.48, 0.15, 0.62, 0.42, 2.75, chassis, false);       // 12 tris
      B.box(0, 0.44, 1.15, 1.56, 0.18, 0.22, chassis, false);       // 12 tris
      // Long engine hood + front grille + upright exhaust stack (32 tris)
      B.box(0, 0.90, 0.55, 0.76, 0.68, 1.65, green);                // 10 tris
      B.quad([-0.32, 0.96, 1.39], [0.32, 0.96, 1.39], [0.32, 1.50, 1.39], [-0.32, 1.50, 1.39], chassis); // 2 tris
      B.strut([0.34, 1.48, 0.75], [0.34, 2.28, 0.75], 0.055, chassis); // 6 tris (exhaust)
      // Rear mudguards (2 * 10 = 20 tris)
      B.box(-0.72, 1.28, -0.78, 0.44, 0.12, 1.05, green);
      B.box(0.72, 1.28, -0.78, 0.44, 0.12, 1.05, green);
      // Rollover safety cab (4 corner posts = 24 tris + glazed front/rear + cab roof = 18 tris)
      const cx0 = -0.58, cx1 = 0.58, cz0 = -1.18, cz1 = -0.22, cy0 = 1.32, cy1 = 2.28;
      B.strut([cx0, cy0, cz1], [cx0, cy1, cz1], 0.04, chassis);
      B.strut([cx1, cy0, cz1], [cx1, cy1, cz1], 0.04, chassis);
      B.strut([cx0, cy0, cz0], [cx0, cy1, cz0], 0.04, chassis);
      B.strut([cx1, cy0, cz0], [cx1, cy1, cz0], 0.04, chassis);
      B.quad2([cx0, cy0 + 0.08, cz1], [cx1, cy0 + 0.08, cz1], [cx1, cy1 - 0.04, cz1], [cx0, cy1 - 0.04, cz1], glass); // 4 tris
      B.box(0, cy1, (cz0 + cz1) * 0.5, 1.34, 0.12, 1.18, roofC, false); // 12 tris
      // Rear 3-point hitch bar (10 tris)
      B.box(0, 0.46, -1.42, 0.82, 0.24, 0.34, chassis);
      // 2 large 8-sided rear tractor wheels (2 * 28 = 56 tris) + 2 smaller 6-sided front wheels (2 * 20 = 40 tris)
      B.wheel(0.74, 0.68, -0.78, 0.68, 0.38, 8, 1, tire, rim, true);
      B.wheel(-0.74, 0.68, -0.78, 0.68, 0.38, 8, -1, tire, rim, true);
      B.wheel(0.70, 0.42, 1.15, 0.42, 0.24, 6, 1, tire, rim, true);
      B.wheel(-0.70, 0.42, 1.15, 0.42, 0.24, 6, -1, tire, rim, true);
      break;
    }

    default:
      throw new Error(`Unknown town prop: ${name}`);
  }

  return B.finish();
}
