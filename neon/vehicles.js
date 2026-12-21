/* ============================================================
   Neon Job 1: All 15 vehicle models for Autumn Forge (Hof Gap 1985)
   Drop-in replacement for buildModelGeo in tools/build_bridge_page_units.js.

   Contract:
     export function buildModelGeo(THREE, Kit, type, side, PAL)
       -> { hull: BufferGeometry, turret: BufferGeometry|null, tX: number, tY: number }

   Coordinate system:
     +x = forward, +y = up, +z = right, -z = left, ground = y = 0.
     Scale: M1 Abrams ~3.2 long x 1.6 wide; all other vehicles in true proportion.
     Budget: <= 1,500 triangles per vehicle (hull + turret combined).

   Extra optional PAL[side] keys (safe defaults applied if omitted):
     - canvas : truck canopies, tent bundles, mantlet covers
     - rubber : rubber side skirts, tires, mudguards
     - glass  : cab windshields and optics
     - wood   : Soviet unditching log
   ============================================================ */

const EXTRA_PAL = {
  US: { canvas: 0x6f6c4f, rubber: 0x1e201b, glass: 0x4b636e, wood: 0x6b4f32 },
  SU: { canvas: 0x656c47, rubber: 0x1c1e19, glass: 0x455c66, wood: 0x735334 },
};

