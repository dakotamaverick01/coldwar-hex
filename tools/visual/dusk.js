/* ============================================================
   THE HOUR MOVES ON (1 Jan 2027): a battle that starts in the afternoon ends at dusk. The light goes a little lower every turn; the weather of the battle (SKY) still counts on top.
   DAY: mission -> how far it gets, 1 = the sun is going down behind the hills and the windows are lit.
   ============================================================ */
const DAY = { 3: 1, 9: 1, 14: 1, 21: 0.85, 26: 0.9 };
const DAY_END = { sunEl: 5.5, sunCol: [1.0, 0.43, 0.20], sunI: 4.4, hemiSky: [0.42, 0.46, 0.72], hemiGnd: [0.32, 0.26, 0.26], hemiI: 2.2, fogCol: [0.62, 0.48, 0.50], zenith: [0.10, 0.14, 0.36], horizon: [0.88, 0.44, 0.28], exposure: 3.0, bloom: 0.32 };
function dayTo(secs) {
  const a = DAY[G.mission.id]; if (!a || naval()) return false; if (!skyLook || skyLook.id !== G.mission.id) skyLook = { id: G.mission.id, k: JSON.parse(JSON.stringify({ cover: 0, rain: 0, snow: 0, cloud: 0.4, ...cur })) };
  const d = skyLook.day = skyLook.day || skyLook.k, t = Math.min(1, (G.turn - 1) / Math.max(1, G.maxTurn - 1)), f = a * t ** 1.25, to = { ...d }; if (WINTER) f > 0.5 && (to.dusk = 1);
  for (const q in DAY_END) { const e = WINTER && MISSION_LOOK[27][q] !== undefined ? MISSION_LOOK[27][q] : DAY_END[q]; to[q] = Array.isArray(e) ? e.map((v, i) => d[q][i] + (v - d[q][i]) * f) : d[q] + (e - d[q]) * f; }
  to.sunAz = d.sunAz + (WINTER ? 24 : 16) * f; to.dusk = smooth(0.5, 0.95, f); skyLook.k = to; skyTo(G.sky, secs); return true;
}
