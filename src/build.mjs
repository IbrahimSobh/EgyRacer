// Packs all source files, menu pictures, the browser icon and Three.js into one file: ../index.html
import { build } from 'esbuild'; import fs from 'fs';
const pack = async f => (await build({ entryPoints: [f], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', nodePaths: (process.env.NODE_PATH || '').split(';').filter(Boolean) })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const data = (f, type) => fs.existsSync(f) ? `data:image/${type};base64,` + fs.readFileSync(f, 'base64') : '', shots = {}, RIDES = Object.keys((await import('./garage.js')).RIDES);
// Each vehicle has one picture with its shadow, and one sheet with the painted part in all eight colours. The .json files say where they go.
for (const k of ['cairo-day', 'cairo-night', 'giza-day', 'giza-night']) shots[k] = { box: JSON.parse(fs.readFileSync(`menu/${k}.json`, 'utf8')), bg: data(`menu/${k}.webp`, 'webp'), base: Object.fromEntries(RIDES.map(r => [r, data(`menu/${k}-${r}.webp`, 'webp')])), paint: Object.fromEntries(RIDES.map(r => [r, data(`menu/${k}-${r}-colours.webp`, 'webp')])) };
shots.small = Object.fromEntries(RIDES.map(r => [r, data(`menu/small-${r}.webp`, 'webp')]));
const [menu, game] = await Promise.all([pack('menu.js'), pack('main.js')]), html = fs.readFileSync('page.html', 'utf8').replace(/%%([\w-]+)%%/g, (_, n) => n === 'icon' ? 'data:image/svg+xml;base64,' + fs.readFileSync('icon.svg', 'base64') : data(`road-${n}.jpg`, 'jpeg')).replace('/*SHOTS*/', () => JSON.stringify(shots)).replace('/*MENU*/', () => menu).replace('/*GAME*/', () => game);
fs.writeFileSync(process.env.OUT || '../index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
