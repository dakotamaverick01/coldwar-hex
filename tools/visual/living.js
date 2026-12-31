/* ============================================================
   LIVING BATTLEFIELD (23 Dec): a distant war on the horizon, wet roads that mirror, markings and bare steel on the vehicles,
   and film bars with a caption in the battle camera. Wired in by tools/visual/living.py; the rumble is in tools/sound.js.
   ============================================================ */
Object.assign(U, {
  uLvF: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },      // flashes on the horizon: direction x, z, strength
  uLvB: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)) },     // the six vehicles nearest the camera, for the mirror in wet roads: x, z, heading, height
  uLvS: { value: [1, 1, 1, 1, 1, 1] },                                                    // ... and their size, 1 = a tank
  uLvAmb: { value: new THREE.Vector3(0.2, 0.25, 0.3) }, uLvZen: U.uZenith, uLvHor: U.uHorizon, uLvR: U.uRainy, uDecal: { value: null },
});
/* ---- painted markings, one picture for all vehicles. MB.mark in tools/vehicles/kit.js looks them up by name ---- */
{ const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d');
  const draw = () => {
    g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [name, [x, y, w, h]] of Object.entries(LV_MARKS)) {
      const cx = x + w / 2, cy = y + h / 2;
      if (name === 'star') { g.fillStyle = '#0c0d0b'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.197 : 0.5) * w, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(cx + Math.cos(a) * r, cy + 6 + Math.sin(a) * r); } g.fill(); continue; }
      if (name === 'cross') { for (const [c, k] of [['#e6e4da', 0], ['#0e0f0d', 12]]) { g.fillStyle = c; const a = w * 0.36, f = w * 0.23; for (let q = 0; q < 4; q++) { g.save(); g.translate(cx, cy); g.rotate(q * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 0.10 + k * 0.7, 0); g.quadraticCurveTo(-w * 0.12 + k * 0.7, -a * 0.75, -f + k, -w * 0.5 + k); g.lineTo(f - k, -w * 0.5 + k); g.quadraticCurveTo(w * 0.12 - k * 0.7, -a * 0.75, w * 0.10 - k * 0.7, 0); g.fill(); g.restore(); } } continue; }
      const plate = name[1] === '-' && name[0] === 'Y'; g.fillStyle = plate ? '#d9d8d0' : '#a8966a'; g.fillRect(x, y, w, h);
      if (plate) { g.strokeStyle = '#141412'; g.lineWidth = 5; g.strokeRect(x + 6, y + 6, w - 12, h - 12); }
      g.fillStyle = '#0d0d0b'; g.font = '700 ' + (plate ? 92 : 112) + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText(name, cx, cy + 5, w - 30);
      if (!plate) { g.fillStyle = '#a8966a'; for (let i = 0; i < 26; i++) g.fillRect(x + 20 + i * (w - 40) / 26, y + 54 + (i % 3) * 3, 3, 5); }      // the bridges of the stencil
    }
    if (U.uDecal.value) U.uDecal.value.needsUpdate = true;
  };
  draw(); const d = new THREE.CanvasTexture(cv); d.flipY = false; d.anisotropy = 8; d.colorSpace = THREE.SRGBColorSpace; U.uDecal.value = d;
  if (document.fonts && document.fonts.load) document.fonts.load('700 112px "Barlow Condensed"').then(draw, () => {});
}
/* ---- shader parts ---- */
const LV_FOG = /* glsl */`uniform float uLvR; uniform vec3 uLvZen, uLvHor, uLvAmb; uniform vec4 uLvF[3];
vec3 lvGlow(vec3 rd){ vec3 c = vec3(0.0); vec2 a = normalize(rd.xz + 1e-5);
  for (int i = 0; i < 3; i++) if (uLvF[i].z > 0.001) { float d = (1.0 - dot(a, uLvF[i].xy)) * 2.0; c += uLvF[i].z * (exp(-d * 1500.0 - max(rd.y - 0.008, 0.0) * 62.0) * vec3(9.0, 4.2, 1.2) + exp(-d * 160.0 - max(rd.y, 0.0) * 26.0) * vec3(1.5, 0.62, 0.18) + exp(-d * 26.0 - max(rd.y, 0.0) * 9.0) * vec3(0.46, 0.19, 0.06)); }
  return c * smoothstep(-0.05, 0.0, rd.y); }
`;
const LV_SKYF = /* glsl */`
vec3 lvSky(vec3 r){ return mix(fogColAt(r), mix(uLvHor, uLvZen * 1.15, pow(max(r.y, 0.0), 0.55)), smoothstep(0.0, 0.3, r.y)); }`;
/* painted in the sky: flash glow, four smoke columns leaning with the wind, three jet trails on clear days */
const LV_SKY = /* glsl */`
        if (rd.y > -0.03) { vec2 a = normalize(rd.xz); float e = rd.y;
          c += lvGlow(rd) * smoothstep(-0.02, 0.10, e) * (0.5 + 0.9 * lt_noise(vec2(a.x * 9.0, e * 16.0)));
          if (e < 0.27) for (int i = 0; i < 4; i++) { float fi = float(i), az0 = -1.571 + (fi < 0.5 ? -0.20 : fi < 1.5 ? 0.17 : fi < 2.5 ? 0.62 : -0.86); vec2 d0 = vec2(cos(az0), sin(az0)); if (dot(a, d0) < 0.9) continue;
            float x = d0.x * a.y - d0.y * a.x, h = 0.13 + 0.07 * lt_hash(vec2(fi, 3.0)), k = e / h, lean = 0.62 * h * pow(max(k, 0.0), 1.5), w = 0.0045 + 0.021 * h / 0.1 * pow(max(k, 0.0), 1.1);
            if (abs(x - lean) > w * 2.0) continue;
            float n = lt_noise(vec2((x - lean) / 0.010, e / 0.010 - uTime * 0.12 + fi * 7.0)) * 0.55 + lt_noise(vec2((x - lean) / 0.0042, e / 0.0042 - uTime * 0.2 + fi * 3.0)) * 0.3 + lt_noise(vec2((x - lean) / 0.0018, e / 0.0018 - uTime * 0.3)) * 0.15;
            float q = abs(x - lean + (n - 0.5) * w * 0.9) / w, den = (1.0 - smoothstep(0.55, 1.0, q + (n - 0.5) * 0.5)) * smoothstep(1.2, 0.45, k + (n - 0.5) * 0.5) * 0.90 * smoothstep(0.10, 0.34, k);
            vec3 sm = mix(vec3(0.030, 0.028, 0.027), uHorizon * 0.42, 0.18 + 0.45 * clamp(k, 0.0, 1.0)) * (0.72 + 0.6 * n) + uSunCol * 0.012 * n; sm += vec3(0.9, 0.34, 0.08) * exp(-max(k, 0.0) * 14.0) * (0.35 + 0.65 * lt_noise(vec2(uTime * 5.0, fi))) * 0.8;
            c = mix(c, sm, den); }
          if (uCover < 0.2 && e < 0.5) for (int i = 0; i < 3; i++) { float fi = float(i), pr = i == 1 ? 0.0125 : 0.0; float az0 = i < 2 ? -1.571 : -1.05; vec2 d0 = vec2(cos(az0), sin(az0)); if (dot(a, d0) < 0.6) continue;
            float x = d0.x * a.y - d0.y * a.x, head = (i < 2 ? 0.05 : -0.10) + mod(uTime * 0.0035, 0.12), y0 = i < 2 ? 0.190 + 0.20 * x - pr : 0.235 - 0.36 * x, s = head - x - pr * 0.8, age = clamp(s / 0.5, 0.0, 1.0);
            float w = 0.0011 + 0.0065 * age, n = lt_noise(vec2(x * 46.0 + fi * 9.0, e * 70.0)) * 0.6 + lt_noise(vec2(x * 130.0, e * 200.0)) * 0.4, d = abs(e - y0 + (n - 0.5) * 0.006 * age) / w;
            float tr = (1.0 - smoothstep(0.3, 1.0, d)) * smoothstep(0.0, 0.006, s) * (1.0 - smoothstep(0.45, 1.0, age)) * mix(1.0, smoothstep(0.25, 0.65, n), age) * 0.85;
            c = mix(c, uSunCol * 0.30 + uHorizon * 0.62, tr); }
        }
`;
/* wet ground: lvPave = asphalt, concrete, paving; lvSoft = ruts and yards that only hold puddles. MIRROR is cut out of the river shader by living.py */
const LV_MIRROR = /* glsl */`
#ifdef HEATH
uniform sampler2D uBurn;
#endif
uniform sampler2D uLand, uCanopy; uniform vec4 uLvB[6]; uniform float uLvS[6]; float lvPave = 0.0, lvSoft = 0.0;
  vec2 lvUv(vec2 p){ return (p + vec2(200.0, 220.0)) / vec2(400.0, 440.0); }
/*MIRROR*/
  vec4 lvBox(vec3 o, vec3 r){ float best = 1e9; vec4 c = vec4(0.0);      // the nearest vehicles, as two boxes each
    for (int i = 0; i < 6; i++) { vec4 b = uLvB[i]; if (b.w < -50.0) continue; vec3 q = o - vec3(b.x, b.w, b.y); if (dot(q.xz, q.xz) > 200.0 || abs(q.x * r.z - q.z * r.x) > 2.1 * length(r.xz)) continue; float cs = cos(b.z), sn = sin(b.z), S = uLvS[i]; vec3 p = vec3(q.x * cs + q.z * sn, q.y, -q.x * sn + q.z * cs), d = vec3(r.x * cs + r.z * sn, r.y, -r.x * sn + r.z * cs); d += step(abs(d), vec3(1e-4)) * 1e-4;
      for (int k = 0; k < 2; k++) { vec3 h = (k == 0 ? vec3(1.75, 0.34, 0.80) : vec3(0.95, 0.20, 0.62)) * S, m = (k == 0 ? vec3(0.0, 0.36, 0.0) : vec3(-0.12, 0.88, 0.0)) * S, t1 = (m - h - p) / d, t2 = (m + h - p) / d, a = min(t1, t2), z = max(t1, t2); float n = max(max(a.x, a.y), a.z), f = min(min(z.x, z.y), z.z);
        if (n < f && f > 0.0 && n < best) { best = n; float y = p.y + d.y * max(n, 0.0); c = vec4(vec3(0.050, 0.056, 0.040) * (0.35 + 0.9 * clamp(y / 1.0, 0.0, 1.0)) * (uLvAmb + uSunCol * 0.12) * 1.5, 1.0); } } }
    return c; }`;
