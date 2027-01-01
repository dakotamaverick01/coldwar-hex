/* Salang mountain road rocks, Afghanistan — October 1985 (Autumn Forge).
   Preview in neon/rocks.html.
   Exports ROCK_LIMITS, ROCK_NAMES, buildRockGeo(THREE, name).
   Metres, y up, ground at y = 0, outward-wound faces, non-indexed BufferGeometry
   with position, normal, color (no uv).
   Geology: consistently leaning strata (~20 deg dip), flat broken cleavage faces,
   sharp upper ridges, dusty upward ledges (0xa79a86), grey-brown rock (0x62554a,
   0x564b40, 0x6d6051, 0x4d433a), smooth normals inside a face, hard edges between faces. */

export const ROCK_LIMITS = {
  crag_1: 250,
  crag_1_far: 30,
  crag_2: 250,
  crag_2_far: 30,
  crag_3: 250,
  crag_3_far: 30,
  crag_4: 250,
  crag_4_far: 30,

  ledge_1: 250,
  ledge_1_far: 30,
  ledge_2: 250,
  ledge_2_far: 30,
  ledge_3: 250,
  ledge_3_far: 30,

  boulder_1: 90,
  boulder_1_far: 30,
  boulder_2: 90,
  boulder_2_far: 30,
  boulder_3: 90,
  boulder_3_far: 30,
  boulder_4: 90,
  boulder_4_far: 30,

  rubble_1: 80,
  rubble_2: 80,
};

export const ROCK_NAMES = Object.keys(ROCK_LIMITS);

// Consistent regional strata lean: +x shift per metre of y (about 20 degrees)
const DIP = 0.36;

// Salang grey-brown rock palette + dusty pale upward ledge tone
const RK_HEX = [0x62554a, 0x564b40, 0x6d6051, 0x4d433a];
const DUST_HEX = 0xa79a86;