function makeWedge(THREE, l, h, w, topLen, topShiftX = 0) {
  // Trapezoidal prism centered at origin (x: [-l/2, l/2], y: [-h/2, h/2], z: [-w/2, w/2])
  // Top face spans [topShiftX - topLen/2, topShiftX + topLen/2]
  const hl = l / 2, hh = h / 2, hw = w / 2;
  const x0b = -hl, x1b = hl;
  const x0t = topShiftX - topLen / 2, x1t = topShiftX + topLen / 2;
  const v = [
    [x0b, -hh, -hw], [x1b, -hh, -hw], [x1b, -hh, hw], [x0b, -hh, hw], // 0..3 bottom
    [x0t,  hh, -hw], [x1t,  hh, -hw], [x1t,  hh, hw], [x0t,  hh, hw], // 4..7 top
  ];
  const quads = [
    [0, 1, 2, 3], // bottom
    [7, 6, 5, 4], // top
    [1, 5, 6, 2], // front (+x)
    [0, 3, 7, 4], // back (-x)
    [3, 2, 6, 7], // right (+z)
    [0, 4, 5, 1], // left (-z)
  ];
  const pos = [];
  for (const [a, b, c, d] of quads) {
    pos.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildModelGeo(THREE, Kit, type, side, PAL) {
  const base = PAL[side] || PAL.US;
  const ext = EXTRA_PAL[side] || EXTRA_PAL.US;
  const p = {
    hull: base.hull,
    dark: base.dark,
    track: base.track,
    steel: base.steel,
    light: base.light,
    wheel: base.wheel,
    canvas: base.canvas ?? ext.canvas,
    rubber: base.rubber ?? ext.rubber,
    glass: base.glass ?? ext.glass,
    wood: base.wood ?? ext.wood,
  };

  const H = new Kit();
  const Tt = new Kit();
  let tX = 0, tY = 1;

  // Helpers (8-segment wheels/cylinders keep every model well under the 1,500-tri cap)
  const addWedge = (K, l, h, w, topLen, topShift, col, x, y, z, rx = 0, ry = 0, rz = 0) =>
    K.add(makeWedge(THREE, l, h, w, topLen, topShift), col, x, y, z, rx, ry, rz);

  const roadWheels = (n, r, x0, x1, y, z, w = 0.16, col = p.wheel) => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
      H.cyl(r, r, w, col, x, y, z, Math.PI / 2, 0, 0, 8);
      H.cyl(r, r, w, col, x, y, -z, Math.PI / 2, 0, 0, 8);
    }
  };

  const returnRollers = (n, r, x0, x1, y, z, w = 0.12) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / (n - 1);
      H.cyl(r, r, w, p.wheel, x, y, z, Math.PI / 2, 0, 0, 6);
      H.cyl(r, r, w, p.wheel, x, y, -z, Math.PI / 2, 0, 0, 6);
    }
  };

  const tracks = (len, y, z, h = 0.28, w = 0.36) => {
    H.box(len, h, w, p.track, 0, y, z);
    H.box(len, h, w, p.track, 0, y, -z);
    // Drive sprocket & idler ends
    H.cyl(h * 0.56, h * 0.56, w * 0.94, p.track, len / 2 - 0.04, y + 0.04, z, Math.PI / 2, 0, 0, 8);
    H.cyl(h * 0.56, h * 0.56, w * 0.94, p.track, len / 2 - 0.04, y + 0.04, -z, Math.PI / 2, 0, 0, 8);
    H.cyl(h * 0.56, h * 0.56, w * 0.94, p.track, -len / 2 + 0.04, y + 0.04, z, Math.PI / 2, 0, 0, 8);
    H.cyl(h * 0.56, h * 0.56, w * 0.94, p.track, -len / 2 + 0.04, y + 0.04, -z, Math.PI / 2, 0, 0, 8);
  };

  const gunTube = (r, len, col, x, y, z) =>
    Tt.cyl(r, r, len, col, x + len / 2, y, z, 0, 0, Math.PI / 2, 8);

  const m113Hull = () => {
    // Shared M113A2 chassis: ~2.65 long x 1.38 wide, 5 road wheels, sloped glacis, rear ramp
    tracks(2.55, 0.25, 0.54, 0.24, 0.30);
    roadWheels(5, 0.16, -0.95, 0.95, 0.20, 0.62, 0.14);
    H.box(2.15, 0.66, 1.18, p.hull, -0.18, 0.68, 0);
    // Sloped front glacis
    addWedge(H, 0.72, 0.64, 1.18, 0.12, -0.30, p.hull, 1.24, 0.67, 0);
    // Trim vane + headlights
    H.box(0.06, 0.18, 1.12, p.dark, 1.54, 0.62, 0, 0, 0, -0.55);
    H.box(0.10, 0.08, 0.12, p.light, 1.34, 0.88, 0.44);
    H.box(0.10, 0.08, 0.12, p.light, 1.34, 0.88, -0.44);
    // Rear ramp + engine grille
    H.box(0.06, 0.54, 0.82, p.dark, -1.27, 0.66, 0);
    H.box(0.55, 0.04, 0.42, p.dark, 0.52, 1.02, 0.30);
    // Exhaust pipe
    H.cyl(0.04, 0.04, 0.65, p.steel, 0.25, 1.04, 0.54, 0, 0, Math.PI / 2, 6);
  };

  const brdmHull = () => {
    // Shared BRDM-2 4x4 amphibious boat hull (~2.5 long x 1.22 wide)
    addWedge(H, 2.35, 0.44, 1.12, 1.95, -0.12, p.hull, -0.05, 0.62, 0);
    // Lower boat belly
    addWedge(H, 1.85, 0.20, 1.02, 2.20, 0.05, p.dark, -0.02, 0.32, 0);
    // Sloped prow & armored cab shutters
    H.box(0.50, 0.24, 1.08, p.hull, 1.12, 0.56, 0, 0, 0, -0.52);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, 0.26, 0, 0, -0.45);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, -0.26, 0, 0, -0.45);
    // Rear engine louvres & water-jet cover
    H.box(0.55, 0.05, 0.82, p.dark, -0.78, 0.86, 0);
    H.box(0.18, 0.22, 0.34, p.dark, -1.24, 0.60, 0);
    // 4 large off-road tires
    for (const x of [0.76, -0.76]) {
      H.cyl(0.30, 0.30, 0.22, p.rubber, x, 0.30, 0.58, Math.PI / 2, 0, 0, 10);
      H.cyl(0.30, 0.30, 0.22, p.rubber, x, 0.30, -0.58, Math.PI / 2, 0, 0, 10);
      H.cyl(0.14, 0.14, 0.24, p.hull, x, 0.30, 0.58, Math.PI / 2, 0, 0, 6);
      H.cyl(0.14, 0.14, 0.24, p.hull, x, 0.30, -0.58, Math.PI / 2, 0, 0, 6);
    }
  };

  /* ==================== US VEHICLES ==================== */
  if (type === 'm1') {
    // M1 Abrams (1985): 3.22 long x 1.62 wide, 7 road wheels, side skirts, angular turret, 105mm M68A1, bustle rack
    tracks(3.15, 0.26, 0.62, 0.26, 0.36);
    roadWheels(7, 0.16, -1.26, 1.26, 0.21, 0.70, 0.15);
    H.box(2.85, 0.34, 1.20, p.hull, -0.08, 0.52, 0);
    addWedge(H, 0.90, 0.30, 1.20, 0.22, -0.34, p.hull, 1.48, 0.50, 0); // sharp sloped glacis
    // Heavy ballistic side skirts
    H.box(3.08, 0.32, 0.08, p.hull, 0.02, 0.44, 0.80);
    H.box(3.08, 0.32, 0.08, p.hull, 0.02, 0.44, -0.80);
    H.box(0.55, 0.34, 0.09, p.light, 1.28, 0.46, 0.80);
    H.box(0.55, 0.34, 0.09, p.light, 1.28, 0.46, -0.80);
    // Rear engine deck & exhaust grilles
    H.box(0.82, 0.07, 1.06, p.dark, -1.08, 0.72, 0);
    H.box(0.08, 0.22, 0.95, p.dark, -1.52, 0.52, 0);

    tX = 0.06; tY = 0.86;
    // Flat angular wedge turret
    Tt.box(1.56, 0.34, 1.22, p.hull, -0.08, 0, 0);
    addWedge(Tt, 0.78, 0.34, 1.22, 0.34, -0.22, p.hull, 0.94, 0, 0); // sloped front cheeks
    Tt.box(0.32, 0.26, 0.36, p.dark, 1.12, -0.02, 0); // gun mantlet
    // Bustle rack (open frame silhouette)
    Tt.box(0.56, 0.20, 1.14, p.dark, -1.12, 0.02, 0);
    Tt.box(0.48, 0.06, 1.04, p.light, -1.12, 0.14, 0);
    // 105mm M68A1 gun + bore evacuator
    gunTube(0.068, 2.15, p.steel, 1.15, 0.0, 0);
    Tt.cyl(0.098, 0.098, 0.42, p.steel, 1.82, 0.0, 0, 0, 0, Math.PI / 2, 8);
    // Commander's cupola + M2 .50 cal (right) & gunner's primary sight (right front) & loader's hatch (left)
    Tt.cyl(0.16, 0.18, 0.15, p.dark, -0.18, 0.23, 0.34, 0, 0, 0, 8);
    gunTube(0.024, 0.44, p.steel, -0.12, 0.34, 0.34);
    Tt.box(0.24, 0.14, 0.22, p.dark, 0.38, 0.23, 0.34);
    Tt.cyl(0.15, 0.15, 0.08, p.dark, -0.15, 0.20, -0.34, 0, 0, 0, 8);
    // Smoke dischargers
    Tt.box(0.16, 0.12, 0.10, p.steel, 0.65, 0.12, 0.64, 0, 0.25, 0);
    Tt.box(0.16, 0.12, 0.10, p.steel, 0.65, 0.12, -0.64, 0, -0.25, 0);

  } else if (type === 'm60') {
    // M60A3: 3.05 long x 1.56 wide, 6 road wheels + 3 return rollers, cast rounded hull & tall turret, big cupola, searchlight
    tracks(3.00, 0.28, 0.60, 0.26, 0.34);
    roadWheels(6, 0.19, -1.18, 1.18, 0.24, 0.68, 0.15);
    returnRollers(3, 0.07, -0.85, 0.85, 0.48, 0.68);
    H.box(2.55, 0.40, 1.12, p.hull, -0.12, 0.56, 0);
    H.cyl(0.56, 0.56, 0.40, p.hull, 1.15, 0.56, 0, 0, 0, 0, 10); // cast rounded nose
    H.box(2.92, 0.06, 1.50, p.light, 0, 0.64, 0); // full fenders
    H.box(0.95, 0.16, 0.22, p.dark, -0.35, 0.74, 0.64); // fender stowage boxes
    H.box(0.95, 0.16, 0.22, p.dark, -0.35, 0.74, -0.64);
    H.box(0.70, 0.09, 0.96, p.dark, -1.02, 0.78, 0); // raised engine deck

    tX = 0.08; tY = 0.96;
    // Tall rounded cast turret with narrow needle-nose front
    Tt.cyl(0.60, 0.68, 0.44, p.hull, -0.05, 0, 0, 0, 0, 0, 10);
    addWedge(Tt, 0.82, 0.36, 0.82, 0.44, -0.16, p.hull, 0.48, -0.02, 0);
    // 105mm M68 gun + thermal shroud + bore evacuator
    gunTube(0.070, 2.02, p.steel, 0.86, 0.02, 0);
    Tt.cyl(0.098, 0.098, 0.38, p.steel, 1.58, 0.02, 0, 0, 0, Math.PI / 2, 8);
    // Prominent AN/VSS-1 xenon searchlight above mantlet
    Tt.box(0.28, 0.26, 0.32, p.dark, 0.72, 0.31, 0);
    Tt.box(0.04, 0.20, 0.24, p.glass, 0.87, 0.31, 0);
    // Iconic big M19 commander's cupola
    Tt.cyl(0.25, 0.28, 0.26, p.hull, -0.14, 0.34, 0.20, 0, 0, 0, 10);
    gunTube(0.026, 0.42, p.steel, 0.06, 0.38, 0.20);
    // Rangefinder blisters + rear bustle rack
    Tt.cyl(0.08, 0.08, 1.32, p.dark, 0.10, 0.08, 0, Math.PI / 2, 0, 0, 6);
    Tt.box(0.42, 0.18, 0.88, p.dark, -0.78, 0.02, 0);

  } else if (type === 'bradley') {
    // M3 Bradley CFV: 2.85 long x 1.48 wide, tall boxy hull, 6 road wheels, 25mm Bushmaster, TOW box on turret's LEFT (-z)
    tracks(2.80, 0.28, 0.56, 0.26, 0.32);
    roadWheels(6, 0.17, -1.08, 1.08, 0.22, 0.65, 0.14);
    H.box(2.42, 0.62, 1.18, p.hull, -0.18, 0.70, 0);
    addWedge(H, 0.76, 0.56, 1.18, 0.16, -0.30, p.hull, 1.24, 0.66, 0); // steep glacis
    H.box(2.74, 0.28, 0.07, p.light, 0, 0.48, 0.76);
    H.box(2.74, 0.28, 0.07, p.light, 0, 0.48, -0.76);
    H.box(0.08, 0.52, 0.92, p.dark, -1.41, 0.68, 0); // rear ramp
    H.box(0.55, 0.05, 0.48, p.dark, 0.78, 1.02, 0.30); // engine grille

    tX = 0.08; tY = 1.15;
    // Boxy offset turret
    Tt.box(0.96, 0.34, 0.86, p.hull, -0.02, 0, 0.06);
    addWedge(Tt, 0.36, 0.30, 0.84, 0.14, -0.10, p.hull, 0.58, -0.02, 0.06);
    // 25mm M242 Bushmaster chain gun
    gunTube(0.044, 1.32, p.steel, 0.66, 0.02, 0.06);
    // Prominent 2-tube TOW launcher box on turret's LEFT (-z)
    Tt.box(0.68, 0.28, 0.30, p.dark, -0.02, 0.08, -0.56);
    Tt.cyl(0.06, 0.06, 0.72, p.steel, 0.02, 0.14, -0.56, 0, 0, Math.PI / 2, 6);
    // Sight housing & cupola
    Tt.box(0.22, 0.16, 0.20, p.dark, 0.20, 0.24, 0.32);
    Tt.cyl(0.14, 0.15, 0.10, p.dark, -0.20, 0.22, 0.26, 0, 0, 0, 8);

  } else if (type === 'itv') {
    // M901 ITV: M113 hull + tall folding "hammerhead" twin TOW launcher
    m113Hull();
    tX = 0.10; tY = 1.06;
    Tt.cyl(0.32, 0.35, 0.16, p.dark, 0, 0.04, 0, 0, 0, 0, 10); // base cupola
    Tt.box(0.18, 0.54, 0.20, p.dark, -0.04, 0.36, 0, 0, 0, 0.18); // elevating mast arm
    // Iconic wide hammerhead pod
    Tt.box(0.68, 0.30, 0.94, p.hull, 0.08, 0.70, 0);
    Tt.cyl(0.095, 0.095, 0.96, p.steel, 0.18, 0.74, 0.34, 0, 0, Math.PI / 2, 8);
    Tt.cyl(0.095, 0.095, 0.96, p.steel, 0.18, 0.74, -0.34, 0, 0, Math.PI / 2, 8);
    Tt.box(0.34, 0.18, 0.22, p.dark, 0.26, 0.72, 0); // central day/night sight head

  } else if (type === 'm113') {
    // Plain M113A2 APC with .50 cal cupola
    m113Hull();
    H.box(0.68, 0.06, 0.78, p.light, -0.58, 1.04, 0); // closed rear troop hatch
    tX = 0.18; tY = 1.06;
    Tt.cyl(0.22, 0.24, 0.14, p.dark, 0, 0.04, 0, 0, 0, 0, 8);
    Tt.box(0.06, 0.24, 0.34, p.hull, 0.18, 0.18, 0); // ACAV-style gun shield
    gunTube(0.032, 0.68, p.steel, 0.16, 0.22, 0); // .50 cal M2HB

  } else if (type === 'm106') {
    // M106A2: M113 hull + big open rear roof hatch + 4.2-inch (107mm) M30 mortar
    m113Hull();
    // Open mortar pit + folded-back hatch doors
    H.box(0.92, 0.06, 0.92, p.track, -0.52, 1.02, 0);
    H.box(0.92, 0.26, 0.06, p.light, -0.52, 1.14, 0.50, 0.25, 0, 0);
    H.box(0.92, 0.26, 0.06, p.light, -0.52, 1.14, -0.50, -0.25, 0, 0);
    // Stowed baseplate on left rear side
    H.cyl(0.22, 0.22, 0.06, p.steel, -0.82, 0.72, -0.62, Math.PI / 2, 0, 0, 8);
    tX = -0.52; tY = 1.00;
    Tt.cyl(0.14, 0.16, 0.12, p.dark, 0, 0.06, 0, 0, 0, 0, 8); // turntable
    Tt.cyl(0.085, 0.095, 1.12, p.steel, 0.22, 0.48, 0, 0, 0, -0.52, 8); // 4.2" mortar barrel tilted up
    Tt.box(0.06, 0.42, 0.28, p.dark, 0.26, 0.24, 0, 0, 0, 0.28); // bipod legs

  } else if (type === 'm577') {
    // M577A2 Command Post: M113 hull + tall raised rear box + front APU + folded tent + antennas (no turret)
    m113Hull();
    H.box(1.56, 0.56, 1.18, p.hull, -0.48, 1.28, 0); // tall raised command superstructure
    H.box(0.36, 0.30, 0.46, p.dark, 1.06, 0.92, 0.26); // front glacis APU generator
    H.box(0.36, 0.42, 1.02, p.canvas, -1.38, 1.18, 0); // folded rear tent extension bundle
    // Twin tall radio whip antennas + mast bases
    H.cyl(0.04, 0.05, 0.16, p.dark, -1.06, 1.62, 0.44, 0, 0, 0, 6);
    H.cyl(0.018, 0.012, 1.15, p.steel, -1.06, 2.22, 0.44, 0, 0, 0, 6);
    H.cyl(0.04, 0.05, 0.16, p.dark, -1.06, 1.62, -0.44, 0, 0, 0, 6);
    H.cyl(0.018, 0.012, 1.05, p.steel, -1.06, 2.16, -0.44, 0, 0, 0, 6);

  } else if (type === 'm35') {
    // NEW: M35A2 2.5-ton 6x6 cargo truck with canvas top (no turret)
    // Scale: ~2.85 long x 1.18 wide
    // Chassis frame rails
    H.box(2.68, 0.16, 0.52, p.dark, -0.02, 0.40, 0);
    H.box(0.14, 0.16, 1.14, p.steel, 1.36, 0.42, 0); // heavy front bumper
    // 6x6 tires: 1 front axle, 2 rear tandem axles
    for (const x of [0.96, -0.58, -1.16]) {
      H.cyl(0.28, 0.28, 0.22, p.rubber, x, 0.28, 0.52, Math.PI / 2, 0, 0, 10);
      H.cyl(0.28, 0.28, 0.22, p.rubber, x, 0.28, -0.52, Math.PI / 2, 0, 0, 10);
      H.cyl(0.12, 0.12, 0.24, p.hull, x, 0.28, 0.52, Math.PI / 2, 0, 0, 6);
      H.cyl(0.12, 0.12, 0.24, p.hull, x, 0.28, -0.52, Math.PI / 2, 0, 0, 6);
    }
    // Long rectangular hood + radiator grille + fenders
    H.box(0.82, 0.42, 0.68, p.hull, 0.90, 0.72, 0);
    H.box(0.06, 0.34, 0.58, p.dark, 1.32, 0.72, 0);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, 0.46);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, -0.46);
    // Cab + windshield
    H.box(0.60, 0.40, 1.06, p.hull, 0.24, 0.72, 0);
    H.box(0.56, 0.36, 1.04, p.hull, 0.22, 1.10, 0);
    H.box(0.05, 0.24, 0.92, p.glass, 0.51, 1.08, 0, 0, 0, -0.10);
    // Vertical exhaust stack behind cab
    H.cyl(0.032, 0.032, 0.85, p.steel, -0.06, 1.08, 0.56, 0, 0, 0, 6);
    // Cargo bed + arched canvas top
    H.box(1.56, 0.34, 1.16, p.hull, -0.88, 0.72, 0);
    H.box(1.52, 0.58, 1.12, p.canvas, -0.88, 1.18, 0);
    H.cyl(0.56, 0.56, 1.52, p.canvas, -0.88, 1.46, 0, 0, 0, Math.PI / 2, 8);
    // Dark canvas opening at rear
    H.box(0.06, 0.52, 0.86, p.dark, -1.65, 1.18, 0);

  /* ==================== SOVIET VEHICLES ==================== */
  } else if (type === 't72' || type === 't64') {
    // T-72A / T-64B: low compact hull (~2.95 long x 1.54 wide), low dome turret, 125mm gun
    tracks(2.96, 0.25, 0.58, 0.24, 0.34);
    if (type === 't72') {
      roadWheels(6, 0.22, -1.14, 1.14, 0.26, 0.67, 0.15);
      // Full-length rubber side skirts
      H.box(2.58, 0.24, 0.06, p.rubber, 0.06, 0.42, 0.78);
      H.box(2.58, 0.24, 0.06, p.rubber, 0.06, 0.42, -0.78);
    } else {
      // T-64B: 6 small stamped road wheels + 4 return rollers + 4 angled gill armor plates per side
      roadWheels(6, 0.145, -1.14, 1.14, 0.20, 0.67, 0.14);
      returnRollers(4, 0.06, -0.96, 0.96, 0.44, 0.68);
      for (let i = 0; i < 4; i++) {
        H.box(0.46, 0.24, 0.05, p.dark, 0.86 - i * 0.54, 0.45, 0.82, 0.34, 0, 0);
        H.box(0.46, 0.24, 0.05, p.dark, 0.86 - i * 0.54, 0.45, -0.82, -0.34, 0, 0);
      }
    }
    H.box(2.58, 0.30, 1.12, p.hull, -0.08, 0.48, 0);
    addWedge(H, 0.82, 0.28, 1.12, 0.16, -0.33, p.hull, 1.38, 0.47, 0); // low sloped glacis
    H.box(0.08, 0.10, 1.02, p.dark, 1.56, 0.62, 0, 0, 0, -0.58); // glacis splash guard
    H.box(0.76, 0.06, 0.96, p.dark, -0.96, 0.65, 0); // engine deck
    // Rear external fuel drums + unditching log
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, 0.32, Math.PI / 2, 0, 0, 8);
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, -0.32, Math.PI / 2, 0, 0, 8);
    H.cyl(0.10, 0.10, 1.36, p.wood, -1.56, 0.42, 0, Math.PI / 2, 0, 0, 8);

    tX = 0.08; tY = 0.63;
    // Low cast dome turret (scaled hemisphere)
    const domeGeo = new THREE.SphereGeometry(0.68, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    domeGeo.scale(1.06, 0.54, 0.96);
    Tt.add(domeGeo, p.hull, 0, 0, 0);
    // Long 125mm 2A46 smoothbore gun + mid-barrel fume extractor
    gunTube(0.068, 2.38, p.steel, 0.54, 0.12, 0);
    Tt.cyl(0.098, 0.098, 0.34, p.steel, 1.62, 0.12, 0, 0, 0, Math.PI / 2, 8);
    // Luna IR searchlight: right (+z) on T-72A, left (-z) on T-64B
    Tt.box(0.22, 0.19, 0.18, p.dark, 0.50, 0.28, type === 't72' ? 0.32 : -0.32);
    // Commander cupola + 12.7mm NSVT AA MG
    Tt.cyl(0.14, 0.16, 0.12, p.dark, -0.04, 0.36, 0.22, 0, 0, 0, 8);
    gunTube(0.026, 0.46, p.steel, 0.02, 0.45, 0.22);
    // Rear snorkel tube + side stowage box
    Tt.cyl(0.05, 0.05, 0.92, p.dark, -0.58, 0.22, 0, Math.PI / 2, 0, 0, 6);
    Tt.box(0.36, 0.16, 0.18, p.dark, -0.26, 0.16, -0.60);

  } else if (type === 'brdm') {
    // BRDM-2: 4x4 boat hull + small conical BPU-1 turret with 14.5mm KPVT
    brdmHull();
    tX = 0.08; tY = 0.84;
    Tt.cyl(0.20, 0.32, 0.32, p.hull, 0, 0.16, 0, 0, 0, 0, 10);
    gunTube(0.036, 0.82, p.steel, 0.22, 0.20, 0);
    Tt.box(0.14, 0.10, 0.14, p.dark, 0.06, 0.34, 0); // sight hood

  } else if (type === 'brdmat') {
    // 9P148 Konkurs: BRDM-2 boat hull + raised 5-tube AT-5 Konkurs launcher rack
    brdmHull();
    tX = -0.08; tY = 0.86;
    Tt.cyl(0.24, 0.28, 0.12, p.dark, 0, 0.06, 0, 0, 0, 0, 8); // roof hatch ring
    Tt.box(0.16, 0.36, 0.18, p.steel, 0, 0.24, 0); // elevating pedestal
    Tt.box(0.22, 0.08, 0.96, p.steel, 0.04, 0.42, 0); // crossbeam
    for (let k = -2; k <= 2; k++) {
      Tt.cyl(0.062, 0.062, 0.72, p.dark, 0.08, 0.50, k * 0.18, 0, 0, Math.PI / 2 - 0.12, 6);
    }

  } else if (type === 'bmp') {
    // BMP-1: low sleek amphibious wedge, 6 road wheels, ribbed nose, small 73mm turret + Malyutka rail
    tracks(2.78, 0.24, 0.56, 0.22, 0.30);
    roadWheels(6, 0.18, -1.08, 1.08, 0.21, 0.64, 0.14);
    H.box(2.12, 0.40, 1.14, p.hull, -0.34, 0.52, 0);
    // Long low wedge nose
    addWedge(H, 1.18, 0.36, 1.14, 0.14, -0.52, p.hull, 1.18, 0.48, 0);
    // Ribbed glacis armor bars
    for (let i = 0; i < 4; i++) {
      H.box(0.05, 0.03, 1.04, p.dark, 0.80 + i * 0.24, 0.62 - i * 0.075, 0, 0, 0, -0.32);
    }
    // 4 rear roof hatches + rear troop doors
    for (let i = 0; i < 2; i++) {
      H.box(0.32, 0.05, 0.36, p.dark, -0.62 - i * 0.44, 0.74, 0.26);
      H.box(0.32, 0.05, 0.36, p.dark, -0.62 - i * 0.44, 0.74, -0.26);
    }
    H.box(0.06, 0.34, 0.94, p.dark, -1.41, 0.52, 0);

    tX = 0.06; tY = 0.72;
    // Flat conical turret + 73mm 2A28 Grom gun
    Tt.cyl(0.28, 0.44, 0.24, p.hull, 0, 0.12, 0, 0, 0, 0, 10);
    gunTube(0.055, 1.12, p.steel, 0.32, 0.14, 0);
    // Malyutka (AT-3 Sagger) missile rail + warhead above gun
    Tt.box(0.46, 0.05, 0.06, p.steel, 0.50, 0.28, 0);
    Tt.cyl(0.048, 0.055, 0.38, p.dark, 0.58, 0.34, 0, 0, 0, Math.PI / 2, 6);

  } else if (type === 'gun') {
    // 2S1 Gvozdika: long amphibious hull (~3.05 long), 7 road wheels, big rear turret, 122mm howitzer + muzzle brake
    tracks(3.00, 0.24, 0.58, 0.22, 0.32);
    roadWheels(7, 0.15, -1.20, 1.20, 0.19, 0.66, 0.14);
    H.box(2.58, 0.42, 1.18, p.hull, -0.14, 0.52, 0);
    addWedge(H, 0.84, 0.38, 1.18, 0.16, -0.34, p.hull, 1.38, 0.49, 0); // long sloped prow
    H.box(0.68, 0.06, 0.92, p.dark, 0.68, 0.75, 0); // forward engine deck

    tX = -0.46; tY = 0.94;
    // Big faceted rear turret
    Tt.box(1.18, 0.44, 1.06, p.hull, -0.06, 0, 0);
    addWedge(Tt, 0.48, 0.42, 1.04, 0.18, -0.15, p.hull, 0.70, -0.01, 0);
    Tt.cyl(0.16, 0.18, 0.10, p.dark, -0.22, 0.26, -0.28, 0, 0, 0, 8); // commander cupola
    // Long 122mm 2A31 howitzer + fume extractor + big multi-baffle muzzle brake
    gunTube(0.075, 2.02, p.steel, 0.78, 0.02, 0);
    Tt.cyl(0.105, 0.105, 0.36, p.steel, 1.88, 0.02, 0, 0, 0, Math.PI / 2, 8);
    Tt.box(0.24, 0.16, 0.22, p.dark, 2.82, 0.02, 0);

  } else if (type === 'ural') {
    // NEW: Ural-375D 6x6 Soviet cargo truck with canvas top (no turret)
    // Scale: ~3.02 long x 1.22 wide (slightly longer & burlier than M35)
    H.box(2.86, 0.18, 0.54, p.dark, -0.02, 0.42, 0);
    H.box(0.14, 0.18, 1.18, p.steel, 1.46, 0.44, 0); // heavy front bumper
    // 6 large Russian off-road tires (1 front, 2 rear tandem)
    for (const x of [1.02, -0.62, -1.24]) {
      H.cyl(0.30, 0.30, 0.24, p.rubber, x, 0.30, 0.54, Math.PI / 2, 0, 0, 10);
      H.cyl(0.30, 0.30, 0.24, p.rubber, x, 0.30, -0.54, Math.PI / 2, 0, 0, 10);
      H.cyl(0.13, 0.13, 0.26, p.hull, x, 0.30, 0.54, Math.PI / 2, 0, 0, 6);
      H.cyl(0.13, 0.13, 0.26, p.hull, x, 0.30, -0.54, Math.PI / 2, 0, 0, 6);
    }
    // Classic Ural long sloped hood + vertical grille + high angled front fenders
    addWedge(H, 0.92, 0.44, 0.70, 0.80, -0.06, p.hull, 0.96, 0.76, 0);
    H.box(0.06, 0.36, 0.62, p.dark, 1.42, 0.74, 0);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, 0.48);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, -0.48);
    // Wide Ural cab + split windshield
    H.box(0.62, 0.42, 1.12, p.hull, 0.24, 0.76, 0);
    H.box(0.58, 0.38, 1.08, p.hull, 0.22, 1.14, 0);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, 0.25, 0, 0, -0.14);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, -0.25, 0, 0, -0.14);
    // Spare tire mounted vertically behind cab (Ural signature)
    H.cyl(0.27, 0.27, 0.18, p.rubber, -0.16, 0.82, 0.32, 0, 0, Math.PI / 2, 8);
    // High cargo bed + arched canvas top
    H.box(1.56, 0.36, 1.20, p.hull, -1.04, 0.76, 0);
    H.box(1.52, 0.62, 1.16, p.canvas, -1.04, 1.24, 0);
    H.cyl(0.58, 0.58, 1.52, p.canvas, -1.04, 1.54, 0, 0, 0, Math.PI / 2, 8);
    H.box(0.06, 0.54, 0.88, p.dark, -1.81, 1.24, 0);
  }

  const hull = H.mesh().geometry;
  const turret = Tt.geos.length ? Tt.mesh().geometry : null;
  return { hull, turret, tX, tY };
}
