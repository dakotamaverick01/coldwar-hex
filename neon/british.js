/* ============================================================
   BRITISH ARMY OF THE RHINE (BAOR), OCTOBER 1985
   Plain script for tools/vehicles/kit.js (no import/export).
   Metres, x forward, y up, z right, ground at y = 0.
   Turret T has its own zero point on the turret ring.
   ============================================================ */
Object.assign(VMAT, {
  uk_smock: [0x505a3c, 1],
  uk_web: [0x4c4d34, 0],
  uk_web2: [0x3e402b, 0],
  uk_helm: [0x3c442d, 0],
  uk_scrim: [0x565c38, 0],
  uk_wood: [0x5b3b22, 0],
  uk_boot: [0x1a1917, 0],
  uk_gun: [0x242624, 0],
  uk_msl: [0x4c5433, 0],
});

const VEH_UK = {
  /* Chieftain Mk 10 (pre-Stillbrew, Oct 1985): 7.50 m hull, 3.66 m wide over skirts, 2.90 m tall, 10.8 m gun forward.
     Mantletless pointed cast turret, large searchlight box on left side, L11A5 120 mm gun with thermal sleeve & fume extractor,
     6 Horstmann-paired road wheels behind flat side-skirt plates. */
  chieftain(H, T) {
    both((s) => {
      const z = s * 1.46;
      // 6 road wheels in 3 Horstmann bogie pairs, front idler, rear drive sprocket, 3 return rollers
      const wx = [2.26, 1.50, 0.42, -0.34, -1.42, -2.18];
      H.track(z, 0.61, [[3.04, 0.78, 0.28], [2.26, 0.37, 0.33], [-2.18, 0.37, 0.33], [-3.08, 0.79, 0.30]], [[1.45, 1.02, 0.08], [0.05, 1.02, 0.08], [-1.35, 1.02, 0.08]], { pads: true, hide: [-2.65, 2.65] });
      for (const x of wx) H.wheel(x, 0.37, z, 0.33, 0.54, { seg: 12 });
      H.drum(3.04, 0.78, z, 0.28, 0.50);
      H.drum(-3.08, 0.79, z, 0.30, 0.54, 11);
      // Flat Bazooka side-skirt plates (4 main hinged panels) covering upper suspension
      for (let i = 0; i < 4; i++) {
        const x0 = 3.16 - i * 1.58, x1 = x0 - 1.54;
        H.prism(i % 2 ? 'p2' : 'p', [[x0, 1.24], [x1, 1.24], [x1, 0.60], [x0, 0.60]], s * 1.78, s * 1.83, 0.014);
        H.fine(() => {
          H.box('pd', (x0 + x1) / 2, 1.18, s * 1.835, 0.14, 0.06, 0.03);
          H.box('pd', x1 + 0.03, 0.92, s * 1.832, 0.04, 0.56, 0.02);
        });
      }
      // Trackguards, front splash fenders, stowage bins along both flanks
      H.box('p', 0.0, 1.25, z, 6.9, 0.04, 0.68, 0.01);
      H.box('p', 3.55, 1.12, z, 0.44, 0.04, 0.66, 0.01, [0, 0, -0.62]);
      H.box('rub', -3.62, 0.92, z, 0.03, 0.42, 0.62, 0, [0, 0, -0.1]);
      H.box('p2', 1.25, 1.41, s * 1.48, 1.65, 0.28, 0.54, 0.03);
      H.box('p', -0.65, 1.41, s * 1.48, 1.75, 0.28, 0.54, 0.03);
      H.box('p2', -2.42, 1.40, s * 1.48, 1.45, 0.26, 0.54, 0.03);
      H.fine(() => {
        for (const x of [1.75, 0.75, -0.15, -1.15, -2.05, -2.75]) H.box('pd', x, 1.44, s * 1.76, 0.09, 0.09, 0.03);
      });
      H.lamp(3.32, 1.32, s * 1.32, 0.10);
      H.tail(-3.72, 1.34, s * 1.38);
      H.hook(-3.76, 0.70, s * 0.70);
      // Rear exhaust silencers tucked along lower rear corners
      H.box('st', -3.62, 0.98, s * 1.44, 0.22, 0.26, 0.46, 0.02);
    });
    // Lower hull tub & sharply sloped 72-deg glacis (7.50 m total: -3.75 to +3.75)
    H.prism('p', [[3.72, 0.94], [3.02, 0.46], [-3.42, 0.46], [-3.74, 0.70], [-3.74, 1.22], [3.35, 1.22]], -1.12, 1.12, 0.02);
    H.prism('p', [[3.75, 0.96], [2.15, 1.48], [-1.05, 1.48], [-3.58, 1.42], [-3.75, 1.24], [3.50, 0.90]], -1.16, 1.16, 0.03);
    // Engine deck grilles (Leyland L60) and rear plate louvres + tow cable / stowage
    H.grilleY(1.46, -3.35, -2.25, -0.96, -0.08, 10);
    H.grilleY(1.46, -3.35, -2.25, 0.08, 0.96, 10);
    H.grilleY(1.48, -2.05, -1.25, -0.82, 0.82, 7);
    H.louvreX(-3.75, 0.80, 1.34, -0.95, 0.95, 8, { mid: 1 });
    H.gear(-3.76, { cable: [0.90, 0.82, 0.14], cans: [[1.18, 0.95]], links: [1.08, -0.78, 3] });
    H.fine(() => {
      // Reclined driver's hatch & periscope hood in centre front
      H.hatch(2.05, 1.48, 0, 0.30, { scopes: 3 });
      H.box('p2', 2.48, 1.40, 0, 0.32, 0.10, 0.56, 0.02, [0, 0, -0.28]);
      H.box('pd', -3.78, 0.66, 0, 0.18, 0.14, 0.22, 0.02);
      H.cyl('st', 'y', -3.86, 0.64, 0, 0.055, 0.16, 8);
      H.box('p2', -3.76, 1.18, -1.06, 0.12, 0.30, 0.22, 0.02);
    });

    // Mantletless long pointed cast turret (tX = 0.22, tY = 1.48)
    const lay = (y, fx, fz, fb) => [y, sym([
      [2.18 * fx, 0.22 * fz],
      [1.55 * fx, 0.78 * fz],
      [0.65 * fx, 1.16 * fz],
      [-0.55, 1.24 * fz],
      [-1.55 * fb, 1.06 * fz],
      [-2.25 * fb, 0.74 * fz],
    ])];
    T.skin('p', [
      lay(0.02, 0.86, 0.86, 0.80),
      lay(0.24, 1.00, 1.00, 0.98),
      lay(0.56, 0.95, 0.96, 1.00),
      lay(0.84, 0.76, 0.78, 0.94),
      lay(0.98, 0.54, 0.64, 0.84),
    ].map(([y, p]) => p.map(([x, z]) => [x, y, z])), { cr: 52 });
    T.cyl('pd', 'y', 0, 0.0, 0, 1.10, 0.12, 22);

    // Narrow mantletless gun slot & canvas collar
    T.box('pd', 1.98, 0.44, 0, 0.34, 0.44, 0.38, 0.04);
    T.box('cnv2', 2.15, 0.44, 0, 0.14, 0.36, 0.32, 0.03);

    // L11A5 120 mm rifled gun: reaches x = 6.83 from turret ring (tX 0.22 + 6.83 = +7.05; hull back -3.75 => 10.80 m overall)
    // Thermal sleeve (p2/p3) + prominent cylindrical fume extractor + bare muzzle + MRS
    T.turn(['pd', 'p2', 'p2', 'p3', 'p3', 'p2', 'p2', 'gun', 'gun', 'blk'], 'x', [2.18, 0.44, 0], [
      [0.00, 0.145], [0.40, 0.125], [1.65, 0.115],
      [1.72, 0.165], [2.42, 0.165],
      [2.50, 0.105], [4.18, 0.095],
      [4.22, 0.082], [4.65, 0.082], [4.64, 0.056],
    ], 14);
    T.fine(() => {
      // Thermal sleeve clamping bands & muzzle reference sensor
      for (const x of [2.8, 3.4, 4.9, 5.6, 6.2]) T.cyl('pd', 'x', x, 0.44, 0, 0.118, 0.04, 10);
      T.box('st', 6.76, 0.56, 0, 0.06, 0.12, 0.04);
    });

    // Large armoured IR/white searchlight box on LEFT side of turret (z < 0 is left in x-fwd, y-up, z-right!)
    T.box('p2', -0.05, 0.54, -1.46, 0.96, 0.54, 0.52, 0.04);
    T.box('pd', 0.44, 0.54, -1.46, 0.06, 0.44, 0.42, 0.01);
    T.fine(() => {
      T.box('p3', 0.46, 0.54, -1.56, 0.03, 0.42, 0.19);
      T.box('p3', 0.46, 0.54, -1.36, 0.03, 0.42, 0.19);
      T.box('st', -0.05, 0.24, -1.34, 0.52, 0.08, 0.26);
    });

    // Right-side turret stowage bin (balances profile without mimicking searchlight)
    T.box('p2', -0.82, 0.50, 1.32, 1.15, 0.42, 0.26, 0.03, [0, -0.08, 0]);
    T.box('p2', -1.22, 0.50, -1.24, 0.88, 0.40, 0.24, 0.03, [0, 0.14, 0]);

    // Commander's tall rotating cupola (right side, z > 0) bringing height to 2.90 m (1.48 + 1.42)
    T.turn(['p', 'p2', 'p'], 'y', [-0.35, 0.96, 0.48], [[0, 0.42], [0.22, 0.41], [0.34, 0.34], [0.38, 0.16]], 14);
    T.box('p3', 0.02, 1.24, 0.48, 0.30, 0.18, 0.26, 0.02); // commander's sight hood
    T.mg(0.18, 1.38, 0.34, 1.05);
    T.hatch(-0.42, 0.98, -0.46, 0.30, { scopes: 1 });
    T.crew(-0.35, 1.18, 0.48);

    // 6-barrel smoke dischargers on each turret cheek, rear turret basket with cam net roll
    both((s) => {
      T.smoke(1.18, 0.48, s * 1.04, s, 6, { rows: 2 });
      T.fine(() => {
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * 6.28;
          if (s > 0) T.box('gls', -0.35 + Math.cos(a) * 0.41, 1.14, 0.48 + Math.sin(a) * 0.41, 0.02, 0.07, 0.14, 0, [0, -a, 0]);
        }
      });
    });
    T.rack(-2.78, -2.22, 0.26, 0.78, 0.84);
    T.roll(-2.50, 0.46, 0.22, 0.17, 0.96, 'z', 'net');
    T.fine(() => {
      T.can(-2.48, 0.50, -0.52);
      T.aerial(-1.85, 0.96, 0.58, 2.3);
      T.aerial(-1.85, 0.96, -0.58, 2.1);
    });
    return { tX: 0.22, tY: 1.48, muz: [6.83, 0.44] };
  },

  /* Challenger Mk 1 (BAOR, Oct 1985): 8.33 m hull, 3.51 m wide, 2.95 m to commander sight, 11.56 m gun forward.
     Large flat slab-sided Chobham armour blocks, wide low angular turret, TOGS thermal sight box on RIGHT side of turret,
     6 hydrogas road wheels behind heavy angular side skirts, twin rear jettisonable fuel drums. */
  challenger(H, T) {
    both((s) => {
      const z = s * 1.38;
      // 6 evenly-spaced hydrogas road wheels, front idler, rear drive sprocket
      H.track(z, 0.65, [[3.35, 0.78, 0.29], [2.42, 0.39, 0.36], [-2.38, 0.39, 0.36], [-3.42, 0.80, 0.31]], [[1.6, 1.06, 0.08], [0.0, 1.06, 0.08], [-1.6, 1.06, 0.08]], { pads: true, hide: [-2.95, 2.95] });
      for (let i = 0; i < 6; i++) H.wheel(2.42 - i * 0.96, 0.39, z, 0.36, 0.56, { seg: 12 });
      H.drum(3.35, 0.78, z, 0.29, 0.52);
      H.drum(-3.42, 0.80, z, 0.31, 0.56, 11);
      // Heavy angular Chobham side-skirt blocks (6 segments, thicker forward)
      for (let i = 0; i < 6; i++) {
        const x0 = 3.74 - i * 1.24, x1 = x0 - 1.20, thick = i < 2 ? 1.755 : 1.735;
        H.prism(i % 2 ? 'p2' : 'p', i === 0 ? [[x0 - 0.14, 1.32], [x1, 1.32], [x1, 0.64], [x0 - 0.34, 0.64], [x0, 0.98]] : i === 5 ? [[x0, 1.32], [x1 + 0.12, 1.32], [x1 + 0.12, 1.06], [x0 - 0.4, 0.94], [x0, 0.64]] : [[x0, 1.32], [x1, 1.32], [x1, 0.64], [x0, 0.64]], s * 1.66, s * thick, 0.018);
        H.fine(() => {
          H.box('pd', (x0 + x1) / 2, 1.24, s * (thick + 0.01), 0.16, 0.05, 0.03);
          H.box('pd', x1 + 0.02, 0.96, s * (thick + 0.008), 0.04, 0.54, 0.02);
        });
      }
      // Sponson bins, front mudguards, rear mudflaps
      H.box('p', 0.0, 1.34, s * 1.38, 7.6, 0.05, 0.68, 0.015);
      H.box('p', 3.92, 1.18, s * 1.38, 0.44, 0.05, 0.66, 0.015, [0, 0, -0.58]);
      H.box('rub', -3.96, 0.92, z, 0.03, 0.44, 0.64, 0, [0, 0, -0.1]);
      H.box('p2', -0.95, 1.48, s * 1.44, 2.2, 0.24, 0.52, 0.03);
      H.box('p', -2.85, 1.48, s * 1.44, 1.35, 0.24, 0.52, 0.03);
      H.lamp(3.72, 1.34, s * 1.36, 0.10);
      H.tail(-4.12, 1.42, s * 1.42);
      H.hook(-4.12, 0.72, s * 0.74);
      // Twin jettisonable rear auxiliary fuel drums (classic Challenger 1 rear silhouette)
      H.cyl('drum', 'z', -4.28, 1.12, s * 0.76, 0.26, 0.88, 12);
      H.fine(() => {
        for (const dz of [-0.28, 0.28]) H.cyl('blk', 'z', -4.28, 1.12, s * 0.76 + dz, 0.268, 0.04, 10);
        H.box('pd', -4.16, 0.90, s * 0.76, 0.26, 0.06, 0.66);
      });
    });

    // Long, wide slab-sided Chobham hull (8.33 m: -4.16 to +4.17)
    H.prism('p', [[4.12, 1.00], [3.40, 0.50], [-3.76, 0.50], [-4.14, 0.74], [-4.14, 1.32], [3.75, 1.32]], -1.08, 1.08, 0.02);
    // Thick angular Chobham glacis & stepped rear engine deck (Rolls-Royce Condor V12)
    H.prism('p', [[4.17, 1.04], [3.95, 1.18], [2.15, 1.50], [-0.95, 1.50], [-1.25, 1.62], [-4.02, 1.60], [-4.16, 1.48], [-4.16, 1.26], [3.90, 0.98]], -1.66, 1.66, 0.03);
    // Engine deck grilles & rear louvres
    H.grilleY(1.615, -3.72, -2.55, -1.10, -0.08, 10);
    H.grilleY(1.615, -3.72, -2.55, 0.08, 1.10, 10);
    H.grilleY(1.615, -2.30, -1.45, -0.90, 0.90, 7);
    H.louvreX(-4.16, 0.88, 1.46, -1.28, 1.28, 8, { mid: 1 });
    H.fine(() => {
      H.hatch(2.38, 1.48, 0, 0.32, { scopes: 3 });
      H.box('pd', -4.18, 0.70, 0, 0.18, 0.14, 0.22, 0.02);
      H.cyl('st', 'y', -4.26, 0.68, 0, 0.055, 0.16, 8);
      H.tube('st', [[-1.35, 1.66, -1.35], [-2.5, 1.66, -1.38], [-3.7, 1.65, -1.32]], 0.024, 5);
    });

    // Wide, low, flat-faced slab-sided Chobham turret (tX = 0.28, tY = 1.52)
    // Very distinct from Chieftain's narrow pointed cast turret: broad angled cheeks + flat vertical sides + big flat bustle
    const b0 = sym([[2.18, 0.42], [1.62, 1.44], [-1.72, 1.44], [-2.42, 1.22]]);
    const b1 = sym([[2.36, 0.44], [1.68, 1.58], [-1.78, 1.54], [-2.52, 1.28]]);
    const t0 = sym([[1.42, 0.42], [0.98, 1.34], [-1.72, 1.34], [-2.44, 1.18]]);
    const hy = (x) => 0.82 + Math.min(1, Math.max(0, (1.4 - x) / 1.5)) * 0.16;
    T.skin('p', [
      b0.map(([x, z]) => [x, 0.04, z]),
      b1.map(([x, z]) => [x, 0.20, z]),
      t0.map(([x, z]) => [x, hy(x) - 0.04, z]),
      t0.map(([x, z]) => [x * 0.985, hy(x), z * 0.98]),
    ], { cr: 24 });
    T.cyl('pd', 'y', 0, 0.02, 0, 1.18, 0.12, 22);

    // Recessed mantlet block between the two massive flat Chobham cheeks
    T.box('p3', 1.96, 0.46, 0, 0.64, 0.50, 0.72, 0.04);

    // L11A5 120 mm gun: tX 0.28 + 7.12 = +7.40; hull back -4.16 => 11.56 m overall!
    T.turn(['pd', 'p2', 'p2', 'p3', 'p3', 'p2', 'p2', 'gun', 'gun', 'blk'], 'x', [2.25, 0.46, 0], [
      [0.00, 0.150], [0.42, 0.128], [1.75, 0.118],
      [1.82, 0.168], [2.52, 0.168],
      [2.60, 0.106], [4.38, 0.096],
      [4.42, 0.082], [4.87, 0.082], [4.86, 0.056],
    ], 14);
    T.fine(() => {
      for (const x of [2.9, 3.6, 5.1, 5.9, 6.5]) T.cyl('pd', 'x', x, 0.46, 0, 0.12, 0.04, 10);
      T.box('st', 7.04, 0.58, 0, 0.06, 0.12, 0.04);
    });

    // Armoured TOGS thermal sight barbette box on RIGHT side of turret (z > 0)
    // UNSURE: TOGS retrofit began ~1985-86 on Challenger 1; included here per brief for Oct 1985 silhouette
    T.box('p2', 0.52, 0.56, 1.68, 0.88, 0.46, 0.36, 0.03);
    T.box('pd', 0.97, 0.56, 1.68, 0.05, 0.34, 0.26, 0.01);
    T.box('gls', 0.99, 0.56, 1.68, 0.02, 0.22, 0.18);

    // Side turret stowage bins (angular flat boxes)
    T.box('p2', -0.88, 0.52, 1.56, 1.50, 0.42, 0.24, 0.02);
    T.box('p2', -0.78, 0.52, -1.56, 1.75, 0.42, 0.24, 0.02);

    // Low-profile commander's cupola (right side) & sight hood bringing total height to 2.95 m (1.52 + 1.43)
    T.turn(['p2', 'pd', 'p2'], 'y', [-0.30, 0.98, 0.56], [[0, 0.40], [0.18, 0.40], [0.24, 0.34], [0.28, 0.22]], 14);
    T.box('p3', 0.14, 1.24, 0.56, 0.34, 0.24, 0.32, 0.03);
    T.box('gls', 0.315, 1.27, 0.56, 0.02, 0.14, 0.22);
    T.mg(0.10, 1.38, 0.82, 1.05);
    T.hatch(-0.34, 0.98, -0.56, 0.32, { scopes: 1 });
    T.crew(-0.30, 1.16, 0.56);

    // 5-barrel smoke dischargers on each front cheek
    both((s) => {
      T.smoke(1.48, 0.48, s * 1.44, s, 5, { rows: 1 });
      T.fine(() => {
        T.aerial(-2.15, 0.98, s * 0.95, 2.3);
      });
    });

    // Large angular rear bustle basket & cam net roll
    T.rack(-3.10, -2.48, 0.24, 0.80, 1.18);
    T.roll(-2.80, 0.48, 0.36, 0.18, 1.15, 'z', 'net');
    T.fine(() => {
      T.roll(-2.78, 0.44, -0.68, 0.15, 0.82, 'z', 'cnv2');
      T.can(-2.68, 0.52, -1.06);
      T.box('p3', -2.74, 0.46, -0.10, 0.38, 0.34, 0.30, 0.02);
    });
    return { tX: 0.28, tY: 1.52, muz: [7.12, 0.46] };
  },

  /* Shared CVR(T) tracked chassis (Scimitar, Scorpion, Striker, Spartan, Sultan, Samaritan):
     ~4.80 m hull, 2.24 m wide, 5 road wheels a side, front drive sprocket, rear idler, front-right engine deck. */
  _cvrt(H, o = {}) {
    const xF = o.long ? 2.52 : 2.38, xB = o.long ? -2.56 : -2.40;
    both((s) => {
      const z = s * 0.88;
      H.track(z, 0.43, [[1.96, 0.66, 0.23], [1.34, 0.32, 0.28], [-1.30, 0.32, 0.28], [-1.96, 0.58, 0.21]], [1.34, 0.68, 0.02, -0.64, -1.30].map((x) => [x, 0.32, 0.28]), { pads: true, lie: true, pitch: 0.16 });
      for (let i = 0; i < 5; i++) H.wheel(1.34 - i * 0.66, 0.32, z, 0.28, 0.38, { seg: 12 });
      H.drum(1.96, 0.66, z, 0.23, 0.38, 10);
      H.drum(-1.96, 0.58, z, 0.21, 0.36);
      // Trackguard fenders & mudflaps
      H.box('p', (xF + xB) / 2, 0.98, s * 0.90, xF - xB - 0.18, 0.04, 0.46, 0.01);
      H.box('p', xF - 0.05, 0.88, s * 0.90, 0.30, 0.04, 0.45, 0.01, [0, 0, -0.6]);
      H.box('rub', xB + 0.04, 0.68, z, 0.03, 0.34, 0.42);
      H.lamp(xF - 0.14, 1.06, s * 0.88, 0.08);
      H.tail(xB - 0.02, 1.06, s * 0.90);
      H.hook(xB - 0.04, 0.56, s * 0.56);
    });
    // Lower hull tub
    H.prism('p', [[xF - 0.06, 0.86], [1.92, 0.36], [-2.12, 0.36], [xB + 0.02, 0.58], [xB + 0.02, 0.98], [xF - 0.12, 0.98]], -0.66, 0.66, 0.02);
    if (!o.boxHull) {
      // Low sloping glacis & deck for turreted Scimitar/Scorpion
      H.prism('p', [[xF, 0.88], [1.05, 1.24], [xB + 0.04, 1.24], [xB, 1.02], [xF - 0.08, 0.82]], -1.10, 1.10, 0.025);
      // Front-right Jaguar engine louvre grille & front-left driver's hatch
      H.grilleY(1.245, 0.98, 1.78, 0.16, 0.94, 7);
      H.hatch(1.26, 1.24, -0.58, 0.25, { scopes: 3 });
      // Side stowage bins along rear hull flanks
      both((s) => H.box('p2', -0.95, 1.14, s * 1.06, 1.75, 0.24, 0.22, 0.02));
      // Exhaust pipe running along left side (z < 0)
      H.cyl('st', 'x', -0.55, 1.08, -1.12, 0.06, 1.85, 9);
      H.gear(xB - 0.02, { cable: [0.80, 0.62, 0.10], cans: [[1.04, 0.64]] });
    }
  },

  /* FV107 Scimitar (CVR(T)): ~4.90 x 2.24 x 2.10 m, low scout tank with long thin 30 mm RARDEN cannon. */
  scimitar(H, T) {
    VEH_UK._cvrt(H);
    // Angular welded aluminium turret offset aft (tX = -0.58, tY = 1.24)
    const lo = sym([[1.12, 0.36], [0.76, 0.82], [-0.45, 0.92], [-1.18, 0.78], [-1.42, 0.56]]);
    const up = sym([[0.72, 0.30], [0.46, 0.64], [-0.45, 0.74], [-1.12, 0.64], [-1.34, 0.48]]);
    T.skin('p', [
      lo.map(([x, z]) => [x * 0.92, 0.02, z * 0.92]),
      lo.map(([x, z]) => [x, 0.18, z]),
      up.map(([x, z]) => [x, 0.68, z]),
    ], { cr: 34 });
    T.cyl('pd', 'y', -0.1, 0, 0, 0.76, 0.08, 18);
    // Narrow rectangular mantlet + long thin 30 mm RARDEN gun (barrel sticks out ~2.4 m from turret front)
    T.box('p3', 1.10, 0.34, 0, 0.30, 0.30, 0.40, 0.03);
    T.turn(['pd', 'gun', 'gun', 'gun', 'gun', 'blk'], 'x', [1.22, 0.36, 0], [
      [0.00, 0.062], [0.34, 0.050], [0.36, 0.028], [2.28, 0.022], [2.42, 0.036], [2.41, 0.016],
    ], 10);
    // Commander & gunner cupolas, 4-barrel smoke launchers each side, rear stowage bin & cam net
    T.hatch(-0.35, 0.69, 0.34, 0.25, { scopes: 4 });
    T.hatch(-0.28, 0.69, -0.34, 0.24, { scopes: 2 });
    T.box('p3', 0.45, 0.74, 0.32, 0.24, 0.14, 0.24, 0.02);
    both((s) => T.smoke(0.84, 0.36, s * 0.78, s, 4, { rows: 1 }));
    T.box('p2', -1.52, 0.38, 0, 0.36, 0.38, 1.04, 0.02);
    T.roll(-1.54, 0.64, 0, 0.12, 0.92, 'z', 'net');
    T.fine(() => {
      T.aerial(-1.18, 0.68, 0.48, 2.0);
      T.aerial(-1.18, 0.68, -0.48, 1.8);
      T.box('gls', 0.575, 0.74, 0.32, 0.015, 0.08, 0.16);
    });
    return { tX: -0.58, tY: 1.24, muz: [3.64, 0.36] };
  },

  /* FV101 Scorpion (CVR(T)): same chassis & turret as Scimitar, armed with short, thick 76 mm L23A1 gun. */
  scorpion(H, T) {
    VEH_UK._cvrt(H);
    const lo = sym([[1.12, 0.36], [0.76, 0.82], [-0.45, 0.92], [-1.18, 0.78], [-1.42, 0.56]]);
    const up = sym([[0.72, 0.30], [0.46, 0.64], [-0.45, 0.74], [-1.12, 0.64], [-1.34, 0.48]]);
    T.skin('p', [
      lo.map(([x, z]) => [x * 0.92, 0.02, z * 0.92]),
      lo.map(([x, z]) => [x, 0.18, z]),
      up.map(([x, z]) => [x, 0.68, z]),
    ], { cr: 34 });
    T.cyl('pd', 'y', -0.1, 0, 0, 0.76, 0.08, 18);
    // Wider cylindrical mantlet collar & noticeably short, thick 76 mm L23A1 barrel
    T.box('p3', 1.12, 0.36, 0, 0.42, 0.38, 0.64, 0.04);
    T.turn(['pd', 'p3', 'gun', 'gun', 'blk'], 'x', [1.26, 0.36, 0], [
      [0.00, 0.135], [0.44, 0.110], [0.46, 0.088], [1.34, 0.078], [1.33, 0.048],
    ], 12);
    T.hatch(-0.35, 0.69, 0.34, 0.25, { scopes: 4 });
    T.hatch(-0.28, 0.69, -0.34, 0.24, { scopes: 2 });
    both((s) => T.smoke(0.84, 0.36, s * 0.78, s, 4, { rows: 1 }));
    T.box('p2', -1.52, 0.38, 0, 0.36, 0.38, 1.04, 0.02);
    T.roll(-1.54, 0.64, 0, 0.12, 0.92, 'z', 'net');
    T.fine(() => {
      T.aerial(-1.18, 0.68, 0.48, 2.0);
      T.aerial(-1.18, 0.68, -0.48, 1.8);
    });
    return { tX: -0.58, tY: 1.24, muz: [2.60, 0.36] };
  },

  /* FV102 Striker (CVR(T)): ~4.82 x 2.24 x 2.22 m (stowed), box hull with 5-tube Swingfire missile launcher
     at the back of the roof, shown raised to fire at ~35 deg. No traversing turret; everything in H, muz = launcher mouth. */
  striker(H) {
    VEH_UK._cvrt(H, { boxHull: true });
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    // Forward-sloping boxy superstructure with stepped rear deck for the Swingfire bin
    H.skin('p', [
      q(0.92, 1.10, 2.38, -2.40),
      q(1.04, 1.12, 2.34, -2.40),
      q(1.76, 1.08, 0.85, -2.40),
      q(1.82, 0.98, 0.75, -2.32),
    ]);
    H.grilleY(1.38, 1.25, 2.05, 0.18, 0.94, 7);
    H.cyl('st', 'x', -0.4, 1.14, -1.14, 0.06, 1.9, 9);
    // Driver front left, commander cupola + sight + 7.62 mm GPMG on forward roof
    H.hatch(0.45, 1.82, -0.52, 0.25, { scopes: 3 });
    H.hatch(0.35, 1.82, 0.44, 0.28, { scopes: 5 });
    H.mg(0.62, 2.18, 0.44, 0.95);
    both((s) => H.smoke(1.65, 1.30, s * 0.98, s, 4, { rows: 1 }));
    // 5-tube Swingfire armoured launcher box at back of roof, RAISED to fire (+35 deg pitch)
    const ang = 0.61; // ~35 deg upward
    const bx = -1.15, by = 2.18;
    H.box('p2', bx, by, 0, 1.48, 0.44, 1.56, 0.03, [0, 0, ang]);
    // Hydraulic elevating struts under launcher box
    both((s) => {
      H.tube('st', [[-0.68, 1.80, s * 0.62], [-0.82, 2.28, s * 0.62]], 0.032, 6);
      H.box('pd', -1.82, 1.82, s * 0.68, 0.20, 0.18, 0.12, 0.01); // rear hinge brackets
    });
    // 5 missile launch mouths across the front face of the raised box
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i < 5; i++) {
      const mz = -0.58 + i * 0.29;
      H.box('blk', bx + ca * 0.74, by + sa * 0.74, mz, 0.04, 0.26, 0.22, 0, [0, 0, ang]);
      H.fine(() => H.box('p3', bx - ca * 0.74, by - sa * 0.74, mz, 0.04, 0.24, 0.22, 0, [0, 0, ang]));
    }
    H.gear(-2.42, { cable: [0.84, 0.68, 0.12], cans: [[1.26, 0.74]] });
    H.fine(() => {
      H.aerial(-2.15, 1.82, 0.88, 2.1);
      H.aerial(-2.15, 1.82, -0.88, 1.9);
      H.box('p3', 0.85, 1.86, 0.0, 0.24, 0.18, 0.22, 0.02); // Swingfire sight periscope hood
    });
    return { tX: 0, tY: 0, muz: [+(bx + ca * 0.76).toFixed(2), +(by + sa * 0.76).toFixed(2)] };
  },

  /* FV103 Spartan (CVR(T)): ~5.12 x 2.25 x 2.26 m, small tracked troop carrier on CVR(T) chassis. */
  spartan(H) {
    VEH_UK._cvrt(H, { boxHull: true, long: true });
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(0.92, 1.10, 2.52, -2.56),
      q(1.04, 1.12, 2.48, -2.56),
      q(1.88, 1.08, 0.85, -2.56),
      q(1.94, 0.98, 0.76, -2.48),
    ]);
    H.grilleY(1.42, 1.32, 2.14, 0.18, 0.94, 7);
    H.cyl('st', 'x', -0.45, 1.14, -1.14, 0.06, 2.1, 9);
    // Single rear troop door with hinges & vision block
    H.box('p2', -2.59, 1.36, 0, 0.07, 1.08, 0.92, 0.025);
    H.fine(() => {
      H.box('st', -2.63, 1.36, 0.36, 0.04, 0.18, 0.05);
      for (const y of [1.04, 1.66]) H.cyl('st', 'y', -2.62, y, -0.46, 0.03, 0.14, 7);
      H.box('gls', -2.63, 1.66, 0, 0.02, 0.08, 0.22);
    });
    // Driver front left, commander cupola with 7.62 mm GPMG, rear roof troop hatches & cam net
    H.hatch(0.45, 1.94, -0.52, 0.25, { scopes: 3 });
    H.hatch(0.32, 1.94, 0.42, 0.28, { scopes: 5 });
    H.mg(0.58, 2.28, 0.42, 0.95);
    H.box('p2', -1.25, 1.97, 0, 1.18, 0.06, 1.24, 0.02);
    H.roll(-2.10, 2.10, 0.0, 0.14, 1.45, 'z', 'net');
    both((s) => {
      H.smoke(1.75, 1.34, s * 0.98, s, 4, { rows: 1 });
      H.box('p2', -1.25, 1.48, s * 1.14, 1.55, 0.34, 0.16, 0.02);
    });
    H.gear(-2.58, { cable: [0.84, 0.72, 0.12], cans: [[1.36, 0.78]] });
    H.fine(() => {
      H.aerial(-2.22, 1.94, 0.86, 2.1);
      H.aerial(-2.22, 1.94, -0.86, 1.9);
      H.can(-2.10, 2.16, -0.84);
    });
    return { tX: 0, tY: 0, muz: [1.08, 2.28] };
  },

  /* Daimler Ferret Mk 2/3 Scout Car (in BAOR service until 1991): 3.84 m long, 1.91 m wide, 1.88 m tall.
     4x4 armoured hull with faceted boat-shaped sides, spare wheel on left flank, small 1-man MG turret. */
  ferret(H, T) {
    // 4 large off-road 9.00x16 tyres (r = 0.44, wheelbase 2.29 m, track 1.54 m)
    both((s) => {
      for (const x of [1.14, -1.15]) H.wheel(x, 0.44, s * 0.79, 0.44, 0.28, { rim: 'p3', dish: 0.32, seg: 14 });
      // Wheel-arch mudguards + side stowage bins between wheels
      H.prism('p', [[1.76, 0.86], [1.46, 1.02], [0.82, 1.02], [0.58, 0.82]], s * 0.62, s * 0.96, 0.015);
      H.prism('p', [[-0.56, 0.82], [-0.82, 1.02], [-1.46, 1.02], [-1.78, 0.82]], s * 0.62, s * 0.96, 0.015);
      H.box('p2', 0.0, 0.82, s * 0.84, 1.08, 0.28, 0.24, 0.02);
      H.lamp(1.66, 1.08, s * 0.74, 0.08);
      H.smoke(1.48, 1.08, s * 0.82, s, 3, { rows: 1 });
      H.tail(-1.90, 0.92, s * 0.72);
      H.hook(-1.90, 0.54, s * 0.42);
    });
    // Spare wheel mounted on the LEFT side of the hull (classic Ferret identifier!)
    H.wheel(-0.08, 0.96, -0.92, 0.42, 0.24, { rim: 'p3', dish: 0.25, seg: 12 });
    // Faceted boat-like monocoque hull (3.84 m: -1.92 to +1.92)
    H.prism('p', [[1.92, 0.76], [1.66, 0.40], [-1.66, 0.40], [-1.92, 0.72], [-1.92, 1.04], [1.82, 1.04]], -0.64, 0.64, 0.02);
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(0.96, 0.66, 1.84, -1.90),
      q(1.22, 0.72, 1.24, -1.86),
      q(1.40, 0.58, 0.68, -1.05),
    ]);
    // Rear sloping engine deck & louvres (Rolls-Royce B60)
    H.grilleY(1.26, -1.78, -1.12, -0.52, 0.52, 7);
    H.louvreX(-1.90, 0.74, 1.12, -0.52, 0.52, 5);
    // Driver's armoured visor hood in front
    H.box('p2', 0.88, 1.32, 0, 0.42, 0.22, 0.58, 0.02, [0, 0, -0.25]);
    H.box('gls', 1.09, 1.34, 0, 0.02, 0.08, 0.32);
    H.fine(() => {
      H.aerial(-1.55, 1.24, 0.54, 1.9);
      H.box('pd', 1.90, 0.56, 0, 0.14, 0.14, 0.84, 0.02);
      H.can(-1.62, 1.26, -0.56);
    });
    // Small 1-man round-faceted turret (tX = -0.10, tY = 1.40; roof ~1.88 m)
    T.turn(['p', 'p', 'p2'], 'y', [0, 0, 0], [[0.0, 0.54], [0.16, 0.54], [0.40, 0.44], [0.46, 0.32]], 12);
    T.box('p3', 0.48, 0.24, 0, 0.22, 0.20, 0.26, 0.02);
    T.turn(['gun', 'gun', 'blk'], 'x', [0.58, 0.25, 0], [[0, 0.032], [0.56, 0.024], [0.76, 0.022], [0.75, 0.012]], 8);
    T.fine(() => {
      T.box('p2', 0, 0.48, 0, 0.48, 0.05, 0.52, 0.015);
      T.box('gls', 0.42, 0.36, 0.18, 0.02, 0.06, 0.12);
    });
    return { tX: -0.10, tY: 1.40, muz: [1.34, 0.25] };
  },

  /* FV430-series road wheel with distinctive radial strengthening ribs (near only) */
  _fv430Wheel(H, x, y, z, r, w) {
    H.wheel(x, y, z, r, w, { seg: 12 });
    H.fine(() => {
      const s = Math.sign(z), zo = z + s * w * 0.43;
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI / 3;
        H.box('p3', x, y, zo, r * 1.38, 0.032, 0.024, 0, [0, 0, a]);
      }
      H.cyl('pd', 'z', x, y, z + s * w * 0.46, r * 0.24, 0.04, 8);
    });
  },

  /* Shared FV432 Mk 2/1 chassis: 5.25 m long, 2.55 m hull width (2.80 m with later Bulldog/side kits; we use 2.55 m hull + exhaust),
     2.28 m roof/cupola height, 5 road wheels a side, front drive sprocket, exhaust pipe along LEFT side, large single rear door. */
  _fv432(H, o = {}) {
    both((s) => {
      const z = s * 1.07;
      H.track(z, 0.38, [[2.06, 0.72, 0.25], [1.46, 0.34, 0.31], [-1.42, 0.34, 0.31], [-2.06, 0.58, 0.22]], [[0.85, 0.90, 0.07], [-0.75, 0.90, 0.07]], { pads: true, sag: 0.03, pitch: 0.17 });
      for (let i = 0; i < 5; i++) VEH_UK._fv430Wheel(H, 1.46 - i * 0.72, 0.34, z, 0.31, 0.35);
      for (const x of [0.85, -0.75]) H.cyl('p3', 'z', x, 0.90, z, 0.07, 0.34, 8);
      H.drum(2.06, 0.72, z, 0.25, 0.34, 10);
      H.drum(-2.06, 0.58, z, 0.22, 0.32);
      // Track side-skirt flap & mudflaps
      H.box('rub', -0.05, 0.98, s * 1.275, 4.4, 0.18, 0.02);
      H.box('p2', -0.05, 1.07, s * 1.28, 4.65, 0.04, 0.04);
      H.box('rub', -2.58, 0.76, z, 0.03, 0.38, 0.38);
      H.lamp(2.44, 1.32, s * 0.96, 0.09);
      H.smoke(2.26, 1.48, s * 1.04, s, 3, { rows: 1 });
      H.tail(-2.62, 1.62, s * 1.08);
      H.hook(-2.62, 0.62, s * 0.78);
    });
    // Lower hull tub & boxy FV432 welded body (5.25 m: -2.62 to +2.63, 2.55 m wide: +/-1.275)
    H.prism('p', [[2.50, 0.92], [2.02, 0.44], [-2.38, 0.44], [-2.60, 0.62], [-2.60, 1.10], [2.56, 1.10]], -0.88, 0.88, 0.02);
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(1.04, 1.27, 2.62, -2.62),
      q(1.14, 1.275, 2.60, -2.62),
      q(1.88, 1.26, 1.62, -2.62),
      q(1.94, 1.18, 1.54, -2.56),
    ]);
    // Sloped front nose access plate (trim vane / glacis panel)
    H.box('p2', 2.12, 1.52, 0, 1.02, 0.05, 2.02, 0.015, [0, 0, -0.64]);
    // Front-left engine grille (Rolls-Royce K60) & prominent exhaust pipe + muffler along LEFT side (z < 0)
    H.grilleY(1.945, 0.76, 1.46, -1.06, -0.20, 7);
    H.cyl('st', 'x', 0.25, 1.52, -1.33, 0.085, 1.25, 10); // muffler box/cylinder
    H.tube('st', [[1.15, 1.72, -1.18], [0.95, 1.56, -1.33], [-1.95, 1.56, -1.33], [-2.42, 1.48, -1.32]], 0.042, 6);
    H.fine(() => {
      H.box('pd', 0.25, 1.52, -1.39, 1.15, 0.20, 0.02); // perforated heat shield
      for (const x of [-0.5, -1.3, -2.0]) H.box('pd', x, 1.56, -1.31, 0.06, 0.14, 0.06);
    });
    // Driver's hatch on front-right (z > 0, British RHD)
    H.hatch(1.12, 1.94, 0.64, 0.29, { scopes: 3 });
    // Large SINGLE rear troop door (hinged on right, distinctive vs M113's ramp!)
    H.box('p2', -2.65, 1.26, 0, 0.08, 1.24, 1.26, 0.03);
    H.fine(() => {
      H.box('st', -2.70, 1.26, -0.48, 0.04, 0.22, 0.05); // door handle on left
      for (const y of [0.92, 1.58]) H.cyl('st', 'y', -2.69, y, 0.64, 0.035, 0.16, 7); // hinges on right
      H.box('pd', -2.69, 1.62, 0, 0.03, 0.14, 0.30, 0.01);
      H.box('gls', -2.71, 1.62, 0, 0.02, 0.08, 0.22);
      H.box('p3', -2.64, 1.22, -0.95, 0.12, 0.48, 0.42, 0.02); // rear left stowage box
    });
    H.gear(-2.64, { cable: [0.88, 0.88, 0.14], cans: [[1.32, 0.96]], links: [1.82, 0.92, 3] });
  },

  /* FV432 Mk 2/1 Infantry APC: pintle-mounted 7.62 mm GPMG on commander's hatch, closed troop roof hatch. */
  fv432(H, T) {
    VEH_UK._fv432(H);
    // Large 4-part folding troop roof hatch (closed) + cam net & stowage
    H.box('p2', -1.25, 1.965, 0, 1.52, 0.06, 1.48, 0.02);
    H.roll(-2.22, 2.12, 0.0, 0.15, 1.42, 'z', 'net');
    H.fine(() => {
      H.box('pd', -1.25, 2.00, 0, 1.48, 0.02, 0.04);
      H.box('pd', -1.25, 2.00, 0, 0.04, 0.02, 1.44);
      H.aerial(-2.35, 1.94, 1.02, 2.2);
      H.aerial(-2.35, 1.94, -1.02, 2.0);
      H.can(-2.25, 2.16, 0.95);
    });
    // Commander's rotating cupola with pintle 7.62 mm GPMG (tX = 0.05, tY = 1.94)
    T.turn(['p2', 'pd', 'p2'], 'y', [0, 0, 0], [[-0.02, 0.40], [0.14, 0.39], [0.22, 0.34], [0.26, 0.24]], 14);
    T.mg(0.36, 0.44, 0, 1.12);
    T.crew(-0.04, 0.18, 0);
    T.fine(() => {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.28;
        T.box('gls', Math.cos(a) * 0.39, 0.12, Math.sin(a) * 0.39, 0.025, 0.07, 0.14, 0, [0, -a, 0]);
      }
    });
    return { tX: 0.05, tY: 1.94, muz: [1.34, 0.46] };
  },

  /* FV432 with Peak Engineering 1-man MG turret on the roof. */
  fv432_peak(H, T) {
    VEH_UK._fv432(H);
    H.box('p2', -1.25, 1.965, 0, 1.52, 0.06, 1.48, 0.02);
    H.roll(-2.22, 2.12, 0.0, 0.15, 1.42, 'z', 'net');
    H.fine(() => {
      H.aerial(-2.35, 1.94, 1.02, 2.2);
      H.aerial(-2.35, 1.94, -1.02, 2.0);
    });
    // Small angular Peak Engineering 1-man GPMG turret (octagonal/sloped walls, MG mantlet, top hatch)
    const lo = sym([[0.58, 0.24], [0.36, 0.56], [-0.40, 0.56], [-0.62, 0.32]]);
    const up = sym([[0.36, 0.20], [0.22, 0.42], [-0.36, 0.44], [-0.52, 0.24]]);
    T.skin('p', [
      lo.map(([x, z]) => [x, 0.0, z]),
      lo.map(([x, z]) => [x, 0.16, z]),
      up.map(([x, z]) => [x, 0.56, z]),
    ], { cr: 30 });
    T.cyl('pd', 'y', 0, 0, 0, 0.54, 0.08, 16);
    T.box('p3', 0.54, 0.28, 0, 0.24, 0.22, 0.28, 0.03);
    T.turn(['gun', 'gun', 'blk'], 'x', [0.64, 0.29, 0], [[0, 0.032], [0.66, 0.022], [0.84, 0.020], [0.83, 0.012]], 8);
    T.hatch(-0.10, 0.57, 0, 0.26, { scopes: 4 });
    both((s) => T.smoke(0.30, 0.32, s * 0.52, s, 3, { rows: 1 }));
    return { tX: 0.05, tY: 1.94, muz: [1.48, 0.29] };
  },

  /* FV432 81 mm Mortar Carrier: large round/4-piece roof hatch OPEN, 81 mm L16 mortar and crew visible. */
  fv432_mortar(H, T) {
    VEH_UK._fv432(H);
    // Open mortar hatch well on rear roof with folding doors swung open vertically/outward
    H.box('blk', -1.20, 1.94, 0, 1.56, 0.04, 1.52);
    H.cyl('pd', 'y', -1.20, 1.96, 0, 0.68, 0.05, 18);
    both((s) => {
      H.box('p2', -1.20, 2.26, s * 0.94, 1.50, 0.54, 0.05, 0.015, [s * 0.42, 0, 0]);
      H.fine(() => H.box('pd', -1.20, 2.28, s * 0.92, 1.32, 0.05, 0.06, 0, [s * 0.42, 0, 0]));
    });
    // Mortar baseplate stowed on right hull side
    H.cyl('gun', 'z', -0.45, 1.52, 1.33, 0.34, 0.08, 14);
    H.hatch(0.08, 1.94, 0.28, 0.30, { scopes: 3 });
    H.fine(() => {
      H.mg(0.42, 2.34, 0.28, 1.05);
      H.aerial(-2.35, 1.94, 1.02, 2.2);
    });
    // 81 mm L16 mortar on turntable (T at tX = -1.20, tY = 1.96) + crew visible in open well
    T.turn(['gun', 'gun', 'gun', 'blk'], 'x', [-0.15, 0.05, 0], [[0, 0.075], [0.42, 0.062], [1.32, 0.052], [1.31, 0.036]], 12, { r: [0, 0, 1.02] });
    both((s) => T.tube('st', [[0.20, 0.64, s * 0.04], [0.52, 0.0, s * 0.28]], 0.024, 5));
    T.box('st', 0.22, 0.62, 0, 0.14, 0.14, 0.20, 0.02);
    T.crew(-0.34, -0.02, -0.44);
    T.crew(-0.28, -0.04, 0.44);
    T.fine(() => {
      for (let i = 0; i < 4; i++) T.cyl('cnv2', 'y', -0.58, 0.12, -0.36 + i * 0.24, 0.055, 0.38, 7);
    });
    return { tX: -1.20, tY: 1.96, muz: [0.54, 1.18] };
  },

  /* FV105 Sultan (CVR(T) Command Vehicle): ~4.82 x 2.26 x 2.55 m, higher boxy rear roof,
     penthouse tent rolled up at the back, two tall aerials. */
  sultan(H) {
    VEH_UK._cvrt(H, { boxHull: true });
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    // Lower forward deck + tall boxy command compartment roof (steps up to y = 2.48 m!)
    H.skin('p', [
      q(0.92, 1.10, 2.38, -2.40),
      q(1.04, 1.12, 2.34, -2.40),
      q(1.66, 1.08, 1.05, -2.40),
    ]);
    H.skin('p', [
      q(1.62, 1.08, 0.96, -2.40),
      q(2.42, 1.04, 0.66, -2.40),
      q(2.48, 0.94, 0.58, -2.32),
    ]);
    H.grilleY(1.36, 1.25, 2.02, 0.18, 0.94, 7);
    H.cyl('st', 'x', -0.40, 1.14, -1.14, 0.06, 1.9, 9);
    // Driver front left, commander cupola with GPMG on front of raised roof
    H.hatch(1.22, 1.66, -0.52, 0.25, { scopes: 3 });
    H.hatch(0.18, 2.48, 0.36, 0.27, { scopes: 4 });
    H.mg(0.46, 2.82, 0.36, 0.95);
    // Large contrasty rolled command penthouse tent mounted across the upper rear above the door
    H.roll(-2.58, 2.28, 0, 0.25, 2.04, 'z', 'sand');
    H.box('p3', -1.25, 2.55, 0, 1.25, 0.14, 1.32, 0.02);
    H.roll(-1.25, 2.68, -0.35, 0.14, 1.05, 'x', 'net');
    H.fine(() => {
      both((s) => H.tube('st', [[-2.40, 2.48, s * 0.96], [-2.78, 2.44, s * 0.96], [-2.78, 2.06, s * 0.96]], 0.022, 5));
    });
    // Single rear access door, side stowage bins, TWO tall radio aerials (with visible bases even in far)
    H.box('p2', -2.43, 1.46, 0, 0.07, 1.18, 0.94, 0.025);
    both((s) => {
      H.smoke(1.70, 1.30, s * 0.98, s, 4, { rows: 1 });
      H.box('p2', -0.95, 1.96, s * 1.12, 1.85, 0.36, 0.14, 0.02);
      H.cyl('blk', 'y', -2.12, 2.56, s * 0.84, 0.055, 0.18, 6);
      H.aerial(-2.12, 2.48, s * 0.84, 3.0);
    });
    H.gear(-2.42, { cable: [0.82, 0.68, 0.12] });
    return { tX: 0, tY: 0, muz: [0.96, 2.82] };
  },

  /* FV104 Samaritan (CVR(T) Armoured Ambulance): ~4.82 x 2.26 x 2.48 m, same high boxy roof as Sultan,
     plain (no emblem), unarmed, smooth ambulance roof and wide rear stretcher doors. */
  samaritan(H) {
    VEH_UK._cvrt(H, { boxHull: true });
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(0.92, 1.10, 2.38, -2.40),
      q(1.04, 1.12, 2.34, -2.40),
      q(1.66, 1.08, 1.05, -2.40),
    ]);
    H.skin('p', [
      q(1.62, 1.08, 0.96, -2.40),
      q(2.42, 1.04, 0.66, -2.40),
      q(2.48, 0.94, 0.58, -2.32),
    ]);
    H.grilleY(1.36, 1.25, 2.02, 0.18, 0.94, 7);
    H.cyl('st', 'x', -0.40, 1.14, -1.14, 0.06, 1.9, 9);
    // Driver front left, unarmed commander observation cupola on forward roof
    H.hatch(1.22, 1.66, -0.52, 0.25, { scopes: 3 });
    H.hatch(0.20, 2.48, 0.32, 0.26, { scopes: 4 });
    // Smooth ambulance roof with clean ventilator domes (plain, unarmed, no rear tent roll)
    for (const x of [-0.70, -1.62]) H.cyl('p2', 'y', x, 2.52, 0, 0.18, 0.09, 8);
    // Wide twin rear stretcher doors (plain, no emblem) + folding rear step
    both((s) => {
      H.box('p2', -2.43, 1.54, s * 0.42, 0.07, 1.32, 0.78, 0.02);
      H.smoke(1.70, 1.30, s * 0.98, s, 4, { rows: 1 });
    });
    H.fine(() => {
      H.box('pd', -2.48, 0.80, 0, 0.18, 0.06, 1.44, 0.01); // rear loading step
      H.aerial(-2.12, 2.48, 0.82, 2.0);
    });
    H.gear(-2.42, { cable: [0.80, 0.68, 0.10] });
    return { tX: 0, tY: 0, muz: [0, 0] };
  },

  /* FV433 Abbot 105 mm Self-Propelled Gun: 5.80 m overall (gun forward), 2.60 m wide, 2.50 m tall.
     FV430 5-wheel chassis, front engine & driver, BIG square turret mounted at the back, 105 mm L13A1 gun with fume extractor & muzzle brake. */
  abbot(H, T) {
    both((s) => {
      const z = s * 1.10;
      H.track(z, 0.38, [[2.08, 0.72, 0.25], [1.48, 0.34, 0.31], [-1.42, 0.34, 0.31], [-2.08, 0.58, 0.22]], [[0.85, 0.90, 0.07], [-0.75, 0.90, 0.07]], { pads: true, sag: 0.03, pitch: 0.17 });
      for (let i = 0; i < 5; i++) VEH_UK._fv430Wheel(H, 1.48 - i * 0.725, 0.34, z, 0.31, 0.35);
      for (const x of [0.85, -0.75]) H.cyl('p3', 'z', x, 0.90, z, 0.07, 0.34, 8);
      H.drum(2.08, 0.72, z, 0.25, 0.34, 10);
      H.drum(-2.08, 0.58, z, 0.22, 0.32);
      H.box('rub', -0.05, 0.98, s * 1.30, 4.4, 0.18, 0.02);
      H.box('p2', -0.05, 1.07, s * 1.305, 4.7, 0.04, 0.04);
      H.box('rub', -2.56, 0.74, z, 0.03, 0.36, 0.38);
      H.lamp(2.40, 1.24, s * 0.98, 0.09);
      H.smoke(2.18, 1.38, s * 1.06, s, 3, { rows: 1 });
      H.tail(-2.58, 1.26, s * 1.10);
      H.hook(-2.58, 0.62, s * 0.78);
    });
    // Lower hull & low front deck (5.20 m hull: -2.58 to +2.62, 2.60 m wide)
    H.prism('p', [[2.52, 0.92], [2.04, 0.44], [-2.36, 0.44], [-2.58, 0.64], [-2.58, 1.10], [2.56, 1.10]], -0.90, 0.90, 0.02);
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(1.04, 1.29, 2.62, -2.58),
      q(1.14, 1.30, 2.58, -2.58),
      q(1.44, 1.28, 1.95, -2.58),
      q(1.48, 1.22, 1.88, -2.52),
    ]);
    // Front-left engine louvres, front-right driver hood, barrel travel lock on front deck
    H.grilleY(1.485, 0.78, 1.76, -1.08, -0.18, 8);
    H.hatch(1.22, 1.48, 0.64, 0.28, { scopes: 3 });
    H.cyl('st', 'x', 0.42, 1.32, -1.34, 0.08, 1.15, 9);
    H.fine(() => {
      // Folded barrel travel crutch on front glacis
      H.tube('st', [[2.24, 1.36, -0.22], [2.24, 1.54, 0], [2.24, 1.36, 0.22]], 0.022, 5);
    });
    H.gear(-2.58, { cable: [0.84, 0.86, 0.14], cans: [[1.18, 0.96]] });

    // BIG square turret mounted at the back (tX = -0.78, tY = 1.48; roof at 2.48 m!)
    const lo = sym([[1.12, 1.06], [-1.72, 1.12]]);
    const up = sym([[0.82, 0.96], [-1.66, 1.02]]);
    T.skin('p', [
      lo.map(([x, z]) => [x, 0.02, z]),
      lo.map(([x, z]) => [x, 0.18, z]),
      up.map(([x, z]) => [x, 0.96, z]),
      up.map(([x, z]) => [x * 0.98, 1.00, z * 0.98]),
    ], { cr: 24 });
    T.cyl('pd', 'y', 0, 0.0, 0, 1.02, 0.10, 20);
    // Heavy box mantlet & 105 mm L13A1 gun (reaches tX -0.78 + 4.00 = +3.22; hull back -2.58 => 5.80 m overall!)
    T.box('p3', 1.10, 0.46, 0, 0.56, 0.48, 0.64, 0.04);
    T.turn(['pd', 'gun', 'gun', 'gun', 'gun', 'gun', 'gun', 'blk'], 'x', [1.34, 0.48, 0], [
      [0.00, 0.135], [0.58, 0.105], [1.18, 0.095],
      [1.22, 0.138], [1.68, 0.138], // fume extractor
      [1.72, 0.082], [2.42, 0.076], [2.41, 0.052],
    ], 14);
    // Double-baffle muzzle brake at tip
    T.box('gun', 3.86, 0.48, 0, 0.28, 0.24, 0.26, 0.02);
    T.box('blk', 4.00, 0.48, 0, 0.02, 0.12, 0.12);
    // Turret hatches, GPMG on right cupola, large rear ammunition loading door & side stowage bins
    T.hatch(-0.20, 1.00, 0.48, 0.30, { scopes: 4 });
    T.hatch(-0.25, 1.00, -0.48, 0.28, { scopes: 2 });
    T.mg(0.10, 1.38, 0.48, 1.05);
    T.box('p2', -1.72, 0.52, 0, 0.08, 0.78, 0.96, 0.025);
    both((s) => T.box('p2', -0.55, 0.46, s * 1.18, 1.65, 0.44, 0.22, 0.02));
    T.fine(() => {
      T.aerial(-1.42, 1.00, 0.82, 2.2);
      T.aerial(-1.42, 1.00, -0.82, 2.0);
      T.roll(-1.46, 1.14, 0, 0.14, 1.4, 'z', 'net');
    });
    return { tX: -0.78, tY: 1.48, muz: [4.00, 0.48] };
  },

  /* RCM 748 Tracked Rapier (in BAOR since 1983): ~6.40 m long, 2.74 m wide, 2.78 m tall.
     M548 5-wheel tracked cargo carrier chassis, armored cab in front with optical tracker dome,
     turning launcher mount at back with 8 Rapier missiles in two armored boxes (4 per side) & radar dome. */
  tracked_rapier(H, T) {
    both((s) => {
      const z = s * 1.13;
      H.track(z, 0.38, [[2.38, 0.72, 0.24], [1.74, 0.33, 0.30], [-1.70, 0.33, 0.30], [-2.42, 0.56, 0.21]], [1.74, 0.88, 0.02, -0.84, -1.70].map((x) => [x, 0.33, 0.30]), { pads: true, lie: true, pitch: 0.17 });
      for (let i = 0; i < 5; i++) H.wheel(1.74 - i * 0.86, 0.33, z, 0.30, 0.34, { seg: 12 });
      H.drum(2.38, 0.72, z, 0.24, 0.34, 10);
      H.drum(-2.42, 0.56, z, 0.21, 0.30);
      H.box('rub', -0.05, 0.96, s * 1.335, 5.2, 0.18, 0.02);
      H.box('p2', -0.05, 1.05, s * 1.34, 5.4, 0.04, 0.04);
      H.box('rub', -2.96, 0.76, z, 0.03, 0.38, 0.38);
      H.lamp(2.92, 1.24, s * 1.04, 0.09);
      H.tail(-3.04, 1.26, s * 1.16);
      H.hook(-3.04, 0.62, s * 0.82);
    });
    // Low M548 flatbed chassis (-3.04 to +3.04 = 6.08 m hull, plus overhanging missile boxes ~6.4 m)
    H.prism('p', [[2.96, 0.94], [2.42, 0.44], [-2.74, 0.44], [-3.02, 0.64], [-3.02, 1.40], [2.98, 1.40]], -0.94, 0.94, 0.02);
    H.box('p', 0.0, 1.24, 0, 6.06, 0.36, 2.68, 0.03);
    // Armored cab in front (+1.05 to +2.98) with sloped windscreen & armored side panels
    const q = (y, w, a, b) => [[a, y, -w], [a, y, w], [b, y, w], [b, y, -w]];
    H.skin('p', [
      q(1.38, 1.32, 3.00, 1.00),
      q(1.78, 1.30, 2.94, 1.00),
      q(2.26, 1.22, 2.46, 1.04),
      q(2.32, 1.14, 2.38, 1.10),
    ]);
    // Armored cab windshield (sloped glass + central pillar) & side windows
    H.box('gls', 2.71, 2.02, 0, 0.04, 0.42, 1.92, 0, [0, 0, -0.78]);
    both((s) => H.box('gls', 1.88, 1.98, s * 1.26, 0.86, 0.34, 0.03, 0, [s * -0.14, 0, 0]));
    // Optical tracker dome on the cab roof (key Tracked Rapier feature!)
    H.turn(['p2', 'p2', 'gls', 'p2'], 'y', [1.72, 2.32, 0], [[0, 0.34], [0.16, 0.34], [0.34, 0.28], [0.46, 0.14]], 12);
    // Blast shield & generator housing between cab and rear launcher deck
    H.box('p2', 0.72, 1.88, 0, 0.44, 0.92, 2.52, 0.03);
    H.grilleY(1.43, -0.15, 0.48, -1.05, 1.05, 7);
    H.fine(() => {
      H.box('p', 2.72, 2.02, 0, 0.06, 0.46, 0.08, 0, [0, 0, -0.78]);
      H.aerial(1.16, 2.32, 1.04, 2.1);
      H.aerial(1.16, 2.32, -1.04, 2.1);
      H.gear(-3.04, { cable: [0.84, 0.86, 0.14], cans: [[1.18, 0.96]] });
    });

    // Turning Rapier 8-missile launcher mount at the back (tX = -1.28, tY = 1.44)
    T.turn(['pd', 'p2', 'p'], 'y', [0, 0, 0], [[0, 0.78], [0.18, 0.76], [0.54, 0.62], [0.68, 0.50]], 14);
    // Central armored pedestal + surveillance radar dome on top (distinctive mushroom/radome silhouette)
    T.box('p', 0, 0.78, 0, 0.98, 0.66, 0.88, 0.04);
    T.turn(['p2', 'p', 'p3'], 'y', [0, 1.10, 0], [[0, 0.34], [0.12, 0.44], [0.28, 0.42], [0.38, 0.22]], 14);
    // Two large armored 4-missile boxes, one on each side (8 missiles total), pitched slightly upward (+14 deg)
    const ang = 0.24;
    both((s) => {
      // Elevating arm + heavy rectangular armored missile pod
      T.box('p3', 0, 0.86, s * 0.62, 0.44, 0.36, 0.38, 0.02);
      T.box('p2', 0.05, 0.96, s * 1.12, 2.24, 0.66, 0.62, 0.03, [0, 0, ang]);
      // 4 missile nosecones / launch ports per box (2x2 grid)
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (const dy of [-0.15, 0.15]) for (const dz of [-0.15, 0.15]) {
        T.cyl('blk', 'x', 0.05 + ca * 1.12 - sa * dy, 0.96 + sa * 1.12 + ca * dy, s * 1.12 + dz, 0.095, 0.04, 8, 0.095, [0, 0, ang]);
        T.fine(() => T.cyl('wht', 'x', 0.05 + ca * 1.15 - sa * dy, 0.96 + sa * 1.15 + ca * dy, s * 1.12 + dz, 0.055, 0.10, 7, 0.015, [0, 0, ang]));
      }
    });
    return { tX: -1.28, tY: 1.44, muz: [1.18, 1.24] };
  },

  /* Bedford MK 4-tonne 4x4 Army Truck: 6.58 m long, 2.46 m wide, ~3.15 m tall over canvas tilt.
     Flat-fronted forward-control cab, 4 large single off-road tyres, cargo body with canvas cover over bows. */
  bedford_mk(H) {
    both((s) => {
      // 4 large single 12.00x20 tyres (r = 0.54, wheelbase 3.96 m: +1.76 and -2.20)
      H.wheel(1.76, 0.54, s * 0.98, 0.54, 0.32, { rim: 'p3', dish: 0.36, seg: 14 });
      H.wheel(-2.20, 0.54, s * 0.98, 0.54, 0.32, { rim: 'p3', dish: 0.36, seg: 14 });
      // Chassis rails, fuel tank, battery box, mudflaps, headlights, tail lights
      H.box('pd', -0.05, 0.92, s * 0.44, 6.25, 0.22, 0.10, 0.01);
      H.cyl('p2', 'x', -0.25, 0.86, s * 0.86, 0.24, 0.96, 12);
      H.box('rub', -2.86, 0.64, s * 0.98, 0.03, 0.54, 0.42);
      H.box('st', 1.98, 0.72, s * 1.12, 0.56, 0.05, 0.22, 0.01); // cab step
      H.lamp(3.26, 1.18, s * 0.84, 0.11);
      H.tail(-3.26, 1.06, s * 0.96);
      H.hook(-3.26, 0.90, s * 0.46);
      // Drop-side steel cargo bed walls
      H.box('p', -1.04, 1.56, s * 1.18, 4.40, 0.56, 0.06, 0.015);
      H.fine(() => {
        for (let i = 0; i < 6; i++) H.box('p3', 0.92 - i * 0.78, 1.56, s * 1.22, 0.06, 0.58, 0.04, 0.01);
        H.tube('st', [[2.68, 1.72, s * 1.14], [2.74, 1.82, s * 1.38], [2.74, 2.08, s * 1.38]], 0.014, 4);
        H.box('st', 2.74, 1.98, s * 1.40, 0.03, 0.26, 0.16, 0.01); // wing mirror
      });
    });
    // Flat-fronted forward-control Bedford MK cab (+1.38 to +3.24 = 1.86 m long, 2.26 m wide)
    H.box('p2', 3.28, 0.90, 0, 0.14, 0.26, 2.24, 0.025); // front bumper
    const R = (x, w, y0, y1) => [[x, y0, -w], [x, y0, w], [x, y1, w * 0.94], [x, y1, -w * 0.94]];
    H.skin('p', [
      R(1.38, 1.12, 1.02, 2.52),
      R(2.86, 1.13, 1.02, 2.54),
      R(3.16, 1.12, 1.02, 2.46),
      R(3.24, 1.08, 1.04, 1.78),
    ], { cr: 34 });
    // Flat front radiator grille & divided flat windshield
    H.box('blk', 3.245, 1.38, 0, 0.03, 0.42, 1.18);
    H.fine(() => {
      for (let i = 0; i < 6; i++) H.box('p2', 3.26, 1.24 + i * 0.06, 0, 0.03, 0.024, 1.16);
      H.box('p', 3.20, 2.08, 0, 0.06, 0.56, 0.07, 0, [0, 0, 0.12]); // windshield centre pillar
    });
    H.box('gls', 3.19, 2.08, 0, 0.04, 0.52, 1.94, 0, [0, 0, 0.12]);
    both((s) => H.box('gls', 2.24, 2.08, s * 1.13, 0.94, 0.48, 0.03));
    H.hatch(2.05, 2.54, -0.45, 0.30); // cab roof observation hatch
    // Cargo deck, canvas tilt cover (using VEH_US._cover), rear tailgate & spare wheel under bed
    H.box('p2', -1.04, 1.24, 0, 4.44, 0.12, 2.38, 0.02);
    VEH_US._cover(H, 1.16, -3.22, 1.82, 3.12, 1.18);
    H.box('p', -3.26, 1.56, 0, 0.06, 0.56, 2.36, 0.015);
    H.wheel(-0.55, 0.88, -0.82, 0.48, 0.26, { rim: 'p3', dish: 0.2, seg: 10 }); // spare under bed
    H.fine(() => {
      for (const z of [-0.75, 0, 0.75]) H.box('p3', -3.30, 1.56, z, 0.05, 0.52, 0.07, 0.01);
      H.box('pd', -3.28, 0.88, 0, 0.14, 0.16, 0.44, 0.02);
    });
    return { tX: 0, tY: 0, muz: [0, 0] };
  },

  /* Land Rover Series III 109" LWB (3/4-tonne Army GS/FFR): 4.45 m long, 1.68 m wide, 2.05 m tall.
     Boxy bonnet with recessed grille, flat split windshield, canvas tilt over rear body, two tall radio aerials. */
  land_rover(H) {
    both((s) => {
      // 4 tyres 7.50x16 (r = 0.38, wheelbase 2.77 m: +1.36 and -1.41)
      H.wheel(1.36, 0.38, s * 0.70, 0.38, 0.22, { rim: 'p3', dish: 0.28, seg: 12 });
      H.wheel(-1.41, 0.38, s * 0.70, 0.38, 0.22, { rim: 'p3', dish: 0.28, seg: 12 });
      H.box('pd', 0.0, 0.56, s * 0.38, 4.28, 0.14, 0.08, 0.01);
      // Front wings with recessed Series III headlamps
      H.box('p', 1.46, 0.94, s * 0.64, 1.42, 0.42, 0.38, 0.02);
      H.lamp(2.18, 0.94, s * 0.64, 0.09, false);
      // Lower body side panels & front doors
      H.box('p', -0.72, 0.94, s * 0.81, 2.94, 0.64, 0.05, 0.015);
      H.tail(-2.22, 0.84, s * 0.68);
      H.hook(-2.24, 0.56, s * 0.36);
      H.fine(() => {
        H.box('gls', 0.22, 1.46, s * 0.81, 0.72, 0.36, 0.03); // cab side door window
        H.box('p2', 0.22, 1.46, s * 0.82, 0.76, 0.04, 0.03);
        H.box('p3', 0.22, 1.66, s * 0.82, 0.78, 0.04, 0.03);
      });
    });
    // Front bumper, central bonnet & recessed radiator grille
    H.box('pd', 2.24, 0.58, 0, 0.12, 0.14, 1.66, 0.015);
    H.box('p', 1.40, 1.04, 0, 1.38, 0.42, 0.96, 0.03);
    H.box('blk', 2.09, 0.92, 0, 0.03, 0.36, 0.78);
    // Spare wheel mounted flat on the bonnet (classic British Army Land Rover feature!)
    H.turn(['rub', 'rub', 'p3', 'pd'], 'y', [1.42, 1.34, 0], [[-0.09, 0.35], [0.09, 0.35], [0.095, 0.20], [0.04, 0.10]], 12);
    // Cab floor, bulkhead, split flat windshield
    H.box('p2', -0.72, 0.66, 0, 2.96, 0.10, 1.62, 0.02);
    H.box('p', 0.72, 0.96, 0, 0.10, 0.58, 1.64, 0.02);
    H.box('gls', 0.68, 1.50, 0, 0.04, 0.44, 1.46, 0, [0, 0, 0.08]);
    H.fine(() => {
      for (const z of [-0.75, 0, 0.75]) H.box('p', 0.69, 1.50, z, 0.05, 0.48, 0.05, 0, [0, 0, 0.08]);
      H.box('p', 0.66, 1.74, 0, 0.07, 0.06, 1.54);
    });
    // Canvas top over cab & rear load bed (y = 1.24 to 2.04 m) + rear tailgate
    VEH_US._cover(H, 0.64, -2.18, 1.26, 2.04, 0.81);
    H.box('p', -2.20, 0.94, 0, 0.06, 0.58, 1.62, 0.015);
    // TWO tall radio aerials (FFR — Fitted For Radio, classic BAOR Land Rover)
    both((s) => H.aerial(1.94, 1.15, s * 0.76, 2.2));
    return { tX: 0, tY: 0, muz: [0, 0] };
  },
};

