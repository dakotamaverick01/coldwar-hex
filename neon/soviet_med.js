/* ============================================================
   SOVIET ARMY AMBULANCE (UAZ-452A "Bukhanka"), 1965-1985
   Plain script for tools/vehicles/kit.js (no import/export).
   Metres, x forward, y up, z right, ground at y = 0.
   Length 4.36 m, width 1.94 m, height 2.09 m, wheelbase 2.30 m.
   Ceilings: 7,500 triangles near, 1,000 far.
   ============================================================ */
const VEH_MED = {
  /* UAZ-452A 4x4 Military Ambulance: rounded one-box van body, flat forward-control nose,
     two round headlights, split windshield, side windows, right-side door step, double rear doors,
     high off-road clearance, Soviet army green ('p', 'p2') with red cross on white disc on both sides and rear. */
  uaz452(H, T) {
    const lr = (f) => { f(1); f(-1); };
    const xF = 1.20, xR = -1.10; // wheelbase = 2.30 m

    /* ---------- 1. Running gear: 4 wheels, solid axles, chassis rails, fuel tanks ---------- */
    lr((s) => {
      // 8.40-15 off-road tyres (r = 0.39 m, width = 0.22 m)
      H.wheel(xF, 0.39, s * 0.74, 0.39, 0.22, { rim: 'p3', dish: 0.28, seg: 14 });
      H.wheel(xR, 0.39, s * 0.74, 0.39, 0.22, { rim: 'p3', dish: 0.28, seg: 14 });
      // Main ladder chassis rails (high ground clearance)
      H.box('pd', 0.02, 0.49, s * 0.38, 4.10, 0.14, 0.08, 0.01);
      // Dark wheel-well recesses inside the body skirt
      H.box('blk', xF, 0.64, s * 0.80, 0.86, 0.28, 0.34);
      H.box('blk', xR, 0.64, s * 0.80, 0.86, 0.28, 0.34);
      // Rear mudflaps behind rear wheels
      H.box('rub', -1.56, 0.42, s * 0.76, 0.025, 0.30, 0.26);
      // Side fuel tanks tucked between axles
      H.box('p2', 0.05, 0.48, s * 0.68, 0.82, 0.20, 0.22, 0.02);

      H.fine(() => {
        // Leaf springs and shock mounts
        H.box('st', xF, 0.42, s * 0.44, 0.92, 0.05, 0.06);
        H.box('st', xR, 0.42, s * 0.44, 1.02, 0.05, 0.06);
        // Subtle wheel arch lip flares around front and rear wheels
        for (const wx of [xF, xR]) {
          H.box('p2', wx, 0.86, s * 0.96, 0.72, 0.04, 0.03, 0.008);
          H.box('p2', wx + 0.42, 0.72, s * 0.96, 0.05, 0.26, 0.03, 0.008, [0, 0, 0.34]);
          H.box('p2', wx - 0.42, 0.72, s * 0.96, 0.05, 0.26, 0.03, 0.008, [0, 0, -0.34]);
        }
      });
    });

    // Solid front and rear axles + central driveshaft
    H.cyl('pd', 'z', xF, 0.39, 0, 0.05, 1.44, 8);
    H.cyl('pd', 'z', xR, 0.39, 0, 0.05, 1.44, 8);
    H.fine(() => {
      H.cyl('pd', 'x', 0.05, 0.42, 0, 0.035, 2.30, 6);
      H.cyl('pd', 'y', xF, 0.39, 0.14, 0.12, 0.18, 8);  // front diff housing
      H.cyl('pd', 'y', xR, 0.39, -0.10, 0.13, 0.19, 8); // rear diff housing
      // Exhaust pipe exiting under left rear corner
      H.tube('st', [[-0.2, 0.42, -0.25], [-1.35, 0.42, -0.45], [-2.06, 0.38, -0.58]], 0.026, 5);
    });

    /* ---------- 2. Rounded "Bukhanka" van body (4.36 m long, 1.94 m wide, 2.09 m tall) ---------- */
    // Cross-section ring builder: (xBot, xBelt, xTop, xRoof, wScale)
    const ring = (xB, xM, xT, xR2, ws = 1) => [
      [xB, 0.56, -0.84 * ws],
      [xB + (xM - xB) * 0.4, 0.72, -0.95 * ws],
      [xM, 1.22, -0.97 * ws],
      [xT, 1.76, -0.87 * ws],
      [(xT + xR2) * 0.5, 1.98, -0.71 * ws],
      [xR2, 2.09, -0.42 * ws],
      [xR2, 2.09, 0.42 * ws],
      [(xT + xR2) * 0.5, 1.98, 0.71 * ws],
      [xT, 1.76, 0.87 * ws],
      [xM, 1.22, 0.97 * ws],
      [xB + (xM - xB) * 0.4, 0.72, 0.95 * ws],
      [xB, 0.56, 0.84 * ws],
    ];
    H.skin('p', [
      ring(-2.08, -2.09, -2.06, -1.96, 0.95), // rear rounded bevel
      ring(-2.00, -2.02, -1.98, -1.86, 1.00), // rear body corner
      ring(1.80, 1.82, 1.74, 1.62, 1.00),     // front body corner
      ring(2.04, 2.08, 1.93, 1.80, 0.96),     // front nose face
      ring(2.10, 2.12, 1.96, 1.84, 0.82),     // flat front cap
    ], { cr: 42 });

    // Subtle rain gutter along the roof edge and side swage line (near only)
    H.fine(() => {
      lr((s) => {
        H.box('p2', -0.06, 1.82, s * 0.86, 3.84, 0.03, 0.04, 0.008); // roof drip rail
        H.box('p2', -0.06, 1.22, s * 0.975, 3.86, 0.045, 0.02, 0.005); // beltline rib
        H.box('p3', -0.06, 0.92, s * 0.965, 3.80, 0.03, 0.018);       // lower swage line
      });
    });

    /* ---------- 3. Front face: bumper, radiator grille, round headlights, split windshield ---------- */
    // Front steel bumper (reaches x = +2.18 m -> total length 4.36 m with rear bumperettes at -2.18 m)
    H.box('p2', 2.13, 0.56, 0, 0.10, 0.15, 1.86, 0.02);
    // Recessed central radiator grille
    H.box('blk', 2.11, 0.94, 0, 0.03, 0.24, 0.72);
    H.fine(() => {
      for (let i = 0; i < 4; i++) {
        H.box('p2', 2.125, 0.86 + i * 0.052, 0, 0.022, 0.02, 0.68);
      }
      // Front bumperettes / tow eyes
      lr((s) => {
        H.box('pd', 2.15, 0.56, s * 0.44, 0.08, 0.19, 0.07, 0.012);
        H.box('st', 2.13, 0.45, s * 0.44, 0.08, 0.05, 0.05);
      });
    });

    // Two iconic round headlights + front turn signals
    lr((s) => {
      H.lamp(2.09, 0.97, s * 0.63, 0.105, false);
      H.fine(() => {
        // Small round indicator / sidelight above outboard of each headlight
        H.cyl('lens', 'x', 2.09, 1.13, s * 0.71, 0.038, 0.04, 8);
        // Front corner grab handle / mirror arm
        H.tube('st', [
          [1.68, 1.38, s * 0.93],
          [1.76, 1.44, s * 1.08],
          [1.76, 1.66, s * 1.08],
          [1.68, 1.72, s * 0.89],
        ], 0.011, 4);
        H.box('st', 1.76, 1.56, s * 1.10, 0.03, 0.22, 0.13, 0.008); // wing mirror
      });
    });

    // Split two-piece flat windshield leaning back to match front nose (~0.27 rad)
    const wsRot = [0, 0, 0.27];
    lr((s) => {
      H.box('gls', 2.005, 1.52, s * 0.39, 0.03, 0.42, 0.68, 0, wsRot);
    });
    H.fine(() => {
      // Windshield rubber surround & central vertical pillar
      H.box('p', 2.015, 1.52, 0, 0.04, 0.46, 0.06, 0, wsRot);
      H.box('blk', 2.01, 1.73, 0, 0.03, 0.03, 1.46, 0, wsRot);
      H.box('blk', 1.995, 1.31, 0, 0.03, 0.03, 1.50, 0, wsRot);
      // Windshield wipers
      lr((s) => {
        H.box('blk', 2.03, 1.44, s * 0.36, 0.015, 0.28, 0.018, 0, [0.42, 0, 0.27]);
      });
      // Front roof-brow medical blackout / searchlight on driver side + central air vent
      H.cyl('p2', 'x', 1.88, 2.00, -0.46, 0.065, 0.10, 10);
      H.cyl('lens', 'x', 1.935, 2.00, -0.46, 0.052, 0.02, 10);
      H.box('p2', 1.35, 2.085, 0, 0.22, 0.05, 0.36, 0.012);
    });

    /* ---------- 4. Side windows, side door step, and side Red Cross on white disc ---------- */
    // Side window tilt matches body tumblehome: (0.97 - 0.87) / (1.76 - 1.22) = 0.185 rad
    const winTilt = 0.185;
    const winZ = 0.918;
    lr((s) => {
      // Cab front door window
      H.box('gls', 1.22, 1.52, s * winZ, 0.66, 0.40, 0.03, 0, [s * winTilt, 0, 0]);
      // Medical compartment side windows (mid + rear)
      H.box('gls', 0.18, 1.53, s * winZ, 0.72, 0.38, 0.03, 0, [s * winTilt, 0, 0]);
      H.box('gls', -0.96, 1.53, s * winZ, 0.72, 0.38, 0.03, 0, [s * winTilt, 0, 0]);

      H.fine(() => {
        // Vertical window divider bars (vent pane on cab door, sliding sash on medical windows)
        H.box('blk', 1.44, 1.52, s * (winZ + 0.008), 0.025, 0.40, 0.02, 0, [s * winTilt, 0, 0]);
        H.box('blk', 0.18, 1.53, s * (winZ + 0.008), 0.025, 0.38, 0.02, 0, [s * winTilt, 0, 0]);
        H.box('blk', -0.96, 1.53, s * (winZ + 0.008), 0.025, 0.38, 0.02, 0, [s * winTilt, 0, 0]);
        // Cab door seam & door handle
        H.box('blk', 0.80, 1.18, s * 0.96, 0.016, 1.18, 0.016);
        H.box('st', 0.92, 1.16, s * 0.98, 0.12, 0.03, 0.03, 0.006);
      });

      // Red cross on a white disc on BOTH sides (visible near and far, clear of both wheel arches)
      H.cyl('wht', 'z', -0.28, 1.00, s * 0.968, 0.24, 0.016, H.near ? 18 : 10);
      H.box('red', -0.28, 1.00, s * 0.978, 0.32, 0.10, 0.012);
      H.box('red', -0.28, 1.00, s * 0.978, 0.10, 0.32, 0.012);
    });

    // Right side (z > 0) medical entry door seams, handle, and STEP UNDER THE SIDE DOOR
    H.box('st', 0.20, 0.37, 0.90, 0.72, 0.045, 0.22, 0.008); // side door step (near & far)
    H.fine(() => {
      // Brackets holding the side step to the chassis sill
      H.box('pd', -0.08, 0.48, 0.84, 0.04, 0.22, 0.04);
      H.box('pd', 0.48, 0.48, 0.84, 0.04, 0.22, 0.04);
      // Side entry door vertical seams, hinges and handle
      H.box('blk', 0.62, 1.18, 0.96, 0.016, 1.16, 0.016);
      H.box('blk', -0.22, 1.18, 0.96, 0.016, 1.16, 0.016);
      H.box('st', 0.50, 1.16, 0.98, 0.12, 0.03, 0.03, 0.006);
      // Left-side fuel filler cap
      H.cyl('pd', 'z', 0.30, 0.76, -0.955, 0.055, 0.03, 8);
    });

    /* ---------- 5. Rear face: double rear doors, windows, Red Cross disc, step, lights, hook ---------- */
    // Double rear doors: two rear windows + vertical center door seam + outer seams
    lr((s) => {
      H.box('gls', -2.075, 1.53, s * 0.36, 0.03, 0.38, 0.54);
      // Split rear bumperettes reaching x = -2.18 m
      H.box('p2', -2.13, 0.56, s * 0.66, 0.10, 0.14, 0.50, 0.018);
      // Rear tail / brake lights
      H.tail(-2.09, 0.86, s * 0.78);
      H.fine(() => {
        // Outer rear door seams and external hinges
        H.box('blk', -2.095, 1.20, s * 0.72, 0.015, 1.22, 0.016);
        H.box('pd', -2.11, 1.52, s * 0.73, 0.04, 0.08, 0.05, 0.008);
        H.box('pd', -2.11, 0.94, s * 0.73, 0.04, 0.08, 0.05, 0.008);
        // Rear bumper grab handles
        H.tube('st', [
          [-2.09, 1.14, s * 0.82],
          [-2.14, 1.14, s * 0.82],
          [-2.14, 1.38, s * 0.82],
          [-2.09, 1.38, s * 0.82],
        ], 0.012, 4);
      });
    });

    // Center vertical seam between double rear doors + handle
    H.box('blk', -2.095, 1.20, 0, 0.016, 1.22, 0.018);
    H.fine(() => {
      H.box('st', -2.115, 1.18, 0.08, 0.035, 0.11, 0.03, 0.006); // rear door handle
      // Rear boarding step & licence plate bracket
      H.box('st', -2.13, 0.45, 0, 0.12, 0.04, 0.56, 0.008);
      H.box('blk', -2.10, 0.68, -0.34, 0.02, 0.16, 0.24);
    });
    // Rear tow pintle hook
    H.hook(-2.11, 0.54, 0);

    // Red cross on a white disc on the BACK (visible near and far!)
    H.cyl('wht', 'x', -2.105, 0.98, 0, 0.24, 0.016, H.near ? 18 : 10);
    H.box('red', -2.115, 0.98, 0, 0.012, 0.32, 0.10);
    H.box('red', -2.115, 0.98, 0, 0.012, 0.10, 0.32);

    /* ---------- 6. Roof details (near only): mushroom vents & radio aerial ---------- */
    H.fine(() => {
      for (const rx of [-0.25, -1.30]) {
        H.cyl('p2', 'y', rx, 2.11, 0, 0.13, 0.045, 10);
      }
      H.aerial(1.10, 1.98, 0.62, 1.35, 0.10);
    });

    return { tX: 0, tY: 0 };
  },
};