const LV_WETMASK = /* glsl */`
  #ifdef HEATH
  { vec2 bz = vWPos.xz; float bn = lt_noise(bz * 0.42 + 3.0) * 0.55 + lt_noise(bz * 1.7) * 0.30 + lt_noise(bz * 6.0) * 0.15, bu = smoothstep(0.38, 0.52, texture2D(uBurn, guv).r + (bn - 0.5) * 0.55);      // burnt heather: black stubble, gray ash, bare sand between
    if (bu > 0.01) { vec3 ch = mix(vec3(0.020, 0.018, 0.017), vec3(0.110, 0.102, 0.095), smoothstep(0.56, 0.78, bn)) * (0.75 + 0.5 * lt_noise(bz * 11.0)); base = mix(base, mix(ch, base * 0.32, 0.22), bu); } }
  #endif
  if (uRainy > 0.0) { vec4 rt = inB > 0.5 ? texture2D(uRoadTex, guv) : vec4(1.0); float aD = abs(rt.b * 4.0 - 2.0);
    lvPave = max(1.0 - smoothstep(0.22, 0.31, rt.r), (rt.b < 0.985 && rt.b > 0.015) ? smoothstep(0.12, 0.17, aD) * (1.0 - smoothstep(0.88, 0.95, aD)) : 0.0);
    if (hd < 1.17 && layer > 2.5) lvPave = max(lvPave, 0.85);
    lvPave = max(lvPave, 0.8 * smoothstep(0.45, 0.60, vKind.w) * step(0.2, rt.a));      // squares and yards of the city, not the railway
    lvSoft = max((1.0 - smoothstep(0.10, 0.24, rt.g)) * (1.0 - lvPave), 0.0) * (1.0 - smoothstep(30.0, 60.0, camD));
    base *= 1.0 - 0.42 * lvPave * uRainy; }
  #endif`;
