// The two closed roads (Cairo and Giza): shape, height, zones and the ground around them.
import { mix, cl, ss, fbm, vn, TAU } from './util.js';
// Which road to build: chosen in the start menu (menu.js), or by the test script.
export const ROAD = (globalThis.process?.env?.ROAD || globalThis.AR?.opt.road) === 'giza' ? 'giza' : 'cairo', GIZA = ROAD === 'giza';
// Middle of each lane, in metres from the centre line. Cairo has two lanes each way, Giza has one.
export const LANES = GIZA ? [1.95] : [1.95, 5.5];
// Where a drive starts, in metres along the road: Giza beside the great pyramid, before the Smart Village; Cairo on the bridge, facing Cairo Tower.
export const START = GIZA ? 1290 : 1575;
export const NIGHT = globalThis.AR?.opt.time === 'night';
const rad = t => { const w = 1 - .8 * ss(1.55, 1.8, t) * (1 - ss(2.45, 2.75, t));
  return 800 + 90 * Math.sin(2 * t + .6) + w * (52 * Math.sin(5 * t + 1) + 20 * Math.sin(9 * t + 2) + 9 * Math.sin(16 * t)); };
const radE = t => 880 + 62 * Math.sin(2 * t + .7) + 34 * Math.sin(5 * t + .4) + 12 * Math.sin(9 * t + 2), T00 = 1.18;
const raw = GIZA ? t => { t += T00; const r = radE(t); return [r * Math.cos(t) * 1.12, -r * Math.sin(t)]; } : t => [rad(t) * Math.cos(t) * 1.12, -rad(t) * Math.sin(t)];
// Resample the curve at equal distances of about one metre.
const M = 24000, acc = new Float64Array(M + 1), pts = []; for (let i = 0; i <= M; i++) { pts.push(raw(i / M * TAU)); if (i) acc[i] = acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
export const L = acc[M], N = Math.round(L), DS = L / N;
export const X = new Float64Array(N), Z = new Float64Array(N), TX = new Float64Array(N), TZ = new Float64Array(N), Y = new Float64Array(N), K = new Float64Array(N);
for (let i = 0, j = 0; i < N; i++) { const s = i * DS; while (acc[j + 1] < s) j++; const f = (s - acc[j]) / (acc[j + 1] - acc[j]); X[i] = mix(pts[j][0], pts[j + 1][0], f); Z[i] = mix(pts[j][1], pts[j + 1][1], f); }
for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N, dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
for (let i = 0; i < N; i++) { const a = (i + N - 6) % N, b = (i + 6) % N; let d = Math.atan2(TX[b], -TZ[b]) - Math.atan2(TX[a], -TZ[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); K[i] = d / (12 * DS); }
export const NC = Math.round(L / 80), CL = L / NC;                // pieces of about 80 m
const snap = s => Math.round(s / CL) * CL;
const NO = -1e6; export const B0 = GIZA ? NO : snap(1600), B1 = GIZA ? NO : snap(2200), T0 = GIZA ? NO : snap(3200), T1 = GIZA ? NO : snap(3680);
const knots = GIZA ? [[0, 14], [600, 16], [1200, 19], [1900, 17], [2700, 17], [3150, 14], [3700, 10], [4300, 6.5], [5000, 6.5], [5500, 11], [L, 14]] : [[0, 9], [1450, 9], [1800, 14.5], [2050, 14.5], [2330, 9], [3000, 8], [3800, 8], [4300, 9], [L, 9]];
for (let i = 0; i < N; i++) { const s = i * DS; let k = 0; while (k < knots.length - 2 && s > knots[k + 1][0]) k++; Y[i] = mix(knots[k][1], knots[k + 1][1], ss(knots[k][0], knots[k + 1][0], s)); }
export const wrap = s => ((s % L) + L) % L;
export const lerpA = (A, s) => { const q = wrap(s) / DS, i = Math.floor(q) % N, f = q - Math.floor(q); return A[i] + (A[(i + 1) % N] - A[i]) * f; };
export const elev = s => lerpA(Y, s), curv = s => lerpA(K, s);
export function frame(s, o = {}) { o.x = lerpA(X, s); o.z = lerpA(Z, s); o.tx = lerpA(TX, s); o.tz = lerpA(TZ, s); const l = Math.hypot(o.tx, o.tz); o.tx /= l; o.tz /= l; o.y = lerpA(Y, s); return o; }
const F = {};
export const at = (s, u, h = 0) => { frame(s, F); return [F.x - F.tz * u, F.y + h, F.z + F.tx * u]; };   // u: metres to the right of the centre line
export const heading = s => { frame(s, F); return Math.atan2(F.tx, -F.tz); };
export const grade = s => (elev(s + 3) - elev(s - 3)) / 6;
const band = (s, a, b, w) => ss(a - w, a + w, s) * (1 - ss(b - w, b + w, s));
// Corniche: the road beside the Nile in Cairo
export const cornicheW = s => { if (GIZA) return 0; s = wrap(s); return Math.max(band(s, 800, 1470, 60), band(s, 4600, 5080, 60)); };
export const bridge = s => { if (GIZA) return false; s = wrap(s); return s >= B0 && s < B1; };
export const tunnel = s => { if (GIZA) return false; s = wrap(s); return s >= T0 && s < T1; };
export const bridgeW = s => GIZA ? 0 : band(wrap(s), B0, B1, 45), tunnelW = s => GIZA ? 0 : band(wrap(s), T0, T1, 14);
// ---------- Giza: the Nile in the east, pyramids in the west, dunes between ----------
export const nileX = z => 1224 + 46 * Math.sin(z / 330 + .4) + 70 * Math.sin(z / 1500), NILE = 95;      // centre line and half width
export const nileD = (x, z) => Math.abs(x - nileX(z)) - NILE;                                          // metres from the water's edge
export const greenW = (x, z) => 1 - ss(70, 230, nileD(x, z) + 60 * (fbm(x * .008, z * .008, 2) - .5));  // farmland beside the river
export const PYR = [[-1300, -430, 230, 147, 0], [-1345, 10, 215, 144, 1], [-1300, 330, 108, 65, 0], [-1160, -600, 46, 28, 0], [-1215, -650, 44, 27, 0], [-1215, 440, 38, 23, 0]]; // x, z, base, height, smooth cap
export const V0 = 2920, V1 = 3560, villageW = s => GIZA ? band(wrap(s), V0, V1, 60) : 0;
// Smart Village: lawns, offices and a glass pyramid in a small lake
export const S0 = 1960, S1 = 2700, POND = [2235, 82, 74, 52], smartW = s => GIZA ? band(wrap(s), S0, S1, 40) : 0, pondD = (s, u) => Math.max(Math.abs(s - POND[0]) - POND[2], Math.abs(u - POND[1]) - POND[3]);
const ridge = (x, y) => { const n = 1 - Math.abs(2 * vn(x, y) - 1); return n * n * (3 - 2 * n); };
export function desert(x, z) { // land far from the road
  const pl = 1 - ss(330, 620, Math.hypot(x + 1300, (z + 90) * .62)), g = greenW(x, z), r = Math.hypot(x, z), d = ridge(x * .0056 + z * .0019 + 3, z * .0078 + 7) * 17 + ridge(x * .017 + 3, z * .021) * 3.2;
  let h = mix(8 + d, 17, pl); h = mix(h, 3.4 + fbm(x * .02, z * .02, 2), g); h += ss(2900, 3500, r) * (1 - g) * 130 * Math.max(0, fbm(x * .0011 + 5, z * .0011) * 1.7 - .5);
  return mix(-6, h, ss(-14, 16, nileD(x, z)));
}
function groundG(s, u, x, z) {
  const a = Math.abs(u), y0 = elev(s), v = villageW(s), n = fbm(x * .09, z * .09, 3) - .42; let h = y0 - .05 + ss(7.8, 14, a) * (.2 + n * 1.9) * (1 - .8 * v);
  const sw = smartW(s); h = mix(h, desert(x, z), ss(mix(15, 60, v), mix(150, 230, v), a)); if (sw > 0) { h = mix(h, elev(s) - .05 + ss(7.8, 8.2, a) * .12, sw * (1 - ss(170, 240, a))); if (u > 0) h = mix(elev(POND[0]) - 3, h, ss(-1, 1, pondD(s, u))); } return Math.min(h, mix(-6, h, ss(-14, 16, nileD(x, z))));
}
// ---------- Cairo: the Nile inside the loop and under the bridge, an island with the tower, a hill over the tunnel ----------
export const CITY = 8.6, ISL = GIZA ? [0, 0] : [at(2035, 140)[0], at(2035, 140)[2]];
export const riverOut = s => GIZA ? 0 : ss(1535, 1600, wrap(s)) * (1 - ss(2210, 2275, wrap(s)));            // the river flows out under the bridge
export const bankIn = s => mix(66, 21, cornicheW(s));                                                         // from the road to the inner river bank
export const islD = (x, z) => 112 - Math.hypot((x - ISL[0]) * .9, z - ISL[1]);                            // metres inside the tower island
export const midD = (x, z) => 330 - Math.hypot((x + 30) / 1.12, z);                                        // metres inside the middle island
export const hillW = s => GIZA ? 0 : ss(T0 - 9, T0 + 1, wrap(s)) * (1 - ss(T1 - 1, T1 + 9, wrap(s)));
function groundC(s, u, x, z) {
  const y0 = elev(s), a = Math.abs(u), n = fbm(x * .02, z * .02, 3) - .5, out = riverOut(s); let h = mix(y0 - .06, CITY, ss(12, 40, a)) + ss(8, 8.3, a) * .16;
  if (u < 0) h = mix(h, -6, Math.max(ss(bankIn(s) - .5, bankIn(s) + 2.5, a), out)); else h = mix(h, -6, out);
  h = Math.max(h, mix(-6, 5 + n * 2, ss(-3, 5, midD(x, z))), mix(-6, 5.2 + n, ss(-3, 5, islD(x, z)))); const hw = ss(T0 - 60, T0 + 40, wrap(s)) * (1 - ss(T1 - 40, T1 + 60, wrap(s)));
  if (u > 0 || tunnel(s)) h += hw * (u > 0 ? ss(8, 150, a) * (1 - ss(260, 420, a)) * (46 + 16 * n) : 0); if (tunnel(s)) { const cap = y0 + 13 + 5 * n; h = u > 0 ? Math.max(cap + ss(20, 120, a) * 30 * (1 - ss(260, 420, a)), h) : mix(cap, h, ss(24, 60, a)); } return h;
}
// Ground height at road distance s and side offset u. Lake surface is height 0.
export function ground(s, u, x, z) {
  return GIZA ? groundG(s, u, x, z) : groundC(s, u, x, z);
}
// Follow a moving point along the road: returns the new s and side offset u.
export function project(x, z, s) { let u = 0; for (let i = 0; i < 3; i++) { frame(s, F); const dx = x - F.x, dz = z - F.z; u = -F.tz * dx + F.tx * dz; s += cl(dx * F.tx + dz * F.tz, -20, 20); } return [wrap(s), u]; }
export function nearest(x, z) { let b = 1e18, k = 0; for (let i = 0; i < N; i += 12) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < b) { b = d; k = i; } } let bb = 1e18, kk = k; for (let j = k - 12; j <= k + 12; j++) { const i = (j + N) % N, d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bb) { bb = d; kk = i; } } const u = -TZ[kk] * (x - X[kk]) + TX[kk] * (z - Z[kk]); return [kk * DS, Math.sign(u || 1) * Math.sqrt(bb)]; }