function hash(a, b = 0) {
  let x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Builder that accumulates rock sub-meshes with smooth normals inside broken faces
// (dihedral angle < ~28 deg, cos > 0.88) and crisp hard edges between faces.
function makeRockBuilder(THREE) {
  const pos = [];
  const nor = [];
  const col = [];

  const rkCols = RK_HEX.map((h) => new THREE.Color(h));
  const dustCol = new THREE.Color(DUST_HEX);
  const tmpC = new THREE.Color();

  function shadeVertex(x, y, z, ny, seed, crevice = 0) {
    // Strata layer index along leaning bedding plane
    const bed = (y - x * DIP) * 0.65 + seed * 1.73;
    const bandIdx = ((Math.floor(bed * 1.4 + hash(Math.floor(bed), seed) * 0.6) % 4) + 4) % 4;
    const nextIdx = (bandIdx + 1) % 4;
    const blend = (bed * 1.4 - Math.floor(bed * 1.4)) * 0.35;
    tmpC.copy(rkCols[bandIdx]).lerp(rkCols[nextIdx], blend);

    // Subtle per-spot mineral shift
    const n = hash(Math.round(x * 1.3) + seed * 7, Math.round(y * 1.7) * 3 + Math.round(z * 1.3) * 5);
    tmpC.multiplyScalar(0.92 + n * 0.16);

    // Lighter & dustier on faces that look up (ledges, shelves, crests)
    const upDust = smoothstep(0.32, 0.86, ny) * (0.55 + 0.32 * smoothstep(0.0, 4.0, y));
    if (upDust > 0.001) {
      tmpC.lerp(dustCol, clamp(upDust, 0, 0.82));
    }

    // Slightly darker near the foot and in cracks/clefts (never nearly black: min factor 0.74)
    const footDark = 1.0 - 0.18 * (1.0 - smoothstep(-0.4, 1.4, y));
    const crackDark = 1.0 - 0.22 * clamp(crevice, 0, 1);
    const mult = Math.max(0.74, footDark * crackDark);
    tmpC.multiplyScalar(mult);

    return [tmpC.r, tmpC.g, tmpC.b];
  }

  // Emit an indexed sub-mesh with crease-angle normal splitting (smooth inside a face, hard between faces)
  // verts: array of [x, y, z], tris: array of [i0, i1, i2], optional per-tri crevice array
  function addMesh(verts, tris, seed, crevices = null, smoothCos = 0.88) {
    const faceN = [];
    const vertTris = Array.from({ length: verts.length }, () => []);

    for (let t = 0; t < tris.length; t++) {
      const [i0, i1, i2] = tris[t];
      const a = verts[i0], b = verts[i1], c = verts[i2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-8) {
        faceN.push(null);
        continue;
      }
      nx /= len; ny /= len; nz /= len;
      faceN.push([nx, ny, nz]);
      vertTris[i0].push(t);
      vertTris[i1].push(t);
      vertTris[i2].push(t);
    }

    for (let t = 0; t < tris.length; t++) {
      const fn = faceN[t];
      if (!fn) continue;
      const crv = crevices ? crevices[t] : 0;
      const triIdx = tris[t];
      for (let k = 0; k < 3; k++) {
        const vi = triIdx[k];
        const p = verts[vi];
        // Average normals of neighboring triangles sharing this vertex within crease angle
        let sx = fn[0], sy = fn[1], sz = fn[2];
        const adj = vertTris[vi];
        for (let j = 0; j < adj.length; j++) {
          const ot = adj[j];
          if (ot === t) continue;
          const on = faceN[ot];
          if (!on) continue;
          const dot = fn[0] * on[0] + fn[1] * on[1] + fn[2] * on[2];
          if (dot >= smoothCos) {
            sx += on[0]; sy += on[1]; sz += on[2];
          }
        }
        const sl = Math.hypot(sx, sy, sz) || 1;
        sx /= sl; sy /= sl; sz /= sl;
        const rgb = shadeVertex(p[0], p[1], p[2], sy, seed, crv);
        pos.push(p[0], p[1], p[2]);
        nor.push(sx, sy, sz);
        col.push(rgb[0], rgb[1], rgb[2]);
      }
    }
  }

  // Build an angular stratified rock prism from bottom ring to multiple stepped rings up to a sharp ridge/cap.
  // rings: array of { y, rx, rz, ox, oz, tiltX, tiltZ, crv } from bottom to top.
  // Every ring has N vertices around angle 0..2pi (CCW from above: x = cos(a), z = -sin(a) -> outward normals!).
  function addStrataPrism(opts) {
    const {
      cx = 0, cz = 0, sides = 7, rings, seed = 1,
      dipX = DIP, dipZ = 0, capTop = true, capBot = false,
      angleJitter = 0.22, radJitter = 0.22,
    } = opts;

    // Precompute irregular angular profile shared across rings (so vertical cleavage planes align!)
    const angles = [];
    const baseR = [];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const aj = (hash(i * 11 + seed * 3, seed) - 0.5) * (Math.PI * 2 / sides) * angleJitter;
      angles.push(a0 + aj);
      baseR.push(1.0 + (hash(i * 17 + seed * 5, seed + 13) - 0.5) * 2 * radJitter);
    }

    const verts = [];
    const tris = [];
    const crevices = [];

    for (let r = 0; r < rings.length; r++) {
      const rg = rings[r];
      const yBase = rg.y;
      const tx = rg.tiltX || 0;
      const tz = rg.tiltZ || 0;
      const ox = (rg.ox || 0) + yBase * dipX;
      const oz = (rg.oz || 0) + yBase * dipZ;
      for (let i = 0; i < sides; i++) {
        const a = angles[i];
        const jR = 1.0 + (hash(r * 23 + i * 7, seed + 31) - 0.5) * (rg.jitter ?? 0.14);
        const rad = baseR[i] * jR;
        const lx = Math.cos(a) * rg.rx * rad;
        const lz = -Math.sin(a) * rg.rz * rad; // CCW when viewed from +Y
        // Apply bedding plane tilt so top & ledges lean consistently
        const ly = yBase + lx * tx + lz * tz + (hash(r * 37 + i, seed + 47) - 0.5) * (rg.yJitter ?? 0.12);
        verts.push([cx + ox + lx, ly, cz + oz + lz]);
      }
    }

    // Side quads between consecutive rings (outward CCW: i0->i1->j1->j0)
    for (let r = 0; r < rings.length - 1; r++) {
      const crv = rings[r].crv || 0;
      for (let i = 0; i < sides; i++) {
        const iNext = (i + 1) % sides;
        const a = r * sides + i;
        const b = r * sides + iNext;
        const c = (r + 1) * sides + iNext;
        const d = (r + 1) * sides + i;
        if ((i + r) & 1) {
          tris.push([a, b, c], [a, c, d]);
        } else {
          tris.push([a, b, d], [b, c, d]);
        }
        crevices.push(crv, crv);
      }
    }

    // Top cap (fan from crest point or polygon fan)
    if (capTop) {
      const topR = rings[rings.length - 1];
      const baseIdx = (rings.length - 1) * sides;
      if (topR.crest) {
        // Raised sharp crest vertex offset along dip
        const cxTop = cx + (topR.ox || 0) + topR.y * dipX + (topR.crestOx || 0);
        const czTop = cz + (topR.oz || 0) + topR.y * dipZ + (topR.crestOz || 0);
        const cyTop = topR.y + topR.crest;
        const ci = verts.length;
        verts.push([cxTop, cyTop, czTop]);
        for (let i = 0; i < sides; i++) {
          const iNext = (i + 1) % sides;
          tris.push([baseIdx + i, baseIdx + iNext, ci]);
          crevices.push(0);
        }
      } else {
        // Flat broken top ledge polygon
        for (let i = 1; i < sides - 1; i++) {
          tris.push([baseIdx, baseIdx + i, baseIdx + i + 1]);
          crevices.push(0);
        }
      }
    }

    if (capBot) {
      for (let i = 1; i < sides - 1; i++) {
        tris.push([0, i + 1, i]);
        crevices.push(0.4);
      }
    }

    addMesh(verts, tris, seed, crevices, 0.88);
  }

  // Angular low-poly stone for rubble at the foot of crags or rubble spreads (13 tris)
  function addStone(cx, y0, cz, rx, ry, rz, ryaw, seed, rootY = -0.25) {
    const sides = 5;
    const cosY = Math.cos(ryaw), sinY = Math.sin(ryaw);
    const xf = (lx, ly, lz) => [
      cx + lx * cosY + lz * sinY + ly * DIP * 0.35,
      y0 + ly,
      cz - lx * sinY + lz * cosY,
    ];
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.35;
      const rj = 0.78 + hash(i + 10, seed) * 0.44;
      verts.push(xf(Math.cos(a) * rx * rj, rootY, -Math.sin(a) * rz * rj));
    }
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.35;
      const rj = 0.48 + hash(i + 20, seed) * 0.34;
      const hj = 0.75 + hash(i + 30, seed) * 0.45;
      verts.push(xf(Math.cos(a) * rx * rj, ry * hj, -Math.sin(a) * rz * rj));
    }
    const tris = [];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tris.push([i, j, sides + j], [i, sides + j, sides + i]);
    }
    for (let i = 1; i < sides - 1; i++) {
      tris.push([sides, sides + i, sides + i + 1]);
    }
    addMesh(verts, tris, seed, null, 0.85);
  }

  // Sculpted geological outcrop mesh: irregular fractured rock ridge with dipping strata,
  // steep broken +z scarp, dusty ledges, and deep -3 m skirt.
  // nx x nz grid where outer perimeter drops to y = -3 m; heightFn(u, v) returns { h, crv } for u,v in [-1, 1].
  function addOutcropGrid(nx, nz, rx, rz, dipX, seed, heightFn) {
    const cols = nx + 1;
    const rows = nz + 1;
    const verts = [];
    const vertCrv = [];

    for (let j = 0; j < rows; j++) {
      // v goes from +1 (+z front foot) to -1 (-z back foot) so (i+1, j)-(i, j) = +x and (i, j+1)-(i, j) = -z => outward +y!
      const v = 1 - (2 * j) / nz;
      for (let i = 0; i < cols; i++) {
        const u = (2 * i) / nx - 1;
        const border = (i === 0 || i === nx || j === 0 || j === nz);
        const r = Math.hypot(u, v);
        // Irregular angular perimeter warp
        const ang = Math.atan2(v, u);
        const perimWarp = 0.84 + 0.28 * hash(Math.round(ang * 3.5) + seed, seed + 7);
        const jx = (hash(i * 19 + j * 31, seed + 3) - 0.5) * (border ? 0.12 : 0.18);
        const jz = (hash(i * 23 + j * 37, seed + 5) - 0.5) * (border ? 0.12 : 0.18);
        let lx = (u + jx) * rx * perimWarp;
        let lz = (v + jz) * rz * perimWarp;
        let ly, crv = 0;
        if (border) {
          ly = -3.0;
          crv = 0.35;
        } else {
          const res = heightFn(u, v, r);
          ly = res.h;
          crv = res.crv || 0;
          // Strata lean consistently along +x as height rises
          lx += ly * dipX;
          // Slight steepening shift toward +z crest
          lz += Math.max(0, ly) * (res.dipZ || -0.06);
        }
        verts.push([lx, ly, lz]);
        vertCrv.push(crv);
      }
    }

    const tris = [];
    const crevices = [];
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * cols + i;
        const b = j * cols + i + 1;
        const c = (j + 1) * cols + i + 1;
        const d = (j + 1) * cols + i;
        const crv = Math.max(vertCrv[a], vertCrv[b], vertCrv[c], vertCrv[d]);
        if (hash(i * 11 + j * 17, seed + 41) < 0.5) {
          tris.push([a, b, c], [a, c, d]);
        } else {
          tris.push([a, b, d], [b, c, d]);
        }
        crevices.push(crv, crv);
      }
    }
    addMesh(verts, tris, seed, crevices, 0.84);
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { addMesh, addStrataPrism, addStone, addOutcropGrid, finish };
}

