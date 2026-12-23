// Tree, bush and rock shapes, and flat pictures of the trees for use at a distance.
import * as T from 'three';
import { R, mix, cl, ss, fbm, vn, rnd } from './util.js';
export function merge(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3).fill(1), I = new Uint32Array(m); let o = 0, q = 0;
  for (const g of list) { const a = g.attributes; P.set(a.position.array, o * 3); if (a.normal) Nn.set(a.normal.array, o * 3); if (a.uv) U.set(a.uv.array, o * 2); if (a.color) C.set(a.color.array, o * 3); if (g.index) for (const i of g.index.array) I[q++] = i + o; else for (let i = 0; i < a.position.count; i++) I[q++] = i + o; o += a.position.count; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
const V = (x, y, z) => new T.Vector3(x, y, z), M = (p, e) => new T.Matrix4().compose(p, new T.Quaternion().setFromEuler(e), V(1, 1, 1));
function card(w, h, m, ao, cen) { const g = new T.PlaneGeometry(w, h); g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, c = [], v = V(); for (let i = 0; i < 4; i++) { v.fromBufferAttribute(p, i).sub(cen).normalize(); v.y += .25; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); c.push(ao, ao, ao); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
function broad(h, cr, n) {
  const L = [], B = [], cen = V(0, h * .66, 0), tr = new T.CylinderGeometry(.13, .34, h * .8, 7, 4); tr.translate(0, h * .4, 0); const p = tr.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * .5 + h) * .16); B.push(tr);
  for (let i = 0; i < 7; i++) { const l = cr * R(.6, .95), b = new T.CylinderGeometry(.03, .1, l, 4); b.translate(0, l / 2, 0); b.applyMatrix4(M(V(0, h * R(.35, .62), 0), new T.Euler(0, R(0, 6.28), -R(.7, 1.15), 'YXZ'))); B.push(b); }
  const blobs = []; for (let i = 0; i < 11; i++) { const a = R(0, 6.28), e = R(-.4, 1), r = cr * R(.35, .75); blobs.push([V(Math.cos(a) * r, cen.y + e * h * .27, Math.sin(a) * r), cr * R(.32, .5)]); }
  for (let i = 0; i < n; i++) { const b = blobs[i % 11], q = b[0].clone().add(V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(b[1] * R(.45, 1))), k = cl(q.distanceTo(cen) / cr), w = cr * R(.5, .78); L.push(card(w, w, M(q, new T.Euler(R(-3, 3), R(-3, 3), R(-3, 3))), mix(.35, 1, k) * mix(.6, 1.1, ss(h * .4, h * .95, q.y)), cen)); }
  return [merge(L), merge(B)];
}
function pine(h) {
  const L = [], B = [], tr = new T.CylinderGeometry(.04, .26, h, 6); tr.translate(0, h / 2, 0); B.push(tr);
  for (let y = h * .12; y < h; y += h * .048) { const t = y / h, l = (1 - t) * h * .25 + .3; for (let i = 0; i < 6; i++) { const m = new T.Matrix4().makeRotationY(i / 6 * 6.28 + R(0, 1)).multiply(new T.Matrix4().makeTranslation(0, y, 0)).multiply(new T.Matrix4().makeRotationZ(-.28 + .4 * t)).multiply(new T.Matrix4().makeTranslation(l * .5, 0, 0)).multiply(new T.Matrix4().makeRotationX(-1.57 + R(-.7, .7))); L.push(card(l, l * .74, m, mix(.5, 1, t) * R(.75, 1.1), V(0, y - 1, 0))); } }
  return [merge(L), merge(B)];
}
function bush() { const L = []; for (let i = 0; i < 9; i++) { const q = V(R(-.7, .7), R(.12, .8), R(-.7, .7)), w = R(.95, 1.4); L.push(card(w, w, M(q, new T.Euler(R(-3, 3), R(-3, 3), 0)), mix(.45, 1.05, q.y), V(0, -.1, 0))); } return merge(L); }
function fern() { const L = []; for (let i = 0; i < 4; i++) L.push(card(1.0, 1.1, new T.Matrix4().makeRotationY(i * 1.57 + R(0, .5)).multiply(new T.Matrix4().makeTranslation(0, .42, .2)).multiply(new T.Matrix4().makeRotationX(.5)), 1, V(0, -.5, 0))); return merge(L); }
function rock(s) { const g = new T.IcosahedronGeometry(1, 6), p = g.attributes.position, c = [], v = V(); const nz = (a, b, d) => fbm(a + d * .7 + s * 7, b + d * .4, 4); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = .60 + .58 * nz(v.x * 1.3, v.y * 1.3, v.z * 1.6) - .14 * Math.abs(vn(v.x * 3 + s, v.y * 2 + v.z * 3) - .5); p.setXYZ(i, v.x * d, v.y * d * .85, v.z * d); } 
  // Smooth normals across the split corners of the shape.
  g.computeVertexNormals(); const map = new Map(), n = g.attributes.normal, key = i => p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); for (let i = 0; i < p.count; i++) { const k = key(i), q = map.get(k) || V(); q.x += n.getX(i); q.y += n.getY(i); q.z += n.getZ(i); map.set(k, q); }
  for (let i = 0; i < p.count; i++) { const q = map.get(key(i)), l = q.length() || 1; n.setXYZ(i, q.x / l, q.y / l, q.z / l); const f = nz(p.getX(i) * 4, p.getY(i) * 4, p.getZ(i) * 4), m = ss(.35, .75, q.y / l * .7 + f * .6 - .1), e = .14 + .40 * f; c.push(mix(e * 1.02, .10 + .09 * f, m), mix(e * .98, .13 + .12 * f, m), mix(e * .9, .05, m)); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
export function library() { return { trees: [broad(13, 4.6, 120), broad(16, 5, 130), broad(11, 4, 100), pine(17), pine(13)], bush: [bush(), bush()], fern: fern(), rocks: [rock(1), rock(5), rock(9)] }; }
// Photograph each tree from the side, so distant trees can be two crossed pictures.
export function impostors(ren, lib, mats) {
  const n = lib.trees.length, S = 256, rt = new T.WebGLRenderTarget(S * n, S * 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, colorSpace: T.NoColorSpace }), info = [];
  const sc = new T.Scene(), old = ren.getClearColor(new T.Color()).clone(), oa = ren.getClearAlpha(); ren.setRenderTarget(rt); ren.setClearColor(0x2a3018, 0); ren.clear(); ren.autoClear = false;
  lib.trees.forEach((t, i) => { sc.clear(); t[0].computeBoundingBox(); const b = t[0].boundingBox, w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.02, h = b.max.y * 1.01; info.push([w, h]); t.forEach((g, k) => { const m = mats[i][k]; sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: m.map, color: 0xffffff, vertexColors: true, alphaTest: k ? 0 : .4, side: 2 }))); }); const cam = new T.OrthographicCamera(-w, w, h, 0, -40, 40); rt.viewport.set(i * S, 0, S, S * 2); rt.scissor.set(i * S, 0, S, S * 2); rt.scissorTest = true; ren.setRenderTarget(rt); ren.render(sc, cam); });
  rt.scissorTest = false; rt.viewport.set(0, 0, S * n, S * 2); ren.setRenderTarget(null); ren.autoClear = true; ren.setClearColor(old, oa);
  const geos = info.map(([w, h], i) => { const gs = [0, 1].map(k => { const g = new T.PlaneGeometry(w * 2, h, 2, 2); g.translate(0, h / 2, 0); const u = g.attributes.uv, nn = g.attributes.normal, p = g.attributes.position; for (let j = 0; j < u.count; j++) { u.setXY(j, (i + .01 + u.getX(j) * .98) / n, u.getY(j)); const v = V(p.getX(j) / w * .8, (p.getY(j) / h - .45) * 1.1 + .25, .35).normalize(); nn.setXYZ(j, v.x, v.y, v.z); } g.rotateY(k * Math.PI / 2 + .4); return g; }); return merge(gs); });
  return { tex: rt.texture, geos };
}
