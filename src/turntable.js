// Turns the chosen vehicle in its button on the start menu. It runs in a web worker, a separate thread, so the menu never waits for it.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeCar } from './car.js';
import { makeTruck } from './trucks.js';
const HIGH = { car: 1.3, pickup: 1.6, microbus: 2.3, cargo: 2.2, box: 2.6 }, START = Math.PI - .66, FAR = 10.6; // the camera of the still pictures (menu/small-*.webp)
export function turntable() {
  self.document ??= { createElement: () => new OffscreenCanvas(1, 1) };   // the vehicles draw their lettering on a canvas; a worker has only this kind
  const view = new OffscreenCanvas(292, 184), r = new T.WebGLRenderer({ canvas: view, antialias: true, alpha: true }); r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const sc = new T.Scene(), made = {}, cam = new T.PerspectiveCamera(24, 1, .1, 60), pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose(); sc.environmentIntensity = .75; for (const [i, x, y, z] of [[2.6, -5, 6, -4], [.8, 5, 3, 6]]) { const l = new T.DirectionalLight(0xfff4e4, i); l.position.set(x, y, z); sc.add(l); }
  const get = (kind, hex, metal) => { let o = made[kind]; if (!o) { o = made[kind] = { g: kind === 'car' ? makeCar(hex, true, metal) : makeTruck(kind, hex, metal), hex }; for (const [m, off] of o.g.userData.lamps) m.color.setRGB(...off); } if (o.hex !== hex) { o.g.userData.setColor(hex, metal); o.hex = hex; } return o.g; };
  const draw = ({ kind, w, h, hex, metal, turn }) => { const g = get(kind, hex, metal), y = HIGH[kind]; if (view.width !== w || view.height !== h) r.setSize(w, h, false); cam.aspect = w / h; cam.position.set(-Math.sin(START) * FAR, y * .5 + FAR * .2, Math.cos(START) * FAR); cam.lookAt(-.12, y * .47, 0); cam.updateProjectionMatrix(); g.rotation.y = turn; sc.add(g); r.render(sc, cam); sc.remove(g); };
  // Each message asks for one picture. After the first one, the other vehicles are built in the gaps, so that choosing one is quick.
  let last; const rest = Object.keys(HIGH), spare = () => { const kind = rest.find(k => !made[k]); if (kind) { draw({ ...last, kind }); setTimeout(spare, 150); } };
  self.onmessage = e => { const first = !last; last = e.data; draw(last); const pic = view.transferToImageBitmap(); self.postMessage({ kind: last.kind, pic }, [pic]); if (first) setTimeout(spare, 300); };
}