// ============================================================================
// CRAGS (12 x 10 m, 4..7 m high, root to y = -3 m, max 250 tris; _far <= 30)
// ============================================================================

// crag_1: low and wide fractured ridge (~12.5 x 10 m, ~4.4 m high) with dusty bench + rooted foot rubble
function buildCrag1(B, far) {
  const fn = (u, v) => {
    const r2 = u * u * 0.9 + v * v * 1.1;
    const base = Math.max(0, 1 - r2);
    // Asymmetric sharp ridge biased toward +z (v > 0) with stepped strata ledges
    const ridge = Math.exp(-Math.pow((v - 0.12 - u * 0.18) / 0.58, 2));
    const rawH = (1.1 + 3.4 * base * (0.55 + 0.55 * ridge));
    // Quantize gently into angled strata shelves
    const strata = Math.floor((rawH - u * 0.7) * 1.1) / 1.1 + u * 0.7;
    const h = rawH * 0.62 + strata * 0.38 + (hash(Math.round(u * 6), Math.round(v * 6) + 11) - 0.5) * 0.45;
    return { h: Math.max(0.2, h), crv: v > 0.35 ? 0.35 : 0 };
  };
  if (far) {
    B.addOutcropGrid(4, 3, 6.4, 5.0, DIP, 11, fn); // 24 tris
    return;
  }
  B.addOutcropGrid(9, 8, 6.3, 4.9, DIP, 11, fn); // 144 tris
  // Rooted foot rubble tucked against the steep +z base (4 * 13 = 52 tris -> 196 <= 250)
  B.addStone(-3.2, 0, 3.2, 0.95, 0.75, 0.75, 0.4, 31, -1.6);
  B.addStone(-0.5, 0, 3.6, 1.05, 0.65, 0.80, 1.3, 32, -1.6);
  B.addStone(2.4, 0, 3.3, 0.90, 0.68, 0.70, 2.1, 33, -1.6);
  B.addStone(4.4, 0, 1.8, 0.85, 0.60, 0.65, 0.8, 34, -1.6);
}