const LV_WET = /* glsl */`if (lvPave + lvSoft > 0.02) { vec2 xz = vWPos.xz; float dC = distance(cameraPosition, vWPos), pn = lt_noise(xz * 0.62 + 9.0) * 0.55 + lt_noise(xz * 1.9) * 0.30 + lt_noise(xz * 6.3) * 0.15;
          float pud = smoothstep(0.50, 0.58, pn) * lvPave + smoothstep(0.55, 0.62, pn) * lvSoft, film = lvPave * (1.0 - pud); vec3 V = normalize(vWPos - cameraPosition);
          float fp = dC * 0.0016 / max(-V.y, 0.15), k1 = (1.0 - smoothstep(16.0, 50.0, dC)) * (1.0 - smoothstep(0.020, 0.075, fp));      // ripples finer than a pixel would only sparkle
          vec2 rip = (vec2(lt_noise(xz * 16.0 + uTime * 5.0), lt_noise(xz * 16.0 + 40.0 - uTime * 4.6)) - 0.5) * 0.05 * k1; float rough = (lt_noise(xz * 24.0) - 0.5) * 0.30 * k1;
          vec3 Ng = inverseTransformDirection(normalize(vNormal), viewMatrix), Nm = normalize(Ng / max(Ng.y, 0.5) + vec3(rip.x, 0.0, rip.y) + film * vec3(rough, 0.0, (lt_noise(xz * 24.0 + 7.0) - 0.5) * 0.30 * k1)), R = reflect(V, Nm); R.y = max(abs(R.y), 0.03); R = normalize(R);
          float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(-V, Nm), 0.0, 1.0), 4.0), a = clamp((pud * (0.22 + 1.2 * F) + film * (0.05 + 0.42 * F)) * uLvR, 0.0, mix(0.82, 0.55, smoothstep(15.0, 60.0, dC)));
          if (a > 0.03) { vec3 sk = lvSky(R), m = dC < 95.0 && a > 0.08 ? mix(lvMirror(vWPos + vec3(0.0, 0.04, 0.0), R, sk), sk, smoothstep(65.0, 95.0, dC)) : sk;
          m *= mix(0.60, 0.46, smoothstep(12.0, 60.0, dC)); if (dC < 60.0) { vec4 bx = lvBox(vWPos, R); m = mix(m, bx.rgb, bx.a); } gl_FragColor.rgb = mix(gl_FragColor.rgb * (1.0 - 0.45 * pud), m, a); } }`;
