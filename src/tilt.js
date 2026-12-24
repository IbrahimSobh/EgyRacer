// Steering by tilting a phone or tablet, like a steering wheel. It works whether the screen lies flat, leans back or stands up.
import { cl } from './util.js';
const RAD = Math.PI / 180, FULL = 26, STILL = 1.5, LEVEL = 25;             // in degrees. FULL: how far to tilt for full steering. STILL: the part that does nothing. LEVEL: more than this is not a way to hold the phone for driving.
// turn(x) gets the steering from -1 (left) to 1 (right). ready() is called once "straight ahead" is known, lost() when the device does not say how it is held.
export function makeTilt(turn, ready, lost, signal) {
  let zero = null, was = null, last = 0, calm = 0, near = 0, side = null, timer = 0, on = false;
  const again = () => { zero = was = null; last = calm = near = 0; turn(0); };
  const read = e => {
    if (e.beta == null || e.gamma == null) return; clearTimeout(timer);
    const a = (window.orientation ?? screen.orientation?.angle ?? 0) * RAD, b = e.beta * RAD, g = e.gamma * RAD, now = performance.now(); if (a !== side) { side = a; again(); }
    // right: how much the right edge of the picture is lower than the left edge. up: how much the top edge is higher than the bottom edge.
    // Leaning back 45 degrees or less far, the angle is that of a turned steering wheel. Lying flatter, it slowly becomes the plain slope to the side.
    const x = Math.cos(b) * Math.sin(g), y = Math.sin(b), right = x * Math.cos(a) + y * Math.sin(a), up = y * Math.cos(a) - x * Math.sin(a), lean = Math.asin(cl(right / Math.max(.7, Math.hypot(right, up)), -1, 1)) / RAD;
    if (zero === null) {                                                   // the way the phone is held at the start, once it is steady, is straight ahead
      const gap = last ? now - last : 0, dt = Math.min(100, gap), before = was, slow = gap && Math.abs(lean - was) / gap * 1000 < 15; last = now; was = lean;
      if (gap > 400 && Math.abs(before) <= LEVEL) zero = before;           // no news for a while: the phone was lying still
      else if (Math.abs(lean) > LEVEL) { calm = near = 0; return; } near += dt; calm = slow ? calm + dt : 0;
      if (zero !== null) ; else if (calm > 250) zero = lean; else if (near > 1200) zero = 0; else return; ready(); // never steady, as on a bus: level is straight ahead
    }
    const d = lean - zero; turn(Math.sign(d) * cl((Math.abs(d) - STILL) / (FULL - STILL), 0, 1) ** 1.2);
  };
  const stop = () => { on = false; clearTimeout(timer); removeEventListener('deviceorientation', read); }; signal.addEventListener('abort', stop);
  return { stop, start() { if (on) stop(); on = true; again(); addEventListener('deviceorientation', read); timer = setTimeout(() => { stop(); lost(); }, 2500); } };
}
