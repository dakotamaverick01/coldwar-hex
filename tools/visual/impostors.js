/* Middle-distance trees: each detailed tree is photographed once at start-up from three heights into one picture
   sheet; every far tree is then a single flat card that always faces the camera and shows the right photo.
   The card is lit with the photographed surface directions, and casts a leafy shadow. */
const IMP_EL = [10, 38, 66], IMP_T = 256;
{
  const vars = []; for (const kind of ['spruce', 'broad']) for (const set of detailSets[kind]) vars.push({ kind, set });
  const NV = vars.length, W = NV * IMP_T, H = IMP_EL.length * IMP_T;
  const opt = { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter };
  const rtCol = new THREE.WebGLRenderTarget(W, H, opt), rtNor = new THREE.WebGLRenderTarget(W, H, opt);
  const bakeMat = (bark) => new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    uniforms: { tMap: { value: bark ? barkTex : leafTex }, uN: { value: 0 }, uR: { value: 1 }, uTop: { value: 1 } },
    vertexShader: 'attribute vec3 color; varying float vS; varying vec2 vU; varying vec3 vN, vP; void main(){ vU = uv; vS = color.r; vP = position; vN = normalize(mat3(viewMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tMap; uniform float uN, uR, uTop; varying float vS; varying vec2 vU; varying vec3 vN, vP;
      void main(){ vec4 t = texture2D(tMap, vU); ${bark ? 't.rgb *= vS * vec3(0.24, 0.20, 0.17);' : 'if (t.a < 0.33) discard; t.rgb *= vS;'}
        gl_FragColor = uN > 0.5 ? vec4(normalize(vN) * 0.5 + 0.5, 1.0) : vec4(sqrt(clamp(t.rgb, 0.0, 1.0)), 1.0); }` });
  const mL = bakeMat(false), mB = bakeMat(true), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const keepC = renderer.getClearColor(new THREE.Color()).clone(), keepA = renderer.getClearAlpha(), keepAuto = renderer.autoClear;
  for (const v of vars) {
    v.set.leaves.geometry.computeBoundingBox(); const b = v.set.leaves.geometry.boundingBox;
    v.top = b.max.y; v.r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z); v.half = Math.max(v.top / 2, v.r) * 1.05; v.cy = v.top / 2;
  }
  renderer.setClearColor(0x000000, 0); renderer.autoClear = false;
  for (const [rt, n] of [[rtCol, 0], [rtNor, 1]]) {
    renderer.setRenderTarget(rt); rt.scissorTest = false; renderer.clear();
    vars.forEach((v, i) => IMP_EL.forEach((el, j) => {
      const e = THREE.MathUtils.degToRad(el), m1 = new THREE.Mesh(v.set.leaves.geometry.clone(), mL), m2 = new THREE.Mesh(v.set.bark.geometry.clone(), mB);
      for (const m of [m1, m2]) { m.frustumCulled = false; sc.add(m); }
      for (const m of [mL, mB]) { m.uniforms.uN.value = n; m.uniforms.uR.value = v.r; m.uniforms.uTop.value = v.top; }
      Object.assign(oc, { left: -v.half, right: v.half, top: v.half, bottom: -v.half }); oc.updateProjectionMatrix();
      oc.position.set(0, v.cy + Math.sin(e) * 8, Math.cos(e) * 8); oc.lookAt(0, v.cy, 0);
      rt.viewport.set(i * IMP_T, j * IMP_T, IMP_T, IMP_T); renderer.setRenderTarget(rt); renderer.render(sc, oc);
      sc.remove(m1, m2); m1.geometry.dispose(); m2.geometry.dispose();
    }));
  }
  renderer.setRenderTarget(null); renderer.setClearColor(keepC, keepA); renderer.autoClear = keepAuto;
  U.uImpC = { value: rtCol.texture }; U.uImpN = { value: rtNor.texture };
  const VERT_HEAD = '#include <common>\nattribute vec3 aImp; varying vec3 vIU; varying vec3 vIR, vID; varying vec2 vIT; uniform vec3 uSunDir;\n';
  const VERT = (dir, push) => `#include <begin_vertex>
    { mat3 im3 = mat3(instanceMatrix); vec3 ctr = (instanceMatrix * vec4(0.0, aImp.z, 0.0, 1.0)).xyz;
      float sx = length(im3[0]), sy = length(im3[1]), fl = im3[0].x < 0.0 ? -1.0 : 1.0;
      vec3 vd = ${dir}; vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), vd)), up = cross(vd, rt);
      float wr = fract(aImp.x) * 1.0204; vec3 off = rt * position.x * wr * aImp.y * sx + up * position.y * aImp.y * mix(sy, sx, vd.y * vd.y) ${push};
      vec3 lp = ctr + off - instanceMatrix[3].xyz; transformed = vec3(dot(im3[0], lp) / dot(im3[0], im3[0]), dot(im3[1], lp) / dot(im3[1], im3[1]), dot(im3[2], lp) / dot(im3[2], im3[2]));      // the inverse of turn and scale, without a full matrix inverse
      float t = clamp((degrees(asin(clamp(vd.y, -1.0, 1.0))) - ${f1(IMP_EL[0])}) / 28.0, 0.0, 1.999);
      vIT = vec2(floor(t), smoothstep(0.40, 0.60, fract(t))); vIU = vec3((position.xy * vec2(fl * wr, 1.0)) * 0.5 + 0.5, floor(aImp.x)); vIR = rt * fl; vID = vd; }`;
  const FRAG_HEAD = `#include <common>
    varying vec3 vIU; varying vec3 vIR, vID; varying vec2 vIT; uniform sampler2D uImpC, uImpN;
    vec4 impTex(sampler2D s){ vec2 g = vec2(${f1(NV)}, ${f1(IMP_EL.length)}), q = clamp(vIU.xy, 0.012, 0.988) + vec2(vIU.z, vIT.x);
      vec2 dx = dFdx(vIU.xy) / g, dy = dFdy(vIU.xy) / g;
      if (vIT.y < 0.01) return textureGrad(s, q / g, dx, dy); if (vIT.y > 0.99) return textureGrad(s, (q + vec2(0.0, 1.0)) / g, dx, dy);
      return mix(textureGrad(s, q / g, dx, dy), textureGrad(s, (q + vec2(0.0, 1.0)) / g, dx, dy), vIT.y); }
    float impA(float a){ float px = max(length(dFdx(vIU.xy)), length(dFdy(vIU.xy))) * ${f1(IMP_T)}; return a * (1.0 + 0.22 * max(0.0, log2(max(px, 1.0)))); }`;
  const impMat = (() => {
    const m = patch(new THREE.MeshLambertMaterial({ color: 0xffffff, alphaToCoverage: true }), { wind: true, imp: true }), prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT('normalize(cameraPosition - ctr)', ''));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec4 ic = impTex(uImpC); float ia = impA(ic.a); if (ia < 0.30) discard;
          vec3 irgb = ic.rgb / max(ic.a, 0.05); diffuseColor.rgb *= irgb * irgb;
          diffuseColor.a = clamp((ia - 0.48) / max(fwidth(ia), 0.02) + 0.5, 0.0, 1.0);`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { vec4 nt = impTex(uImpN); vec3 nn = nt.rgb / max(nt.a, 0.05) * 2.0 - 1.0; vec3 iu = cross(vID, vIR * (dot(cross(vec3(0.0,1.0,0.0), vID), vIR) < 0.0 ? -1.0 : 1.0));
            normal = normalize((viewMatrix * vec4(vIR * nn.x + iu * nn.y + vID * nn.z, 0.0)).xyz); }`);
    };
    m.shadowSide = THREE.DoubleSide;      // the card faces the sun: without this the engine draws only its back, and no tree casts a shadow
    return addFade(m, true);
  })();
  const impDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  impDepth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT('uSunDir', '- vd * aImp.y * sx * 0.75 * smoothstep(-0.9, 0.1, position.y)'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <map_fragment>', 'if (impA(impTex(uImpC).a) < 0.42) discard;');
  };
  const byMesh = new Map();
  for (const kind of ['spruce', 'broad']) for (const ref of lodRefs[kind]) (byMesh.get(ref.im) || byMesh.set(ref.im, []).get(ref.im)).push(ref);
  const quadG = new THREE.PlaneGeometry(2, 2);
  for (const [im, refs] of byMesh) {
    const g = quadG.clone(), a = new Float32Array(im.count * 3);
    for (const r of refs) { const k = (r.kind === 'broad' ? detailSets.spruce.length : 0) + r.v, v = vars[k]; a[r.i * 3] = k + Math.min(0.98, v.r / v.half * 1.06 * 0.98);      // which photo, and how much of its width the tree fills: spruces are slim, so their cards are too
      a[r.i * 3 + 1] = v.half; a[r.i * 3 + 2] = v.cy; }
    g.setAttribute('aImp', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aFade', im.geometry.attributes.aFade);
    im.geometry = g; im.material = impMat; im.customDepthMaterial = impDepth;
  }
}
