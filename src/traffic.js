// Other vehicles: they keep to their lane, slow for bends and for whoever is ahead, sound the horn, and can be hit.
import * as Q from './route.js';
import { cl, mix, ss } from './util.js';
// half length, half width, mass in kg, usual speed in metres per second
export const KINDS = { sedan: [2.25, .9, 1350, 23], taxi: [2.2, .88, 1250, 22], suv: [2.35, .96, 1900, 23], van: [2.4, .97, 2100, 20], pickup: [2.55, .93, 1900, 20], lorry: [3.9, 1.2, 8000, 16] };
export const FLEET = Q.GIZA ? ['van', 'taxi', 'pickup', 'sedan', 'lorry', 'van', 'taxi', 'suv'] : ['taxi', 'taxi', 'van', 'van', 'sedan', 'suv', 'lorry', 'taxi', 'taxi', 'sedan', 'suv', 'van', 'sedan', 'lorry', 'van', 'sedan'];
const diff = (a, b) => { let d = Q.wrap(a - b); return d > Q.L / 2 ? d - Q.L : d; };
export function makeTraffic(n = FLEET.length, rn = Math.random) {
  const V = FLEET.slice(0, n).map((kind, i) => { const [hl, hw, m, v] = KINDS[kind]; return { kind, i, dir: i % 2 ? -1 : 1, lane: Q.LANES[(i >> 1) % Q.LANES.length], hl, hw, m, v0: v, v, s: 0, u: 0, lu: 0, yaw: 0, spin: 0, hit: 0, horn: 0, brake: 0, d: 0, stuck: 0, back: 0 }; }), ev = [];
  const free = (q, s) => V.every(o => o === q || o.dir !== q.dir || o.lane !== q.lane || Math.abs(diff(o.s, s)) > 45);
  const put = (q, c, a, b) => { for (let k = 0; k < 30; k++) { const s = Q.wrap(c.s + mix(a, b, rn())); if (!free(q, s)) continue; const kd = KINDS[q.kind]; Object.assign(q, { s, u: q.dir * q.lane, lu: 0, yaw: 0, spin: 0, hit: 0, horn: 0, stuck: 0, back: 0, v0: kd[3] * mix(.88, 1.15, rn()) * (Q.LANES.length > 1 && q.lane < 3 ? 1.12 : 1) }); q.v = q.v0; q.d = diff(s, c.s); return; } };
  const T = { list: V, ev, clear(c) { V.forEach(q => { if (Math.abs(diff(q.s, c.s)) < 40) put(q, c, 300, 900); }); }, reset(c) { V.forEach(q => { q.s = 1e7; }); V.forEach((q, i) => put(q, c, i < 2 ? 130 : 200, i < 2 ? 260 : 900)); },
    step(dt, c) { const e = Math.atan2(Math.sin(c.h - Q.heading(c.s)), Math.cos(c.h - Q.heading(c.s))), pv = c.vf * Math.cos(e) - c.vl * Math.sin(e);
      for (const q of V) { const was = q.d; q.d = diff(q.s, c.s); if (q.d < -170 || q.d > 1000) { put(q, c, 520, 900); continue; }
        // who is ahead in this lane: another vehicle or the player
        let gap = 1e9, lv = 0; for (const o of V) { if (o === q || o.dir !== q.dir || Math.abs(o.u - q.u) > o.hw + q.hw + .2) continue; const g = diff(o.s, q.s) * q.dir; if (g > 0 && g < gap) { gap = g - o.hl - q.hl; lv = o.v; } }
        const pg = -q.d * q.dir, inLane = Math.abs(c.u - q.u) < 1.9; if (pg > 0 && inLane && pg - c.k.hl - q.hl < gap) { gap = pg - c.k.hl - q.hl; lv = pv * q.dir; }
        const k = Math.abs(Q.curv(q.s + q.dir * 18)), v0 = Math.min(q.v0, Math.sqrt(3 / Math.max(k, 1e-4))), dv = q.v - lv; let a = 1.7 * (1 - (Math.max(0, q.v) / v0) ** 4); if (gap < 200) { const w = 4 + Math.max(0, q.v * 1.2 + q.v * dv / 4.4); a -= 1.7 * (w / Math.max(.5, gap)) ** 2; } a = cl(a, -8.5, 1.7); if (q.v <= 0 && a < 0 && q.hit <= 0) { a = 0; q.v = Math.min(0, q.v + 4 * dt); }
        // after a crash the driver brakes, waits a moment, then drives back into the lane
        if (q.hit > 0) { q.hit -= dt; a = -Math.sign(q.v) * Math.min(6, Math.abs(q.v) / dt); } // nose to nose with the player for a while: back away to make room
        if (q.back > 0) { q.back -= dt; q.hit = 0; a = cl((-4.5 - q.v) * 3, -6, 6); } else if (Math.abs(q.v) < 1.2 && gap < 5 && gap === pg - c.k.hl - q.hl) { q.stuck += dt; if (q.stuck > 1.6) { q.stuck = 0; q.back = 2.4; } } else q.stuck = Math.max(0, q.stuck - dt * .5);
        q.brake = a < -1.2 || q.hit > 0 ? 1 : 0; q.v += a * dt; q.s = Q.wrap(q.s + q.dir * q.v * dt);
        const danger = q.dir < 0 && q.d > 0 && q.d < 2.6 * Math.max(12, q.v + pv) && Math.abs(c.u - q.u) < 1.9, blocked = q.dir > 0 && q.d < 0 && gap < 14 && pv < 4 && inLane, side = danger ? -.75 : 0;
        q.horn -= dt; if ((danger || blocked) && q.horn <= 0 && q.d < 220) { q.horn = danger ? 2.2 : 4.5; ev.push(['horn', cl(1 - Math.abs(q.d) / 240, .1, 1), q]); }
        if (q.hit > 0) { q.u += q.lu * dt; q.lu *= Math.exp(-3.5 * dt); q.yaw += q.spin * dt; q.spin *= Math.exp(-4 * dt); } else { const want = cl((q.dir * q.lane + side - q.u) * 1.1, -1.4, 1.4) * Math.min(1, Math.abs(q.v) / 4); q.lu += (want - q.lu) * Math.min(1, dt * 3); q.u += q.lu * dt; const ty = q.dir * Math.atan2(q.lu, Math.max(6, q.v)); q.yaw += (ty - q.yaw) * Math.min(1, dt * 2.5 * Math.min(1, .2 + Math.abs(q.v) / 6)); q.spin = 0; }
        const lim = Q.GIZA ? 6.8 : 7.6 - q.hw; if (Math.abs(q.u) > lim) { q.u = Math.sign(q.u) * lim; q.lu *= -.2; } q.yaw = cl(q.yaw, -1.2, 1.2);
        q.d = diff(q.s, c.s); if (Math.sign(was) !== Math.sign(q.d) && Math.abs(was) < 20) ev.push(['pass', cl(Math.abs(pv - q.dir * q.v) / 60, 0, 1), q]); } },
    // Contact between the player's car and the others. Returns true on a touch.
    collide(c) { let any = false; for (const q of V) { if (Math.abs(diff(q.s, c.s)) > 9) continue; let e = c.h - Q.heading(c.s); e = Math.atan2(Math.sin(e), Math.cos(e)); const C = Math.abs(Math.cos(e)), Sn = Math.abs(Math.sin(e)), yc = Math.abs(Math.cos(q.yaw)), ys = Math.abs(Math.sin(q.yaw)), ds = diff(c.s, q.s), du = c.u - q.u, ps = q.hl * yc + q.hw * ys + c.k.hl * C + c.k.hw * Sn - Math.abs(ds), pu = q.hw * yc + q.hl * ys + c.k.hw * C + c.k.hl * Sn - Math.abs(du); if (ps <= 0 || pu <= 0) continue; any = true;
        const M = c.k.mass, vs = c.vf * Math.cos(e) - c.vl * Math.sin(e), vu = c.vf * Math.sin(e) + c.vl * Math.cos(e), ws = q.dir * q.v, side = pu < ps * .8, n = Math.sign(side ? du : ds) || 1, rel = side ? (vu - q.lu) * n : (vs - ws) * n, share = q.m / (M + q.m); let a = vs, b = vu;
        if (rel < 0) { const J = -(1 + (side ? .25 : .12)) * rel / (1 / M + 1 / q.m), hit = Math.abs(rel); if (side) { b += n * J / M; q.lu -= n * J / q.m; const rub = cl(vs - ws, -3, 3) * .05; a -= rub; } else { a += n * J / M; ws !== null && (q.v = q.dir * (ws - n * J / q.m)); q.spin += cl(du * .5, -1, 1) * Math.min(3.2, hit * .16) * -n; c.r += cl(-du * .22 * n, -.4, .4) * Math.min(3, hit * .12); } if (hit > .8) { c.ev.push(['bump', Math.min(9, hit * (side ? 1.4 : .8))]); if (hit > 3) q.hit = Math.max(q.hit, cl(hit * .2, .5, 2.5)); q.horn = Math.min(q.horn, .6); } }
        const px = side ? 0 : n * ps * share, pz = side ? n * pu * share : 0; const p = Q.at(c.s + px, c.u + pz); c.x = p[0]; c.z = p[2];[c.s, c.u] = Q.project(c.x, c.z, c.s); if (side) q.u -= n * pu * (1 - share); else q.s = Q.wrap(q.s - n * ps * (1 - share)); if (side && Math.abs(vs - ws) > 3) { c.scrape = 1; c.side = -Math.sign(du) || 1; } c.vf = a * Math.cos(e) + b * Math.sin(e); c.vl = -a * Math.sin(e) + b * Math.cos(e); } return any; },
    // Speed that keeps a safe distance behind the next vehicle, for the automatic driver.
    follow(c) { let cap = 99; for (const q of V) { const g = diff(q.s, c.s) - q.hl - c.k.hl; if (g > -4 && g < 160 && Math.abs(q.u - c.u) < 2) cap = Math.min(cap, Math.max(0, q.v * q.dir + (g - 9) * .45)); } return cap; } };
  return T;
}
