// Small maths helpers, seeded random numbers and noise.
export const mix = (a, b, t) => a + (b - a) * t;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const TAU = Math.PI * 2;
let seed = 7;
export const reseed = n => { seed = n >>> 0; };
export const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function vn(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v);
}
export function fbm(x, y, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); n += a; x = x * 2.03 + 17; y = y * 2.03 + 5; a *= .5; } return s / n; }
// Repeating noise, used to fill textures.
export function tileNoise(size, freq, oct, sd) {
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = .5, s = 0, n = 0, f = freq;
    for (let o = 0; o < oct; o++) {
      const px = x / size * f, py = y / size * f, i = Math.floor(px), j = Math.floor(py); let u = px - i, v = py - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i1 = (i + 1) % f, j1 = (j + 1) % f, q = sd + o * 101;
      s += a * mix(mix(h2(i + q, j), h2(i1 + q, j), u), mix(h2(i + q, j1), h2(i1 + q, j1), u), v); n += a; a *= .5; f *= 2;
    }
    out[y * size + x] = s / n;
  }
  return out;
}
