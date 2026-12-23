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
