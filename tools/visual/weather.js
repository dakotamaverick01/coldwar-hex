/* One look per mission: time of day, sun, haze, cloud, rain. The sun comes from its true compass side for the hour
   (-z on this map is east-north-east, so morning light falls toward you and evening light comes over your shoulder). */
const LOOK_BASE = LOOKS.D;
const MISSION_LOOK = {
  1: { t: 8 * 60 + 30 },
  2: { t: 6 * 60 + 40, sunEl: 9, sunAz: -50, sunCol: [1.0, 0.60, 0.33], sunI: 6.4, hemiSky: [0.44, 0.52, 0.78], hemiGnd: [0.40, 0.30, 0.24], hemiI: 1.7, fogCol: [0.80, 0.68, 0.64], fogDens: 0.0012, hA: 0.010, hB: 0.8, hH: 0.8, patchy: 0.8, zenith: [0.17, 0.27, 0.54], horizon: [1.0, 0.71, 0.52], exposure: 2.70, bloom: 0.26, cover: 0.03 },
  3: { t: 16 * 60 + 30, sunEl: 17, sunAz: 58, sunCol: [1.0, 0.70, 0.40], sunI: 6.8, hemiSky: [0.44, 0.55, 0.82], hemiI: 1.8, fogCol: [0.80, 0.70, 0.60], zenith: [0.13, 0.27, 0.56], horizon: [0.96, 0.78, 0.60], exposure: 2.75, bloom: 0.22, cover: 0 },
  4: { t: 11 * 60, sunEl: 32, sunAz: 8, sunCol: [1.0, 0.95, 0.88], sunI: 3.9, hemiSky: [0.60, 0.68, 0.82], hemiGnd: [0.38, 0.36, 0.28], hemiI: 2.1, fogCol: [0.62, 0.69, 0.77], zenith: [0.24, 0.36, 0.56], horizon: [0.66, 0.73, 0.82], cloud: 0.5, cover: 0.09, wind: 1.9 },
  5: { t: 7 * 60 + 10, sunEl: 30, sunAz: -42, sunCol: [0.86, 0.92, 1.0], sunI: 1.5, hemiSky: [0.62, 0.70, 0.80], hemiGnd: [0.32, 0.32, 0.30], hemiI: 2.7, fogCol: [0.50, 0.56, 0.61], fogDens: 0.0014, hA: 0.004, hB: 0.9, zenith: [0.33, 0.38, 0.45], horizon: [0.52, 0.58, 0.63], exposure: 2.81, sat: 1.12, contrast: 1.15, cloud: 0, cover: 0.40, rain: 1, wind: 1.7, gain: [0.98, 1.0, 1.03] },
  6: { t: 17 * 60 + 15, sunEl: 7, sunAz: 78, sunCol: [1.0, 0.42, 0.20], sunI: 3.6, hemiSky: [0.36, 0.42, 0.76], hemiGnd: [0.30, 0.24, 0.26], hemiI: 1.9, fogCol: [0.58, 0.46, 0.54], fogDens: 0.0005, zenith: [0.08, 0.11, 0.32], horizon: [0.98, 0.52, 0.34], exposure: 3.03, bloom: 0.36, cover: 0.02, dusk: 1 },
};
for (const [a, b] of [[8, 6], [9, 3], [10, 4], [11, 2], [12, 5]]) MISSION_LOOK[a] = { ...MISSION_LOOK[b] };      // the battles around Hof keep the hour and weather of the Saale battles they replace in the campaign
MISSION_LOOK[8].hemiSky = [0.44, 0.45, 0.62]; MISSION_LOOK[8].hemiI = 2.6; MISSION_LOOK[12].sunI = 0.8; MISSION_LOOK[12].hemiI = 3.1; MISSION_LOOK[12].hA = 0.0016;      // less blue in the shade, so the runway and roads read as asphalt at dusk, not purple; under rain cloud there is hardly any sun shadow
MISSION_LOOK[11].fogDens = 0.0007; MISSION_LOOK[11].hA = 0.006;      // thinner mist over the town, so the houses read from above
for (const [a, b] of [[13, 2], [14, 3], [15, 4], [16, 1], [17, 6]]) MISSION_LOOK[a] = { ...(MISSION_LOOK[b] || {}) };
MISSION_LOOK[17].hemiSky = [0.44, 0.45, 0.62]; MISSION_LOOK[17].hemiI = 2.6; MISSION_LOOK[13].fogDens = 0.0009; MISSION_LOOK[13].hA = 0.004;
MISSION_LOOK[20] = { t: 6 * 60 + 50, sunEl: 8, sunAz: -62, sunCol: [1.0, 0.66, 0.40], sunI: 5.6, hemiSky: [0.46, 0.55, 0.76], hemiGnd: [0.40, 0.33, 0.27], hemiI: 1.9, fogCol: [0.70, 0.66, 0.66], fogDens: 0.00045, hA: 0.0016, hB: 0.8, hH: 0.8, patchy: 0.8, contrast: 1.16, zenith: [0.17, 0.29, 0.52], horizon: [0.96, 0.74, 0.58], exposure: 2.6, bloom: 0.2, cover: 0.12, cloud: 0.2 };      // dawn over the Baltic
MISSION_LOOK[21] = { ...MISSION_LOOK[3], t: 15 * 60 + 40, sunEl: 15, sunAz: 62, sunCol: [1.0, 0.76, 0.50], sunI: 5.8, fogDens: 0.0005, contrast: 1.12, cover: 0.08, cloud: 0.35, exposure: 2.6 };      // the afternoon of the same day
MISSION_LOOK[22] = { ...MISSION_LOOK[20], t: 9 * 60 + 10, sunEl: 24, sunAz: -38, sunCol: [0.94, 0.95, 1.0], sunI: 3.6, hemiSky: [0.56, 0.64, 0.76], hemiGnd: [0.36, 0.34, 0.30], hemiI: 2.3, fogCol: [0.62, 0.67, 0.72], fogDens: 0.0006, zenith: [0.30, 0.37, 0.46], horizon: [0.70, 0.75, 0.80], contrast: 1.12, exposure: 2.5, bloom: 0.12, cover: 0.42, cloud: 0.7 };      // a grey morning, the day after
MISSION_LOOK[23] = { ...MISSION_LOOK[20], t: 5 * 60 + 10 };      // the same dawn, out in the bay
MISSION_LOOK[24] = { t: 11 * 60 + 20, sunEl: 11, sunAz: 148, sunCol: [1.0, 0.78, 0.58], sunI: 4.8, hemiSky: [0.46, 0.60, 0.92], hemiGnd: [0.44, 0.50, 0.62], hemiI: 1.5, fogCol: [0.60, 0.70, 0.86], fogDens: 0.00035, hA: 0.0012, hB: 0.8, hH: 0.8, zenith: [0.17, 0.32, 0.64], horizon: [0.86, 0.80, 0.82], exposure: 1.9, sat: 1.08, contrast: 1.12, bloom: 0.14, cover: 0.10, cloud: 0.18 };      // Troms in November: the sun barely clears the mountains at noon
/* Chapter 3, Norway in November: the airfield at dawn, the fjord under a low sun, the last airfield after sunset */
MISSION_LOOK[25] = { ...MISSION_LOOK[24], t: 8 * 60 + 20, sunEl: 7, sunAz: 122, sunCol: [1.0, 0.60, 0.40], sunI: 4.6, hemiSky: [0.46, 0.56, 0.90], hemiI: 1.6, fogCol: [0.66, 0.64, 0.78], zenith: [0.16, 0.26, 0.56], horizon: [1.0, 0.72, 0.60], exposure: 2.1, bloom: 0.2, cover: 0.04 };
MISSION_LOOK[26] = { ...MISSION_LOOK[24], t: 13 * 60 + 10, sunEl: 10, sunAz: -150, sunCol: [1.0, 0.72, 0.48], sunI: 4.9, cloud: 0.3, cover: 0.06 };
MISSION_LOOK[27] = { ...MISSION_LOOK[24], t: 15 * 60 + 40, sunEl: 6, sunAz: -112, sunCol: [0.86, 0.62, 0.72], sunI: 2.6, hemiSky: [0.40, 0.50, 0.92], hemiGnd: [0.36, 0.40, 0.58], hemiI: 1.8, fogCol: [0.44, 0.48, 0.70], fogDens: 0.0005, zenith: [0.08, 0.13, 0.34], horizon: [0.78, 0.56, 0.62], exposure: 2.3, bloom: 0.26, cover: 0.04, dusk: 1, snowSky: { fogCol: [0.29, 0.35, 0.49], horizon: [0.33, 0.39, 0.53], zenith: [0.17, 0.22, 0.34], fogDens: 0.0026 } };
function missionLook(id) {
  const k = { ...LOOK_BASE, cloud: 0.30, cover: 0, rain: 0, dusk: 0, ...(MISSION_LOOK[id] || {}) };
  Object.assign(cur, JSON.parse(JSON.stringify(k)));
  U.uCloud.value = k.cloud; U.uCover.value = k.cover; U.uDusk.value = k.dusk; U.uRainy.value = k.rain; post.uniforms.uRain.value = k.rain; post.uniforms.uSnow.value = k.snow || 0;
}
