/* Town buildings for Autumn Forge. Contract and jobs: handoff/NEON_TOWN_BRIEF.md. Look at it in neon/town_lab.html.
   All sizes are metres. P(x, y, z): x along the building (length L), z across it (width B), y up, ground at y = 0. +z is the street side. */

// Every kind this file can build. `house` is a worked example: replace it, and add the rest.
export const KINDS = ['house'];

// Shell: walls, roof, chimney. Always drawn, for every building on the map.
export function buildShell(K, o) {
  const { BT, BF, lin } = K, { L, B, r } = o;
  const wall = lin([0xd9d2bf, 0xcdb98c, 0xbfb8a8][Math.floor(r(1) * 3)]), dark = lin(0x3a2c22), roof = lin(0x8a5648);
  const H = 5.6, ov = 0.4, t = Math.tan(48 * Math.PI / 180), Hr = H + B / 2 * t, He = H - ov * t, xr = L / 2 + ov, zr = B / 2 + ov, sl = zr / Math.cos(48 * Math.PI / 180);
  K.walls(L, B, -2, 0.4, BT.STONE, 0, 0, lin(0x8f887a), dark);                                              // plinth: starts below ground, because the ground slopes
  K.walls(L, B, 0.4, H, 20, BF.WIN, BF.WIN, wall, dark, 0.4);                                                // 20 = our own paint, see PAINT below
  for (const s of [1, -1]) K.tri([s * L / 2, H, s * B / 2], [s * L / 2, H, -s * B / 2], [s * L / 2, Hr, 0], [0, H], [B, H], [B / 2, Hr], wall, [20, B, 0, H], dark);
  for (const s of [1, -1]) K.quad([-s * xr, He, s * zr], [s * xr, He, s * zr], [s * xr, Hr, 0], [-s * xr, Hr, 0], [0, 0], [2 * xr, 0], [2 * xr, sl], [0, sl], roof, [BT.TILE, 2 * xr, 0, 0], dark);
}

// Extras: drawn on top of the shell, only for the dozen or so houses closest to the camera. Never repeat a shell face here.
export function buildExtras(K, o) {
  const { BT, lin } = K, { L, B } = o, c = lin(0x9a958a), d = lin(0x3a2c22);
  K.box(0, 0, B / 2 + 0.5, 1.6, 0.4, 1.0, BT.STONE, c, d);                                                   // doorstep: centre x, bottom y, centre z, then size x, y, z
}

/* Our own wall and roof paint, run per pixel after the game's own (tools/world_buildings.js, GLSL_BUILDING), for material types 20 to 39 only.
   Ready to use: w = metres along and up the face, t = type, len = face length, fl = flags, sb = height where this storey starts, yy = w.y - sb,
   c = colour so far, starts as the vertex colour (write your result here), vTimber = second colour, nz = soft noise 0..1, fw = metres per pixel,
   det = 1 near .. 0 far (fine lines), det2 = the same for windows, bHas(fl, 1.0) = has windows, lt_hash(vec2), lt_noise(vec2). */
export const PAINT = /* glsl */`
  if (t < 20.5) {                                      // plain plaster with windows, 2.6 m storeys
    c *= 0.9 + 0.14 * nz;
    float st = floor(yy / 2.6), v = yy - st * 2.6, n = max(1.0, floor(len / 2.6)), sp = len / n, u = abs(fract(w.x / sp) - 0.5) * sp;
    float win = bHas(fl, 1.0) * step(0.0, yy) * (1.0 - smoothstep(0.5 - fw, 0.5 + fw, u)) * smoothstep(0.85 - fw, 0.85 + fw, v) * (1.0 - smoothstep(2.1 - fw, 2.1 + fw, v));
    c = mix(c, vec3(0.03, 0.04, 0.05), win * det2);
  }
`;
