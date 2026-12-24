// The vehicles a player can drive: size, weight, power and cameras. All driving code reads these numbers.
// hl, hw: half length and half width. H: height. roof: where the roof starts and ends, for the shadow. mass in kg.
// pull: engine strength. fd: final gear (higher means quicker off the line but a lower top speed). mu: tyre grip. wb: distance between the axles.
// turn: how fast the nose answers the wheel. drag: air resistance. rev: engine speed compared with the car's. lean: extra body lean in bends.
// voice: how the engine sounds. cyl: cylinders, rough: how uneven, knock: diesel clatter, bright: how much of the high tones is heard, tone: the two loudest parts of the exhaust in hertz, turbo: whistle, vol: loudness.
// horn: the two notes in hertz. tyre: [pitch of the screech in hertz, width of the marks in metres]. air: a puff of air when the brakes are let go.
// front, tail: lamps. axle: the back wheels. rear: where their dust starts. cams: far, close, hood and bumper camera as [distance behind, height, height looked at, angle of view].
export const RIDES = {
  car: { name: 'Car', hl: 2.2, hw: .92, H: 1.24, roof: [-.2, .5], mass: 1450, pull: 1, fd: 3.7, mu: 1.08, wb: 2.45, turn: 1, drag: .42, rev: 1, voice: { cyl: 6, rough: 1, knock: 0, bright: 1, tone: [170, 1050], turbo: 0, vol: 1 }, horn: [440, 554], tyre: [1250, .2], lean: 0, front: 1.9, tail: 2.5, axle: 1.28, rear: 1.7, box: [1.13, 1.5, 2.45, 2.5], cams: [[7.9, 2.62, 1.28, 47], [5.7, 2.0, 1.12, 47], [-.72, 1.17, .62, 55], [-2.35, .60, .62, 58]] },
  pickup: { name: 'Pickup', hl: 2.4, hw: .92, H: 1.66, roof: [-.2, .15], mass: 1600, pull: .66, fd: 4.3, mu: .99, wb: 2.95, turn: .9, drag: .8, rev: .85, voice: { cyl: 4, rough: 1.4, knock: 0, bright: .85, tone: [130, 780], turbo: 0, vol: 1 }, horn: [392, 494], tyre: [980, .23], lean: .5, front: 2.2, tail: 2.8, axle: 1.45, rear: 1.45, box: [1.15, 1.95, 2.7, 2.75], cams: [[8.3, 2.95, 1.35, 47], [6.1, 2.35, 1.22, 47], [-1.0, 1.5, .8, 55], [-2.62, .72, .7, 58]] },
  microbus: { name: 'Microbus', hl: 2.4, hw: .94, H: 2.1, roof: [-.55, .95], mass: 2100, pull: .66, fd: 4.9, mu: .95, wb: 3.0, turn: .88, drag: 1.5, rev: 1.08, voice: { cyl: 4, rough: 2.4, knock: .16, bright: 1.35, tone: [230, 1700], turbo: 0, vol: 1 }, horn: [587, 740], tyre: [880, .23], lean: 1.2, front: 2.2, tail: 2.8, axle: 1.45, rear: 1.45, box: [1.2, 2.8, 2.7, 2.75], cams: [[8.8, 3.4, 1.6, 47], [6.6, 2.9, 1.5, 47], [-2.5, 1.5, .95, 55], [-2.65, .75, .72, 58]] },
  cargo: { name: 'Cargo truck', hl: 2.75, hw: 1, H: 2.15, roof: [-.95, .97], mass: 3600, pull: .84, fd: 6.2, mu: .9, wb: 3.4, turn: .75, drag: 2.5, rev: .46, voice: { cyl: 6, rough: 1.3, knock: .5, bright: 1.3, tone: [95, 620], turbo: 0, vol: 1 }, horn: [185, 233], tyre: [620, .34], air: true, lean: .8, front: 2.6, tail: 3.1, axle: 1.45, rear: 1.45, box: [1.3, 2.4, 3.05, 3.1], cams: [[9.3, 3.75, 1.6, 47], [7.0, 3.25, 1.5, 47], [-2.95, 1.75, 1.05, 55], [-3.0, .85, .8, 58]] },
  box: { name: 'Box truck', hl: 2.75, hw: 1, H: 2.6, roof: [-.45, .98], mass: 3100, pull: .74, fd: 6.0, mu: .86, wb: 3.4, turn: .75, drag: 2.7, rev: .6, voice: { cyl: 4, rough: 1.6, knock: .8, bright: 1.6, tone: [120, 900], turbo: 1, vol: 1 }, horn: [220, 277], tyre: [700, .34], air: true, lean: 1.5, front: 2.6, tail: 3.1, axle: 1.45, rear: 1.45, box: [1.3, 2.85, 3.05, 3.1], cams: [[9.7, 4.1, 1.85, 47], [7.4, 3.75, 1.75, 47], [-2.95, 1.75, 1.05, 55], [-3.0, .85, .8, 58]] },
};
// Lettering that stays readable on a paint colour, by day and at night: dark on light paint, cream on dark paint,
// and cream with a dark outline on the shades between, such as grey and orange. Gives [lettering, outline or null].
const light = h => { const f = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(h >> 16) + .7152 * f(h >> 8 & 255) + .0722 * f(h & 255); };
const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const DARK = 0x101214, CREAM = 0xf6f1e2;
export const ink = paint => contrast(paint, DARK) > 6 ? [DARK, null] : [CREAM, contrast(paint, CREAM) < 6 ? DARK : null];
// Red lamps at the back: [driving, braking], as light strength in red, green and blue.
export const LAMP = [[.5, .008, .006], [11, .16, .1]];