// crag_2: leaning fractured spire-ridge (~11.5 x 9.5 m, ~6.2 m high) with crisp flat cleavage faces
function buildCrag2(B, far) {
  const fn = (u, v) => {
    const r2 = u * u * 1.05 + v * v * 1.15;
    const base = Math.max(0, 1 - r2 * 0.95);
    // Sharp angular knife-crest peaking slightly right-of-center, steep broken scarp on +z and +x
    const crest = Math.max(0, 1 - Math.abs(v - 0.08 + u * 0.22) * 1.35);
    const rawH = 0.8 + 5.6 * Math.pow(base, 0.72) * (0.48 + 0.58 * crest);
    const fac = (hash(Math.round(u * 5) + 41, Math.round(v * 5) + 7) - 0.5) * 0.55;
    return { h: Math.max(0.2, rawH + fac), crv: u > 0.25 ? 0.4 : 0, dipZ: -0.10 };
  };
  if (far) {
    B.addOutcropGrid(4, 3, 5.6, 4.6, DIP * 1.55, 41, fn); // 24 tris
    return;
  }
  B.addOutcropGrid(9, 8, 5.6, 4.6, DIP * 1.55, 41, fn); // 144 tris
  B.addStone(3.4, 0, 2.6, 1.00, 0.75, 0.75, 0.5, 59, -1.6);
  B.addStone(0.8, 0, 3.3, 0.90, 0.65, 0.72, 1.4, 60, -1.6);
  B.addStone(-2.4, 0, 3.0, 0.85, 0.60, 0.68, 2.2, 61, -1.6);
  B.addStone(-4.2, 0, 1.4, 0.80, 0.55, 0.62, 0.9, 62, -1.6);
}

