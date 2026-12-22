const bermGeo = (() => {      // a fighting position scraped by a dozer: spoil banked in front and at the sides, bare trodden earth inside, open at the back. Colour: r height in the bank, g turf, b hollow; a fades the rim into the field
  const A = 40, rows = [0.0, 0.62, 1.12, 1.30, 1.46, 1.64, 1.86, 2.12, 2.42], prof = [0, 0, 0.02, 0.34, 0.86, 1.0, 0.66, 0.24, 0.0], pos = [], col = [], idx = [];
  for (let i = 0; i <= A; i++) { const a = -Math.PI + i / A * 2 * Math.PI, side = 1 - smooth(1.20, 1.95, Math.abs(a)), lump = vnoise(a * 2.4 + 20, 3) - 0.5, lip = 1 - 0.5 * Math.exp(-a * a * 16);
    rows.forEach((r0, j) => { const n = vnoise(Math.cos(a) * 3 + 40 + j, Math.sin(a) * 3 + 11) - 0.5, r = r0 * (1 + (j > 3 ? 0.16 * lump + 0.10 * n : 0.05 * n)), h = prof[j] * (0.30 + 0.13 * lump + 0.12 * n) * side * lip;
      pos.push(Math.cos(a) * r * 1.30, h - (j < 3 ? 0.005 : 0) , Math.sin(a) * r * 0.98);
      col.push(prof[j] * side, j < 3 ? 0 : smooth(1.42, 2.0, r0) * 0.95 + 0.6 * n, j < 3 ? 1 : 0, j === 8 ? 0 : j === 7 ? 0.35 + 0.5 * side : j < 3 ? (0.38 + 0.5 * side) * (0.75 + 0.5 * n) : 0.25 + 0.75 * side); }); }
  const B = rows.length; for (let i = 0; i < A; i++) for (let j = 0; j < B - 1; j++) { const k = i * B + j; idx.push(k, k + B, k + 1, k + 1, k + B, k + B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(A / 2) * B + 6) < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } g.setIndex(idx); g.computeVertexNormals(); }
  return g; })();
