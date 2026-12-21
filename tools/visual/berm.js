const bermGeo = (() => {
  const A = 44, B = 9, pos = [], col = [], idx = [], fresh = new THREE.Color(0x5f4831), dark = new THREE.Color(0x3b2c1f), turf = new THREE.Color(0x55652e), c = new THREE.Color();
  for (let i = 0; i <= A; i++) { const a = -Math.PI + i / A * 2 * Math.PI, open = 1 - smooth(2.45, 2.95, Math.abs(a)), front = 0.62 + 0.38 * Math.cos(a), lump = vnoise(a * 2.6 + 20, 3) - 0.5;
    for (let j = 0; j <= B; j++) { const t = j / B, n = vnoise(a * 5 + 40, t * 4) - 0.5, r = 1.42 + t * (1.0 + 0.45 * lump) + n * 0.10;
      const h = (t < 0.34 ? smooth(0, 0.34, t) : 1 - smooth(0.34, 1, t)) * (0.50 * front + 0.15) * (1 - 0.55 * Math.exp(-a * a * 22)) * (1 + lump * 0.7) * open + n * 0.12 * open * Math.sin(Math.PI * t);
      pos.push(Math.cos(a) * r * 1.28, h - 0.13, Math.sin(a) * r * 0.98);
      c.copy(fresh).lerp(dark, Math.min(1, Math.max(0, 0.45 - t + n * 0.9))).lerp(turf, smooth(0.72, 1, t + n * 0.35) * 0.75); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; idx.push(k, k + 1, k + B + 1, k + 1, k + B + 2, k + B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(A / 2) * (B + 1) + 3) < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } g.setIndex(idx); g.computeVertexNormals(); }
  return g; })();