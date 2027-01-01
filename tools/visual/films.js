/* ============================================================
   CALMER FILMS (1 Jan 2027): one thought per picture. Whoever shoots back does so in the picture you are already looking at; in the enemy's turn the camera does not
   fly up to the map between two fights, but goes straight to the next one, and a second fight for the same platoon stays with that platoon.
   CF.home = where the map camera was before the first film of a chain.
   ============================================================ */
const CF = { home: null, tm: 0, on: null, back: null };
const cfChain = () => S.phase === 'enemy' || AUTO, cfView = () => CF.home || camAnim && camAnim === CF.back && { ...CF.back.to } || { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };
/* the film is over: fly back to the map, or wait a moment in case another fight follows */
async function cfEnd(save, sm, on) {
  camGoal = null; CF.on = on; if (!cfChain()) { CF.home = null; flyTo(save, 0.9 / sm); await wait(500); return; }
  CF.home = save; clearTimeout(CF.tm); CF.tm = setTimeout(() => cfGo(), 1100 / sm); await wait(140);
}
/* back to the map's height, over (x, z) if something else happens there */
function cfGo(x, z) { const h = CF.home; if (!h) return false; flyTo(x === undefined ? h : { ...h, tx: x, tz: z }, 1 / Math.min(2, spd())); CF.back = camAnim; return true; }
/* still looking at this platoon from the film before? */
const cfStill = (b) => !!CF.home && CF.on === b && b.u.alive && Math.hypot(b.x - cam.tx, b.z - cam.tz) < 9;
const cfHit = (x, y, z) => houseTop(x, z, 0.5) > y - 0.4;
/* no house on the way from here to the new place of the camera */
function cfClear(to) { const c = camera.position, D = to.dist * cur.distMul, q = Math.atan2(Math.sin(to.yaw - cam.yaw), Math.cos(to.yaw - cam.yaw)), d0 = Math.hypot(c.x - cam.tx, c.z - cam.tz); for (let i = 1; i <= 10; i++) { const k = i / 10, a = cam.yaw + q * k, r = d0 + (D - d0) * k; if (cfHit(cam.tx + (to.tx - cam.tx) * k + Math.cos(a) * r, c.y, cam.tz + (to.tz - cam.tz) * k + Math.sin(a) * r)) return false; } return true; }
/* a cut inside one place is a short move of the camera instead */
function cfDur(to, dur) { if (dur > CUT || camAnim) return dur; const t = Math.abs(Math.atan2(Math.sin(to.yaw - cam.yaw), Math.cos(to.yaw - cam.yaw))); if (Math.hypot(to.tx - cam.tx, to.tz - cam.tz) < 10 && t < 1.25 && cam.dist < 24 && cfClear(to)) { to.yaw = cam.yaw + Math.atan2(Math.sin(to.yaw - cam.yaw), Math.cos(to.yaw - cam.yaw)); return 0.9 / Math.min(2, spd()); } return dur; }
/* the camera flies along behind a jet, and a little beside it */
function cfChase(j) {
  const f = j.film; if (!f) return; if (f.stop && j.d > f.stop) return; const g = j.g.position, k = Math.min(1, j.d / j.L); camAnim = null; cam.tx = g.x + j.ux * 2.5; cam.tz = g.z + j.uz * 2.5; cam.dist = f.dist; cam.yaw = Math.atan2(-j.uz, -j.ux) + f.side * (0.75 - 0.5 * k); cam.pitchOff = f.pitch; cam.lift = g.y - groundY - 1.6;
}