// crag_3: split in two (~12.5 x 10 m, ~5.8 m high) with a deep shadowed fracture cleft cutting right through
function buildCrag3(B, far) {
  const fn = (u, v) => {
    // Two distinct fractured rock shoulders separated by a diagonal fissure near u = 0.04 + v * 0.14
    const cleftDist = Math.abs(u - 0.04 - v * 0.14);
    const leftPeak = Math.exp(-(Math.pow((u + 0.48) / 0.44, 2) + Math.pow((v - 0.06) / 0.62, 2)));
    const rightPeak = Math.exp(-(Math.pow((u - 0.48) / 0.46, 2) + Math.pow((v + 0.06) / 0.60, 2)));
    const splitCut = smoothstep(0.06, 0.28, cleftDist);
    const rawH = (5.4 * leftPeak + 6.1 * rightPeak) * (0.16 + 0.84 * splitCut);
    const fac = (hash(Math.round(u * 6) + 71, Math.round(v * 6) + 19) - 0.5) * 0.45;
    const inCleft = 1 - smoothstep(0.08, 0.26, cleftDist);
    return { h: Math.max(0.15, rawH + fac), crv: inCleft * 0.95 };
  };
  if (far) {
    B.addOutcropGrid(5, 3, 6.2, 4.9, DIP, 71, fn); // 30 tris
    return;
  }
  B.addOutcropGrid(10, 8, 6.2, 4.9, DIP, 71, fn); // 160 tris
  // Rubble choking the mouth of the cleft & flanking the base (4 * 13 = 52 tris -> 212 <= 250)
  B.addStone(0.1, 0, 2.8, 1.05, 0.78, 0.85, 0.3, 89, -1.6);
  B.addStone(-1.6, 0, 3.6, 0.85, 0.58, 0.68, 1.5, 90, -1.6);
  B.addStone(2.0, 0, 3.4, 0.90, 0.62, 0.72, 2.3, 91, -1.6);
  B.addStone(-4.2, 0, 2.4, 0.85, 0.55, 0.70, 0.8, 92, -1.6);
}

// crag_4: stepped terraced outcrop (~12 x 10 m, ~6.8 m high) with three natural dipping rock benches
function buildCrag4(B, far) {
  const fn = (u, v) => {
    const r2 = u * u * 0.95 + v * v * 1.05;
    const mask = Math.max(0, 1 - r2 * 0.92);
    // Natural uphill climb toward -z/-x broken into 3 crisp geological benches
    const ramp = (0.55 - v * 0.42 - u * 0.22) * 6.8 * Math.pow(mask, 0.55);
    let stepH;
    let crv = 0;
    if (ramp > 4.6) {
      stepH = 5.6 + (ramp - 4.6) * 0.45;
    } else if (ramp > 2.4) {
      stepH = 3.5 + (ramp - 2.4) * 0.38;
      crv = ramp < 2.8 ? 0.55 : 0;
    } else {
      stepH = 0.7 + ramp * 0.65;
      crv = ramp < 0.8 ? 0.40 : 0;
    }
    const fac = (hash(Math.round(u * 6) + 101, Math.round(v * 6) + 29) - 0.5) * 0.38;
    return { h: Math.max(0.2, stepH + fac), crv };
  };
  if (far) {
    B.addOutcropGrid(4, 3, 6.0, 4.9, DIP, 101, fn); // 24 tris
    return;
  }
  B.addOutcropGrid(9, 8, 6.0, 4.9, DIP, 101, fn); // 144 tris
  B.addStone(3.4, 0, 3.1, 0.95, 0.68, 0.75, 0.6, 121, -1.6);
  B.addStone(0.6, 0, 3.7, 0.85, 0.58, 0.70, 1.8, 122, -1.6);
  B.addStone(-2.5, 0, 3.4, 0.95, 0.65, 0.75, 2.5, 123, -1.6);
  B.addStone(-4.4, 0, 1.6, 0.80, 0.55, 0.65, 0.3, 124, -1.6);
}

