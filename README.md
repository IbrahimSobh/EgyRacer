# EgyRacer

A 3D driving game set in Egypt that runs in your web browser. Pick a road, pick day or night, pick one of five vehicles, pick a colour, and drive.

**[Play EgyRacer in your browser](https://ibrahimsobh.github.io/EgyRacer/)**

[![EgyRacer: Cairo at night on one side, the pyramids of Giza by day on the other](docs/screenshots/title.jpg)](https://ibrahimsobh.github.io/EgyRacer/)

There is no timer, no score and no opponent. EgyRacer is about the drive: the city, the desert, the light and the traffic.

## Play

1. Open **[ibrahimsobh.github.io/EgyRacer](https://ibrahimsobh.github.io/EgyRacer/)** on a computer with a keyboard, or on a phone or tablet.
2. Choose your road, time, vehicle and colour, then press **Drive**.

The whole game is a single file of about 4 MB. There is nothing to install. To play without an internet connection, download [`index.html`](index.html) and open it in your browser. A computer with a graphics card gives the sharpest picture.

![The start menu](docs/screenshots/start-menu.jpg)

## On your phone

The same link works on phones and tablets, and the game switches to touch controls by itself. Choose your road and vehicle, press **Drive**, and turn the phone sideways.

![EgyRacer on a phone: the start menu on a phone held upright, and the microbus on the bridge in Cairo on a phone held sideways, with the steering slider on the left and the Brake and Go buttons on the right](docs/screenshots/phone.webp)

The computer and the phone have the same roads, vehicles and colours. On a phone, the map moves to the top left and the speed is shown as a number, so your thumbs have room.

You can steer with a slider under your thumb, or choose **Tilt** in the settings and turn the phone like a steering wheel.

## The roads

Both roads are closed loops, so you can keep driving for as long as you like.

### Cairo Road

5.6 km, two lanes in each direction. Downtown streets lined with shops, the corniche beside the Nile, a long bridge past Cairo Tower, a garden district and a tunnel.

![Cairo Road by day and at night: a large picture of the bridge, half by day and half at night, beside four small ones of the cargo truck and the microbus downtown, and the pickup and the box truck near Cairo Tower](docs/screenshots/cairo-road.webp)

### Giza Road

6 km, one lane in each direction. Sand dunes, the pyramids, palm trees, a small town, and the Smart Village with its glass offices, footbridge and glass pyramid.

![Giza Road by day and at night: a large picture of the Smart Village, half by day and half at night, beside four small ones of the microbus and the cargo truck at the pyramids, and the car and the box truck near the glass pyramid](docs/screenshots/giza-road.webp)

## The vehicles

Choose a sports car, a pickup, an Egyptian microbus or one of two small trucks.

![The car, microbus, pickup, cargo truck and box truck on the Giza Road](docs/screenshots/vehicles.webp)

Here they are from the side, all at the same scale:

![Side views: car 4.6 m, pickup 5.1 m, microbus 5.0 m, cargo truck 5.6 m, box truck 5.7 m](docs/screenshots/vehicle-sizes.webp)

| Vehicle | Shape | Length | Height | Top speed | How it drives |
|---|---|---|---|---|---|
| **Car** | Low sports car with a rear wing | 4.6 m | 1.3 m | about 260 km/h | The fastest, with the sharpest steering |
| **Pickup** | Two-door cab with an open, empty cargo bed and a roll bar | 5.1 m | 1.8 m | about 210 km/h | Close to the car, a little slower |
| **Microbus** | Rounded body with rows of side windows, a stripe, luggage on the roof and a "Cairo - Giza" sign in Arabic | 5.0 m | 2.5 m | about 170 km/h | Easy to steer; leans in bends |
| **Cargo truck** | Flat-fronted cab, painted side panels in the style of Egyptian trucks, and a load of sacks | 5.6 m | 2.1 m | about 155 km/h | Heavy, with wide turns; pushes smaller vehicles aside |
| **Box truck** | Flat-fronted cab with a closed delivery box and rear doors | 5.7 m | 2.6 m | about 150 km/h | The slowest and tallest; leans in bends |

Each vehicle comes in eight colours. You can change the vehicle and the colour at any time from the menu. Red is the first choice. The lettering turns dark or light to stay readable on the paint. Every vehicle has an Arabic number plate.

![The car in all eight colours](docs/screenshots/car-colours.jpg)

## Controls

### On a computer

| Key | Action |
|---|---|
| <kbd>↑</kbd> | Accelerate |
| <kbd>↓</kbd> | Brake, then reverse |
| <kbd>←</kbd> <kbd>→</kbd> | Steer |
| <kbd>Space</kbd> | Handbrake |
| <kbd>H</kbd> | Horn |
| <kbd>C</kbd> | Change camera: far, side, close, hood or bumper |
| <kbd>R</kbd> | Put the vehicle back on the road |
| <kbd>Esc</kbd> | Pause and open the menu |

### On a phone or tablet

![The touch controls on a phone: slide to steer at the bottom left, Brake and Go at the bottom right, the map at the top left, the speed at the top, and buttons for back on the road, camera, horn and pause at the top right](docs/screenshots/phone-controls.webp)

| Touch | Action |
|---|---|
| Left thumb, slide left or right | Steer; a small slide gives a gentle turn |
| Tilt the phone left or right | Steer, when **Steering** is set to **Tilt** |
| Hold **Go** | Accelerate |
| Hold **Brake** | Brake; once the vehicle has stopped, the button becomes **Reverse** |
| Buttons at the top right | Back on the road, camera, horn, pause |

**To steer by tilting:** open the settings in the start menu and set **Steering** to **Tilt**. The way you hold the phone when you start is straight ahead. To set it again, pause and press **Continue**. An iPhone asks for permission first. If the device cannot sense tilting, the slider comes back by itself.

![Left: the side camera shows the back and the left side of the cargo truck. Right: the car after hard braking, with two dark tyre marks behind it](docs/screenshots/side-camera-and-braking.webp)

The side camera shows the vehicle from behind and a little to the left. Hard braking leaves tyre marks that fade.

The menu also has settings for graphics quality, km/h or mph, sound volume and steering help.

## Features

- **Traffic** that keeps to its lane, slows for bends, sounds the horn and reacts when hit: taxis, vans, pickups, lorries and more.
- **Touch controls** on phones and tablets, with steering by slider or by tilting, and a menu and a map that fit a small screen.
- **Five vehicles**, each with its own weight, engine power, grip, cameras, engine sound and horn. The chosen vehicle turns in the menu, so you can see it from every side.
- **Brake lamps** that light up when you brake or pull the handbrake.
- **Hard braking** above 80 km/h makes the tyres screech and smoke, and leaves dark marks on the road that fade after about 20 seconds.
- **A turning road map** with landmarks, and a dial with speed, gear and engine speed.
- **Sound** for the engine, gear changes, tyres, brakes, horn, wind, bumps and passing vehicles, with an echo in the tunnel.
- **Automatic graphics quality** that adjusts the picture to keep the game smooth on your device.

## How it works

EgyRacer is written in plain JavaScript and uses one library in the game: [Three.js](https://threejs.org) (version 0.188), which draws 3D scenes on the graphics card through WebGL, the browser's built-in 3D system. [esbuild](https://esbuild.github.io) packs the code into a single file. There is no game engine and no physics library.

- **The world is built by code.** The car, vehicles, buildings, pyramids and trees are shapes calculated when a road loads, and their surfaces are drawn by code too. There are no 3D model files.
- **Only nearby scenery is drawn in detail.** Each road is split into pieces about 80 m long, which are switched on and off as you drive. Repeated objects are drawn together in one go.
- **Light and atmosphere** come from shaders, small programs that run on the graphics card. They add water reflections, motion blur, haze, sun rays, glow, and headlights and street lamps at night.
- **The driving model** covers engine power, six automatic gears, tyre grip, braking, slopes and collisions. It is calculated at least 120 times per second, separately from the picture rate, so handling stays consistent.
- **The sound is generated live** with the browser's Web Audio system. There are no sound files.

### Change the code (optional)

**To play, you don't need anything in this section.** Just [open the game online](https://ibrahimsobh.github.io/EgyRacer/), or download [`index.html`](index.html) and open it in your browser.

This section is for people who want to change the game. `index.html` is not edited by hand: a small script builds it by packing the files in [`src`](src), the menu pictures and Three.js into one file. So you edit the files in `src`, then build a new `index.html`.

You need [Node.js](https://nodejs.org), which runs the build script. It includes npm, which downloads Three.js and esbuild.

```sh
cd src
npm install            # first time only: downloads Three.js and esbuild
npm run build          # creates a new ../index.html
node drive.test.mjs    # optional: checks driving and traffic on the Cairo Road
```

To run the same checks on the Giza Road, set the environment variable `ROAD` to `giza` first. To check another vehicle, set `RIDE` to `pickup`, `microbus`, `cargo` or `box`.

**Using an AI coding agent?** Describe the change you want, and ask the agent to edit the files in `src` and follow the steps above. Node.js still has to be installed on your computer.

## License

[MIT](LICENSE) © 2026 EgyRacer contributors. You may use, change and share the code, as long as you keep the copyright and license notice.

The game includes [Three.js](https://threejs.org), which is also under the MIT License.
