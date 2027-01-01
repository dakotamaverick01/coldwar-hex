const GLSL_GROUND_DETAIL = /* glsl */`{
  // ---- Ground of every map. Far away it reads one picture of the whole battlefield, painted once per mission by this same code (GBAKE);
  //      near the camera it paints the fields, roads and tracks per pixel and adds photo-scanned soil, turf, litter and gravel.
  //      Inputs: vertex colour, vKind (x open grass, y field, z forest), uRoadTex (distances to road, track, autobahn, railway), uGAO (r shade under trees and houses, g fallen leaves, b long tree shadows).
  vec2 xz = vWPos.xz, du = dFdx(xz), dv = dFdy(xz);
  float cW = vKind.w * CITYMAP, cLawn = cW > 0.02 ? smoothstep(0.455, 0.485, lt_noise(xz * 0.17 + vec2(7.0, 3.0)) + (lt_noise(xz * 1.9 + 11.0) - 0.5) * 0.05 - 0.08 * smoothstep(0.75, 1.0, cW)) : 0.0;      // in a city: lawns and gardens behind the houses, in patches
  float camD = distance(cameraPosition, vWPos), px = max(length(du), length(dv)) + 1e-4;
  #ifdef GBAKE
    float wB = 0.0, near = 0.0;
  #else
    float inB = step(abs(xz.x), 199.0) * step(abs(xz.y), 219.0), wB = smoothstep(58.0, 74.0, camD) * inB, near = 1.0 - smoothstep(22.0, 60.0, camD);
  #endif
  vec2 guv = (xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0);
  vec3 base = diffuseColor.rgb; float layer = vKind.z > 0.35 ? 2.0 : 0.0, plant = 0.0, rowA = 0.0, rowPh = 0.0, smoothR = 1.0; vec2 rowDir = vec2(0.0);
  if (wB < 1.0) {
    float n1 = lt_noise(xz * 1.3), n2 = lt_noise(xz * 5.1 + 3.0), m1 = lt_noise(xz * 0.022 + 2.0), m2 = lt_noise(xz * 0.085 - 5.0), m3 = lt_noise(xz * 0.33 + 17.0);
    vec3 grassC = mix(vec3(0.098, 0.118, 0.040), vec3(0.150, 0.146, 0.064), smoothstep(0.25, 0.8, m1 * 0.5 + m3 * 0.5));
    grassC *= 0.82 + 0.22 * m2 + 0.16 * n1; grassC = mix(grassC, vec3(0.190, 0.160, 0.085), smoothstep(0.62, 0.86, m3 * 0.55 + n1 * 0.45) * 0.45);
    base = mix(base * (0.85 + 0.3 * m2), grassC, vKind.x); plant = vKind.x * 0.42;
    // ---- fields: parcels of 24 units with their own direction, cut into long strips
    if (vKind.y > 0.0) {      // none of this shows where there is no field
    vec2 wq = xz + (vec2(lt_noise(xz * 0.04 + 1.7), lt_noise(xz * 0.04 - 3.1)) - 0.5) * 3.0 + (vec2(n1, lt_noise(xz * 1.1 + 40.0)) - 0.5) * 0.14;
    float PS = 24.0, prow = floor(wq.y / PS), poff = lt_hash(vec2(prow, 1.7)) * PS;
    vec2 pid = vec2(floor((wq.x + poff) / PS), prow), pl = vec2(fract((wq.x + poff) / PS), fract(wq.y / PS)) * PS;
    float pEdge = min(min(pl.x, PS - pl.x), min(pl.y, PS - pl.y)), ang = (lt_hash(pid + 2.3) - 0.5) * 1.4 + 0.35;
    vec2 dir = vec2(cos(ang), sin(ang)), per = vec2(-dir.y, dir.x);
    float sw = 2.6 + 3.8 * lt_hash(pid + 5.1), sA = dot(wq, per) / sw, sid = floor(sA), sl = 10.0 + 12.0 * lt_hash(vec2(sid, pid.x + pid.y * 13.0));
    float sL = dot(wq, dir) / sl + lt_hash(vec2(sid, pid.y)) * 3.0, lid = floor(sL); vec2 fidv = vec2(sid + pid.x * 31.0, lid + pid.y * 17.0);
    float mead = step(lt_hash(pid + 9.9), 0.38), h1 = mix(lt_hash(fidv + 0.37), 0.75, mead), h2 = lt_hash(fidv + 7.71), h3 = lt_hash(fidv + 3.33);
    float eA = min(fract(sA), 1.0 - fract(sA)) * sw, eL = min(fract(sL), 1.0 - fract(sL)) * sl, ed = mix(min(min(eA, eL), pEdge), pEdge, mead);
    float head = 1.0 - step(0.42, eL); vec2 rd2 = mix(per, dir, head * (1.0 - mead));      // at the ends of a strip the farmer turns: a few rows run across
    float cross1 = dot(wq, rd2), fr = 1.0 - smoothstep(0.25, 0.7, px * 9.5);
    vec3 fc; float fp, kindF;      // 0 ploughed, 1 stubble, 2 winter crop, 3 pasture, 4 fallow
    if (h1 < 0.13)      { kindF = 0.0; fp = 0.0;  fc = mix(vec3(0.088, 0.066, 0.043), vec3(0.120, 0.092, 0.060), m3 * 0.7 + h3 * 0.3); rowA = 5.0; }
    else if (h1 < 0.29) { kindF = 1.0; fp = 0.30; fc = mix(vec3(0.186, 0.154, 0.080), vec3(0.214, 0.182, 0.100), h3); rowA = 9.5; }
    else if (h1 < 0.58) { kindF = 2.0; fp = 0.30; fc = mix(vec3(0.084, 0.114, 0.038), vec3(0.094, 0.142, 0.042), h3); rowA = 9.5; }
    else if (h1 < 0.93) { kindF = 3.0; fp = 0.36; fc = mix(vec3(0.092, 0.120, 0.040), vec3(0.136, 0.148, 0.058), h3 * 0.6 + m3 * 0.4); }
    else                { kindF = 4.0; fp = 0.75; fc = mix(vec3(0.142, 0.134, 0.062), vec3(0.168, 0.150, 0.074), m3); }
    fc *= (0.88 + 0.24 * h2) * (0.84 + 0.20 * m2 + 0.14 * n1);
    if (rowA > 0.0) { float s = cos(cross1 * rowA * 6.2832), k = rowA < 6.0 ? 1.0 - smoothstep(0.2, 0.55, px * rowA) : fr; fc *= 1.0 + s * k * (kindF < 0.5 ? 0.16 : 0.22); rowDir = rd2 * k; rowPh = cross1 * rowA * 6.2832; if (kindF > 1.5) fc = mix(vec3(0.085, 0.062, 0.042), fc, 0.62 + 0.38 * smoothstep(-0.7, 0.4, s * k + (1.0 - k))); }
    if (kindF > 0.5 && kindF < 2.5) { float tq = abs(mod(cross1 + 0.7, 1.55) - 0.775), tl = 1.0 - smoothstep(0.0, 0.028 + px * 0.6, abs(tq - 0.085)); fc = mix(fc, vec3(0.135, 0.104, 0.068), tl * 0.55 * min(1.0, 0.05 / px)); fp *= 1.0 - tl; }      // tramlines left by the tractor
    if (mead > 0.5) fc *= 1.0 + 0.055 * sin(cross1 * 5.5) * (1.0 - smoothstep(0.1, 0.4, px));
    float mw = 0.085 + 0.05 * n2, aw = px * 0.75, mg = (1.0 - smoothstep(mw - aw, mw + aw, ed)) * min(1.0, 0.42 + mw / px * 0.5);      // grass strip between fields; thins to a soft line in the distance instead of a jagged step
    float lane = (1.0 - smoothstep(0.17 - aw, 0.20 + aw, pEdge)) * min(1.0, 0.42 + 0.2 / px * 0.5); mg = max(mg, lane);
    fc = mix(fc, grassC * vec3(0.86, 0.92, 0.80), mg); fp = mix(fp, 0.55, mg); rowA *= 1.0 - mg;
    base = mix(base, fc, vKind.y); plant = mix(plant, fp, vKind.y);
    if (vKind.y > 0.5 && mg < 0.5) layer = kindF < 0.5 ? 1.0 : kindF < 1.5 ? 4.0 : kindF < 2.5 ? 1.0 : 0.0;
    }
    // ---- forest floor: needles, moss, fallen leaves
    float fo = smoothstep(0.10, 0.50, vKind.z + (n1 - 0.5) * 0.25); vec3 floorC = mix(vec3(0.062, 0.048, 0.030), vec3(0.060, 0.070, 0.028), smoothstep(0.4, 0.75, m3 * 0.6 + n1 * 0.4)) * (0.8 + 0.4 * n2);
    #ifdef GBAKE
      floorC = mix(vec3(0.026, 0.036, 0.018), vec3(0.040, 0.052, 0.024), lt_noise(xz * 0.9 + 4.0) * 0.6 + n2 * 0.4);      // seen from high up the gaps between crowns are deep green shade, not brown earth
    #endif
    base = mix(base, floorC, fo); plant *= 1.0 - fo * 0.55; if (fo > 0.5) layer = 2.0; rowA *= 1.0 - fo;
    if (cLawn > 0.0) { float cl = cLawn * smoothstep(0.10, 0.34, cW) * (1.0 - fo); base = mix(base, mix(vec3(0.088, 0.108, 0.038), vec3(0.134, 0.138, 0.058), m3) * (0.84 + 0.18 * n1 + 0.14 * n2), cl); rowA = 0.0; plant = mix(plant, 0.22, cl); if (cl > 0.5) layer = 0.0; }      // mown grass, no crops between houses
    // ---- city: paved squares and yards, gardens only where the houses thin out
    if (vKind.w > 0.02) { float cv = smoothstep(0.34, 0.58, vKind.w + (m3 - 0.5) * 0.42 + (n1 - 0.5) * 0.14) * (1.0 - cLawn); vec3 cityC = mix(vec3(0.158, 0.150, 0.136), vec3(0.146, 0.132, 0.110), smoothstep(0.46, 0.56, lt_noise(xz * 0.21 + 31.0))) * (0.80 + 0.22 * n1 + 0.16 * n2); base = mix(base, cityC, cv); plant *= 1.0 - cv; rowA *= 1.0 - cv; if (cv > 0.5) { layer = 3.0; smoothR = 0.5; } }
    // ---- roads: main road in worn asphalt with dusty edges, farm tracks in packed earth with two ruts and grass between
    vec4 rt = texture2D(uRoadTex, guv); float jag = (n2 - 0.5) * 0.05 + (n1 - 0.5) * 0.04, rd = rt.r + jag, sd = rt.g + jag;
    float rM = 1.0 - smoothstep(0.27 - px, 0.30 + px, rd), sM = (1.0 - smoothstep(0.17 - px, 0.21 + px, sd)) * (1.0 - rM), verge = (1.0 - smoothstep(0.30, 0.62, min(rd, sd + 0.08)));
    if (verge > 0.0 || rM > 0.0 || sM > 0.0) {
    vec3 dirt = vec3(0.205, 0.160, 0.108) * (0.82 + 0.24 * n2 + 0.18 * n1);
    base = mix(base, mix(base, dirt, 0.55 + 0.35 * n1), verge * 0.60);
    vec3 trk = mix(dirt, base * 0.9, (1.0 - smoothstep(0.02, 0.05 + px, sd)) * 0.55); trk *= 1.0 - 0.25 * (1.0 - smoothstep(0.02, 0.045 + px, abs(sd - 0.095)));
    vec3 asp = vec3(0.112, 0.108, 0.100) * (0.88 + 0.18 * n1 + 0.12 * n2); asp = mix(asp, vec3(0.070, 0.068, 0.066), smoothstep(0.66, 0.70, lt_noise(xz * vec2(0.9, 0.7) + 60.0)) * 0.7); asp *= 1.0 + 0.14 * (1.0 - smoothstep(0.02, 0.07 + px, abs(rt.r - 0.13))); asp = mix(asp, dirt, smoothstep(0.17, 0.29, rd) * 0.75 * (1.0 - cW)); asp *= 1.0 - 0.34 * cW;
    base = mix(base, trk, sM); base = mix(base, asp, rM); float hard = max(sM, rM); if (hard > 0.5) { layer = 3.0; smoothR = rM > 0.5 ? 0.45 : 1.0; } plant *= 1.0 - smoothstep(0.1, 0.5, hard) - 0.4 * verge * (1.0 - hard); rowA *= 1.0 - hard;
    }
    // ---- autobahn: two concrete carriageways, grass between them; railway: dark ballast and two rails
    float aS = rt.b * 4.0 - 2.0, aD = abs(aS), bw = fwidth(aS);      // signed, so the narrow strip in the middle stays a clean line
    if (rt.b < 0.985 && rt.b > 0.015) {
      vec3 conc = vec3(0.270, 0.258, 0.232) * (0.86 + 0.16 * n2 + 0.10 * n1); conc *= 1.0 - 0.14 * smoothstep(0.03, 0.0, abs(abs(aD - 0.52) - 0.17));
      float cM = smoothstep(0.12, 0.15 + bw, aD) * (1.0 - smoothstep(0.90, 0.94 + bw, aD)), lnA = (1.0 - smoothstep(0.012, 0.022 + bw, min(abs(aD - 0.19), abs(aD - 0.85)))) * 0.7;
      base = mix(base, grassC, 1.0 - smoothstep(1.1, 1.7, aD)); base = mix(base, mix(conc, vec3(0.55), lnA), cM); if (cM > 0.5) { layer = 3.0; smoothR = 0.25; } plant *= 1.0 - cM; rowA *= smoothstep(1.1, 1.7, aD);
    }
    float tD = rt.a * 2.0;
    if (rt.a < 0.99) {
      float bl = 1.0 - smoothstep(0.24, 0.34, tD); base = mix(base, vec3(0.112, 0.096, 0.084) * (0.75 + 0.5 * n2), bl); plant *= 1.0 - bl; if (bl > 0.5) { layer = 3.0; rowA = 0.0; }
    }
  }
  #ifdef GBAKE
    gB = vec4(sqrt(clamp(base, 0.0, 1.0)), clamp(plant, 0.0, 1.0));
  #else
  if (wB > 0.0) { vec3 b0 = texture2D(uGBake, guv).rgb; base = mix(base, b0 * b0, wB); if (wB > 0.5) { rowA = 0.0; layer = vKind.z > 0.35 ? 2.0 : 0.0; } }
  vec4 ga = inB > 0.5 ? texture2D(uGAO, guv) : vec4(1.0);
  float hd = ga.a * 1.2;
  if (hd < 1.17) { // between the houses: pavement and yard toward the street, lawn and beds behind, a gravel strip along the walls. No crop rows in a town.
    float q1 = lt_noise(xz * 2.3 + 11.0), q2 = lt_noise(xz * 9.0 + 5.0); vec4 tr = texture2D(uRoadTex, guv); float jt = (q1 - 0.5) * 0.12, rr = min(tr.r, tr.g), off = smoothstep(0.24, 0.32, tr.r) * smoothstep(0.17, 0.23, tr.g) * smoothstep(0.17, 0.2, tr.a);
    float tw = (1.0 - smoothstep(0.80 + jt, 1.12 + jt, hd)) * off * (1.0 - smoothstep(0.35, 0.6, vKind.z));
    vec3 lawn = mix(vec3(0.088, 0.112, 0.036), vec3(0.142, 0.144, 0.058), q1) * (0.86 + 0.28 * q2);
    vec2 bw = xz * 1.9 + (q1 - 0.5) * 0.3, bi = floor(bw), bf = fract(bw); float bed = step(0.86, lt_hash(bi + 3.1)) * step(0.12, min(min(bf.x, 1.0 - bf.x), min(bf.y, 1.0 - bf.y))) * step(0.25, hd);
    lawn = mix(lawn, vec3(0.098, 0.070, 0.045) * (0.8 + 0.4 * q2), bed);
    float pave = (1.0 - smoothstep(0.86 + jt, 0.93 + jt + px, hd + rr)) * step(rr, 0.8), strip = 1.0 - smoothstep(0.10 + jt * 0.5, 0.15 + jt * 0.5 + px, hd), walk = 1.0 - smoothstep(0.40 - px, 0.42 + px, tr.r);
    vec3 cob = vec3(0.168, 0.158, 0.142) * (0.80 + 0.28 * q1 + 0.16 * q2); vec2 cf = abs(fract(xz * vec2(14.0, 14.0) + vec2(0.5 * step(0.5, fract(xz.y * 7.0)), 0.0)) - 0.5); cob *= 1.0 - 0.28 * smoothstep(0.38, 0.47, max(cf.x, cf.y)) * (1.0 - smoothstep(0.02, 0.05, px));
    vec3 slab = vec3(0.232, 0.224, 0.208) * (0.86 + 0.18 * q1); pave = max(pave, smoothstep(0.30, 0.55, vKind.w + (q1 - 0.5) * 0.4)); float hardT = 0.0; pave *= 1.0 - cLawn * step(0.10, hd); hardT = max(max(pave, strip * 0.8), walk);
    vec3 yardC = mix(mix(lawn, cob, max(pave, strip * 0.8)), slab, walk); yardC = mix(yardC, vec3(0.10, 0.098, 0.092), walk * (1.0 - smoothstep(0.0, 0.03 + px, abs(tr.r - 0.325))) * 0.7);
    base = mix(base, yardC, tw); rowA *= 1.0 - tw; if (tw > 0.5) { layer = hardT > 0.5 ? 3.0 : bed > 0.5 ? 1.0 : 0.0; if (hardT > 0.5) smoothR = 0.45; }
  }
  { // photo-scanned surface at two sizes, so the repeat never shows; its height gives the light something to catch
    mat2 R1 = mat2(0.8, 0.6, -0.6, 0.8); vec3 pa = vec3(xz * 0.55, layer); float kf = 1.0 - smoothstep(70.0, 210.0, camD);
    vec4 a = textureGrad(uGTex, pa, du * 0.55, dv * 0.55), b = textureGrad(uGTex, vec3(R1 * xz * 0.121, layer), R1 * du * 0.121, R1 * dv * 0.121);
    vec3 det = mix(vec3(1.0), a.rgb * 2.0, layer < 0.5 ? 0.42 : 0.50) * mix(vec3(1.0), b.rgb * 2.0, 0.30) * (layer < 0.5 ? 0.93 + 0.14 * a.a : 0.80 + 0.40 * a.a);
    base *= mix(vec3(1.0), det, (0.30 + 0.70 * kf) * mix(0.55, 1.0, smoothR));
    if (kf > 0.0) { float ep = max(px * 0.55, 0.0035); float hx = textureGrad(uGTex, pa + vec3(ep, 0.0, 0.0), du * 0.55, dv * 0.55).a - a.a, hz = textureGrad(uGTex, pa + vec3(0.0, ep, 0.0), du * 0.55, dv * 0.55).a - a.a;
      gG = clamp(vec2(hx, hz) / ep * (layer == 1.0 ? 0.026 : layer == 0.0 ? 0.0055 : 0.014), -0.6, 0.6) * kf * smoothR; }
    if (rowA > 0.5) gG -= rowDir * sin(rowPh) * (rowA < 6.0 ? 0.36 : 0.13) * vKind.y;
  }
  base = mix(base, base * vec3(0.95, 0.62, 0.36) + vec3(0.055, 0.026, 0.008), (1.0 - ga.g) * 0.75);      // leaves under the autumn trees
  gShade = ga.r * mix(1.0, ga.b, smoothstep(0.80, 0.97, max(abs(xz.x - uShBox.x), abs(xz.y - uShBox.y)) / uShBox.z));      // long tree shadows where the real shadow map ends
  base *= mix(vec3(0.50, 0.55, 0.62), vec3(1.0), gShade);
  base *= 1.0 - 0.32 * uRainy;
  #endif
  diffuseColor.rgb = base;
}`;
