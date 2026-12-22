/* East German inner-German border fortifications around Moedlareuth (1985) for Autumn Forge.
   Contract: handoff/NEON_BATTLE_TOWN_BRIEF.md (Job 2). Preview in neon/pieces.html.
   buildBorderGeo(THREE, name) -> one BufferGeometry with position, normal, color, facing +z.
   Metres, y up, ground at y = 0. All code, muted greyed 1985 palette, no external textures. */

export const BORDER_LIMITS = {
  wall_panel: 90,
  wall_broken: 140,
  mesh_fence: 60,
  signal_fence: 80,
  tower_round: 420,
  tower_square: 420,
  lamp: 40,
  bunker: 80,
  dog_run: 80,
  border_post: 30,
  sign_west: 20,
  vehicle_stop: 40,
  barrier: 60,
  guard_hut: 90,
};

export const BORDER_NAMES = Object.keys(BORDER_LIMITS);

// Muted 1985 GDR border concrete, oxidized steel, and weathered paint colors
const C = {
  CONC: 0x9b9991,
  CONC_DARK: 0x7b7971,
  CONC_STAIN: 0x67665d,
  CONC_LIGHT: 0xa8a69e,
  STEEL: 0x4b5053,
  STEEL_DARK: 0x33373a,
  RUST: 0x5c4234,
  MESH: 0x5b615d,
  WIRE: 0x3a3e40,
  INSUL: 0x969184,
  GLASS: 0x1e282e,
  CABIN_GRN: 0x5d6458,
  WOOD: 0x62503e,
  WOOD_DARK: 0x473a2d,
  EARTH: 0x56593c,
  BLK: 0x262626,
  RED_MUTED: 0x82362d,
  GOLD_MUTED: 0x9e833c,
  WHITE_MUTED: 0xbcbab0,
  LAMP_LENS: 0xb7b29c,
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

  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = true) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex);
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }

  // Rotated box around X and/or Z (for fallen slabs, beams, angled barriers)
  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const cx0 = Math.cos(rx), sx0 = Math.sin(rx);
    const cy0 = Math.cos(ry), sy0 = Math.sin(ry);
    const cz0 = Math.cos(rz), sz0 = Math.sin(rz);
    const xf = (x, y, z) => {
      // Z -> X -> Y
      let x1 = x * cz0 - y * sz0, y1 = x * sz0 + y * cz0, z1 = z;
      let y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0, x2 = x1;
      let x3 = x2 * cy0 + z2 * sy0, z3 = -x2 * sy0 + z2 * cy0, y3 = y2;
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
    quad(p[3], p[2], p[6], p[7], hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

  // Vertical tapered n-sided prism/cylinder
  function prism(cx, cz, n, y0, r0, y1, r1, hex, capTop = false, capBot = false, angOff = Math.PI / n) {
    const pts0 = [], pts1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + angOff;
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
    if (capBot && r0 >= 1e-3) {
      for (let i = 1; i < n - 1; i++) tri(pts0[0], pts0[i], pts0[i + 1], hex);
    }
  }

  // Horizontal cylinder along X from x0 to x1 at (cy, cz), n sides
  function cylX(x0, x1, cy, cz, r, n, hex, capEnds = false) {
    const p0 = [], p1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const y = cy + r * Math.cos(a), z = cz + r * Math.sin(a);
      p0.push([x0, y, z]); p1.push([x1, y, z]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(p0[i], p1[i], p1[j], p0[j], hex);
    }
    if (capEnds) {
      for (let i = 1; i < n - 1; i++) {
        tri(p0[0], p0[i], p0[i + 1], hex);
        tri(p1[0], p1[i + 1], p1[i], hex);
      }
    }
  }

  // Slim 3-sided strut/bar between 3D points a and b (6 tris)
  function strut(a, b, r, hex) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const ax = Math.abs(uy) < 0.9 ? 0 : 1, ay = Math.abs(uy) < 0.9 ? 1 : 0;
    const px = -uz * ay, py = uz * ax, pz = ux * ay - uy * ax;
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

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, quad2, box, rotBox, prism, cylX, strut, finish };
}

