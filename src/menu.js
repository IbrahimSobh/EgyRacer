// The start menu. It shows ready-made pictures, so road, time of day, vehicle and colour change at once.
// The 3D game itself is only started after "Drive". The chosen vehicle turns in its button, once the 3D code is ready.
import { RIDES } from './garage.js';
const $ = i => document.getElementById(i), test = location.hash.startsWith('#test'), SHOTS = window.SHOTS;
const COLORS = [['Lake grey', 0x76828e, .62], ['Red', 0xb01016, .45], ['Nile blue', 0x1c5fa8, .6], ['Desert yellow', 0xe6a90c, .3], ['White', 0xe4e4df, .15], ['Black', 0x15171a, .5], ['Orange', 0xd9660a, .35], ['Green', 0x0f5a3a, .5]];
const ROADS = { cairo: { name: 'Cairo Road', day: 'Downtown, the Nile and Cairo Tower in the late afternoon', night: 'City lights on the Nile under the moon' }, giza: { name: 'Giza Road', day: 'Pyramids and the Smart Village on a sunny morning', night: 'Floodlit pyramids and the glowing glass pyramid' } };
let store = {}; try { store = JSON.parse(localStorage.getItem('egyracer') || localStorage.getItem('autoracer') || '{}') || {}; } catch { }
const opt = { color: 1, ride: 'car', quality: 'auto', unit: 'KM/H', volume: .8, help: true, steerby: 'slide', cam: 0, road: 'cairo', time: 'day', ...store }, save = () => { try { localStorage.setItem('egyracer', JSON.stringify(opt)); } catch { } };
if (test) { opt.road = /cairo|giza/.exec(location.hash)?.[0] || opt.road; opt.time = /night|day/.exec(location.hash)?.[0] || opt.time; }
if (opt.road === 'egypt') opt.road = 'giza'; if (!ROADS[opt.road]) opt.road = 'cairo'; // "egypt" and "lake" were the earlier names
if (opt.time !== 'night') opt.time = 'day'; if (!COLORS[opt.color]) opt.color = 1; if (!RIDES[opt.ride]) opt.ride = 'car'; if (opt.steerby !== 'tilt') opt.steerby = 'slide';

// Shared with the game (main.js): the choices, and "game" once a road is built.
// touch: the main way to point is a finger, as on phones and tablets.
const AR = globalThis.AR = { opt, save, test, COLORS, game: null, update, touch: matchMedia('(pointer:coarse)').matches }; document.documentElement.classList.toggle('touch', AR.touch);
const built = () => !!AR.game && AR.game.road === opt.road && AR.game.time === opt.time;   // is the chosen road the one already built?

// ---------- pictures ----------
const place = (e, [x, y, w, h]) => { e.style.left = x + '%'; e.style.top = y + '%'; e.style.width = w + '%'; e.style.height = h + '%'; }, sheet = i => `${i % 4 / 3 * 100}% ${(i >> 2) * 100}%`;
const cars = []; for (const r in ROADS) for (const t of ['day', 'night']) { const k = `${r}-${t}`, f = document.createElement('figure'), bg = new Image(), car = new Image(), paint = document.createElement('b'); f.dataset.shot = k; bg.src = SHOTS[k].bg; f.append(bg, car, paint); $('shot').firstElementChild.append(f); cars.push([SHOTS[k], car, paint]); bg.decode().catch(() => { }); }
let shown; const showCar = () => { for (const [s, car, paint] of cars) { if (shown !== opt.ride) { car.src = s.base[opt.ride]; place(car, s.box[opt.ride][0]); paint.style.backgroundImage = `url(${s.paint[opt.ride]})`; place(paint, s.box[opt.ride][1]); } paint.style.backgroundPosition = sheet(opt.color); } shown = opt.ride; for (const e of $('rides').children) e.firstElementChild.style.backgroundPosition = sheet(opt.color); };

function update() {
  const b = built(), going = b && AR.game.playing; document.body.classList.toggle('night', opt.time === 'night'); $('sub').textContent = ROADS[opt.road][opt.time];
  for (const e of document.querySelectorAll('[data-road]')) e.setAttribute('aria-pressed', e.dataset.road === opt.road); for (const e of document.querySelectorAll('[data-time]')) e.setAttribute('aria-pressed', e.dataset.time === opt.time);
  for (const e of $('rides').children) e.setAttribute('aria-pressed', e.dataset.ride === opt.ride);
  [...$('colors').children].forEach((e, i) => e.setAttribute('aria-pressed', i === opt.color)); for (const f of document.querySelectorAll('[data-shot]')) f.classList.toggle('on', f.dataset.shot === `${opt.road}-${opt.time}`);
  $('go').textContent = going ? 'Continue' : 'Drive'; $('restart').hidden = !going; $('shot').hidden = going || (test && b);
}

