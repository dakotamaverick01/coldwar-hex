      void main(){
        // slow brown-green river: crossing ripples pushed along by the current, sky and dark banks mirrored in it, muddy shallows
        vec2 q = vec2(vUv.x, (vUv.y - 0.5) * 2.0); float edge = abs(q.y), fw = length(fwidth(vWPos.xz));
        float warp = lt_noise(vec2(q.x * 0.55 - uTime * 0.10, q.y * 1.1)) * 6.0, slow = lt_noise(vec2(q.x * 0.23 - uTime * 0.05, q.y * 0.7 + 7.0));
        float t = uTime * (1.0 - 0.45 * edge * edge); vec2 g = vec2(0.0);
        vec2 d1 = vec2(0.94, 0.34), d2 = vec2(0.80, -0.60), d3 = vec2(0.36, 0.93), d4 = vec2(0.98, -0.17);
        g += d1 * cos(dot(q, d1) * 5.0 - t * 2.3 + warp) * 0.050 * (1.0 - smoothstep(0.25, 0.9, fw));
        g += d2 * cos(dot(q, d2) * 8.7 - t * 3.1 - warp * 1.4) * 0.045 * (1.0 - smoothstep(0.15, 0.5, fw));
        g += d3 * cos(dot(q, d3) * 13.0 - t * 2.6 + warp * 2.1) * 0.040 * (1.0 - smoothstep(0.10, 0.35, fw));
        g += d4 * cos(dot(q, d4) * 21.0 - t * 5.2 - warp * 2.7) * 0.040 * (1.0 - smoothstep(0.06, 0.2, fw));
        g *= 0.45 + 1.1 * slow;
        vec3 nrm = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(vWPos - cameraPosition), r = reflect(v, nrm); r.y = abs(r.y);
        float fres = 0.03 + 0.85 * pow(1.0 - max(dot(-v, nrm), 0.0), 4.0);
        vec3 skyC = mix(fogColAt(r), mix(uHorizon, uZenith * 1.3, pow(r.y, 0.55)), smoothstep(0.0, 0.3, r.y));
        float bank = smoothstep(0.35, 0.95, edge + (0.5 - abs(r.y - 0.25)) * 0.35 + g.y * 2.0) * (1.0 - smoothstep(0.35, 0.8, r.y));   // trees and banks reflected at low angles
        skyC = mix(skyC, vec3(0.035, 0.045, 0.022), bank * 0.75);
        float shore = smoothstep(0.40, 0.86, edge + (lt_noise(vec2(q.x * 1.3, q.y * 2.0)) - 0.5) * 0.36);
        vec3 body = mix(vec3(0.020, 0.036, 0.024), vec3(0.085, 0.072, 0.040), shore) * (0.55 + 0.35 * uSunCol);
        vec3 c = mix(body, skyC, clamp(0.10 + fres, 0.0, 0.92) * (1.0 - 0.45 * shore));
        float sp = max(dot(r, uSunDir), 0.0); c += uSunCol * (pow(sp, 260.0) * 1.6 + pow(sp, 28.0) * 0.05);
        gl_FragColor = vec4(applyFog(c * cloudShade(vWPos), vWPos), 1.0 - smoothstep(0.66, 0.90, edge + (lt_noise(vec2(q.x * 2.1, q.y * 2.0 + 3.0)) - 0.5) * 0.16));
      }`,
