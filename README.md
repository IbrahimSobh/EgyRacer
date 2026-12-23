# EgyRacer

A 3D driving game set in Egypt that runs in your web browser. Pick a road, pick day or night, pick a colour, and drive.

**[Play EgyRacer in your browser](https://ibrahimsobh.github.io/EgyRacer/)**

[![EgyRacer: Cairo at night on one side, the pyramids of Giza by day on the other](docs/screenshots/title.jpg)](https://ibrahimsobh.github.io/EgyRacer/)

There is no timer, no score and no opponent. EgyRacer is about the drive: the city, the desert, the light and the traffic.

## Play

1. Open **[ibrahimsobh.github.io/EgyRacer](https://ibrahimsobh.github.io/EgyRacer/)** on a computer with a keyboard, in a browser such as Chrome or Edge.
2. Choose your road, time and car colour, then press **Drive**.

The whole game is a single file of about 2 MB. There is nothing to install. To play without an internet connection, download [`index.html`](index.html) and open it in your browser. A computer with a graphics card gives the sharpest picture.

![The start menu](docs/screenshots/start-menu.jpg)

## The roads

Both roads are closed loops, so you can keep driving for as long as you like.

### Cairo Road

5.6 km, two lanes in each direction. Downtown streets lined with shops, the corniche beside the Nile, a long bridge past Cairo Tower, a garden district and a tunnel.

<table>
  <tr>
    <td rowspan="2"><img src="docs/screenshots/cairo-day-to-night.jpg" alt="The same moment on the Cairo bridge, half by day and half at night" width="392"></td>
    <td><img src="docs/screenshots/cairo-day-downtown.jpg" alt="Downtown Cairo by day" width="178"></td>
    <td><img src="docs/screenshots/cairo-night-downtown.jpg" alt="Downtown Cairo at night, with lit shops" width="178"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/cairo-day-bridge.jpg" alt="The bridge and Cairo Tower by day" width="178"></td>
    <td><img src="docs/screenshots/cairo-night-bridge.jpg" alt="The bridge and Cairo Tower under the moon" width="178"></td>
  </tr>
</table>

### Giza Road

6 km, one lane in each direction. Sand dunes, the pyramids, palm trees, a small town, and the Smart Village with its glass offices, footbridge and glass pyramid.

<table>
  <tr>
    <td rowspan="2"><img src="docs/screenshots/smart-village-day-to-night.jpg" alt="The same moment in the Smart Village, half by day and half at night" width="392"></td>
    <td><img src="docs/screenshots/giza-day-pyramids.jpg" alt="The pyramids by day" width="178"></td>
    <td><img src="docs/screenshots/giza-night-pyramids.jpg" alt="The floodlit pyramids at night" width="178"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/giza-day-smart-village.jpg" alt="The Smart Village by day" width="178"></td>
    <td><img src="docs/screenshots/giza-night-smart-village.jpg" alt="The Smart Village at night, with the glowing glass pyramid" width="178"></td>
  </tr>
</table>

## The car

Eight colours, which you can change at any time from the menu:

![The car in all eight colours](docs/screenshots/car-colours.jpg)

## Controls

| Key | Action |
|---|---|
| <kbd>↑</kbd> | Accelerate |
| <kbd>↓</kbd> | Brake, then reverse |
| <kbd>←</kbd> <kbd>→</kbd> | Steer |
| <kbd>Space</kbd> | Handbrake |
| <kbd>C</kbd> | Change camera: far, close, hood or bumper |
| <kbd>R</kbd> | Put the car back on the road |
| <kbd>Esc</kbd> | Pause and open the menu |

The menu also has settings for graphics quality, km/h or mph, sound volume and steering help.

## Features

- **Traffic** that keeps to its lane, slows for bends, sounds the horn and reacts when hit: taxis, vans, pickups, lorries and more.
- **A turning road map** with landmarks, and a dial with speed, gear and engine speed.
- **Sound** for the engine, gear changes, tyres, wind, bumps and passing vehicles, with an echo in the tunnel.
- **Automatic graphics quality** that adjusts the picture to keep the game smooth on your computer.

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

To run the same checks on the Giza Road, set the environment variable `ROAD` to `giza` first.

**Using an AI coding agent?** Describe the change you want, and ask the agent to edit the files in `src` and follow the steps above. Node.js still has to be installed on your computer.

## License

[MIT](LICENSE) © 2026 EgyRacer contributors. You may use, change and share the code, as long as you keep the copyright and license notice.

The game includes [Three.js](https://threejs.org), which is also under the MIT License.