// ---------- starting the game ----------
const fail = m => { $('load').hidden = false; $('loadt').textContent = m; $('bar').hidden = true; };
let busy = false; const drive = async fresh => {
  if (busy) return; if (built()) return AR.game.go(fresh);
  busy = true; $('loadt').textContent = `Building the road: ${ROADS[opt.road].name}, ${opt.time}`; $('bar').firstElementChild.style.width = 0; $('load').hidden = false; $('menu').hidden = true; update();
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));                     // let the loading screen appear first
  if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true })); // on a slow connection the game code may still be arriving
  try { AR.game?.stop(); AR.game = null; delete window.__THREE__; const done = new Promise((ok, no) => { AR.ready = ok; AR.failed = no; }), s = document.createElement('script'); s.textContent = $('src').textContent; document.body.append(s); s.remove(); await done; $('load').hidden = true; if (test || !document.hasFocus()) AR.game.menu(true); else AR.game.go(true); }
  catch (e) { console.error(e); fail(e.plain || 'The game could not start: ' + e.message); }
  busy = false;
};
// Phones allow sound, the full screen and turning the picture sideways only right after a touch, so all three are asked for here. A phone that refuses still plays.
const ready = () => {
  if (!AR.touch) return; if (!built() && !busy) try { AR.sound = new (window.AudioContext || window.webkitAudioContext)(); AR.sound.resume().catch(() => { }); } catch { }
  const o = screen.orientation, d = document.documentElement; if (o?.lock && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(() => o.lock('landscape')).catch(() => { });
};
// An iPhone asks the player before it tells a page how it is held. Driving starts after the answer; after a "no" the slider comes back by itself (tilt.js).
const press = async fresh => { let ask = null; if (AR.touch && opt.steerby === 'tilt') try { ask = window.DeviceOrientationEvent?.requestPermission?.(); } catch { } ready(); if (ask) await ask.catch(() => { }); drive(fresh); };
$('go').onclick = () => press(false); $('restart').onclick = () => press(true); $('back').onclick = () => AR.game.menu(true); $('more').onclick = () => document.querySelector('.set').scrollIntoView({ block: 'center', behavior: 'smooth' });

// ---------- choices ----------
for (const b of document.querySelectorAll('[data-road]')) b.onclick = () => { opt.road = b.dataset.road; save(); update(); };
for (const b of document.querySelectorAll('[data-time]')) b.onclick = () => { opt.time = b.dataset.time; save(); update(); };
for (const k in RIDES) { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; b.dataset.ride = k; i.style.backgroundImage = `url(${SHOTS.small[k]})`; b.append(i, RIDES[k].name); b.onclick = () => { opt.ride = k; save(); showCar(); AR.game?.ride(k); update(); }; $('rides').append(b); }
COLORS.forEach(([n, k], i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i style="background:#${k.toString(16).padStart(6, '0')}"></i>${n}`; b.onclick = () => { opt.color = i; save(); showCar(); AR.game?.paint(i); update(); }; $('colors').append(b); });
for (const key of ['quality', 'unit', 'volume', 'steerby', 'help']) { const el = $(key); el.type === 'checkbox' ? el.checked = opt[key] : el.value = opt[key]; el.oninput = () => { opt[key] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; save(); AR.game?.changed(key); }; }

// ---------- the turning vehicle ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)'), pic = document.createElement('canvas'), rides = Object.keys(RIDES); let over = null, live = null, t0 = 0;
for (const b of $('rides').children) { b.onpointerenter = e => { if (e.pointerType === 'mouse') over = b.dataset.ride; }; b.onfocus = () => { if (b.matches(':focus-visible')) over = b.dataset.ride; }; b.onpointerleave = b.onblur = () => { over = null; }; }
// A second thread draws the pictures (turntable.js), one at a time. If it cannot start, the still pictures stay.
let spin = null, waiting = false; const still = () => { live?.classList.remove('live'); live = null; pic.remove(); }, button = k => $('rides').children[rides.indexOf(k)].firstElementChild;
const turn = now => {
  if (!spin) return; requestAnimationFrame(turn); if ($('menu').hidden || waiting) return; if (calm.matches) { if (live) still(); return; }
  const kind = over || opt.ride, i = button(kind), z = Math.min(2, devicePixelRatio || 1), [, hex, metal] = COLORS[opt.color]; if (live !== i) t0 = now; waiting = true;
  spin.postMessage({ kind, w: Math.round(i.clientWidth * z), h: Math.round(i.clientHeight * z), hex, metal, turn: -Math.max(0, now - t0) / 8000 * Math.PI * 2 }); // one full turn in 8 seconds
};
const warm = () => {
  try { spin = new Worker(URL.createObjectURL(new Blob([`self.AR=${JSON.stringify({ turn: true, opt, COLORS })};`, $('src').textContent]))); } catch { return; }
  spin.onmessage = ({ data: { kind, pic: p } }) => { waiting = false; if (pic.width !== p.width || pic.height !== p.height) { pic.width = p.width; pic.height = p.height; } pic.getContext('bitmaprenderer').transferFromImageBitmap(p); const i = button(kind); if (live !== i) { live?.classList.remove('live'); i.append(pic); i.classList.add('live'); live = i; } };
  spin.onerror = e => { console.warn('The vehicles in the menu stay still:', e.message); spin = null; still(); }; requestAnimationFrame(turn);
};
if (!test) addEventListener('DOMContentLoaded', () => setTimeout(warm, 200));

showCar(); update(); if (test) addEventListener('DOMContentLoaded', () => drive(false)); else { $('menu').hidden = false; if (!AR.touch) $('go').focus(); }
