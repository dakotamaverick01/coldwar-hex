
/* ============================================================
   14. CAMERA: drag to turn, pinch to zoom, swoop low when close
   ============================================================ */
const cam = { yaw: 1.75, pitchOff: 0, dist: 120, tx: 0, tz: 4, lift: 0 };      // lift: look this far above the ground (aircraft)
let camAnim = null;
const DMIN = 4, DMAX = MAPJ.bay ? 400 : 240;      // over open water you may stand further back
function autoPitch(dist) { const t = smooth(0, 1, (dist - DMIN) / (240 - DMIN)); return mix(0.1, cur.pitchMax, Math.pow(t, 0.7)); }
/* the pitch at which the camera stands clear of hills and woods: the wanted one, or steeper */
function clearPitch(tx, tz, ty, yaw, dist, pitch) {
  for (let it = 0; it < 40; it++) {
    const cp = Math.cos(pitch), px = tx + Math.cos(yaw) * cp * dist, pz = tz + Math.sin(yaw) * cp * dist, py = ty + Math.sin(pitch) * dist;
    let clear = py > height(px, pz) + 0.6 + 1.8 * forestAmount(px, pz) && py > houseTop(px, pz, 0.5) + 0.4;      // not in the ground, the treetops or a house
    for (let f = 0.25; clear && f < 0.95; f += 0.25) clear = mix(py, ty, f) > height(mix(px, tx, f), mix(pz, tz, f)) + 0.3;
    if (clear || pitch > 1.3) break;
    pitch += 0.03;
  }
  return pitch;
}
let groundY = standY(cam.tx, cam.tz), camPitchUsed = 0.5;
function updateCamera(dt) {
  twoFingerStep();
  if (fling.on && !camAnim) { cam.tx += fling.vx * dt; cam.tz += fling.vz * dt; const k = Math.exp(-dt * 5); fling.vx *= k; fling.vz *= k; if (Math.hypot(fling.vx, fling.vz) < 0.5) fling.on = false; }
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt / camAnim.dur);
    const e = camAnim.t < 0.5 ? 4 * camAnim.t ** 3 : 1 - Math.pow(-2 * camAnim.t + 2, 3) / 2;
    for (const k of ['yaw', 'pitchOff', 'dist', 'tx', 'tz', 'lift']) cam[k] = mix(camAnim.from[k], camAnim.to[k], e);
    if (camAnim.t >= 1) camAnim = null;
  }
  cam.tx = Math.max(-BOARD.hx, Math.min(BOARD.hx, cam.tx)); cam.tz = Math.max(-BOARD.hz, Math.min(BOARD.hz, cam.tz));
  cam.dist = Math.max(DMIN, Math.min(DMAX, cam.dist));
  { const up = standY(cam.tx, cam.tz) - groundY; groundY += up * Math.min(1, dt * Math.max(4, Math.abs(up) * 1.5)); }      // in the mountains it has to keep up with long climbs
  const ty = groundY + 0.3 + cam.lift;
  const dist = cam.dist * cur.distMul;
  const pitch = clearPitch(cam.tx, cam.tz, ty, cam.yaw, dist, Math.max(0.04, Math.min(1.35, autoPitch(cam.dist) + cam.pitchOff)));
  let px, py, pz;
  camPitchUsed += (pitch - camPitchUsed) * Math.min(1, dt * 5);
  { const cp = Math.cos(camPitchUsed);
    px = cam.tx + Math.cos(cam.yaw) * cp * dist; pz = cam.tz + Math.sin(cam.yaw) * cp * dist;
    py = Math.max(ty + Math.sin(camPitchUsed) * dist, height(px, pz) + 0.5); }
  camera.position.set(px, py, pz);
  camera.lookAt(cam.tx, ty, cam.tz);
  // the shadow box follows what you are looking at, snapped to its own pixel grid so it does not shimmer
  const half = Math.max(16, Math.min(80, cam.dist * 0.5));
  const stp = (2 * half) / 2048;
  const sx = Math.round(cam.tx / stp) * stp, sz = Math.round(cam.tz / stp) * stp;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 400 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(sx, groundY, sz);
  sun.position.copy(sunDir).multiplyScalar(160).add(sun.target.position);
}
function flyTo(to, dur = 1.6) { camAnim = { t: 0, dur, from: { ...cam }, to: { ...cam, lift: 0, ...to } }; }
const VIEWS = {
  over: { dist: 120, pitchOff: 0, tx: 0, tz: 4, yaw: 1.75 },
  low:  { dist: 15, pitchOff: -0.08, tx: BX, tz: BZ - 1.5, yaw: 1.05 },
};
document.getElementById('vOver').addEventListener('click', () => flyTo(VIEWS.over, 2.2));
document.getElementById('vLow').addEventListener('click', () => flyTo(VIEWS.low, 2.2));
const gridBtn = document.getElementById('vGrid');
let gridOn = true;
gridBtn.addEventListener('click', () => { gridOn = !gridOn; gridBtn.classList.toggle('on', gridOn); });

