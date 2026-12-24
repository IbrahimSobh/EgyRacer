// Dark tyre marks on the road. They stay for a while after hard braking or sliding, then fade away.
import * as T from 'three';
import { ss } from './util.js';
const STAY = 12, FADE = 9;                                          // seconds at full strength, then seconds to fade
export function makeMarks(n = 1600) {                               // n: the most pieces kept; the oldest piece is used again
  const g = new T.BufferGeometry(), P = new Float32Array(n * 12), D = new Float32Array(n * 12), I = new Uint32Array(n * 6), now = { value: 0 };
  for (let i = 0; i < n; i++) { I.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); for (let k = 0; k < 4; k++) D.set([k % 2 ? 1 : -1, 0, -1e3], (i * 4 + k) * 3); }
  const pos = new T.BufferAttribute(P, 3), info = new T.BufferAttribute(D, 3); pos.setUsage(T.DynamicDrawUsage); info.setUsage(T.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('info', info); g.setIndex(new T.BufferAttribute(I, 1));
  // info: which side of the mark, how strong, and when it was made
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { now }, vertexShader: `attribute vec3 info;uniform float now;varying float a,x;void main(){x=info.x;a=info.y*clamp(1.-(now-info.z-${STAY}.)/${FADE}.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: 'varying float a,x;void main(){float e=1.-smoothstep(.7,1.,abs(x));gl_FragColor=vec4(0.,0.,0.,a*e*(.82+.18*cos(x*11.)));}' });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; let i = 0; const last = [null, null];
  return { mesh, get count() { let k = 0; for (let j = 0; j < n; j++) if (D[j * 12 + 1] > 0 && now.value - D[j * 12 + 2] < STAY + FADE) k++; return k; },
    // wheels: two points on the road [x, y, z]. w: width of the tyre. k: strength from 0 to 1.
    step(t, wheels, w, k) {
      now.value = t; let dirty = false; if (k < .06) { last[0] = last[1] = null; return; }
      wheels.forEach((p, j) => { const o = last[j]; if (!o) { last[j] = { p, k: 0, e: null }; return; } const dx = p[0] - o.p[0], dz = p[2] - o.p[2], d = Math.hypot(dx, dz); if (d < .3) return; if (d > 8) { last[j] = { p, k: 0, e: null }; return; } // too far: the vehicle was put back on the road
        const nx = -dz / d * w / 2, nz = dx / d * w / 2, e = [p[0] - nx, p[1], p[2] - nz, p[0] + nx, p[1], p[2] + nz], b = o.e ?? [o.p[0] - nx, o.p[1], o.p[2] - nz, o.p[0] + nx, o.p[1], o.p[2] + nz], s = .72 * ss(0, .8, k); i = (i + 1) % n; P.set(b, i * 12); P.set(e, i * 12 + 6); for (let q = 0; q < 4; q++) { D[(i * 4 + q) * 3 + 1] = q < 2 ? o.k : s; D[(i * 4 + q) * 3 + 2] = t; } last[j] = { p, k: s, e }; dirty = true; });
      if (dirty) pos.needsUpdate = info.needsUpdate = true;
    } };
}
