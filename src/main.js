import * as T from 'three';
import { makeCar } from './car.js';
import { makeTruck } from './trucks.js';
import { RIDES } from './garage.js';
import { buildWorld, mood } from './world.js';
import { SUN } from './kit.js';
import { makeTraffic } from './traffic.js';
import { makeVehicles, makeSunShadows } from './vehicles.js';
import { makePost, makeParticles } from './post.js';
import { makeMarks } from './marks.js';
import { turntable } from './turntable.js';
import { makeHud } from './hud.js';
import { makeAudio } from './audio.js';
import { makeTouch } from './touch.js';
import { newCar, step, autopilot } from './physics.js';
import * as Q from './route.js';
import { makeNight } from './night.js';
import { cl, mix, ss } from './util.js';

// The start menu (menu.js) runs this whole file after "Drive", once for every road that is built.
// It also runs the file once in a web worker, with AR.turn set, for the turning vehicle in the menu.
const $ = i => document.getElementById(i), AR = globalThis.AR, { opt, save, test, COLORS } = AR, TIME = Q.NIGHT ? 'night' : 'day';
const QUAL = { low: { max: .55, min: .55, samples: 0, refl: .35 }, medium: { max: .75, min: .75, samples: 2, refl: .4 }, high: { max: 1, min: 1, samples: 4, refl: .5 }, auto: { max: 1, min: .45, samples: 2, refl: .4 } };
const CAMS = ['Far', 'Close', 'Hood', 'Bumper', 'Side'], NEXT = [4, 2, 3, 0, 1];   // NEXT: the camera that follows each one when C is pressed
// The side camera stands behind and to the left, much like the picture on the start screen: distance, height, height looked at, angle of view, turn to the left, and how far left of the vehicle it looks.
const SIDE = [11, 3.5, 1.45, 50], TURN = .3, ASIDE = 1.7;

