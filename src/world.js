// Builds the chosen road, and sets the mood of each part of it: haze, brightness and light rays.
import * as Q from './route.js';
import { mix } from './util.js';
import { buildCairo } from './cairo.js';
import { buildGiza } from './giza.js';
export const buildWorld = Q.GIZA ? buildGiza : buildCairo;
// haze thickness, haze colour (red, green, blue), haze colour towards the sun, brightness, light rays
const OPEN = Q.GIZA ? (Q.NIGHT ? [.00045, .016, .017, .026, .040, .036, .038, 1.15, 0] : [.00040, .74, .66, .53, 1.02, .84, .60, .66, .05]) : (Q.NIGHT ? [.00055, .020, .019, .026, .040, .033, .032, 1.15, 0] : [.00052, .74, .65, .54, 1.02, .80, .54, .70, .05]);
const TUNNEL = Q.NIGHT ? [.0030, .050, .046, .038, .050, .046, .038, .95, 0] : [.0030, .085, .08, .068, .085, .08, .068, 1, 0];
export function mood(s, o) { const t = Q.tunnelW(s); for (let i = 0; i < 9; i++) o[i] = mix(OPEN[i], TUNNEL[i], t); o.tunnel = t; return o; }