/* ============================================================
   PART 5A: BRITISH ARMY AIR CORPS HELICOPTERS (1985)
   Built like ah1 in tools/vehicles/air.js: (H, T, Q, L)
   x = 0 at rotor mast, y = 0 at skid bottoms, metres.
   ============================================================ */
const AIR_UK = {
  /* Westland Lynx AH.1 (TOW): on skids, 4 TOW tubes each side (8 total), roof-mounted TOW sight,
     12.8 m 4-blade main rotor (disc 6.4), fuselage ~11.9 m, height ~3.48 m. */
  lynx_tow(H, T, Q, L) {
    const B = VEH_AIR._body, F = VEH_AIR._foil;
    // Sleek Lynx fuselage & tapering tailboom (x = +4.15 nose to -7.65 tail)
    B(H, 'p', [
      [4.15, 0.78, 1.16, 0.24, 0.3],
      [3.60, 0.56, 1.48, 0.58, 0.4],
      [2.65, 0.48, 2.28, 0.86, 0.55],
      [1.20, 0.46, 2.34, 0.94, 0.65],
      [-1.35, 0.48, 2.34, 0.92, 0.65],
      [-2.35, 0.82, 2.22, 0.68, 0.45],
      [-3.20, 1.24, 2.02, 0.36, 0.25],
      [-5.60, 1.44, 1.90, 0.24, 0.15],
      [-7.45, 1.56, 1.84, 0.15, 0.1],
    ], 12);
    // Forward cockpit wrap-around windshield & side doors
    B(H, 'glass', [
      [3.62, 1.14, 1.48, 0.56, 0.35],
      [2.95, 1.14, 2.18, 0.82, 0.45],
      [2.15, 1.18, 2.28, 0.88, 0.55],
    ], 10, { cr: 26 });
    both((s) => {
      // Side cabin windows & sliding door track
      H.box('glass', 1.45, 1.62, s * 0.94, 0.88, 0.62, 0.04, 0.01);
      H.box('glass', 0.20, 1.62, s * 0.94, 1.12, 0.62, 0.04, 0.01);
      // Tubular landing skids + cross-struts
      H.tube('p3', [[2.45, 0.16, s * 1.02], [2.15, 0.06, s * 1.02], [-1.75, 0.06, s * 1.02]], 0.048, 6);
      for (const x of [1.45, -1.05]) H.tube('p3', [[x, 0.56, s * 0.68], [x, 0.36, s * 0.86], [x, 0.06, s * 1.02]], 0.046, 6);
      // Side TOW missile outrigger beam + FOUR TOW tubes per side (2x2 quad launcher)
      H.box('p3', 0.18, 1.06, s * 1.30, 0.42, 0.14, 0.78, 0.015);
      for (const a of [0, 1]) for (const b of [0, 1]) {
        H.turn(['msl', 'msl', 'blk'], 'x', [0.22, 0.92 + a * 0.24, s * (1.42 + b * 0.24)], [[-0.86, 0.078], [0.86, 0.078], [0.86, 0.065], [0.82, 0.052]], 8);
      }
      for (const x of [-0.30, 0.68]) H.box('p3', x, 1.04, s * 1.54, 0.07, 0.44, 0.46, 0.01);
    });
    // Twin Rolls-Royce Gem turbine cowling on top + twin exhaust ducts
    B(H, 'p', [
      [1.25, 2.24, 2.74, 0.52, 0.55],
      [0.45, 2.24, 2.86, 0.72, 0.55],
      [-1.55, 2.22, 2.82, 0.72, 0.55],
      [-2.55, 2.08, 2.54, 0.52, 0.4],
    ], 10);
    both((s) => {
      H.turn(['bare', 'bare', 'blk'], 'x', [-2.68, 2.38, s * 0.34], [[0.24, 0.21], [-0.26, 0.20], [-0.22, 0.14]], 9);
      H.box('blk', 1.18, 2.48, s * 0.36, 0.24, 0.24, 0.28, 0.02);
    });
    // Roof-mounted Hughes TOW sight above left cockpit (classic Lynx TOW silhouette!)
    H.box('p2', 2.02, 2.48, -0.38, 0.72, 0.42, 0.40, 0.05);
    H.cyl('glass', 'x', 2.38, 2.48, -0.38, 0.13, 0.04, 10);
    H.cyl('gun', 'y', 0, 3.04, 0, 0.12, 0.56, 8); // rotor mast
    // Swept vertical tail fin + half-tailplane on RIGHT side (Lynx AH.1 layout)
    F(H, 'p', [[-6.85, -7.75, 1.72, 0, 0.14], [-7.55, -8.35, 3.38, 0, 0.09]], true);
    F(H, 'p', [[-6.85, -7.50, 1.98, 0.12, 0.09], [-7.00, -7.52, 1.98, 1.15, 0.06]]);
    H.fine(() => {
      H.tube('st', [[2.6, 2.32, 0.4], [2.9, 2.32, 0.4]], 0.015, 4);
      H.box('p2', -4.2, 1.95, 0, 1.4, 0.05, 0.09, 0.01);
      H.cyl('red', 'y', -2.4, 2.64, 0, 0.045, 0.10, 6);
    });
    // 4-blade main rotor, 12.8 m diameter (radius 6.4 m)
    Q.cyl('gun', 'y', 0, 0, 0, 0.24, 0.20, 10);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.35, c = Math.cos(a), s = Math.sin(a);
      Q.box('gun', c * 3.25, 0.04, s * 3.25, 6.0, 0.045, 0.40, 0.01, [0, -a, 0]);
      Q.box('yel', c * 6.26, 0.04, s * 6.26, 0.26, 0.05, 0.405, 0, [0, -a, 0]);
    }
    // 4-blade tail rotor on LEFT side of fin (z < 0), 2.2 m diameter
    L.cyl('gun', 'z', 0, 0, 0, 0.09, 0.22, 8);
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI / 2;
      L.box('gun', 0, 0, -0.09, 2.20, 0.18, 0.03, 0, [0, 0, a]);
    }
    return { s: 0.29, tX: 2.38, tY: 2.48, rX: 0, rY: 3.34, lX: -7.95, lY: 3.06, lZ: -0.14, disc: 6.4 };
  },

  /* Westland/Aerospatiale Gazelle AH.1: large rounded glass nose, sleek tailboom,
     Fenestron tail rotor inside a round shrouded fin, 10.5 m 3-blade main rotor (disc 5.25). */
  gazelle(H, T, Q, L) {
    const B = VEH_AIR._body, F = VEH_AIR._foil;
    // Lower cabin belly & slender tapering tailboom (x = +2.85 to -6.55 = 9.40 m fuselage)
    B(H, 'p', [
      [2.82, 0.72, 1.02, 0.42, 0.2],
      [2.35, 0.56, 1.18, 0.68, 0.25],
      [1.35, 0.52, 1.24, 0.76, 0.3],
      [-0.65, 0.54, 1.88, 0.74, 0.35],
      [-1.55, 0.88, 1.86, 0.52, 0.25],
      [-2.35, 1.18, 1.66, 0.30, 0.15],
      [-4.60, 1.30, 1.58, 0.20, 0.1],
      [-6.05, 1.36, 1.56, 0.15, 0.1],
    ], 12);
    // LARGE egg-shaped glass nose & bubble cabin (signature Gazelle look!)
    B(H, 'glass', [
      [2.85, 0.86, 1.16, 0.40, 0.15],
      [2.35, 0.82, 1.72, 0.68, 0.2],
      [1.55, 0.84, 2.04, 0.76, 0.25],
      [0.45, 0.90, 2.12, 0.76, 0.25],
      [-0.55, 1.00, 2.08, 0.72, 0.25],
    ], 12, { cr: 42 });
    // Cabin roof fairing + Turbomeca Astazou engine pod & long exhaust jetpipe behind mast
    B(H, 'p', [
      [0.85, 1.98, 2.34, 0.46, 0.35],
      [0.10, 1.94, 2.52, 0.54, 0.4],
      [-1.25, 1.82, 2.48, 0.48, 0.35],
      [-2.15, 1.76, 2.28, 0.32, 0.25],
    ], 10);
    H.turn(['bare', 'bare', 'blk'], 'x', [-2.35, 2.02, 0], [[0.32, 0.17], [-0.42, 0.16], [-0.38, 0.11]], 10);
    H.cyl('gun', 'y', 0, 2.74, 0, 0.09, 0.52, 8);
    // Skids & struts
    both((s) => {
      H.tube('p3', [[2.15, 0.14, s * 0.92], [1.90, 0.05, s * 0.92], [-1.35, 0.05, s * 0.92]], 0.042, 6);
      for (const x of [1.15, -0.80]) H.tube('p3', [[x, 0.60, s * 0.58], [x, 0.36, s * 0.78], [x, 0.05, s * 0.92]], 0.040, 6);
      // Horizontal tail stabiliser with small vertical endplate fins
      F(H, 'p', [[-5.15, -5.68, 1.48, s * 0.12, 0.07], [-5.22, -5.66, 1.48, s * 0.96, 0.05]]);
      H.box('p', -5.44, 1.48, s * 0.96, 0.46, 0.36, 0.04, 0.01);
    });
    // FENESTRON round shrouded tail fin: smooth continuous airfoil duct ring + swept upper fin
    const fx = -6.38, fy = 1.62, rIn = 0.37, rOut = 0.55, nS = H.near ? 20 : 10;
    const ductProf = [
      [rIn, 0.0],
      [rIn + 0.035, 0.095],
      [rOut - 0.045, 0.11],
      [rOut, 0.0],
      [rOut - 0.045, -0.11],
      [rIn + 0.035, -0.095],
    ];
    const ductRings = [];
    for (let i = 0; i <= nS; i++) {
      const a = (i % nS) / nS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      ductRings.push(ductProf.map(([r, z]) => [fx + ca * r, fy + sa * r, z]));
    }
    H.skin('p', ductRings, { open: true, cr: 58 });
    // Upper swept fin rising above the Fenestron shroud + small lower bumper skeg
    F(H, 'p', [[-6.02, -6.78, 2.08, 0, 0.14], [-6.58, -7.12, 3.04, 0, 0.08]], true);
    H.box('p', -6.38, 1.00, 0, 0.42, 0.24, 0.06, 0.01);
    H.fine(() => {
      // Cockpit roof observation sight / pillar frames
      H.tube('p2', [[2.35, 1.06, -0.68], [1.55, 2.04, -0.44], [0.45, 2.12, -0.46]], 0.022, 4);
      H.tube('p2', [[2.35, 1.06, 0.68], [1.55, 2.04, 0.44], [0.45, 2.12, 0.46]], 0.022, 4);
      H.turn('uni', 'y', [1.25, 1.56, 0.34], [[-0.28, 0.18], [0, 0.12], [0.16, 0.09]], 7);
      H.turn('uni', 'y', [1.25, 1.56, -0.34], [[-0.28, 0.18], [0, 0.12], [0.16, 0.09]], 7);
    });
    // 3-blade main rotor, 10.5 m diameter (radius 5.25 m)
    Q.cyl('gun', 'y', 0, 0, 0, 0.18, 0.18, 9);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a);
      Q.box('gun', c * 2.68, 0.04, s * 2.68, 4.95, 0.04, 0.30, 0.01, [0, -a, 0]);
      Q.box('yel', c * 5.14, 0.04, s * 5.14, 0.22, 0.045, 0.305, 0, [0, -a, 0]);
    }
    // Fenestron shrouded multi-blade fan inside the round fin
    L.cyl('gun', 'z', 0, 0, 0, 0.11, 0.16, 8);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      L.box('gun', Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0, 0.26, 0.06, 0.025, 0, [0, 0, a]);
    }
    return { s: 0.29, tX: 0, tY: 0, rX: 0, rY: 3.00, lX: fx, lY: fy, lZ: 0, disc: 5.25 };
  },
};

