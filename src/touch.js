// Touch controls for phones and tablets. The left thumb slides to steer, the right thumb presses the pedals.
// They fill in the same "keys" as the keyboard does, but steering can be anything between 0 and 1.
import { cl } from './util.js';
const $ = i => document.getElementById(i), REACH = 62, STILL = .07;       // REACH: how far the thumb slides for full steering, in pixels. STILL: the share of it that does nothing.
export function makeTouch(keys, act, signal) {
  const pads = $('pads'), steer = $('steer'), knob = steer.firstElementChild, pedals = $('pedals'), held = new Map();   // held: what each finger is doing
  const on = (n, f) => pads.addEventListener(n, f, { signal, passive: false });
  const refresh = () => {
    const all = [...held.values()], s = all.find(f => f.what === 'steer'), a = s ? cl((Math.abs(s.x) - STILL) / (1 - STILL), 0, 1) ** 1.3 : 0;
    keys.left = s?.x < 0 ? a : 0; keys.right = s?.x > 0 ? a : 0; for (const k of ['up', 'down', 'honk']) keys[k] = all.some(f => f.what === k) ? 1 : 0;
    knob.style.transform = `translateX(${(s?.x || 0) * REACH}px)`; steer.classList.toggle('on', !!s); if (!s) steer.style.left = steer.style.top = '';
    for (const e of pads.querySelectorAll('[data-hold]')) e.classList.toggle('on', !!keys[e.dataset.hold]);
  };
  // The nearest pedal, so a thumb can slide from one to the other without looking.
  const pedal = x => { const [d, u] = [...pedals.children].map(e => { const r = e.getBoundingClientRect(); return Math.abs(x - r.left - r.width / 2); }); return d < u ? 'down' : 'up'; };
  on('touchstart', e => e.preventDefault());                              // no zooming, no text selection and no late click on the menu
  on('contextmenu', e => e.preventDefault());
  on('pointerdown', e => {
    const b = e.target.closest?.('[data-act]'); if (b) return act[b.dataset.act]();
    if (e.target.closest?.('[data-hold=honk]')) held.set(e.pointerId, { what: 'honk' });
    else if (pedals.contains(e.target)) held.set(e.pointerId, { what: pedal(e.clientX), foot: true });
    else if (e.clientX < innerWidth / 2 && ![...held.values()].some(f => f.what === 'steer')) { held.set(e.pointerId, { what: 'steer', from: e.clientX, x: 0 }); steer.style.left = e.clientX + 'px'; steer.style.top = e.clientY + 'px'; }
    refresh();
  });
  on('pointermove', e => {
    const f = held.get(e.pointerId); if (!f) return; if (f.foot) f.what = pedal(e.clientX);
    if (f.what === 'steer') { const d = e.clientX - f.from; if (Math.abs(d) > REACH) f.from = e.clientX - Math.sign(d) * REACH; f.x = cl(d / REACH, -1, 1); } // past the end, the middle follows, so turning back works at once
    refresh();
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (held.delete(e.pointerId)) refresh(); }, { signal });
  return { show(v) { held.clear(); refresh(); pads.hidden = !v; } };
}