const LV_ROOF = /* glsl */`{ vec3 Nw = inverseTransformDirection(normal, viewMatrix); float up = smoothstep(0.25, 0.7, Nw.y); if (up > 0.0) { vec3 V = normalize(vWPos - cameraPosition); float st = lt_noise(vec2(dot(vWPos.xz, normalize(vec2(-Nw.z, Nw.x) + 1e-4)) * 34.0, vWPos.y * 2.2 + uTime * 0.9)) * 0.6 + lt_noise(vWPos.xz * 1.3 + vWPos.y) * 0.4;
          Nw = normalize(Nw + (st - 0.5) * 0.16); vec3 R = reflect(V, Nw); R.y = abs(R.y); float F = 0.05 + 0.95 * pow(1.0 - clamp(dot(-V, Nw), 0.0, 1.0), 4.0); gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(1.0, 0.72, up), lvSky(vec3(R.x, R.y + 0.25, R.z)) * 0.72, clamp(up * F * (0.18 + 0.45 * st), 0.0, 0.30) * uLvR); } }`;
/* what each kind of material does in the rain; opt comes from patch() */
const lvDeck = (opt) => opt.deck || opt.sandstone;      // bridges: whatever faces up is road
const lvWet = (opt) => opt.ground || lvDeck(opt) ? 'if (uLvR > 0.0) { ' + (lvDeck(opt) ? 'lvPave = ' + (opt.deck ? '1.0' : '0.6') + ' * smoothstep(0.90, 0.98, inverseTransformDirection(normal, viewMatrix).y); gl_FragColor.rgb *= 1.0 - 0.42 * lvPave * uLvR; ' : '') + LV_WET + ' }' : opt.building || opt.prop ? 'if (uLvR > 0.0) ' + LV_ROOF : opt.unit ? LV_UNIT : '';
/* vehicles. vCamo: 1 and up = paint, 0 = plain, -1 = gun steel, -2 = glass, -3 = bare steel, -4 = painted marking (place in the picture in vColor); + 0.25 on the turret */
const LV_UNIT = /* glsl */`
      if (vCamo > -3.6) { vec3 Nw = inverseTransformDirection(normal, viewMatrix), V = normalize(vWPos - cameraPosition), R = reflect(V, Nw); float nv = clamp(dot(-V, Nw), 0.0, 1.0), ao = vF.w, kd = floor(vCamo + 0.01), sg = max(dot(R, uSunDir), 0.0);
        vec3 gnd = uLvAmb * vec3(0.16, 0.15, 0.10) + uSunCol * 0.012, env = mix(gnd, lvSky(vec3(R.x, max(R.y, 0.0), R.z)), smoothstep(-0.12, 0.10, R.y));
        if (kd == -2.0) { float F = 0.10 + 0.90 * pow(1.0 - nv, 4.0); vec3 coat = 2.2 * mix(vec3(0.42, 0.62, 0.40), vec3(0.95, 0.55, 0.26), smoothstep(0.25, 0.8, nv + 0.25 * Nw.y)); gl_FragColor.rgb = gl_FragColor.rgb * 0.35 + env * (F + 0.16 * coat) + uSunCol * (pow(sg, 260.0) * 3.0 + pow(sg, 24.0) * 0.10); }
        else if (kd == -3.0 || kd == -1.0) { float w = kd == -1.0 ? 0.30 : lvBare; vec3 st = vec3(0.60, 0.57, 0.53); float F = 0.5 + 0.5 * pow(1.0 - nv, 5.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, st * (mix(env, uLvAmb * 0.7, 0.35) * F + uSunCol * (pow(sg, 22.0) * 0.55 + pow(sg, 120.0) * 0.9)) * ao, w); }
        else if (kd < 6.0) { float F = 0.012 + 0.17 * pow(1.0 - nv, 5.0); gl_FragColor.rgb += (env * F * mix(0.6, 0.8, uLvR) + uSunCol * pow(sg, 14.0) * (0.045 + 0.35 * lvChip)) * ao * (1.0 - 0.8 * lvDust); }
      }`;