const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
function pickGround(clientX, clientY) {
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  let prev = 0;
  for (let t = 0.3; t < 700; t += 0.3 + t * 0.012) {
    const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t;
    if (y < standY(x, z)) {
      let lo = prev, hi = t;
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; (o.y + d.y * m < standY(o.x + d.x * m, o.z + d.z * m)) ? hi = m : lo = m; }
      return new THREE.Vector3(o.x + d.x * hi, o.y + d.y * hi, o.z + d.z * hi);
    }
    prev = t;
  }
  return null;
}
let touchHeld = false, touchFade = 0;
function showHexAt(p) { if (p) { U.uTouch.value.copy(p); touchHeld = true; } }

const pointers = new Map();
let lastPinch = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  camAnim = null; lastPinch = null;
  if (pointers.size === 1) showHexAt(pickGround(e.clientX, e.clientY));
  hideHint();
});
/* map-app gestures (the owner 21 Dec): one finger slides the map (the ground stays under the finger), pinch zooms,
   two-finger twist turns, two fingers dragged up/down together tilt. A flick keeps sliding a little. */
const _pl = new THREE.Vector3();
function groundAtY(clientX, clientY, y) {          // where the finger's ray meets a flat plane at height y
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  if (d.y > -0.02) return null;                      // looking at the sky: no grab
  const t = (y - o.y) / d.y; return _pl.set(o.x + d.x * t, y, o.z + d.z * t).clone();
}
let grab = null, fling = { vx: 0, vz: 0, t: 0 };
canvas.addEventListener('pointerdown', () => {
  fling.vx = fling.vz = 0;
  if (pointers.size === 1) { const [p] = [...pointers.values()]; const g = pickGround(p.x, p.y); grab = g ? { y: g.y } : null; }
  else grab = null;
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const ox = p.x, oy = p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) {
    if (grab) {
      const a = groundAtY(ox, oy, grab.y), b = groundAtY(p.x, p.y, grab.y);
      if (a && b) {
        let mx = a.x - b.x, mz = a.z - b.z; const cap = cam.dist * 0.25, m = Math.hypot(mx, mz);
        if (m > cap) { mx *= cap / m; mz *= cap / m; }
        cam.tx += mx; cam.tz += mz;
        const now = performance.now(), dt = Math.max(8, now - (fling.t || now - 16)) / 1000;
        fling.vx = fling.vx * 0.5 + (mx / dt) * 0.5; fling.vz = fling.vz * 0.5 + (mz / dt) * 0.5; fling.t = now;
      }
    }
    showHexAt(pickGround(e.clientX, e.clientY));
  } else if (pointers.size === 2) touchHeld = false;   // two fingers are handled once per frame in twoFingerStep()
});
// iOS sends each finger's move separately, so judge the two-finger gesture once per frame from both fingers together
function twoFingerStep() {
  if (pointers.size !== 2) { lastPinch = null; return; }
  const [a, b] = [...pointers.values()];
  const dist = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
  if (lastPinch) {
    const dyA = a.y - lastPinch.ay, dyB = b.y - lastPinch.by;
    let twist = ang - lastPinch.ang; twist = Math.atan2(Math.sin(twist), Math.cos(twist));
    const zoom = lastPinch.dist / Math.max(dist, 1);
    const together = dyA * dyB > 0 && Math.min(Math.abs(dyA), Math.abs(dyB)) > 0.6 * Math.max(Math.abs(dyA), Math.abs(dyB));
    if (together && Math.abs(dist - lastPinch.dist) < 0.5 * Math.abs(dyA + dyB) / 2) {
      cam.pitchOff = Math.max(-0.35, Math.min(0.45, cam.pitchOff + (dyA + dyB) / 2 * 0.004));   // drag up = tilt toward the horizon (as in Apple Maps)
    } else {
      cam.dist *= zoom;
      cam.yaw -= twist;
    }
  }
  lastPinch = { dist, ang, ay: a.y, by: b.y };
}
const endPointer = (e) => { pointers.delete(e.pointerId); lastPinch = null; if (pointers.size === 0) { touchHeld = false; if (grab && performance.now() - fling.t < 120) fling.on = true; grab = null; } else grab = null; };
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); camAnim = null; cam.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

