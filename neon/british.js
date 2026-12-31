/* ============================================================
   BRITISH ARMY OF THE RHINE (BAOR), OCTOBER 1985
   Plain script for tools/vehicles/kit.js (no import/export).
   Metres, x forward, y up, z right, ground at y = 0.
   Turret T has its own zero point on the turret ring.
   ============================================================ */
Object.assign(VMAT, {
  uk_smock: [0x505a3c, 1],
  uk_web: [0x4c4d34, 0],
  uk_helm: [0x3c442d, 0],
  uk_scrim: [0x4c5433, 0],
  uk_wood: [0x5b3b22, 0],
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
};
