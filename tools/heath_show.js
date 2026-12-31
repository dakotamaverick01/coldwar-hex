/* The three tanks in the fog (mission 31, turn 2): dark Chieftains without names or signs, coming closer while you decide. Drawn only during the question. */
let shapes3 = null;
function heathShapes(on) {
  if (!on) { if (shapes3) { for (const m of shapes3.list) scene.remove(m); shapes3 = null; } return; }
  if (!HEATH || shapes3) return; const o = spotOf(-12, -1), dark = new THREE.MeshBasicMaterial({ color: 0x2b2d2c, transparent: true, opacity: 0.72, fog: false }), list = [];
  for (const [dx, dz] of [[-6, 1.5], [0.5, -2], [7, 0.5]]) { const g = makeMem({ type: 'CHIEF', ty: R.TYPES.CHIEF, side: 'US' }, 0).g; g.traverse((q) => { if (q.isMesh) { q.material = dark; q.castShadow = q.receiveShadow = false; } }); g.position.set(o.x + dx, standY(o.x + dx, o.z + dz), o.z + dz); g.rotation.y = -Math.PI / 2; scene.add(g); list.push(g); }
  shapes3 = { list }; const mine = shapes3; let t = performance.now(); const step = (n) => { if (shapes3 !== mine) return; const dt = Math.min(0.1, (n - t) / 1000); t = n; for (const g of list) if (g.position.z < o.z + 9) { g.position.z += dt * 0.7; g.position.y = standY(g.position.x, g.position.z); } requestAnimationFrame(step); }; requestAnimationFrame(step);
}
