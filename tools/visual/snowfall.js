/* Falling snow as real flakes in the scene. They hang at fixed places in the world and only fall and drift, so houses and trees hide them,
   and turning or moving the camera moves past them. Snow fills the lowest 45 units above the ground: close up you stand in it, zoomed out you look down on it.
   Three boxes of flakes travel with the camera (near, middle, the whole view); a flake that leaves a box on one side comes back on the other. One draw call.
   Seen from high up, squalls drift over the land as well: a few wide soft veils (second draw call, only when zoomed out). */
const snowfall = WINTER ? (() => {
  const LAYERS = [[4500, 15, 15, 0.024], [12000, 60, 45, 0.045], [13000, 250, 45, 0.15]];      // how many, width, height, size of a flake
  const n = LAYERS.reduce((a, l) => a + l[0], 0), pos = new Float32Array(n * 3), box = new Float32Array(n * 4), seed = new Float32Array(n * 2);
  let q = 91357, i = 0; const rnd = () => (q = (q * 1103515245 + 12345) % 2147483648) / 2147483648;
  LAYERS.forEach(([m, w, h, s], k) => { for (let j = 0; j < m; j++, i++) { pos.set([rnd() * w, rnd() * h, rnd() * w], i * 3); box.set([w, h, s * (0.6 + 0.8 * rnd()), k], i * 4); seed.set([rnd(), rnd()], i * 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBox', new THREE.BufferAttribute(box, 4)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  const u = Object.assign({ uPx: { value: 1 }, uAmt: { value: 0 }, uFloor: { value: 0 }, uC: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } }, U);
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aBox; attribute vec2 aSeed; uniform float uTime, uPx, uAmt, uFloor; uniform vec3 uC[3]; varying float vA; varying vec3 vWPos; varying vec3 vS;
      void main(){
        vec3 c = aBox.w < 0.5 ? uC[0] : aBox.w < 1.5 ? uC[1] : uC[2], b = aBox.xyx; float t = uTime;
        vec3 p = position + vec3(t * (1.5 + 0.7 * aSeed.y), -t * (2.0 + 1.1 * aSeed.x), t * (0.5 + 0.5 * aSeed.x));
        p += vec3(sin(t * 1.3 + aSeed.x * 40.0), 0.0, cos(t * 1.1 + aSeed.y * 40.0)) * 0.22 + vec3(1.4 * sin(t * 0.31 + position.z * 0.05), 0.0, 0.0);
        p = c + mod(p - c + b * 0.5, b) - b * 0.5; vWPos = p;
        vec3 e = abs(p - c) / (b * 0.5); vec4 mv = viewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.05), s = aBox.z * uPx / d;
        vec3 vel = vec3(1.85, -2.5, 0.75); vec2 dir = (viewMatrix * vec4(vel, 0.0)).xy * vec2(1.0, -1.0); float run = length(dir); vS = vec3(run > 0.01 ? dir / run : vec2(0.0, 1.0), 1.0 + 1.1 * min(1.0, run / 3.0));      // a flake is a short streak along its fall, a dot when it comes straight at you
        vA = step(aSeed.x * 0.999, uAmt) * (1.0 - smoothstep(0.8, 1.0, max(e.x, e.z))) * (1.0 - smoothstep(26.0, 45.0, p.y - uFloor)) * smoothstep(0.8, 2.4, d);
        if (aBox.w > 1.5) vA *= smoothstep(22.0, 45.0, d); else if (aBox.w > 0.5) vA *= smoothstep(4.0, 9.0, d);      // the coarse flakes stay away from the lens
        s *= vS.z; vA *= min(1.0, s / 2.4) * 0.85; gl_PointSize = clamp(s, 2.4, 26.0);
        gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }`,
    fragmentShader: `${GLSL_FOG}
      varying float vA; varying vec3 vWPos; varying vec3 vS;
      void main(){ vec2 q = (gl_PointCoord - 0.5) * 2.0; q = vec2(dot(q, vS.xy), dot(q, vec2(-vS.y, vS.x)) * vS.z);
        float r = dot(q, q), a = vA * (1.0 - smoothstep(0.1, 1.0, r)); if (a < 0.004) discard;
        gl_FragColor = vec4(applyFog(uFogCol * 1.5 + uSunCol * 0.02, vWPos), a); }` });
  const m = new THREE.Points(g, mat), f = new THREE.Vector3(); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  const V = 46, vg = new THREE.InstancedBufferGeometry(), at = new Float32Array(V * 4); vg.instanceCount = V; for (let k = 0; k < V * 4; k++) at[k] = rnd();
  vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); vg.setIndex([0, 1, 2, 0, 2, 3]); vg.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  const veil = new THREE.Mesh(vg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aAt; uniform float uTime, uAmt, uFloor; uniform vec3 uC[3]; varying float vA; varying vec2 vQ; varying vec3 vWPos;
      void main(){ vec3 c = uC[2], b = vec3(320.0, 1.0, 320.0), p = vec3(aAt.x * 320.0 + uTime * 3.2, 0.0, aAt.z * 320.0 + uTime * 1.3); p = c + mod(p - c + b * 0.5, b) - b * 0.5; p.y = uFloor + 14.0 + 16.0 * aAt.y; vWPos = p; vQ = position.xy;
        vec3 e = abs(p - c) / 160.0; vec4 mv = viewMatrix * vec4(p, 1.0); vA = uAmt * (1.0 - smoothstep(0.7, 1.0, max(e.x, e.z))) * smoothstep(75.0, 130.0, -mv.z) * (0.08 + 0.10 * aAt.w);
        mv.xy += position.xy * (13.0 + 9.0 * aAt.w) * vec2(1.25, 0.85); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }`,
    fragmentShader: `${GLSL_FOG}
      varying float vA; varying vec2 vQ; varying vec3 vWPos; void main(){ float r = max(0.0, 1.0 - dot(vQ, vQ)); gl_FragColor = vec4(applyFog(uFogCol * 1.4, vWPos), vA * r * r); }` }));
  veil.frustumCulled = false; veil.renderOrder = 5.9; veil.visible = false; scene.add(veil);
  return { mesh: m, tick() {
    const amt = post.uniforms.uSnow.value; m.visible = amt > 0.01; veil.visible = m.visible && cam.dist > 60; if (!m.visible) return;
    camera.getWorldDirection(f); const C = u.uC.value, o = camera.position; u.uAmt.value = amt; u.uFloor.value = groundY; u.uPx.value = smoke.material.uniforms.uPx.value;
    C[0].copy(o).addScaledVector(f, 6); C[1].copy(o).addScaledVector(f, 26); C[1].y = groundY + 22; C[2].copy(o).addScaledVector(f, Math.min(cam.dist, 110)); C[2].y = groundY + 22;
  } };
})() : null;