const LV_PAINT = /* glsl */`          if (vCamo < -3.6) { vec4 d = texture2D(uDecal, vColor.rg); if (d.a < 0.5) discard; diffuseColor.rgb = mix(d.rgb * (0.72 + 0.5 * n2), soil, 0.22 * smoothstep(0.35, 0.8, n1 + grit)); dust = 0.2; ao = 1.0; }
          else { lvDust = clamp(dust, 0.0, 1.0); lvBare = floor(vCamo + 0.01) == -3.0 ? (0.35 + 0.65 * smoothstep(0.35, 0.7, n2 * 0.5 + g1.a * 0.7)) * (1.0 - 0.45 * lvDust) : 0.0;
            float turr = step(0.1, fract(vCamo + 0.01)) * has, tankish = step(-3.6, vCamo) * step(vCamo, 2.6), mz = tankish * turr * smoothstep(1.95, 2.55, vOP.x) * (0.55 + 0.45 * n2) * 0.85, ex = (1.0 - turr) * has * painted * smoothstep(-1.45, -1.80, vOP.x) * smoothstep(0.18, 0.42, vOP.y) * smoothstep(0.30, 0.62, n1 * 0.6 + n2 * 0.4 + 0.12) * 0.62;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010), max(mz, ex));      // soot at the muzzle and round the exhaust
            float rn = painted * has * (1.0 - up * up) * smoothstep(0.62, 0.86, lt_noise(vec2((vOP.x + vOP.z) * 21.0, vOP.y * 1.6))) * smoothstep(0.25, 0.55, vOP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.042, 0.022), rn * 0.45);      // rust and dirt runs on upright plates
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.165, 0.155) * (0.6 + 0.8 * g1.a), clamp(wear * 1.1 * smoothstep(0.55, 0.72, n2 * 0.6 + lt_noise(vOP.xy * 17.0 + vOP.z * 13.0) * 0.4 + grit * 0.5), 0.0, 1.0) * 0.7); lvChip = wear * 0.5; }
`;
/* ---- once per picture, before the sky is drawn: guns on the horizon and the vehicles that mirror ---- */
const LV_GUNS = [[-0.34, 11.3, 0], [0.05, 17.9, 3.7], [0.46, 26.7, 9.1]], lvSalvo = [-1, -1, -1], lvNear = [0, 0, 0, 0, 0, 0];      // direction, seconds between salvos, first one
function livingTick() {
  const T = U.uTime.value, F = U.uLvF.value, A = U.uLvAmb.value;
  for (let i = 0; i < 3; i++) {
    const [dir, per, off] = LV_GUNS[i], n = Math.floor((T + off) / per), q = T + off - n * per, az = -Math.PI / 2 + dir + (((n * 7 + i) % 5) - 2) * 0.03, pulses = 3 + (n * 5 + i) % 3; let I = 0;
    if (q < 4) for (let k = 0; k < pulses; k++) { const d = q - k * (0.33 + 0.07 * ((i * 3 + k * 5 + n) % 4)); if (d > 0) I += Math.exp(-d * 11) * (0.6 + 0.2 * ((k * 7 + i) % 3)); }
    F[i].set(Math.cos(az), Math.sin(az), I, 0);
    if (n !== lvSalvo[i]) { if (lvSalvo[i] >= 0) SND.rumble(2.6 + i * 0.9, Math.sin(cam.yaw - az), 0.8 + 0.2 * ((n + i) % 3)); lvSalvo[i] = n; }
  }
  const s = cur.hemiSky, h = cur.hemiI * 0.30; A.set(s[0] * h, s[1] * h, s[2] * h);
  post.uniforms.uMist.value = U.uRainy.value * (1 - 0.85 * Math.min(1, Math.max(0, (cam.dist - 30) / 40)));      // mist belongs down in the valley; from high up it would only hide the map
  if (U.uRainy.value <= 0) return;
  const B = U.uLvB.value, S = U.uLvS.value, c = camera.position; for (let i = 0; i < 6; i++) { lvNear[i] = 1e9; B[i].w = -99; }
  for (const v of vis.values()) {
    if (v.air || !v.group.visible) continue;
    for (const m of v.mem) {
      const lod = m.hull.userData.lod; if (!lod || !m.g.visible) continue;      // squads on foot have no hull
      const x = v.group.position.x + m.ox, z = v.group.position.z + m.oz, d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d > 8100 || d >= lvNear[5]) continue;
      let i = 5; while (i > 0 && lvNear[i - 1] > d) { lvNear[i] = lvNear[i - 1]; B[i].copy(B[i - 1]); S[i] = S[i - 1]; i--; }
      lvNear[i] = d; B[i].set(x, z, m.yaw, standY(x, z)); if (lod.lvS === undefined) { lod.hull.computeBoundingBox(); const b = lod.hull.boundingBox; lod.lvS = Math.max(0.6, Math.min(1.1, (b.max.x - b.min.x) / 3.5)); } S[i] = lod.lvS;
    }
  }
}
/* ---- battle camera: film bars and a caption; the buttons come back when the camera lets go ---- */
const LV_GUN = { DLEO: ['Leopard 1', '105 mm'], CHAL: ['Challenger', '120 mm'], CHIEF: ['Chieftain', '120 mm'], SCIM: ['Scimitar', '30 mm'], STRIK: ['Striker', 'Swingfire', 'Swingfire'], UKINF: ['Rifle platoon', 'machine gun', 'Carl Gustaf'], MILAN: ['MILAN team', 'MILAN', 'MILAN'], RAP: ['Tracked Rapier', 'Rapier', 'Rapier'], LYNX: ['Lynx', 'TOW', 'TOW'], M1: ['M1 Abrams', '105 mm'], M60: ['M60A3', '105 mm'], LEO: ['Leopard 1', '105 mm'], DDR: ['T-55', '100 mm'], CENT: ['Centurion', '105 mm'], M41: ['M41 Walker Bulldog', '76 mm'], TOW: ['TOW team', 'TOW', 'TOW'], T55N: ['T-55', '100 mm'], NLEO: ['Leopard 1', '105 mm'], NM116: ['NM-116', '90 mm'], BV: ['Bv 206', ''], MAR: ['Marine riflemen', 'M60 machine gun', 'Dragon'], M60M: ['M60A1', '105 mm'], MTLB: ['MT-LB', '7.62 mm'], BMD: ['BMD-1', '73 mm'], LST: ['Landing ship', ''], HOV: ['Hovercraft', ''], FERRY: ['Ferry', ''], M3: ['M3 Bradley', '25 mm', 'TOW'], M2: ['M2 Bradley', '25 mm', 'TOW'], ITV: ['M901', 'TOW', 'TOW'], INF: ['Rifle platoon', '.50 cal'], DRAG: ['Dragon team', 'Dragon', 'Dragon'], M106: ['M106', '107 mm mortar'], M163: ['M163 Vulcan', '20 mm'], AH1: ['AH-1 Cobra', '20 mm', 'TOW'], M35: ['M35 truck', ''], M577: ['M577', ''],
  T80: ['T-80', '125 mm'], T64: ['T-64', '125 mm'], T72: ['T-72', '125 mm'], T55: ['T-55', '100 mm'], BMP: ['BMP-1', '73 mm'], BMP2: ['BMP-2', '30 mm', 'Missile'], BTR: ['BTR-60', '14.5 mm'], BRDM: ['BRDM-2', '14.5 mm'], ATGM: ['9P148', 'Missile', 'Missile'], VDV: ['Paratroopers', 'RPG-7'], S2S1: ['2S1', '122 mm'], BM21: ['BM-21', '122 mm rockets'], ZSU: ['ZSU-23-4', '23 mm'], MI24: ['Mi-24 Hind', 'Rockets', 'Missile'], URAL: ['Ural-375', ''], T62: ['T-62', '115 mm'], BTR70: ['BTR-70', '14.5 mm'], ZU23: ['Gun truck', '23 mm twin'], FUEL: ['Fuel truck', ''], SF: ['Green Berets', 'M16', 'Dragon'], MUJ: ['Afghan fighters', 'RPG-7'], DSHK: ['Heavy machine gun', '12.7 mm'], STNG: ['Stinger team', 'Stinger', 'Stinger'], MORT: ['Mortar', '82 mm'], MULE: ['Mules', ''], SFHQ: ['Captain Cole', 'M16'], BMPK: ['Command BMP', '73 mm'] };
