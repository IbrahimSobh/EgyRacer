// Tools shared by both roads: sky, plants, long strips of ground, rails, signs and the per-frame updates.
import * as T from 'three';
import * as Q from './route.js';
import { mix, rnd, R } from './util.js';
import { STARS } from './night.js';

// Direction towards the sun: late afternoon in Cairo, morning in Giza. At night: towards the moon.
export const SUN = (() => { if (Q.NIGHT) { const h = !Q.GIZA ? Q.heading(1780) - .26 : 4.62, e = !Q.GIZA ? .25 : .34; return new T.Vector3(Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)); } const lake = !Q.GIZA, h = lake ? Q.heading(260) : 2.25, e = lake ? .33 : .46; return new T.Vector3(Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)); })();
export const V = (x, y, z) => new T.Vector3(x, y, z), at = (s, u, h) => V(...Q.at(s, u, h)), yaw = s => -Q.heading(s);
export const N2 = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
// Draws the sky once into a cube picture, then shows that picture.
export function makeSky(ren, sc, skyS) {
  const cubeRT = new T.WebGLCubeRenderTarget(1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cubeCam = new T.CubeCamera(.1, 100, cubeRT); cubeCam.update(ren, skyS);
  const sky = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.ShaderMaterial({ side: 1, depthWrite: false, uniforms: { c: { value: cubeRT.texture } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.999999;}', fragmentShader: Q.NIGHT ? `varying vec3 d;uniform samplerCube c;${STARS}void main(){vec4 q=textureCube(c,d);gl_FragColor=vec4(q.rgb+stars(normalize(d))*q.a,1.);}` : 'varying vec3 d;uniform samplerCube c;void main(){gl_FragColor=vec4(textureCube(c,d).rgb,1.);}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.layers.enable(1); sc.add(sky);
  return { sky, cube: cubeRT.texture };
}
export const std = (color, roughness = .8, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o }), lam = (color, o = {}) => new T.MeshLambertMaterial({ color, ...o });
export const foliage = (map, color, tr, o = {}) => { const m = new T.MeshLambertMaterial({ map, color, vertexColors: true, side: 2, alphaTest: .4, alphaToCoverage: true, ...o }); m.onBeforeCompile = s => { s.uniforms.sD = { value: SUN }; s.uniforms.tc = { value: new T.Color(1, .78, .46).multiplyScalar(tr * (Q.NIGHT ? .012 : 1)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 sD,tc;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <opaque_fragment>', '{float k=pow(max(dot(normalize(vW-cameraPosition),sD),0.),4.);outgoingLight+=diffuseColor.rgb*tc*(k*1.5+.10);}\n#include <opaque_fragment>'); }; return m; };
export function makeChunks(sc) {
  // One long set of points shared by all pieces, so there are no seams.
  const chunks = Array.from({ length: Q.NC }, (_, i) => { const g = { s0: i * Q.CL, s1: (i + 1) * Q.CL, base: new T.Group(), near: new T.Group(), imp: [], keep: false }; g.near.visible = false; g.base.visible = false; sc.add(g.base, g.near); return g; });
  const longStrip = (rowsPer, cols, pos, uvf, colf, mat, skip, l1) => {
    const rows = Q.NC * rowsPer, ds = Q.L / rows, m = cols, P = new Float32Array((rows + 1) * m * 3), U = new Float32Array((rows + 1) * m * 2);
    for (let i = 0; i <= rows; i++) for (let j = 0; j < m; j++) { const o = i * m + j, p = pos(i * ds, j, i % rows); P.set(p, o * 3); U.set(uvf(i * ds, j, p), o * 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2));
    const I = []; for (let i = 0; i < rows; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal;
    if (nn.getY(m + 1) < 0) for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } // strips on the left side must also face up, or they are lit from below
    for (let i = 0; i < (rows + 1) * m; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    if (colf) { const C = new Float32Array((rows + 1) * m * 3); for (let i = 0; i < (rows + 1) * m; i++) C.set(colf(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], nn.getY(i)), i * 3); g.setAttribute('color', new T.BufferAttribute(C, 3)); }
    for (let c = 0; c < Q.NC; c++) { const ch = chunks[c]; if (skip && skip(ch)) continue; const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(I.slice(c * rowsPer * (m - 1) * 6, (c + 1) * rowsPer * (m - 1) * 6)); const a = at((c + .5) * Q.CL, pos.mid || 0, 5); q.boundingSphere = new T.Sphere(a, 85); q.boundingBox = new T.Box3().setFromCenterAndSize(a, V(170, 120, 170)); const o = new T.Mesh(q, mat(ch)); o.receiveShadow = true; o.castShadow = !!l1; if (l1) o.layers.enable(1); ch.base.add(o); }
  };
  return { chunks, longStrip };
}
export const sweep = (pr, s0, s1, ds, uvS = 1) => { const n = Math.max(1, Math.round((s1 - s0) / ds)), m = pr.length, P = [], U = [], I = [], acc = [0]; for (let j = 1; j < m; j++) acc.push(acc[j - 1] + Math.hypot(pr[j][0] - pr[j - 1][0], pr[j][1] - pr[j - 1][1])); for (let i = 0; i <= n; i++) { const s = mix(s0, s1, i / n); for (let j = 0; j < m; j++) { P.push(...Q.at(s, pr[j][0], pr[j][1])); U.push(acc[j] * uvS, s * uvS); } } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
export const box = (w, h, d, s, u, y, ry = 0) => { const g = new T.BoxGeometry(w, h, d), p = at(s, u, y); g.rotateY(yaw(s) + ry); g.translate(p.x, p.y, p.z); return g; };
export const rod = (a, b, r0, r1, n = 5, ry = 0) => { const v = b.clone().sub(a), l = v.length(), g = new T.CylinderGeometry(r1, r0, l, n, 1); g.rotateY(ry); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())); const c = a.clone().addScaledVector(v, l / 2); g.translate(c.x, c.y, c.z); return g; };
export const sign = (map, w, h, s, u, y, ry = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, side: 2, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: Q.NIGHT ? .012 : .2 })); o.position.copy(at(s, u, y)); o.rotation.y = yaw(s) + ry; o.layers.enable(1); return o; };
export const inst = (geo, mat, list, grp, sh, tint) => { if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), col = new T.Color(); list.forEach((o, i) => { e.set(tint === 2 ? R(-.4, .4) : 0, o.r, tint === 2 ? R(-.4, .4) : 0); m.compose(V(...o.p), q.setFromEuler(e), V(o.s, o.s, o.s)); im.setMatrixAt(i, m); if (tint === 1) { const h = o.h; im.setColorAt(i, col.setRGB(mix(.8, 1.35, h), mix(.88, 1.05, h), mix(.85, .5, h))); } }); im.computeBoundingSphere(); im.castShadow = sh; im.receiveShadow = sh; grp.add(im); return im; };
export function finish(sc, sun, chunks, more) {
  const last = V(1e9, 0, 0), right = V(-SUN.z, 0, SUN.x).normalize(), up = right.clone().cross(SUN).normalize(); let shown = -1;
  const world = { scene: sc, sun, chunks, ...more,
    reset() { shown = -1; },
    // Show only nearby pieces of road; detailed trees close by, flat pictures further away.
    show(s) { const c = Math.floor(Q.wrap(s) / Q.CL); if (c === shown) return; shown = c; chunks.forEach((ch, i) => { let d = (i - c + Q.NC) % Q.NC; if (d > Q.NC / 2) d -= Q.NC; ch.base.visible = ch.keep || (d >= -2 && d <= (more.ahead || 7)); const nr = d >= -1 && d <= 1; ch.near.visible = nr; for (const m of ch.imp) { m.visible = ch.keep ? d > -4 && d < 9 : true; nr ? m.layers.set(1) : (m.layers.set(0), m.layers.enable(1)); } }); last.x = 1e9; },
    // Move the shadow area along with the car, in whole-pixel steps so shadows do not shimmer.
    shadow(p, fwd) { const c = p.clone().addScaledVector(fwd, 34); if (c.distanceTo(last) < 5) return false; last.copy(c); const px = 104 / sun.shadow.mapSize.x, a = Math.round(c.dot(right) / px) * px, b = Math.round(c.dot(up) / px) * px, d = c.dot(SUN); c.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(SUN, d); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN, 160); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true; return true; } };
  return world;
}