// ============================================================================
// LEDGES (44 m along x, up to 6 m high, steeper on +z, ends run out into ground,
// foot 10 m below y = 0; max 250 tris; _far <= 30 tris)
// ============================================================================
function buildLedge(B, variant, far) {
  const seed = 200 + variant * 53;
  const L = 44;
  // Cross-section ribs along X: near has 14 segments x 6 profile strips (~168 tris) + rubble/cracks, far has 4 segments x 3 strips (24 tris!)
  const nSeg = far ? 4 : 15;
  const verts = [];
  const tris = [];
  const crevices = [];

  // Profile curves across Z from front foot (+z, steep scarp) over sharp crest to back slope (-z, gentler dip slope)
  const kCount = far ? 4 : 7;

  for (let i = 0; i <= nSeg; i++) {
    const u = i / nSeg;
    const endTaper = Math.sin(Math.PI * u);
    // Ends run smoothly out into the ground (height -> -0.3 at u=0 and u=1)
    const env = Math.pow(endTaper, 0.68);
    // Variant-specific silhouette (1: broad central spine, 2: twin-peaked with saddle, 3: asymmetric high-right ramp)
    let shape = 1.0;
    if (variant === 2) shape = 0.72 + 0.38 * Math.abs(Math.sin(Math.PI * u * 2.15 + 0.2));
    else if (variant === 3) shape = 0.65 + 0.55 * smoothstep(0.15, 0.75, u);
    else shape = 0.85 + 0.22 * Math.sin(Math.PI * u * 3.0);

    const rndH = (hash(i * 13 + seed, 1) - 0.5) * 0.9;
    const H = env > 0.02 ? Math.max(0.1, (5.5 * env * shape + rndH * env)) : -0.35;
    const xBase = (u - 0.5) * L + (i > 0 && i < nSeg ? (hash(i * 17 + seed, 2) - 0.5) * 1.4 : 0);
    const zWave = Math.sin(u * Math.PI * 2 + variant * 1.7) * 2.2 * env + (hash(i * 19 + seed, 3) - 0.5) * 1.4 * env;
    const w = 0.32 + 0.68 * env;

    // Consistent strata lean along x as y changes
    const sk = (y) => xBase + y * DIP;

    if (far) {
      // 4 profile points -> 3 quads per segment -> 4 * 3 * 2 = 24 triangles total!
      verts.push(
        [sk(-10), -10,  7.5 * w + zWave],                    // 0: steep +z foot
        [sk(H),    H,   1.8 * w + zWave],                    // 1: sharp +z crest
        [sk(H * 0.72), H * 0.72, -3.2 * w + zWave],          // 2: dusty back shelf
        [sk(-10), -10, -10.5 * w + zWave],                   // 3: -z back foot
      );
    } else {
      // 7 profile points -> 6 quads per segment -> 15 * 6 * 2 = 180 triangles!
      // Steeper broken cliff on +z (with a narrow mid-cliff ledge & crack), sharp crest, dusty back bench
      const hMid = H * (0.48 + (hash(i * 23 + seed, 4) - 0.5) * 0.14);
      const hShelf = hMid + Math.max(0.05, H * 0.07);
      const hBack = H * (0.76 + (hash(i * 29 + seed, 5) - 0.5) * 0.12);
      const hTail = H * (0.35 + (hash(i * 31 + seed, 6) - 0.5) * 0.10);
      const zCr = (hash(i * 37 + seed, 7) - 0.5) * 0.9 * env;
      verts.push(
        [sk(-10),   -10,    7.8 * w + zWave],                         // 0: deep +z foot (-10 m)
        [sk(hMid),   hMid,  4.4 * w + zWave + zCr * 0.5],             // 1: lower steep scarp top
        [sk(hShelf), hShelf, 3.0 * w + zWave + zCr * 0.4],            // 2: narrow mid-cliff dusty bench
        [sk(H),      H,     1.6 * w + zWave + zCr],                   // 3: sharp upper crest (+z edge)
        [sk(hBack),  hBack, -2.2 * w + zWave - zCr * 0.5],            // 4: upper back-slope shelf
        [sk(hTail),  hTail, -5.8 * w + zWave],                        // 5: lower back-slope shoulder
        [sk(-10),   -10,   -10.8 * w + zWave],                        // 6: deep -z foot (-10 m)
      );
    }
  }

  // Wind quads outward: as i increases (+x) and k increases (-z), (i+1, k) - (i, k) is +x, (i, k+1) - (i, k) is -z -> cross = +y (outward!)
  for (let i = 0; i < nSeg; i++) {
    for (let k = 0; k < kCount - 1; k++) {
      const a = i * kCount + k;
      const b = (i + 1) * kCount + k;
      const c = (i + 1) * kCount + k + 1;
      const d = i * kCount + k + 1;
      // Crevice darkening along the mid-cliff step / crack
      const crv = (!far && k === 2) ? 0.45 : (k === 0 ? 0.25 : 0);
      if (hash(i * 11 + k * 7, seed + 99) < 0.5) {
        tris.push([a, b, c], [a, c, d]);
      } else {
        tris.push([a, b, d], [b, c, d]);
      }
      crevices.push(crv, crv);
    }
  }

  // Close the two X-ends cleanly at the ground if needed (actually endpoints taper below y=0 and meet the ground, so no open gap above ground!)
  B.addMesh(verts, tris, seed, crevices, 0.86);

  // Add 4 angular rubble blocks at the steep +z foot of the near ledge (4 * 13 = 52 tris -> total 232 <= 250)
  if (!far) {
    const spots = [-12.5, -4.2, 4.8, 13.0];
    spots.forEach((sx, idx) => {
      const u = sx / L + 0.5;
      const env = Math.pow(Math.sin(Math.PI * u), 0.68);
      const zWave = Math.sin(u * Math.PI * 2 + variant * 1.7) * 2.2 * env;
      const rz = 4.9 * (0.32 + 0.68 * env) + zWave + (hash(idx, seed + 5) - 0.5) * 1.2;
      B.addStone(sx, 0, rz, 1.1 + hash(idx, seed + 8) * 0.6, 0.65 + hash(idx, seed + 9) * 0.45, 0.85, idx * 1.3, seed + 40 + idx, -2.5);
    });
  }
}