const lvTop = document.createElement('div'), lvBar = document.createElement('div'); lvTop.id = 'lvT'; lvBar.id = 'lvB'; document.body.append(lvTop, lvBar);
/* side: 'US' or 'SU' puts Yours or Enemy in the color of the map signs above the name. late: ms until the camera gets there, so that the words never run ahead of the picture */
let lvLate = 0;
function lvSay(name, line, side, late = 0) {
  document.body.classList.add('lvc'); clearTimeout(lvLate); if (!late) return lvPut(name, line, side); if (!lvBar.classList.contains('out')) lvBar.classList.add('out'); lvLate = setTimeout(() => { if (document.body.classList.contains('lvc')) lvPut(name, line, side); }, late);
}
function lvPut(name, line, side) {
  const b = document.createElement('b'), i = document.createElement('i'), u = document.createElement('u'), mine = side === 'US'; b.textContent = name; i.textContent = line; u.textContent = mine ? 'Yours' : 'Enemy'; u.className = mine === RED() ? 'su' : 'us';      // the colors of the map: blue is always NATO
  lvBar.replaceChildren(...(side ? [u] : []), b, i); lvBar.classList.remove('out');
}
const lvFar = (a, b) => (Math.round(Math.hypot(b.x - a.x, b.z - a.z) * 12.5 / 10) * 10).toLocaleString('en-US') + ' m';
function lvShooter(a, b) { const g = LV_GUN[a.u.type] || [a.u.ty.label, ''], w = b.u && fxKind(a.u.ty, b.u.ty) === 'missile' && g[2] || g[1]; lvSay(g[0], (w ? w + ' \u00b7 ' : '') + lvFar(a, b), a.u.side, 350 / Math.min(2, spd())); }
function lvTarget(b, late) { const n = (LV_GUN[b.u.type] || [b.u.ty.label])[0]; lvSay(n, b.u.call && b.u.call !== n ? b.u.call : '', b.u.side, late); }
const lvOff = () => document.body.classList.remove('lvc');