/* ============================================================
   PART 5B: BRITISH ARMY INFANTRY (BAOR, OCTOBER 1985)
   Dress: DPM smock & trousers (uk_smock, painted), 58-pattern webbing
   with square front ammo pouches and rolled poncho/cape at the back,
   black boots, round shallow Mk 4 "turtle" steel helmet with net & scrim.
   Weapons: L1A1 SLR, L7A2 GPMG, Carl Gustav 84 mm, MILAN ATGM (prone),
   Clansman radio + tall aerial (leader).
   ============================================================ */
const INF_UK = (() => {
  const ukAdd = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const ukSub = (a, b) => ukAdd(a, b, -1);
  const ukDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ukLen = (a) => Math.hypot(...a);
  const ukUnit = (a) => { const l = ukLen(a) || 1; return a.map((v) => v / l); };
  const ukCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ukMix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ukHash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

  const ukJoint = (a, b, l1, l2, pole) => {
    const v = ukSub(b, a), D = Math.min(ukLen(v), (l1 + l2) * 0.995), u = ukUnit(v);
    const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const p = ukUnit(ukSub(pole, u.map((q) => q * ukDot(pole, u))));
    return [ukAdd(ukAdd(a, u, k), p, h), ukAdd(a, u, D)];
  };
  const ukLimb = (H, mat, pts, rad, n) => {
    let ref = null;
    return H.skin(mat, pts.map((p, i) => {
      const d = ukUnit(ukSub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      let u = ref ? ukSub(ref, d.map((q) => q * ukDot(ref, d))) : Math.abs(d[2]) > 0.9 ? ukCross(d, [0, 1, 0]) : ukCross(d, [0, 0, 1]);
      u = ukUnit(u); ref = u;
      const w = ukCross(d, u), r = rad[i];
      return Array.from({ length: n }, (_, j) => {
        const a = (j + 0.5) / n * Math.PI * 2;
        return ukAdd(ukAdd(p, u, Math.cos(a) * r), w, Math.sin(a) * r);
      });
    }), { cr: 75 });
  };
  const ukBar = (H, mat, a, b, h, w, up = [0, 1, 0]) => {
    const d = ukUnit(ukSub(b, a));
    let s = ukCross(d, up); if (ukLen(s) < 0.05) s = [0, 0, 1]; s = ukUnit(s);
    const u = ukCross(s, d);
    const R = (p) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => ukAdd(ukAdd(p, u, i * h / 2), s, j * w / 2));
    return H.skin(mat, [R(a), R(b)]);
  };

  const UK_POSE = {
    stand: { hip: [-0.03, 0.96, 0], sh: [0.05, 1.42, 0], head: [0.13, 1.64, 0.03], la: [0.27, 0.10, -0.15], ra: [-0.24, 0.10, 0.17], butt: [0.14, 1.43, 0.15], pitch: 0 },
    kneel: { hip: [-0.12, 0.54, 0], sh: [0.00, 0.99, 0], head: [0.09, 1.21, 0.03], la: [0.34, 0.10, -0.14], ra: [-0.55, 0.12, 0.16], butt: [0.10, 1.00, 0.15], pitch: 0, rk: [0.05, -1, 0.1] },
    prone: { hip: [-0.50, 0.15, 0], sh: [-0.04, 0.25, 0], head: [0.13, 0.40, 0.03], la: [-1.33, 0.09, -0.27], ra: [-1.30, 0.09, 0.30], butt: [0.09, 0.27, 0.15], pitch: 0.02, flat: 1 },
    run: { hip: [-0.02, 0.93, 0], sh: [0.17, 1.36, 0], head: [0.31, 1.56, 0], la: [0.42, 0.16, -0.10], ra: [-0.56, 0.42, 0.11], butt: [0.20, 1.06, 0.22], pitch: 0.42, yaw: -0.75 },
  };

  function ukWeapon(H, role, P, near, flat) {
    const B = (m, a, b, h, w) => ukBar(H, m, P(...a), P(...b), h, w);
    const rod = (m, a, b, r, n = 5) => ukLimb(H, m, [P(...a), P(...b)], [r, r], n);
    if (role === 'at') {
      // Carl Gustav 84 mm L14A1 MAW recoilless rifle: straight tube + wide flared rear Venturi cone + left optical sight
      ukLimb(H, 'uk_msl', [P(-0.56, 0, 0), P(-0.42, 0, 0), P(-0.34, 0, 0), P(0.56, 0, 0)], [0.092, 0.048, 0.052, 0.052], near ? 7 : 5);
      B('uk_gun', [0.06, -0.04, 0], [0.04, -0.14, 0], 0.045, 0.03);
      B('uk_gun', [0.26, -0.04, 0], [0.24, -0.14, 0], 0.045, 0.03);
      if (near) B('uk_gun', [0.06, 0.06, -0.07], [0.22, 0.06, -0.07], 0.06, 0.05);
      return;
    }
    if (role === 'milan') {
      // MILAN ATGM firing post on low tripod resting on y = 0 (always prone)
      const cx = 0.42, cy = 0.34, cz = 0.06;
      // Low 3-leg tripod to ground (y = 0)
      ukLimb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx + 0.30, 0.01, cz]], [0.014, 0.012], 4);
      ukLimb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx - 0.22, 0.01, cz - 0.24]], [0.014, 0.012], 4);
      ukLimb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx - 0.22, 0.01, cz + 0.24]], [0.014, 0.012], 4);
      // Firing post box & optical sight on left
      ukBar(H, 'uk_msl', [cx - 0.14, cy, cz - 0.04], [cx + 0.14, cy, cz - 0.04], 0.14, 0.16);
      // Long 1.26 m MILAN missile launch tube on top of firing post
      ukLimb(H, 'uk_msl', [[cx - 0.52, cy + 0.13, cz + 0.04], [cx + 0.72, cy + 0.13, cz + 0.04]], [0.068, 0.068], near ? 7 : 5);
      if (near) ukBar(H, 'uk_gun', [cx - 0.08, cy + 0.06, cz - 0.14], [cx + 0.16, cy + 0.06, cz - 0.14], 0.08, 0.07);
      return;
    }
    if (role === 'mg') {
      // L7A2 GPMG (FN MAG): wooden/dark butt, long boxy receiver, long barrel, folding bipod, ammo box on left
      B('uk_wood', [0, -0.02, 0], [0.28, 0, 0], 0.10, 0.042);
      B('uk_gun', [0.28, 0, 0], [0.66, 0, 0], 0.095, 0.065);
      rod('uk_gun', [0.66, 0.01, 0], [1.22, 0.01, 0], 0.015, near ? 5 : 4);
      B('uk_msl', [0.40, -0.10, -0.08], [0.56, -0.10, -0.08], 0.14, 0.08);
      for (const s of [-1, 1]) rod('uk_gun', [0.96, flat ? 0 : -0.02, s * 0.01], flat ? [1.00, -0.25, s * 0.14] : [0.68, -0.04, s * 0.025], 0.011, 3);
      if (near) B('uk_gun', [0.34, -0.04, 0], [0.30, -0.14, 0], 0.04, 0.03);
      return;
    }
    // L1A1 SLR (7.62 mm FAL): long, slim battle rifle (~1.14 m), straight 20-rd magazine, long forend & flash hider
    B('uk_gun', [0, -0.035, 0], [0.28, -0.005, 0], 0.095, 0.038);
    B('uk_gun', [0.28, 0, 0], [0.54, 0, 0], 0.075, 0.042);
    B('uk_gun', [0.54, 0.0, 0], [0.82, 0.005, 0], 0.056, 0.042);
    rod('uk_gun', [0.82, 0.005, 0], [1.14, 0.005, 0], 0.012, near ? 5 : 3);
    B('uk_gun', [0.44, -0.03, 0], [0.46, -0.18, 0], 0.058, 0.026); // straight 20-rd mag
    if (near) {
      B('uk_gun', [0.30, -0.03, 0], [0.26, -0.13, 0], 0.035, 0.03);
      B('uk_gun', [0.84, 0, 0], [0.84, 0.065, 0], 0.022, 0.012);
    }
  }

  function build(H, role, pose, seed = 1) {
    const usePose = role === 'milan' ? 'prone' : (UK_POSE[pose] ? pose : 'stand');
    const near = H.near, p = UK_POSE[usePose];
    const rnd = (i) => ukHash2(seed * 1.7 + i, i * 3.1 + 5) - 0.5;
    const U = 'uk_smock', G = 'uk_web';
    const sway = rnd(1) * 0.04, hip = p.hip, sh = ukAdd(p.sh, [0, 0, sway]), head = ukAdd(p.head, [0, 0, sway]);

    // Weapon first, then hands follow it
    const yaw = (p.yaw || 0) + rnd(2) * 0.06;
    const pit = p.pitch + rnd(3) * 0.04 + (role === 'at' && usePose !== 'prone' ? 0.08 : 0);
    const d = [Math.cos(pit) * Math.cos(yaw), Math.sin(pit), Math.cos(pit) * Math.sin(yaw)];
    const s = ukUnit(ukCross(d, [0, 1, 0])), u = ukCross(s, d);
    const at = role === 'at';
    const o = at ? ukAdd(p.butt, [0.0, usePose === 'prone' ? 0.16 : 0.13, 0.04]) : ukAdd(p.butt, [0, 0, sway]);
    const P = (t, y = 0, z = 0) => ukAdd(ukAdd(ukAdd(o, d, t), u, y), s, z);
    ukWeapon(H, role, P, near, p.flat);

    const rh = role === 'milan' ? [0.34, 0.28, 0.02]
      : at ? P(0.06, -0.10)
      : P(role === 'mg' ? 0.34 : 0.28, -0.09);
    const lh = role === 'milan' ? [0.36, 0.30, -0.16]
      : at ? P(0.25, -0.10)
      : role === 'mg' && usePose === 'prone' ? P(0.14, -0.08, -0.04)
      : P(role === 'mg' ? 0.68 : 0.62, -0.05);

    // Body torso (DPM smock)
    const sp = ukSub(sh, hip), up = ukUnit(sp), L = ukLen(sp), zz = [0, 0, 1], fw = ukUnit(ukCross(up, zz));
    const N = near ? 7 : 5;
    const sec = (t, w, dp, off = 0) => Array.from({ length: N }, (_, i) => {
      const a = (i + 0.5) / N * Math.PI * 2;
      return ukAdd(ukAdd(ukAdd(hip, up, t * L), fw, Math.cos(a) * dp + off), zz, Math.sin(a) * w);
    });
    H.skin(U, near
      ? [sec(-0.22, 0.13, 0.11), sec(-0.04, 0.185, 0.14), sec(0.26, 0.172, 0.13), sec(0.66, 0.198, 0.142, 0.01), sec(0.94, 0.20, 0.125), sec(1.12, 0.11, 0.08)]
      : [sec(-0.20, 0.14, 0.11), sec(0.22, 0.175, 0.132), sec(0.88, 0.205, 0.13), sec(1.12, 0.08, 0.08)], { cr: 75 });

    const on = (t, f, z) => ukAdd(ukAdd(ukAdd(hip, up, t * L), fw, f), zz, z);
    const box = (m, t, f, z, h, l, w) => ukBar(H, m, on(t, f, z), ukAdd(on(t, f, z), up, h), l, w, fw);

    // Arms
    for (const [k, h] of [[-1, lh], [1, rh]]) {
      const a = ukAdd(ukAdd(sh, up, -0.03), zz, k * 0.20);
      const [e, w] = ukJoint(a, h, 0.29, 0.27, usePose === 'prone' ? [0.1, -1, k * 0.7] : [-0.15, -1, k * 0.75]);
      ukLimb(H, U, near ? [ukAdd(a, up, 0.035), e, ukMix(e, w, 0.93)] : [ukAdd(a, up, 0.03), e, ukMix(e, w, 0.93)], [0.072, 0.056, 0.038], near ? 5 : 4);
      const hd = ukUnit(ukSub(w, e));
      ukBar(H, 'skin', ukAdd(w, hd, -0.03), ukAdd(w, hd, 0.065), 0.058, 0.048);
    }

    // Legs & black DMS boots
    for (const [k, a0] of [[-1, p.la], [1, p.ra]]) {
      const a = ukAdd(hip, [0, p.flat ? 0 : -0.02, k * 0.095]);
      const pole = p.flat ? [0, -0.25, k] : k > 0 && p.rk ? p.rk : [1, 0.15, k * 0.22];
      const [kn, an] = ukJoint(a, a0, 0.45, 0.45, pole), bt = 0.72, top = ukMix(kn, an, bt);
      ukLimb(H, U, near ? [a, kn, ukMix(kn, an, bt + 0.04)] : [a, kn, ukMix(kn, an, bt + 0.04)], [0.10, 0.07, 0.065], near ? 5 : 4);
      ukLimb(H, 'uk_boot', [top, an], [0.055, 0.050], near ? 5 : 4);
      const sn = ukUnit(ukSub(an, kn)), down = p.flat || (k > 0 && (p.rk || usePose === 'run'));
      const f = down ? ukUnit(ukAdd(sn, [0.15, -0.9, 0])) : [0.99, 0, k * 0.1];
      const heel = down ? sn : [0, -1, 0], q = ukAdd(an, heel, 0.045);
      ukBar(H, 'uk_boot', ukAdd(q, f, -0.07), ukAdd(q, f, 0.19), 0.09, 0.085, heel);
    }

    // Head & ROUND, SHALLOW Mk 4 "turtle" steel helmet with net and scrim (distinct from US PASGT!)
    const hy = p.yaw ? 0 : rnd(4) * 0.4, c = Math.cos(hy), sn = Math.sin(hy), tip = p.flat ? -0.05 : 0.06;
    const hp = (x, y, z) => { const X = x - y * tip, Y = y - x * tip; return ukAdd(head, [X * c - z * sn, Y, X * sn + z * c]); };
    ukLimb(H, 'skin', [ukAdd(sh, up, 0.02), ukAdd(head, [-0.03, -0.04, 0])], [0.065, 0.058], near ? 5 : 4);
    const hr = (list, m, k) => H.skin(m, list.map(([y, l, w, x = 0]) => Array.from({ length: k }, (_, i) => {
      const a = (i + 0.5) / k * Math.PI * 2;
      return hp(x + Math.cos(a) * l, y, Math.sin(a) * w);
    })), { cr: 75 });
    hr(near ? [[-0.12, 0.055, 0.048, 0.02], [-0.02, 0.098, 0.076, 0.005], [0.06, 0.095, 0.075]] : [[-0.12, 0.06, 0.05, 0.02], [0.05, 0.10, 0.076]], 'skin', near ? 6 : 5);
    // Mk 4 "turtle" helmet: wide horizontal flared brim (no ear-flaps!), shallow rounded dome
    hr(near
      ? [[0.032, 0.168, 0.158, 0.0], [0.058, 0.150, 0.142, 0.0], [0.105, 0.128, 0.122, 0.0], [0.144, 0.082, 0.078, 0.0], [0.156, 0.028, 0.026, 0.0]]
      : [[0.035, 0.168, 0.158, 0.0], [0.098, 0.132, 0.126, 0.0], [0.154, 0.045, 0.042, 0.0]],
      'uk_helm', near ? 8 : 6);
    // Helmet net band & scrim foliage tufts (broken-up silhouette on near version)
    if (near) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.3;
        const p0 = hp(Math.cos(a) * 0.135, 0.068, Math.sin(a) * 0.128);
        const p1 = hp(Math.cos(a) * 0.162, 0.092, Math.sin(a) * 0.154);
        ukBar(H, i % 2 ? 'uk_scrim' : 'net', p0, p1, 0.038, 0.046);
      }
    }

    // 58-pattern webbing: belt, square front ammo pouches, rear kidney pouches + rolled poncho/cape at the back
    if (near) H.skin(G, [sec(0.05, 0.188, 0.146), sec(0.17, 0.184, 0.142)], { cr: 75 });
    if (!p.flat) {
      // Classic 58-pattern big square front ammo pouches (distinctive rectangular blocks on chest/waist)
      for (const z of [-0.11, 0.11]) box(G, 0.02, 0.15, z, 0.17, 0.085, 0.11);
    }
    if (role === 'leader') {
      // Clansman PRC-351/352 radio pack on back + tall whip aerial
      box('uk_web2', 0.24, -0.21, 0, 0.34, 0.13, 0.26);
      const q = on(0.95, -0.21, -0.09);
      ukLimb(H, 'blk', [q, ukAdd(q, [-0.04, 0.52, 0]), ukAdd(q, [-0.12, 1.02, 0])], [0.007, 0.006, 0.004], 3);
    } else {
      // 58-pattern kidney pouches + iconic ROLLED PONCHO/CAPE horizontally across the small of the back!
      const cL = on(0.06, -0.20, -0.17), cR = on(0.06, -0.20, 0.17);
      ukLimb(H, 'uk_web2', [cL, cR], [0.068, 0.068], near ? 6 : 4);
      if (near) {
        box(G, 0.22, -0.19, -0.08, 0.16, 0.10, 0.12);
        box(G, 0.22, -0.19, 0.08, 0.16, 0.10, 0.12);
      }
    }
  }

  return { build };
})();