// ============================================================================
// BOULDERS (single angular blocks 1.5..3.5 m, foot to y = -3 m; max 90, _far <= 30)
// ============================================================================
function buildBoulder(B, variant, far) {
  const specs = [
    // boulder_1: broad slabby 2.6 x 2.1 m, 1.7 m high
    { rx: 1.35, rz: 1.05, h: 1.7, sides: 6, seed: 301, tiltX: -0.22, tiltZ: -0.10, crest: 0.25 },
    // boulder_2: tall angular 2.2 x 2.0 m, 2.9 m high
    { rx: 1.15, rz: 1.00, h: 2.9, sides: 6, seed: 317, tiltX: -0.30, tiltZ: -0.14, crest: 0.40 },
    // boulder_3: heavy fractured block 3.4 x 2.8 m, 2.4 m high
    { rx: 1.70, rz: 1.40, h: 2.4, sides: 7, seed: 337, tiltX: -0.20, tiltZ: -0.12, crest: 0.30 },
    // boulder_4: compact sharp 1.6 x 1.5 m, 1.5 m high
    { rx: 0.85, rz: 0.78, h: 1.5, sides: 5, seed: 359, tiltX: -0.26, tiltZ: -0.08, crest: 0.22 },
  ];
  const s = specs[variant - 1];

  if (far) {
    // 5-sided single frustum + cap = 10 + 3 = 13..15 tris (<= 30)
    B.addStrataPrism({
      sides: 5, seed: s.seed, dipX: DIP,
      rings: [
        { y: -3.0, rx: s.rx * 1.05, rz: s.rz * 1.05, yJitter: 0.04 },
        { y: s.h * 0.85, rx: s.rx * 0.78, rz: s.rz * 0.76, tiltX: s.tiltX, tiltZ: s.tiltZ, crest: s.crest, yJitter: 0.08 },
      ],
    });
    return;
  }

  // Near: 4 rings + sharp crest = ~50..65 tris (<= 90)
  B.addStrataPrism({
    sides: s.sides, seed: s.seed, dipX: DIP,
    rings: [
      { y: -3.0, rx: s.rx * 1.06, rz: s.rz * 1.06, yJitter: 0.04 },
      { y: 0.15, rx: s.rx * 1.02, rz: s.rz * 1.00, tiltX: s.tiltX * 0.6, yJitter: 0.08 },
      { y: s.h * 0.52, rx: s.rx * 0.92, rz: s.rz * 0.88, tiltX: s.tiltX, tiltZ: s.tiltZ, crv: 0.25, yJitter: 0.10 },
      { y: s.h * 0.88, rx: s.rx * 0.68, rz: s.rz * 0.65, tiltX: s.tiltX * 1.1, tiltZ: s.tiltZ, crest: s.crest, yJitter: 0.08 },
    ],
  });
}

