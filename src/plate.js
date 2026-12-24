// The number plate, the same on every vehicle. The text runs from right to left, as on Egyptian plates.
import * as T from 'three';
const TEXT = 'ص ب ح 123'; let map;
export const plateMap = () => {
  if (map) return map; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 520; c.height = 112; x.fillStyle = '#e9ebe6'; x.fillRect(0, 0, 520, 112); x.fillStyle = '#1b3f94'; x.fillRect(0, 0, 44, 112); x.fillRect(476, 0, 44, 112);
  x.fillStyle = '#15171a'; x.font = '700 84px "Segoe UI",Tahoma,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = 'rtl'; x.fillText(TEXT, 260, 80, 410); map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return map;
};
