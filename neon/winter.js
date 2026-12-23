/* Winter war (Autumn Forge, Hof Gap, January 1985 — REFORGER 85 "Central Guardian").
   Contract: handoff/NEON_WINTER_BRIEF.md. Preview in neon/winter.html.
   Metres, y up, ground at y = 0, front facing +z, outward-wound BufferGeometries (no uv). */

// Part 1: Snow paint GLSL (at most 2 calls to lt_noise(vec2), no loops, no textures, no dFdx).
// wp is in map units (1 unit = 12.5 m), amount in [0, 1].
export const SNOW_GLSL = /* glsl */`vec3 snowCoat(vec3 c, vec3 n, vec3 wp, float amount) {
  float amt = clamp(amount, 0.0, 1.0);
  if (amt <= 0.001) return c;
  // Two low-frequency world-space noise calls (smooth at 800 m, no shimmer)
  float nDrift = lt_noise(wp.xz * 0.55 + vec2(wp.y * 0.25, -wp.y * 0.15));
  float nGrain = lt_noise(wp.xz * 2.10 + vec2(3.7, 8.2) + wp.y * 0.40);
  float up = max(n.y, 0.0);
  // Snow lies on upward surfaces, thins out on slopes steeper than 45 degrees (cos 45 = 0.707)
  float slopeMask = smoothstep(0.48, 0.82, up + (nDrift - 0.5) * 0.14);
  // Walls stay bare except for a faint wind-blown dusting on ledges
  float ledgeDust = smoothstep(0.20, 0.56, up) * 0.20 * amt * nGrain;
  // Wind-blown patchy transition: 0.3 = light dusting with grass/tiles showing, 1.0 = closed cover
  float patchCov = smoothstep(1.05 - amt * 1.35, 1.35 - amt * 1.15, nDrift * 0.65 + nGrain * 0.35 + up * 0.45);
  float cover = clamp(max(slopeMask * patchCov * smoothstep(0.0, 0.85, amt), ledgeDust), 0.0, 1.0);
  cover = mix(cover, slopeMask, smoothstep(0.75, 1.0, amt) * 0.85);
  // Fresh snow ~0.80 linear, slightly cool-blue in hollows and wind-shaded dips
  float hollow = clamp(1.0 - nDrift * 0.85 - max(0.0, n.y - 0.85) * 1.4, 0.0, 1.0);
  vec3 snowCol = mix(vec3(0.80, 0.815, 0.835), vec3(0.70, 0.755, 0.835), hollow * 0.55);
  snowCol *= 0.96 + 0.06 * nGrain;
  return mix(c, snowCol, cover);
}`;

// Part 2: Worn vehicle winter whitewash GLSL (at most 2 calls to lt_noise(vec2), no loops).
// lp is in metres in the vehicle's own local space; side 0 = US, side 1 = Soviet.
// UNSURE: exact GSFG Soviet winter whitewash coverage in Jan 1985 combat — peacetime exercises
// rarely applied full lime wash; modeled as broad brushed bands over 4BO green per Soviet field manuals,
// while US REFORGER 85 vehicles used white chalk/MERDC winter patches over part of the pattern.
export const WHITEWASH_GLSL = /* glsl */`vec3 whitewash(vec3 c, vec3 lp, vec3 n, float side, float seed) {
  float isSU = step(0.5, side);
  // Keep tracks, wheels, running gear (low y), dark tires/rubber, and undersides unpainted
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float bodyMask = smoothstep(0.58, 1.05, lp.y) * smoothstep(-0.25, 0.15, n.y) * smoothstep(0.035, 0.075, lum);
  if (bodyMask <= 0.001) return c;
  vec2 sOff = vec2(seed * 7.31, seed * 13.17);
  // Two noise calls: broad pattern (bands/patches) + brush wear / edge rub-through
  vec2 pPat = mix(lp.xz * 0.48 + vec2(lp.y * 0.35), vec2(lp.z * 0.28 + lp.y * 0.42, lp.x * 0.22 - lp.y * 0.30), isSU);
  float nPat = lt_noise(pPat + sOff);
  float nBrush = lt_noise(vec2(lp.z * 2.4 + lp.x * 1.9, lp.y * 1.6) + sOff * 1.7);
  // US (side 0): white replaces part of the camouflage pattern (~45-55% coverage)
  // SU (side 1): broad brushed diagonal/horizontal chalk bands (~65-75% coverage)
  float covUS = smoothstep(0.42, 0.58, nPat) * (0.62 + 0.38 * nBrush);
  float covSU = smoothstep(0.26, 0.54, nPat * 0.72 + nBrush * 0.38) * (0.70 + 0.30 * nBrush);
  float cov = mix(covUS, covSU, isSU);
  // Rubbed-through edges where crew boots/brush scrape off chalk (steep horizontal edges & lower hull)
  float edgeWear = smoothstep(0.70, 0.96, abs(n.x) * abs(n.z) * 2.4 + (1.0 - smoothstep(0.85, 1.45, lp.y)) * 0.55);
  cov *= (1.0 - edgeWear * 0.55) * bodyMask;
  // Chalky worn lime/whitewash (muted ~0.72 linear, slightly warm-grey dirty tone)
  vec3 washCol = mix(vec3(0.68, 0.69, 0.67), vec3(0.76, 0.77, 0.76), nBrush);
  return mix(c, washCol, clamp(cov, 0.0, 0.88));
}`;