// ============================================================================
// RUBBLE (spread of angular stones 6 m across, max 80 tris)
// ============================================================================
function buildRubble(B, variant) {
  const seed = 400 + variant * 61;
  // 6 angular stones x 13 tris = 78 tris (strictly <= 80!)
  const layouts = [
    [
      [-2.2, -1.1, 0.82, 0.52, 0.62, 0.3],
      [-0.6,  0.4, 1.05, 0.68, 0.78, 1.1],
      [ 1.3, -0.8, 0.90, 0.58, 0.68, 2.0],
      [ 2.4,  0.9, 0.76, 0.46, 0.58, 0.7],
      [-1.5,  1.9, 0.68, 0.42, 0.55, 2.6],
      [ 0.5,  2.2, 0.72, 0.44, 0.52, 1.6],
    ],
    [
      [-2.5,  0.6, 0.95, 0.62, 0.72, 0.9],
      [-0.9, -1.7, 0.80, 0.50, 0.62, 2.2],
      [ 0.3,  0.2, 1.10, 0.74, 0.84, 0.4],
      [ 1.9,  1.6, 0.78, 0.48, 0.60, 1.7],
      [ 2.5, -1.3, 0.74, 0.46, 0.58, 2.8],
      [-0.7,  2.1, 0.65, 0.38, 0.50, 1.2],
    ],
  ];
  const stones = layouts[variant - 1];
  stones.forEach(([x, z, rx, ry, rz, yaw], idx) => {
    B.addStone(x, 0, z, rx, ry, rz, yaw, seed + idx * 7);
  });
}

export function buildRockGeo(THREE, name) {
  const B = makeRockBuilder(THREE);
  const far = /_far$/.test(name);
  const base = name.replace(/_far$/, '');

  if (base === 'crag_1') buildCrag1(B, far);
  else if (base === 'crag_2') buildCrag2(B, far);
  else if (base === 'crag_3') buildCrag3(B, far);
  else if (base === 'crag_4') buildCrag4(B, far);
  else if (base === 'ledge_1') buildLedge(B, 1, far);
  else if (base === 'ledge_2') buildLedge(B, 2, far);
  else if (base === 'ledge_3') buildLedge(B, 3, far);
  else if (base === 'boulder_1') buildBoulder(B, 1, far);
  else if (base === 'boulder_2') buildBoulder(B, 2, far);
  else if (base === 'boulder_3') buildBoulder(B, 3, far);
  else if (base === 'boulder_4') buildBoulder(B, 4, far);
  else if (base === 'rubble_1') buildRubble(B, 1);
  else if (base === 'rubble_2') buildRubble(B, 2);
  else throw new Error('Unknown rock piece: ' + name);

  return B.finish();
}