async function start() {
  const off = new AbortController(), on = (n, f) => addEventListener(n, f, { signal: off.signal }); let dead = false;
  let ren; try { ren = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { throw Object.assign(e, { plain: 'This browser cannot show 3D graphics. Turn on hardware acceleration in the browser settings, then reload.' }); }
  ren.outputColorSpace = T.LinearSRGBColorSpace; ren.toneMapping = T.NoToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.info.autoReset = false; ren.debug.checkShaderErrors = location.hash.startsWith('#shaders'); ren.setPixelRatio(1); $('view').append(ren.domElement);
  const progress = async p => { $('bar').firstElementChild.style.width = p * 100 + '%'; await new Promise(r => setTimeout(r, 0)); };
  await progress(.03); const post = makePost(ren, Q.NIGHT), world = await buildWorld(ren, progress), sc = world.scene, hud = makeHud(world, AR.touch), fx = makeParticles(), marks = makeMarks(); sc.add(fx.mesh, marks.mesh);
  // ---------- car ----------
  const rig = new T.Group(); sc.add(rig); let car, U, K;
  const blobC = document.createElement('canvas'); blobC.width = 64; blobC.height = 128; { const x = blobC.getContext('2d'); x.fillStyle = '#000'; if ('filter' in x) { x.filter = 'blur(7px)'; x.fillRect(12, 12, 40, 104); } else { x.shadowColor = '#000'; x.shadowBlur = 14; x.shadowOffsetX = 200; x.fillRect(-188, 12, 40, 104); } } const blob = new T.Mesh(new T.PlaneGeometry(2.9, 5.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(blobC), transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); blob.rotation.x = -Math.PI / 2; blob.position.y = .025; rig.add(blob);
  const traffic = makeTraffic(), cars = makeVehicles(sc, traffic.list, blob.material.map), shade = makeSunShadows(sc, SUN, traffic.list.length + 1), night = Q.NIGHT ? makeNight(sc, world, cars) : null;
  // Puts the chosen vehicle on the road. Each one is built the first time it is chosen, then kept.
  const garage = {}, paint = i => U.setColor(COLORS[i][1], COLORS[i][2]);
  const ride = k => { K = RIDES[k]; if (car) rig.remove(car); car = garage[k]; if (!car) { const [, hex, metal] = COLORS[opt.color]; car = garage[k] = k === 'car' ? makeCar(hex, false, metal) : makeTruck(k, hex, metal); car.traverse(o => { o.castShadow = false; o.layers.enable(1); if (o.isMesh) o.receiveShadow = o.material === car.userData.paint; if (night && o.material?.isMeshBasicMaterial && o.material.color.r > .5) o.material.color.multiplyScalar(1.7); }); } U = car.userData; paint(opt.color); rig.add(car); blob.scale.set(K.hw / .92, K.hl / 2.2, 1); post.vehicle(K.box); if (c) c.k = K; };
  let c = null, lamp = 0; ride(opt.ride); const fresh = (s, u) => newCar(s, u, K); c = fresh(); traffic.reset(c); let playing = false, paused = true, audio = null; const keys = {}, md = [];
  // ---------- cameras ----------
  const cam = new T.PerspectiveCamera(50, 1.9, .2, 9000), vc = new T.PerspectiveCamera(); vc.layers.set(1); let camH = c.h, shake = 0, tt = 0, camL = 0, camT = TURN;
  const tmp = new T.Vector3(), fwd = new T.Vector3(), look = new T.Vector3(), vel = new T.Vector3(), nrm = new T.Vector3();
  const setCam = dt => { const v = c.vf, g = Q.grade(c.s), k = ss(0, 75, Math.abs(v)), mode = opt.cam, inside = mode === 2 || mode === 3, side = mode === 4; let d = c.h + Math.atan2(c.vl, Math.max(6, Math.abs(v))) * .45 - camH; d = Math.atan2(Math.sin(d), Math.cos(d)); camH += d * Math.min(1, dt * (inside ? 60 : 6.5)); shake += (Math.max(c.scrape * .5, k * .22, c.sand * Math.min(1, Math.abs(v) / 14) * 1.5) - shake) * Math.min(1, dt * 10); const sx = Math.sin(tt * 47) * .5 + Math.sin(tt * 83 + 1) * .5, sy = Math.sin(tt * 61 + 2) * .5 + Math.sin(tt * 97) * .5, sk = shake * .02; let h = inside ? c.h : camH;
    if (side) { const e = Math.cos(camH - Q.heading(c.s)), lim = Q.tunnel(c.s) || Q.tunnel(c.s - 14) ? 5.6 : 7, room = Math.max(0, lim + (e > 0 ? c.u : -c.u)); camT += (Math.min(TURN, Math.asin(Math.min(1, room / SIDE[0]))) - camT) * Math.min(1, dt * 5); h += camT; } // less to the left near a wall
    fwd.set(Math.sin(h), 0, -Math.cos(h)); const rx = -fwd.z, rz = fwd.x; camL += (c.r * 1.1 - camL) * Math.min(1, dt * 3);
    const [near, hi, tgt, fov] = side ? SIDE : K.cams[mode], back = near + k * [1, .7, 0, 0, 1][mode]; const by = c.y - g * back * .9;
    cam.position.set(c.x - fwd.x * back + rx * sx * sk, Math.max(by, Q.elev(c.s - back)) + hi + sy * sk, c.z - fwd.z * back + rz * sx * sk); look.set(c.x + fwd.x * 9 + rx * camL, c.y + g * 9 + tgt, c.z + fwd.z * 9 + rz * camL); if (side) look.set(c.x - rx * ASIDE * camT / TURN + rx * camL, c.y + tgt, c.z - rz * ASIDE * camT / TURN + rz * camL); cam.up.set(rx * -c.roll * .25, 1, rz * -c.roll * .25); cam.fov = fov + k * 13; cam.lookAt(look); if (test) window.__cam?.(cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const plane = new T.Plane(), q4 = new T.Vector4(), cp = new T.Vector4(), tgt = new T.Vector3();
  const mirror = () => { // a second camera, below the water, that sees the reflections
    nrm.set(0, 1, 0); const p0 = tmp.set(cam.position.x, world.mirrorY, cam.position.z), dist = nrm.dot(cam.position) - nrm.dot(p0); vc.position.copy(cam.position).addScaledVector(nrm, -2 * dist); fwd.set(0, 0, -1).transformDirection(cam.matrixWorld); tgt.copy(cam.position).add(fwd); const dt = nrm.dot(tgt) - nrm.dot(p0); tgt.addScaledVector(nrm, -2 * dt); vc.up.set(0, 1, 0).transformDirection(cam.matrixWorld).reflect(nrm); vc.lookAt(tgt); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
    world.refl.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse.copy(vc.matrixWorld).invert());
    plane.setFromNormalAndCoplanarPoint(nrm, p0).applyMatrix4(vc.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const m = vc.projectionMatrix.elements; q4.set((Math.sign(cp.x) + m[8]) / m[0], (Math.sign(cp.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cp.multiplyScalar(2 / cp.dot(q4)); m[2] = cp.x; m[6] = cp.y; m[10] = cp.z + 1; m[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert(); };
  // ---------- size and automatic quality ----------
  let scale = .75, W = 0, H = 0, avg = 20, hold = 0, ceil = 1; const fit = () => { W = innerWidth; H = innerHeight; ren.setSize(W, H); cam.aspect = W / H; const q = QUAL[opt.quality]; scale = cl(scale, q.min, Math.min(q.max, ceil)); const base = Math.min(1, 1920 / W); post.resize(W * base * scale, H * base * scale, opt.quality === 'auto' && scale < .62 ? { ...q, samples: 0, refl: .34 } : q); }; on('resize', () => { fit(); if (AR.touch && playing && paused) draw(0); }); // turning a phone while paused would leave the picture empty
  let retry = 0; const adapt = ms => { avg += (Math.min(ms, 50) - avg) * .04; hold -= ms; retry += ms; if (opt.quality !== 'auto' || hold > 0) return; if (retry > 25000) { ceil = Math.min(1, ceil + .07); retry = 0; } // try a sharper picture now and then
    if (avg > 24 && scale > .46) { ceil = Math.max(.45, scale - .07); scale = ceil; fit(); hold = 1800; avg = 18; retry = 0; } else if (avg < 18.5 && scale < ceil - .01) { scale = Math.min(ceil, scale + .07); fit(); hold = 2500; } };
  // ---------- one picture ----------
  const M4 = new T.Matrix4();
  const draw = dt => { world.show(c.s); mood(c.s, md); const e = c; rig.position.set(c.x, c.y, c.z); const g = Q.grade(c.s) * Math.cos(c.h - Q.heading(c.s)); rig.rotation.set(Math.atan(g), -c.h, 0, 'YXZ'); car.rotation.set(c.pitch, 0, c.roll * .8); if (U.body) U.body.rotation.z = c.roll * K.lean; lamp += ((c.stop ? 1 : 0) - lamp) * Math.min(1, dt * 30); for (const [m, off, on] of U.lamps) m.color.setRGB(...off.map((v, i) => mix(v, on[i], lamp))); car.position.y = Math.sin(tt * 31) * .0025 * Math.min(1, c.vf / 20); U.env.tun.value = md.tunnel; U.env.fw.value = 0; U.env.trav.value = c.dist; U.paint.envMapIntensity = mix(1.1, .25, md.tunnel); U.dim?.(mix(1, .25, md.tunnel));
    cars.update(); { shade.begin(); if (!Q.tunnel(c.s)) shade.add(c.x, c.y, c.z, c.h, Q.grade(c.s), K.hl, K.hw + .01, K.H, K.roof); for (const { q, g: o } of cars.items) if (o.visible && q.d < 420 && !Q.tunnel(q.s)) { const tall = { van: 2.1, lorry: 2.6, suv: 1.72, pickup: 1.66 }[q.kind] || 1.43; shade.add(o.position.x, o.position.y, o.position.z, -o.rotation.y, 0, q.hl, q.hw, tall, q.kind === 'van' || q.kind === 'lorry' ? [-.7, .98] : q.kind === 'pickup' ? [-.2, .2] : [-.15, .5]); } shade.end(); }
    night?.update(c, post.lights, md.tunnel); setCam(dt); const water = world.refl.amount.value = world.mirror(c.s); if (water) mirror(); rig.updateMatrixWorld(true); world.sky.position.copy(cam.position); world.time.value = tt; ren.info.reset();
    if (water) { fx.mesh.visible = false; blob.visible = false; ren.shadowMap.needsUpdate = false; ren.setRenderTarget(post.refl); ren.clear(); ren.render(sc, vc); fx.mesh.visible = true; blob.visible = true; }
    fwd.set(Math.sin(camH), 0, -Math.cos(camH)); world.shadow(rig.position, fwd); world.refl.tex.value = post.refl.texture; ren.setRenderTarget(post.hdr); ren.clear(); ren.render(sc, cam);
    vel.set(Math.sin(c.h) * c.vf + Math.cos(c.h) * c.vl, Q.grade(c.s) * c.vf, -Math.cos(c.h) * c.vf + Math.sin(c.h) * c.vl); post.draw(cam, SUN, md, vel, .0085, M4.copy(rig.matrixWorld).invert()); };
  // ---------- effects from the car ----------
  let mistT = 0, smokeT = 0; const effects = dt => { const cs = Math.cos(c.h), sn = Math.sin(c.h), W3 = (lx, ly, lz) => [c.x + cs * lx - sn * lz, c.y + ly, c.z + sn * lx + cs * lz]; if (c.scrape > .6 && Math.abs(c.vf) > 6) for (let i = 0; i < Math.min(5, 1 + c.vf * dt * 3); i++) { const p = W3(c.side * (K.hw + .06), .35 + Math.random() * .4, -1.6 + Math.random() * 3.2), b = c.vf * (.55 + Math.random() * .4); fx.spark(p[0], p[1], p[2], sn * b - cs * c.side * Math.random() * 3, Math.random() * 3.2, -cs * b - sn * c.side * Math.random() * 3); }
    mistT -= dt; const v = Math.abs(c.vf); if (mistT <= 0 && v > 5 && md.tunnel < .5) { mistT = .016; const sd = c.sand * (1 - .8 * Q.smartW(c.s)), o = (Q.GIZA ? .035 : .012) * ss(12, 45, v) + .34 * sd * ss(4, 16, v) + c.slide * .12, nk = Q.NIGHT ? .028 : 1; for (const d of [-1, 1]) { const p = W3(d * (.8 + Math.random() * .2), .16, K.rear), b = c.vf * .35; fx.mist(p[0], p[1], p[2], sn * b + cs * d * .9, .5 + Math.random() * (.8 + sd), -cs * b + sn * d * .9, .36 + .3 * sd, o, [.74 * nk * (Q.NIGHT ? 1.8 : 1), .55 * nk, .34 * nk]); } }
    // Tyre marks and a little smoke from the back wheels. On sand there is only dust.
    const rub = Math.max(c.skid, c.slide * (1 - c.sand)), ax = K.axle, wx = K.hw - .14, g = Q.grade(c.s) * Math.cos(c.h - Q.heading(c.s)); marks.step(tt, [-wx, wx].map(x => W3(x, .02 - g * ax, ax)), K.tyre[1], rub);
    smokeT -= dt; if (rub > .25 && smokeT <= 0 && v > 6) { smokeT = .03; const nk = Q.NIGHT ? .035 : 1; for (const d of [-1, 1]) { const p = W3(d * wx, .2, ax + .2), b = c.vf * .22; fx.mist(p[0], p[1], p[2], sn * b + cs * d * .5, .5 + Math.random() * .6, -cs * b + sn * d * .5, .42, .15 * rub, [.7 * nk, .7 * nk, .72 * nk], .7 + Math.random() * .5); } }
    fx.step(dt, c.y); };
  // ---------- input and menu ----------
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Space: 'hand', KeyH: 'honk' }; let toastT = 0; const toast = t => { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = 1.6; };
  // On a phone the road is only driven with the phone held sideways. "wait" is true until it is turned.
  const upright = matchMedia('(orientation:portrait)'), wait = () => AR.touch && upright.matches;
  const menu = open => { paused = open; $('menu').hidden = !open; AR.update(); hud.show(!open); document.body.classList.toggle('road', !open); touch?.show(!open, opt.steerby === 'tilt'); if (audio) audio.mute(open || wait() ? 0 : 1); if (open) { for (const k in keys) keys[k] = 0; if (!AR.touch) $('go').focus(); } };
  const go = async again => { if (!playing || again) { c = fresh(); traffic.reset(c); camH = c.h; playing = true; hold = 1500; } menu(false); document.activeElement?.blur(); try { audio ??= makeAudio(AR.sound?.state === 'closed' ? undefined : AR.sound); audio.vehicle(K); audio.volume(opt.volume); audio.mute(wait() ? 0 : 1); await audio.resume(); } catch (e) { console.warn('Sound is not available', e); } };
  const camera = () => { opt.cam = NEXT[opt.cam] ?? 0; save(); toast(CAMS[opt.cam] + ' camera'); }, rescue = () => { const n = fresh(c.s); n.lap = c.lap; n.dist = c.dist; c = n; camH = c.h; traffic.clear(c); toast('Back on the road'); };
  on('keydown', e => { if (map[e.code]) { if (!paused) { keys[map[e.code]] = 1; e.preventDefault(); } return; } if (e.repeat) return; if (e.code === 'Escape' && playing) { if (paused) { opt.road = Q.ROAD; opt.time = TIME; save(); } menu(!paused); } // Escape goes back to the road being driven
    if (paused) return; if (e.code === 'KeyC') camera(); if (e.code === 'KeyR') rescue(); });
  on('keyup', e => { if (map[e.code]) keys[map[e.code]] = 0; }); on('blur', () => { if (playing && !paused && !test) menu(true); });
  const touch = AR.touch ? makeTouch(keys, { pause: () => menu(true), camera, rescue, tiltReady: () => toast('Tilt to steer'), tiltLost: () => { opt.steerby = $('steerby').value = 'slide'; save(); toast('Tilt is not available here. Use the slider.'); } }, off.signal) : null;
  if (touch) {
    const leave = () => { if (playing && !paused) menu(true); }, signal = off.signal; document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); }, { signal });
    upright.addEventListener('change', () => { if (upright.matches) leave(); else if (playing && !paused) audio?.mute(1); }, { signal });
    for (const n of ['pointerup', 'touchend']) on(n, () => { if (audio && !paused && audio.ac.state !== 'running') audio.resume().catch(() => { }); }); // some phones only allow sound right after a touch
  }
  // What the start menu can ask of the game. "stop" clears everything away before another road is built.
  const changed = key => { if (key === 'volume') audio?.volume(opt.volume); if (key === 'quality') { ceil = 1; scale = opt.quality === 'auto' ? .75 : 1; fit(); } };
  const stop = () => { dead = true; off.abort(); audio?.ac.close(); document.querySelectorAll('.hud').forEach(e => e.remove()); ren.dispose(); ren.forceContextLoss(); ren.domElement.remove(); };
  const game = { road: Q.ROAD, time: TIME, get playing() { return playing; }, go, menu, paint, ride, changed, stop };
  { const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; if (/intel/i.test(n) && !/arc/i.test(n)) $('chip').hidden = false; }
  // ---------- main loop ----------
  let last = 0, hudT = 0, bot = false; const sim = dt => { const inp = !playing || bot ? autopilot(c, Math.min(playing ? 62 : 25, traffic.follow(c))) : { steer: (keys.right || 0) - (keys.left || 0), up: keys.up || 0, down: keys.down || 0, hand: !!keys.hand }; if (playing && paused) return; const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) { step(c, inp, dt / n, opt.help); traffic.step(dt / n, c); traffic.collide(c); } for (const [k, v] of c.ev) { if (!audio) continue; audio[k](v); } c.ev.length = 0; for (const [k, v, q] of traffic.ev) if (audio) audio[k](v, cl((q.u - c.u) / 5, -.8, .8), q.kind); traffic.ev.length = 0; tt += dt; effects(dt); };
  const frame = now => { if (dead) return; requestAnimationFrame(frame); if (test && window.__stop) return; if (!playing && !test || playing && !paused && wait()) { last = now; return; }
    const ms = Math.min(200, now - last); last = now; const dt = Math.min(.05, ms / 1000); sim(dt); if (!(playing && paused)) { draw(dt); if (playing) adapt(ms); } if (playing && !paused && (hudT += ms) > 30) { hudT = 0; hud.draw(c, opt.unit, 'TOUR'); } audio?.update(c, md.tunnel || 0, keys.honk); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0; };
  if (opt.quality !== 'auto') scale = 1; fit(); world.show(c.s); await progress(1);
  if (test) window.__t = { marks, get c() { return c; }, set c(v) { c = v; camH = v.h; }, newCar: fresh, ride, rig, traffic, cars, world, cam, sim, draw, opt, fit, post, ren, hud, keys, go, menu, paint, bot(v) { bot = v; }, get scale() { return scale; }, set scale(v) { scale = v; ceil = 1; fit(); }, get avg() { return avg; }, Q, mirrorTarget: () => post.refl };
  // Send every piece of the world to the graphics card now, so nothing stutters later.
  { const st = []; sc.traverse(o => { if (o.isMesh) { st.push([o, o.frustumCulled]); o.frustumCulled = false; } }); world.chunks.forEach(ch => { ch.base.visible = ch.near.visible = true; for (const m of ch.imp) { m.visible = true; m.layers.enable(0); } }); world.sun.shadow.needsUpdate = false; setCam(.016); const rt = new T.WebGLRenderTarget(64, 32, { type: T.HalfFloatType }); ren.setRenderTarget(rt); await ren.compileAsync(sc, cam); ren.render(sc, cam); ren.setRenderTarget(null); rt.dispose(); st.forEach(([o, f]) => { o.frustumCulled = f; }); world.reset(); await progress(1); }
  draw(.016); hold = 1500; hud.show(false); AR.game = game; requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
}
if (AR.turn) turntable(); else start().then(AR.ready, AR.failed);