const hint = document.getElementById('hint');
let hintGone = false;
function hideHint() { if (!hintGone) { hintGone = true; hint.style.opacity = 0; } }
setTimeout(hideHint, 9000);

/* ============================================================
   15. SIZE, RESOLUTION AND THE FRAME LOOP
   ============================================================ */
const MAX_PR = Math.min(window.devicePixelRatio || 1, 2);
let pr = FIXED_PR || MAX_PR;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(pr); renderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const W = Math.floor(w * pr), H = Math.floor(h * pr);
  rtScene.setSize(W, H);
  const qw = Math.max(1, Math.floor(W / 4)), qh = Math.max(1, Math.floor(H / 4));
  rtA.setSize(qw, qh); rtB.setSize(qw, qh);
  downMat.uniforms.uTexel.value.set(1 / W, 1 / H);
  post.uniforms.uRes.value.set(W, H);
  smoke.material.uniforms.uPx.value = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
}
addEventListener('resize', resize);
resize();

const stats = document.getElementById('stats');
const frameMs = [], sceneInfo = { calls: 0, tris: 0 };
let lastT = performance.now(), lastAdjust = lastT, lastDrop = -1e9, lastUp = -1e9, upWait = 20000, frames = 0;
const tags = [[document.getElementById('tag0'), bridgeLabelPos], [document.getElementById('tag1'), villageLabelPos], [document.getElementById('tag2'), farmLabelPos]];
window.__lt = { U, pickGround, lodRefs, lots, forestAmount, roadDistAt, riverDist, slopeAt, waterY, nearLot, flyTo, VIEWS, cam, height, standY, VIL, MAPJ, BX, BZ, BOARD, showHexAt: (x, z) => { U.uTouch.value.set(x, height(x, z), z); touchHeld = true; touchFade = 1; },
  hideHex: () => { touchHeld = false; touchFade = 0; }, setGrid: (on) => { gridOn = on; gridBtn.classList.toggle('on', on); },
  stats: () => ({ avgMs: frameMs.reduce((a, b) => a + b, 0) / Math.max(1, frameMs.length), pr, frames,
    trees: treeSpots.spruce.length + treeSpots.broad.length, calls: sceneInfo.calls, tris: sceneInfo.tris, terrainTris: window.__terrainTris, detailTrees: lodActive.size, detailTris: lodTris, props: window.__propCounts, houses: houses.length, halfFloat: canHalf }),
  snapLook: () => {} };