export function buildBorderGeo(THREE, name) {
  const b = makeBuilder(THREE);

  switch (name) {
    case 'wall_panel': {
      // 12 m of the Moedlareuth concrete wall: 3.3 m high, 5 separate concrete slabs with rain/weather stains + top pipe (limit 90)
      const slabCols = [C.CONC, C.CONC_LIGHT, C.CONC_DARK, C.CONC, C.CONC_STAIN];
      const nSlabs = 5, sw = 12 / nSlabs;
      for (let i = 0; i < nSlabs; i++) {
        const cx = -6 + (i + 0.5) * sw;
        // Main vertical slab (10 tris each = 50 tris)
        b.box(cx, -0.6, 0, sw - 0.05, 3.65, 0.22, slabCols[i]);
      }
      // L-foot concrete base strip on rear (-z) and slight plinth (10 tris)
      b.box(0, -0.6, -0.32, 12.0, 0.72, 0.64, C.CONC_DARK);
      // Anti-grip smooth concrete sewer pipe along top (y = 3.18, r = 0.19, 6-sided = 12 tris + 2x4 end caps = 20 tris)
      b.cylX(-6, 6, 3.16, 0, 0.19, 6, C.CONC_LIGHT, true);
      // Weather stain band near base on +z face (2 tris)
      b.quad([-5.98, 0.02, 0.12], [5.98, 0.02, 0.12], [5.98, 0.65, 0.12], [-5.98, 0.65, 0.12], C.CONC_STAIN);
      break;
    }

    case 'wall_broken': {
      // Same 12 m wall run over by a tank: end slabs leaning, middle slabs knocked flat/broken, bent rebar (limit 140)
      // Leftmost slab cracked & leaning slightly (10 tris)
      b.rotBox(-4.85, 1.45, -0.1, 2.32, 3.15, 0.22, -0.16, 0.04, 0.06, C.CONC);
      // Second slab knocked forward almost flat (12 tris)
      b.rotBox(-2.35, 0.22, 1.35, 2.28, 3.05, 0.22, 1.42, 0.12, -0.05, C.CONC_DARK);
      // Center slab shattered into two tilted chunks (24 tris)
      b.rotBox(0.15, 0.16, 0.75, 2.1, 1.65, 0.22, 1.52, -0.22, 0.08, C.CONC_STAIN);
      b.rotBox(0.45, 0.24, -0.85, 1.85, 1.35, 0.22, -1.38, 0.18, -0.1, C.CONC);
      // Fourth slab leaning sharply backward (12 tris)
      b.rotBox(2.55, 0.72, -0.95, 2.3, 2.8, 0.22, -1.05, -0.08, 0.12, C.CONC_LIGHT);
      // Rightmost slab standing tilted (12 tris)
      b.rotBox(4.85, 1.5, 0.08, 2.32, 3.12, 0.22, 0.14, -0.06, -0.05, C.CONC);
      // Broken pipe chunks on ground (12 tris)
      b.cylX(-5.9, -3.7, 3.0, -0.35, 0.18, 5, C.CONC_LIGHT, false);
      b.cylX(-1.4, 1.6, 0.22, 2.1, 0.18, 5, C.CONC_DARK, false);
      // Exposed L-foot concrete stubs (10 tris)
      b.box(0, -0.5, -0.3, 12.0, 0.62, 0.58, C.CONC_DARK);
      // 5 bent rebar steel rods poking out of the broken slabs (30 tris)
      b.strut([-3.7, 0.35, 0.1], [-3.1, 1.15, 0.55], 0.03, C.RUST);
      b.strut([-1.2, 0.3, 0.05], [-0.7, 1.25, -0.35], 0.03, C.RUST);
      b.strut([0.8, 0.28, -0.1], [1.4, 0.95, 0.4], 0.03, C.RUST);
      b.strut([3.65, 0.4, 0.05], [3.1, 1.4, -0.3], 0.03, C.RUST);
      b.strut([3.75, 1.1, 0.1], [3.2, 1.65, 0.45], 0.03, C.RUST);
      break;
    }

    case 'mesh_fence': {
      // 12 m outer expanded-metal-mesh fence (Grenzzaun I / Streckmetallzaun), 3.2 m high, 5 concrete posts (limit 60)
      for (let i = 0; i < 5; i++) {
        const x = -6 + i * 3;
        b.box(x, -0.4, 0, 0.14, 3.65, 0.14, C.CONC_DARK); // 5 x 10 = 50 tris
      }
      // Double-sided galvanized expanded-metal mesh sheet (4 tris) + top/mid steel rails (4 tris)
      b.quad2([-6, 0.05, 0], [6, 0.05, 0], [6, 3.18, 0], [-6, 3.18, 0], C.MESH);
      b.quad2([-6, 3.15, 0.03], [6, 3.15, 0.03], [6, 3.24, 0.03], [-6, 3.24, 0.03], C.STEEL);
      break;
    }

    case 'signal_fence': {
      // 12 m Hinterland signal fence (Signalzaun / GSSZ), 2.0 m high, 5 concrete posts with Y-arms & alarm wires (limit 80)
      for (let i = 0; i < 5; i++) {
        const x = -6 + i * 3;
        b.strut([x, -0.4, 0], [x, 2.05, 0], 0.075, C.CONC_DARK); // 5 x 6 = 30 tris
        // Angled insulator arm at top (4 tris per post = 20 tris)
        b.quad2([x - 0.03, 2.0, -0.32], [x + 0.03, 2.0, -0.32], [x + 0.03, 2.3, 0.32], [x - 0.03, 2.3, 0.32], C.INSUL);
      }
      // 5 horizontal alarm wire strands (5 x 4 = 20 tris -> 70 tris total)
      for (const [wy, wz] of [[0.45, 0.07], [1.05, 0.07], [1.65, 0.07], [2.12, -0.22], [2.25, 0.24]]) {
        b.quad2([-6, wy, wz], [6, wy, wz], [6, wy + 0.045, wz], [-6, wy + 0.045, wz], C.WIRE);
      }
      break;
    }

    case 'tower_round': {
      // GDR BT-11 round concrete watchtower ("Pilz"): tall cylindrical shaft, octagonal cabin, searchlight (limit 420)
      // Base plinth (16 tris)
      b.prism(0, 0, 8, -0.8, 1.35, 0.25, 1.25, C.CONC_DARK, true);
      // Cylindrical concrete shaft with 3 stacked ring sections (3 x 12 x 2 = 72 tris)
      b.prism(0, 0, 12, 0.25, 1.02, 3.4, 1.02, C.CONC, false);
      b.prism(0, 0, 12, 3.4, 1.04, 6.5, 1.00, C.CONC_LIGHT, false);
      b.prism(0, 0, 12, 6.5, 1.00, 9.0, 1.00, C.CONC, false);
      // Heavy steel access door on rear (-z) (10 tris)
      b.box(0, 0.25, -1.0, 0.78, 1.85, 0.14, C.STEEL_DARK);
      // Flared support collar under octagonal cabin (16 tris)
      b.prism(0, 0, 8, 9.0, 1.05, 9.65, 2.05, C.CONC_DARK, false, true);
      // Octagonal observation cabin lower apron (16 tris)
      b.prism(0, 0, 8, 9.65, 2.05, 10.65, 2.08, C.CONC_LIGHT, false);
      // Wrap-around dark observation window band (16 tris)
      b.prism(0, 0, 8, 10.65, 2.04, 11.65, 2.04, C.GLASS, false);
      // 8 slim window mullions (8 x 6 = 48 tris)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        b.strut([Math.cos(a) * 2.06, 10.62, Math.sin(a) * 2.06], [Math.cos(a) * 2.06, 11.68, Math.sin(a) * 2.06], 0.045, C.STEEL);
      }
      // Upper cabin fascia & overhanging roof slab (38 tris)
      b.prism(0, 0, 8, 11.65, 2.12, 12.1, 2.22, C.CONC_DARK, true, true);
      // Roof safety parapet posts & top rail (8 posts x 6 = 48 tris + 8 rail quads x 2 = 16 tris -> 64 tris)
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const a1 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
        const r = 2.08;
        const p0 = [Math.cos(a0) * r, 12.1, Math.sin(a0) * r];
        const p1 = [Math.cos(a1) * r, 12.1, Math.sin(a1) * r];
        b.strut(p0, [p0[0], 13.0, p0[2]], 0.035, C.STEEL);
        b.quad2([p0[0], 12.92, p0[2]], [p1[0], 12.92, p1[2]], [p1[0], 12.98, p1[2]], [p0[0], 12.98, p0[2]], C.STEEL);
      }
      // Roof access hatch (10 tris) + rotatable searchlight on pedestal (32 tris) + whip aerial (6 tris)
      b.box(-0.7, 12.1, -0.5, 0.85, 0.28, 0.85, C.STEEL_DARK);
      b.box(0.5, 12.1, 0.45, 0.24, 0.72, 0.24, C.STEEL);
      b.rotBox(0.5, 12.95, 0.55, 0.48, 0.42, 0.52, 0.12, 0, 0, C.STEEL_DARK);
      b.quad([0.32, 12.78, 0.82], [0.68, 12.78, 0.82], [0.68, 13.12, 0.82], [0.32, 13.12, 0.82], C.LAMP_LENS);
      b.strut([-1.1, 12.1, 0.8], [-1.1, 14.6, 0.8], 0.025, C.STEEL_DARK);
      break;
    }

    case 'tower_square': {
      // GDR BT-9 / Fuehrungsstelle square command watchtower (limit 420)
      // Concrete plinth (10 tris) + 3-level square shaft (30 tris) + steel door (10 tris)
      b.box(0, -0.8, 0, 3.6, 1.1, 3.6, C.CONC_DARK);
      b.box(0, 0.3, 0, 3.1, 3.0, 3.1, C.CONC);
      b.box(0, 3.3, 0, 3.1, 3.0, 3.1, C.CONC_LIGHT);
      b.box(0, 6.3, 0, 3.1, 2.5, 3.1, C.CONC);
      b.box(0, 0.3, -1.56, 0.85, 1.9, 0.14, C.STEEL_DARK);
      // Narrow lower slit windows on shaft (8 tris)
      for (const [wx, wy, wz] of [[0, 4.6, 1.56], [0, 7.2, 1.56], [1.56, 4.6, 0], [-1.56, 7.2, 0]]) {
        if (Math.abs(wz) > 1) b.quad([wx - 0.55, wy, wz], [wx + 0.55, wy, wz], [wx + 0.55, wy + 0.45, wz], [wx - 0.55, wy + 0.45, wz], C.GLASS);
        else b.quad([wx, wy, -0.55], [wx, wy, 0.55], [wx, wy + 0.45, 0.55], [wx, wy + 0.45, -0.55], C.GLASS);
      }
      // Overhanging square command observation floor: apron (12 tris) + wrap-around dark glass (8 tris) + fascia/roof (12 tris)
      b.box(0, 8.8, 0, 3.8, 1.0, 3.8, C.CONC_DARK, false);
      b.box(0, 9.8, 0, 3.68, 1.15, 3.68, C.GLASS);
      // 8 corner/mid steel window mullions (48 tris)
      for (const [mx, mz] of [[-1.85, 1.85], [0, 1.85], [1.85, 1.85], [1.85, 0], [1.85, -1.85], [0, -1.85], [-1.85, -1.85], [-1.85, 0]]) {
        b.strut([mx, 9.78, mz], [mx, 10.98, mz], 0.05, C.STEEL);
      }
      b.box(0, 10.95, 0, 4.05, 0.42, 4.05, C.CONC_LIGHT, false);
      // Roof railing (4 corner posts + 4 mid posts + top rail: 64 tris)
      const rH = 11.37, rT = 12.32, rS = 1.88;
      for (const [px, pz] of [[-rS, rS], [0, rS], [rS, rS], [rS, 0], [rS, -rS], [0, -rS], [-rS, -rS], [-rS, 0]]) {
        b.strut([px, rH, pz], [px, rT, pz], 0.035, C.STEEL);
      }
      b.quad2([-rS, rT - 0.06, rS], [rS, rT - 0.06, rS], [rS, rT, rS], [-rS, rT, rS], C.STEEL);
      b.quad2([rS, rT - 0.06, -rS], [-rS, rT - 0.06, -rS], [-rS, rT, -rS], [rS, rT, -rS], C.STEEL);
      b.quad2([rS, rT - 0.06, rS], [rS, rT - 0.06, -rS], [rS, rT, -rS], [rS, rT, rS], C.STEEL);
      b.quad2([-rS, rT - 0.06, -rS], [-rS, rT - 0.06, rS], [-rS, rT, rS], [-rS, rT, -rS], C.STEEL);
      // Roof hatch (10 tris), searchlight (24 tris), radio aerial mast + crossbar (12 tris)
      b.box(-0.9, rH, -0.7, 0.95, 0.3, 0.95, C.STEEL_DARK);
      b.box(0.85, rH, 0.8, 0.26, 0.75, 0.26, C.STEEL);
      b.rotBox(0.85, rH + 0.9, 0.92, 0.52, 0.44, 0.56, 0.14, 0, 0, C.STEEL_DARK);
      b.quad([0.65, rH + 0.72, 1.21], [1.05, rH + 0.72, 1.21], [1.05, rH + 1.08, 1.21], [0.65, rH + 1.08, 1.21], C.LAMP_LENS);
      b.strut([-1.2, rH, 1.1], [-1.2, rH + 3.2, 1.1], 0.035, C.STEEL_DARK);
      b.strut([-1.75, rH + 2.5, 1.1], [-0.65, rH + 2.5, 1.1], 0.025, C.STEEL_DARK);
      break;
    }

    case 'lamp': {
      // GDR concrete border lamp post (Betonlichtmast, ~8 m tall, limit 40)
      b.prism(0, 0, 6, -0.5, 0.16, 7.6, 0.09, C.CONC_DARK, true); // 16 tris
      b.strut([0, 7.45, 0], [0, 8.15, 1.35], 0.045, C.STEEL); // 6 tris
      b.box(0, 8.05, 1.48, 0.36, 0.18, 0.72, C.STEEL_DARK, false); // 12 tris
      b.quad([-0.14, 8.04, 1.16], [0.14, 8.04, 1.16], [0.14, 8.04, 1.8], [-0.14, 8.04, 1.8], C.LAMP_LENS); // 2 tris
      break;
    }

    case 'bunker': {
      // Small GDR concrete border firing post / Erdbunker (limit 80)
      // Low concrete bunker body (10 tris) + overhanging concrete roof slab (12 tris)
      b.box(0, -0.5, 0, 2.8, 1.85, 2.3, C.CONC_DARK);
      b.box(0, 1.35, 0, 3.1, 0.28, 2.6, C.CONC, false);
      // Dark horizontal firing embrasure slit on +z front (2 tris) + concrete lintel (10 tris)
      b.quad([-0.95, 0.78, 1.16], [0.95, 0.78, 1.16], [0.95, 1.12, 1.16], [-0.95, 1.12, 1.16], C.BLK);
      b.box(0, 1.12, 1.22, 2.1, 0.18, 0.24, C.CONC_LIGHT);
      // Rear steel entry door (10 tris)
      b.box(0, -0.2, -1.18, 0.8, 1.35, 0.14, C.STEEL_DARK);
      // Earthen/turf berm sloped against left, right, and top-rear edges (18 tris)
      b.quad([-1.4, -0.2, 1.15], [-2.5, -0.2, 1.0], [-2.2, -0.2, -1.3], [-1.4, 1.25, -1.15], C.EARTH);
      b.tri([-1.4, -0.2, 1.15], [-1.4, 1.25, -1.15], [-1.4, 1.25, 1.0], C.EARTH);
      b.quad([1.4, -0.2, -1.15], [2.2, -0.2, -1.3], [2.5, -0.2, 1.0], [1.4, 1.25, 1.15], C.EARTH);
      b.tri([1.4, 1.25, 1.15], [1.4, 1.25, -1.15], [1.4, -0.2, -1.15], C.EARTH);
      b.box(0, 1.63, -0.05, 2.8, 0.24, 2.3, C.EARTH);
      break;
    }

    case 'dog_run': {
      // 12 m Kettenlaufanlage: two end posts, overhead runner wire, tether chain, and wooden kennel (limit 80)
      // Two end posts (20 tris)
      b.box(-6, -0.4, 0, 0.12, 2.05, 0.12, C.STEEL_DARK);
      b.box(6, -0.4, 0, 0.12, 2.05, 0.12, C.STEEL_DARK);
      // Overhead wire cable (4 tris) + hanging tether leash (4 tris)
      b.quad2([-6, 1.56, 0], [6, 1.56, 0], [6, 1.61, 0], [-6, 1.61, 0], C.WIRE);
      b.quad2([-0.8, 0.25, 0.35], [-0.74, 0.25, 0.35], [-0.52, 1.58, 0], [-0.58, 1.58, 0], C.WIRE);
      // Wooden dog kennel (Hundehuette) beside the run at x = -2.2, z = -0.85 (32 tris)
      const kx = -2.2, kz = -0.85;
      b.box(kx, 0, kz, 1.15, 0.72, 0.9, C.WOOD);
      // Pitched kennel roof (4 tris + 2 gable tris = 6 tris)
      b.tri([kx - 0.58, 0.72, kz + 0.45], [kx + 0.58, 0.72, kz + 0.45], [kx, 1.08, kz + 0.45], C.WOOD);
      b.tri([kx + 0.58, 0.72, kz - 0.45], [kx - 0.58, 0.72, kz - 0.45], [kx, 1.08, kz - 0.45], C.WOOD);
      b.quad([kx - 0.68, 0.66, kz + 0.54], [kx, 1.12, kz + 0.54], [kx, 1.12, kz - 0.54], [kx - 0.68, 0.66, kz - 0.54], C.WOOD_DARK);
      b.quad([kx, 1.12, kz + 0.54], [kx + 0.68, 0.66, kz + 0.54], [kx + 0.68, 0.66, kz - 0.54], [kx, 1.12, kz - 0.54], C.WOOD_DARK);
      // Dark kennel entrance on +z face (2 tris)
      b.quad([kx - 0.22, 0.04, kz + 0.46], [kx + 0.22, 0.04, kz + 0.46], [kx + 0.22, 0.56, kz + 0.46], [kx - 0.22, 0.56, kz + 0.46], C.BLK);
      break;
    }

    case 'border_post': {
      // GDR Grenzsaeule: black, muted red, and muted gold striped concrete post (~1.8 m high, limit 30)
      b.box(0, -0.3, 0, 0.24, 0.85, 0.24, C.BLK);       // 10 tris (bottom black band)
      b.box(0, 0.55, 0, 0.22, 0.62, 0.22, C.RED_MUTED); // 10 tris (middle muted red band)
      b.box(0, 1.17, 0, 0.22, 0.63, 0.22, C.GOLD_MUTED); // 10 tris (top muted gold band)
      break;
    }

    case 'sign_west': {
      // West German border warning board ("Halt! Hier Grenze", no readable text needed, limit 20)
      // Slim metal post (6 tris) + off-white board with muted red border frame (14 tris)
      b.strut([0, -0.3, 0], [0, 1.55, 0], 0.035, C.STEEL);
      b.box(0, 1.38, 0.03, 0.88, 0.58, 0.04, C.RED_MUTED);
      b.quad([-0.38, 1.44, 0.055], [0.38, 1.44, 0.055], [0.38, 1.90, 0.055], [-0.38, 1.90, 0.055], C.WHITE_MUTED);
      b.quad([0.38, 1.44, 0.005], [-0.38, 1.44, 0.005], [-0.38, 1.90, 0.005], [0.38, 1.90, 0.005], C.CONC_DARK);
      break;
    }

    case 'vehicle_stop': {
      // Czech hedgehog (Panzersperre / Tschechenigel): 3 crossed rusted steel beams, ~1.4 m tall (limit 40)
      b.rotBox(0, 0.72, 0, 0.14, 1.85, 0.14, 0.62, 0.25, 0.62, C.RUST);   // 12 tris
      b.rotBox(0, 0.72, 0, 0.14, 1.85, 0.14, -0.62, 0.25, 0.62, C.STEEL_DARK); // 12 tris
      b.rotBox(0, 0.72, 0, 0.14, 1.85, 0.14, 0.0, 0.25, -0.78, C.RUST);   // 12 tris
      break;
    }

    case 'barrier': {
      // Road barrier (Schlagbaum) with pivot post, counterweight, striped boom arm, and rest fork (limit 60)
      // Pivot post at x = -2.2 (10 tris) + rest fork post at x = 2.6 (6 tris)
      b.box(-2.2, -0.4, 0, 0.22, 1.45, 0.22, C.STEEL_DARK);
      b.strut([2.6, -0.4, 0], [2.6, 0.98, 0], 0.06, C.STEEL_DARK);
      // Heavy counterweight block on left end (12 tris)
      b.box(-3.1, 0.82, 0, 0.75, 0.34, 0.28, C.CONC_DARK, false);
      // Striped boom arm in 3 alternating segments (red/white/red = 30 tris -> 58 tris total)
      b.box(-1.55, 0.94, 0, 1.65, 0.11, 0.08, C.RED_MUTED);
      b.box(0.1, 0.94, 0, 1.65, 0.11, 0.08, C.WHITE_MUTED);
      b.box(1.75, 0.94, 0, 1.65, 0.11, 0.08, C.RED_MUTED);
      break;
    }

    case 'guard_hut': {
      // Small border checkpoint / sentry hut (Postenhaus, ~2.2 x 2.2 m, limit 90)
      // UNSURE: exact roof overhang and paint scheme on Moedlareuth 1985 sentry huts (grey-green concrete/steel used)
      b.box(0, -0.4, 0, 2.2, 1.45, 2.2, C.CABIN_GRN);      // lower body (10 tris)
      b.box(0, 1.05, 0, 2.12, 0.95, 2.12, C.GLASS);         // wrap-around glass (10 tris)
      // 4 corner posts (24 tris)
      for (const [cx, cz] of [[-1.06, 1.06], [1.06, 1.06], [1.06, -1.06], [-1.06, -1.06]]) {
        b.strut([cx, 1.02, cz], [cx, 2.02, cz], 0.06, C.CONC_DARK);
      }
      // Upper fascia + overhanging flat roof (22 tris)
      b.box(0, 2.0, 0, 2.24, 0.25, 2.24, C.CABIN_GRN);
      b.box(0, 2.25, 0, 2.65, 0.18, 2.65, C.STEEL_DARK, false);
      // Rear entry door (10 tris)
      b.box(0, 0.0, -1.12, 0.82, 1.95, 0.1, C.WOOD_DARK);
      break;
    }

    default:
      throw new Error(`Unknown border piece: ${name}`);
  }

  return b.finish();
}
