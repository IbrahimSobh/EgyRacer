// How the car moves: engine, gears, brakes, grip, walls. Plus a simple automatic driver for the title screen and tests.
import * as Q from './route.js';
import { cl, mix, ss } from './util.js';
import { RIDES } from './garage.js';
const GR = [3.2, 2.12, 1.56, 1.2, .97, .80], WR = .34, G = 9.81;
const GIZA = Q.GIZA;                                                 // no fence there: loose sand or grass, then a bank
const torque = r => 300 + 190 * ss(1200, 4800, r) - 90 * ss(6400, 8000, r);
export const sideLimit = s => GIZA ? 7.7 : Q.tunnel(s) ? 6.5 : 6.95;
// k: the vehicle's own numbers, from garage.js. stop: true while the brake lamps are on. skid: how hard the tyres are screeching, from 0 to 1 (sound and marks only; it does not change the driving).
export function newCar(s = Q.START, u = Q.LANES.at(-1), k = RIDES.car) { const p = Q.at(s, u); return { k, stop: false, s, u, x: p[0], y: p[1], z: p[2], h: Q.heading(s), vf: 0, vl: 0, r: 0, gear: 1, rpm: 950, rpmS: 950, thr: 0, brk: 0, st: 0, shiftT: 0, scrape: 0, slide: 0, lock: 0, skid: 0, sand: 0, roll: 0, pitch: 0, lap: 0, dist: 0, ev: [] }; }
// Full steering at any speed is a share of what the tyres can hold, so a light tap always gives a light turn.
const steerMax = (v, maxR, help, wb) => Math.min(Math.abs(v) * Math.tan(.55) / wb, maxR * (help ? mix(.94, .74, ss(18, 60, Math.abs(v))) : .94));
export function step(c, inp, dt, help = true) {
  const { mass: MASS, mu: MU, fd: FD } = c.k, m = MASS / 1450;      // m: weight compared with the car
  // Keys are on/off, so steering is eased in and out, more gently at high speed.
  const fast = ss(14, 55, Math.abs(c.vf)), rate = inp.steer === 0 ? mix(5.5, 3.0, fast) : Math.sign(inp.steer) !== Math.sign(c.st) && c.st ? mix(7, 4.0, fast) : mix(3, 1.9, fast); c.st += cl(inp.steer - c.st, -rate * dt, rate * dt);
  c.thr += cl(inp.up - c.thr, -6 * dt, 4.5 * dt); c.brk += cl(inp.down - c.brk, -8 * dt, 6 * dt); const v = c.vf, av = Math.abs(v), rev = inp.down > .05 && v < .6;
  c.stop = inp.down > .05 && !rev || inp.up > .05 && v < -.3 || !!inp.hand && av > .3;
  // Hard braking above 80 km/h makes the tyres screech, until the brake is let go or the vehicle has almost stopped.
  if (v > 22.2 && (c.brk > .85 || inp.hand)) c.lock = 1; else if (c.lock && (av < 2.5 || c.brk < .5 && !inp.hand)) { c.lock = 0; if (c.k.air) c.ev.push(['air', 1]); }
  c.skid += (c.lock * mix(.5, 1, ss(12, 48, av)) * ss(2, 8, av) * (1 - c.sand) - c.skid) * Math.min(1, dt * 14);
  // Engine and automatic gearbox
  const wheelRpm = av / WR * 60 / (2 * Math.PI) * GR[c.gear - 1] * FD; c.shiftT = Math.max(0, c.shiftT - dt); let F = 0;
  if (!rev && c.shiftT <= 0) { const hi = mix(4300, 7350, ss(.25, .95, c.thr)), lo = mix(1900, 3900, c.thr); if (wheelRpm > hi && c.gear < 6) { c.gear++; c.shiftT = .16; c.ev.push(['shift', 1]); } else if (c.gear > 1 && wheelRpm < lo && wheelRpm * GR[c.gear - 2] / GR[c.gear - 1] < hi * .92) { c.gear--; c.shiftT = .14; c.ev.push(['shift', 0]); } }
  const slip = c.gear === 1 && av < 9 ? 2600 * c.thr * (1 - av / 9) : 0; c.rpm = cl(Math.max(950, wheelRpm + slip), 950, 7900); c.rpmS += (c.rpm - c.rpmS) * Math.min(1, dt * 14);
  if (rev) { c.gear = 1; F = -Math.min(5200, 5200 * c.brk) * m * (v > -9 ? 1 : 0); c.rpmS += (1500 + 260 * av - c.rpmS) * Math.min(1, dt * 6); }
  else { if (c.shiftT <= 0 && c.rpm < 7800) F = Math.min(torque(c.rpm) * c.k.pull * c.thr * GR[c.gear - 1] * FD * .88 / WR, MU * MASS * G * .72); F -= c.brk * MU * MASS * G * .98 * Math.sign(v || 1) * Math.min(1, av / 1.2); if (c.thr < .1 && c.brk < .1) F -= Math.sign(v) * Math.min(av * 160, 900) * m; if (v < -.3 && inp.up > 0) F += 7000 * m * c.thr; }
  F -= c.k.drag * v * av + Math.sign(v) * Math.min(av * 200, 190) * m; F -= MASS * G * Q.grade(c.s) * Math.cos(c.h - Q.heading(c.s)); c.sand = GIZA ? ss(4.0, 5.0, Math.abs(c.u)) : 0; F -= Math.sign(v) * c.sand * Math.min(av * 700, av * 200 + 500) * m; if (inp.hand) F -= Math.sign(v) * Math.min(av * 2000, 4200) * m;
  // Turning. The car cannot turn harder than the tyres allow; the handbrake loosens the rear.
  const k = Q.curv(c.s + v * .12), grip = MU * G * (1 - .38 * c.sand), maxR = grip * (inp.hand ? 1.5 : .97) / Math.max(4, av); let want = Math.sign(v) * c.st * steerMax(v, maxR, help, c.k.wb);
  // Steering help always follows the road's own bend; the keys steer on top of it.
  if (help && av > 4) { let e = c.h - Q.heading(c.s); e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < .7) { const free = 1 - Math.abs(c.st); want = cl(want + (k * v * .9 - e * 1.1 * free * free) * Math.min(1, av / 12), -maxR, maxR); } }
  c.r += (want - c.r) * Math.min(1, dt * (inp.hand ? 5 : mix(9, 7, fast) * c.k.turn)); const dh = c.r * dt; c.h += dh;
  // Speed keeps its direction when the nose turns; the tyres then pull it back in line.
  const f0 = c.vf, l0 = c.vl; c.vf = f0 * Math.cos(dh) + l0 * Math.sin(dh); c.vl = l0 * Math.cos(dh) - f0 * Math.sin(dh); const gl = grip * (inp.hand ? .5 : 1.12) * dt; c.vl -= cl(c.vl * Math.min(1, dt * 30 + .2), -gl, gl);
  c.vf += F / MASS * dt; if (!inp.up && !rev && Math.abs(c.vf) < .15) c.vf = 0; c.slide = ss(1.6, 5, Math.abs(c.vl)) * Math.min(1, av / 12);
  c.x += (Math.sin(c.h) * c.vf + Math.cos(c.h) * c.vl) * dt; c.z += (-Math.cos(c.h) * c.vf + Math.sin(c.h) * c.vl) * dt; const o = c.s;[c.s, c.u] = Q.project(c.x, c.z, c.s); let ds = c.s - o; if (ds < -Q.L / 2) { ds += Q.L; c.lap++; } else if (ds > Q.L / 2) { ds -= Q.L; c.lap--; } c.dist += ds;
  // Guardrails and walls
  let e = c.h - Q.heading(c.s); e = Math.atan2(Math.sin(e), Math.cos(e)); const sd = Math.sign(c.u) || 1, lim = sideLimit(c.s) - (c.k.hw - .92) - Math.abs(Math.sin(e)) * (1.5 + c.k.hl - 2.2), over = Math.abs(c.u) - lim; c.scrape = Math.max(0, c.scrape - dt * 9);
  if (over > 0) { const p = Q.at(c.s, sd * lim); c.x = p[0]; c.z = p[2]; c.u = sd * lim; const vt = c.vf * Math.cos(e) - c.vl * Math.sin(e); let vn = c.vf * Math.sin(e) + c.vl * Math.cos(e); if (vn * sd > 0) { const hit = Math.abs(vn); if (hit > 1.1) c.ev.push(['bump', GIZA ? Math.min(hit, 5) * .5 : hit]); vn = -vn * .16; const t = vt * (1 - Math.min(.35, hit * .016)) - Math.sign(vt) * 2.4 * dt; const pull = Math.sign(e) === sd && Math.abs(e) < 1.4 ? Math.min(1, dt * (3 + hit * 2.2)) : 0; c.h -= e * pull; c.r *= .8; e *= 1 - pull; c.vf = t * Math.cos(e) + vn * Math.sin(e); c.vl = -t * Math.sin(e) + vn * Math.cos(e); } if (Math.abs(vt) > 2 && !GIZA) { c.scrape = 1; c.side = sd; } }
  c.y = Q.elev(c.s); c.roll += (cl(c.r * c.vf * .0042, -.05, .05) - c.roll) * Math.min(1, dt * 7); c.pitch += (cl(F / MASS * .0040, -.045, .028) - c.pitch) * Math.min(1, dt * 7);
}
// Automatic driver: looks ahead, brakes for bends and aims for its lane.
export function autopilot(c, cap = 60, lane = Q.LANES.at(-1) - .2, help = true) {
  const MU = c.k.mu; let vmax = cap; for (let d = 0; d < 170; d += 8) { const k = Math.abs(Q.curv(c.s + d)), vc = Math.sqrt(MU * G * .62 / Math.max(k, 1e-4)); vmax = Math.min(vmax, Math.sqrt(vc * vc + 2 * 6 * d)); }
  const la = 7 + c.vf * .55, p = Q.at(c.s + la, lane); let e = Math.atan2(p[0] - c.x, -(p[2] - c.z)) - c.h; e = Math.atan2(Math.sin(e), Math.cos(e)); const v = Math.max(3, c.vf), want = 2 * Math.sin(e) / la * v - (help ? Q.curv(c.s + v * .12) * v * .9 * Math.min(1, v / 12) : 0), full = Math.max(.05, steerMax(v, MU * G * .97 / Math.max(4, v), help, c.k.wb));
  return { steer: cl(want / full, -1, 1), up: c.vf < vmax - .5 ? cl((vmax - c.vf) * .4, .2, 1) : 0, down: c.vf > vmax + 1.5 ? cl((c.vf - vmax) * .3, 0, 1) : 0, hand: false };
}