let sizeDue = false;
const gridTarget = () => (gridOn ? 1 : 0);
/* 30 pictures a second, evenly spaced: the phone draws half as much, stays cooler and has room for the heavy moments. Links with ?pr= (the test scripts, which step time themselves) draw every time. */
let lastDraw = -1e9;
function frame(t) {
  if (!FIXED_PR && t - lastDraw < 29) return;      // 29, not 25: iPhones time pictures in steps of 8.3 ms, and 25 ms steps let 36 a second through just when the phone was busy (24 Dec)      // the screen offers 60 a second: every second one is passed over
  lastDraw = t;
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastT) / 1000);
  frameMs.push(now - lastT); if (frameMs.length > 60) frameMs.shift();
  lastT = now; frames++;
  if (sizeDue) { sizeDue = false; resize(); }      // sizing wipes the picture: do it just before drawing, never just after (that showed one blank frame each time)
  U.uTime.value += dt;
  applyLook();
  touchFade += ((touchHeld ? 1 : 0) - touchFade) * Math.min(1, dt * (touchHeld ? 8 : 1.6));
  U.uTouchAmt.value = touchFade;
  U.uGridAll.value += (gridTarget() - U.uGridAll.value) * Math.min(1, dt * 6);
  updateCamera(dt);
  gameTick(dt);
  updateTreeLOD(now);
  sky.position.copy(camera.position);

  renderer.setRenderTarget(rtScene);
  renderer.render(scene, camera);
  sceneInfo.calls = renderer.info.render.calls; sceneInfo.tris = renderer.info.render.triangles;
  downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtA);
  for (let i = 0; i < 2; i++) {
    blurMat.uniforms.tSrc.value = rtA.texture; blurMat.uniforms.uDir.value.set(1.6 / rtA.width, 0); fsPass(blurMat, rtB);
    blurMat.uniforms.tSrc.value = rtB.texture; blurMat.uniforms.uDir.value.set(0, 1.6 / rtA.height); fsPass(blurMat, rtA);
  }
  fsPass(post, null);

  for (const [el, wp] of tags) {
    const p = wp.clone().project(camera);
    if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05 || cam.dist < 12) { el.style.display = 'none'; continue; }
    el.style.display = 'block';
    el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -120%)`;
  }

  if (!FIXED_PR && now - lastAdjust > 1100 && frameMs.length >= 60) {
    const late = frameMs.slice(-30).filter((m) => m > 38).length, shaky = frameMs.filter((m) => m > 38).length > 3, was = lastDrop;      // counted, not averaged: one long hitch is no reason to change anything
    // hold the 30 a second: first a little less sharpness, then fewer detailed trees. In that order: on the builder's iPhone (24 Dec, tools/speedtest/cost.js) a step of sharpness wins a lot and all the trees together next to nothing
    if (late >= 8 && pr > 1.5) { pr = Math.max(1.5, pr - 0.25); sizeDue = true; lastAdjust = lastDrop = now; }
    else if (late >= 8 && lodScale > 0.5) { lodScale = Math.max(0.5, lodScale * 0.7); lodLast.t = -1; lastAdjust = lastDrop = now; }
    else if (late >= 8 && pr > 1.25) { pr = 1.25; sizeDue = true; lastAdjust = lastDrop = now; }
    else if (!shaky && now - lastDrop > upWait && now - lastAdjust > 6000) {   // steady for a while: try a step back up
      if (lodScale < 1) { lodScale = Math.min(1, lodScale * 1.4); lodLast.t = -1; lastAdjust = lastUp = now; }
      else if (pr < MAX_PR) { pr = Math.min(MAX_PR, pr + 0.25); sizeDue = true; lastAdjust = lastUp = now; }
    }
    if (lastDrop !== was && now - lastUp < 8000) upWait = Math.min(240000, upWait * 3);      // the step up was too much: wait longer before the next try, or it would dip again and again
  }
  if (frames % 15 === 0) {
    const avg = frameMs.reduce((a, b) => a + b, 0) / frameMs.length;
    stats.textContent = `${Math.round(1000 / avg)} fps · sharpness ${pr.toFixed(2)}x · trees ${Math.round(lodScale * 100)}%`;
  }
}
renderer.setAnimationLoop(frame);
window.__lt.pause = () => renderer.setAnimationLoop(null);
window.__lt.resume = () => { lastT = performance.now(); renderer.setAnimationLoop(frame); };
</script>
</body>
</html>
