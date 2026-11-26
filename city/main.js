/*
  Virtual City: Suva. Puts the pieces together:
    map/        the real Suva map (OpenStreetMap): roads, street names, building footprints, planting
    world/      land and sea, sky and sun
    buildings/  characters/  vehicles/  trees/   the models, one file each
    life/       traffic (keeping left) and people on the footpaths
  Detail follows the camera: the whole city shows as simple blocks, and the 200 m tiles near the
  camera are rebuilt with the real models and trees, a few tiles per frame.
*/
import * as THREE from './shared/three.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { loadMap } from './map/load.js';
import { buildGround, onLand } from './world/ground.js';
import { buildSea } from './world/sea.js';
import { buildSky } from './world/sky.js';
import { buildRoads } from './map/roads.js';
import { buildStreetNames, pointAt } from './map/street-names.js';
import { planBuildings, buildFarTile, buildNearTile } from './map/buildings.js';
import { buildTreesTile, prepareAreas } from './map/planting.js';
import { TILE, tileOf } from './map/grid.js';
import { buildBusStand } from './map/bus-stand.js';
import { createTraffic } from './life/traffic.js';
import { createPeople } from './life/people.js';

const $ = id => document.getElementById(id);
const status = t => { $('status').textContent = t; };
const nextFrame = () => new Promise(res => requestAnimationFrame(res));

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 12000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 6; controls.maxDistance = 3500;
controls.screenSpacePanning = false;

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

status('Loading the Suva map…');
const map = await loadMap();
const sky = buildSky(scene, renderer);
const sea = buildSea(scene, map);
buildGround(scene, map);
status('Laying the roads…'); await nextFrame();
const roads = buildRoads(scene, map);
const names = buildStreetNames(scene, roads);
status('Placing ' + map.buildings.length.toLocaleString() + ' buildings…'); await nextFrame();
const buildings = planBuildings(map, roads);

// coast test for planting palms: within 60 m of the sea
const coastPts = [];
for (const ring of map.land) for (let i = 0; i < ring.length; i += 2) {
  const x = ring[i], z = ring[i + 1], [x0, z0, x1, z1] = map.bounds;
  if (x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1) coastPts.push(x, z);
}
const coastNear = (x, z) => { for (let i = 0; i < coastPts.length; i += 2) if (Math.abs(coastPts[i] - x) < 60 && Math.abs(coastPts[i + 1] - z) < 60 && Math.hypot(coastPts[i] - x, coastPts[i + 1] - z) < 60) return true; return false; };
const plantCtx = { map, roads, buildings, areas: prepareAreas(map), coastNear };

// tiles: far blocks for all, near detail around the camera
const tiles = new Map();
for (const [key, items] of buildings.grid.cells) {
  const [tx, tz] = key.split(',').map(Number);
  const far = buildFarTile(items); scene.add(far);
  tiles.set(key, { tx, tz, items, far, near: null, trees: null });
}
// tiles with no buildings can still have trees (parks, sea front)
const [bx0, bz0, bx1, bz1] = map.bounds;
for (let tx = Math.floor(bx0 / TILE); tx <= Math.floor(bx1 / TILE); tx++) for (let tz = Math.floor(bz0 / TILE); tz <= Math.floor(bz1 / TILE); tz++) {
  const key = tx + ',' + tz; if (!tiles.has(key)) tiles.set(key, { tx, tz, items: [], far: null, near: null, trees: null });
}

const NEAR = 2;            // tiles each side of the camera's tile that get full detail
let detailOn = true;
function updateDetail(target) {
  const [cx, cz] = tileOf(target.x, target.z);
  let built = 0;
  // nearest first
  const want = [...tiles.values()].filter(t => Math.abs(t.tx - cx) <= NEAR && Math.abs(t.tz - cz) <= NEAR)
    .sort((a, b) => Math.hypot(a.tx - cx, a.tz - cz) - Math.hypot(b.tx - cx, b.tz - cz));
  for (const t of want) {
    if (!detailOn || built >= 1) break;
    if (!t.near && t.items.length) { t.near = buildNearTile(t.items); scene.add(t.near); built++; }
    if (!t.trees) { t.trees = buildTreesTile(t.tx, t.tz, plantCtx); scene.add(t.trees); built++; }
  }
  for (const t of tiles.values()) {
    const close = detailOn && Math.abs(t.tx - cx) <= NEAR && Math.abs(t.tz - cz) <= NEAR;
    if (t.near) t.near.visible = close;
    if (t.trees) t.trees.visible = close;
    if (t.far) t.far.visible = !(close && t.near);
    // free tiles that are well out of range
    if (!close && Math.max(Math.abs(t.tx - cx), Math.abs(t.tz - cz)) > NEAR + 2) {
      for (const k of ['near', 'trees']) if (t[k]) { scene.remove(t[k]); t[k].traverse(o => o.geometry && o.geometry.dispose()); t[k] = null; }
    }
  }
}

status('Setting up the Suva Bus Station…'); await nextFrame();
const busStand = buildBusStand(scene, map, roads, buildings);
const traffic = createTraffic(scene, roads);
const people = createPeople(scene, roads, buildings);

// places to jump to
const PLACES = [
  ['Downtown: Victoria Parade', 'Victoria Parade'],
  ['Cumming Street shops', 'Cumming Street'],
  ['Albert Park', null, 'Albert Park'],
  ['Suva Bus Station (bus stand)', null, 'busyard'],
  ['Municipal Market', null, 'market'],
  ['Thurston Gardens', null, 'Thurston Gardens'],
  ['Queen Elizabeth Drive (sea wall)', 'Queen Elizabeth Drive'],
  ['Laucala Bay Road', 'Laucala Bay Road'],
  ['Waimanu Road', 'Waimanu Road'],
  ['Sukuna Park', null, 'Sukuna Park'],
  ['ANZ National Stadium', null, 'ANZ National Stadium'],
  ['University of the South Pacific', null, 'University of the South Pacific'],
  ['Suva Point', null, 'Suva Point Park'],
  ['Ratu Sukuna Road', 'Ratu Sukuna Road']
];
function findPlace(street, area) {
  if (street) { const r = roads.network.filter(n => n.name === street).sort((a, b) => b.len - a.len)[0]; if (r) return pointAt(r.P, r.len / 2); }
  if (area) {
    const a = map.areas.find(a => area === 'market' ? a.k === 'market' : area === 'busyard' ? a.k === 'busyard' : (a.n || '').toLowerCase().includes(area.toLowerCase()));
    if (a) { let x = 0, z = 0, n = a.p.length / 2; for (let i = 0; i < a.p.length; i += 2) { x += a.p[i]; z += a.p[i + 1]; } return { x: x / n, z: z / n }; }
  }
  return null;
}
const select = $('goto');
for (const [label, street, area] of PLACES) { if (findPlace(street, area)) { const o = document.createElement('option'); o.textContent = label; o.value = label; select.appendChild(o); } }
const streets = [...new Set(roads.network.filter(n => n.name).map(n => n.name))].sort();
const og = document.createElement('optgroup'); og.label = 'All ' + streets.length + ' streets';
for (const s of streets) { const o = document.createElement('option'); o.textContent = s; o.value = 'street:' + s; og.appendChild(o); }
select.appendChild(og);

function flyTo(p, dist = 160) {
  controls.target.set(p.x, 0, p.z);
  camera.position.set(p.x + dist * 0.55, dist * 0.6, p.z + dist * 0.75);
  controls.update();
}
select.onchange = () => {
  const v = select.value; let p = null;
  if (v.startsWith('street:')) p = findPlace(v.slice(7)); else { const e = PLACES.find(q => q[0] === v); if (e) p = findPlace(e[1], e[2]); }
  if (p) { flyTo(p); traffic.start(controls.target); people.start(controls.target); }
  select.blur();
};
$('labels').onchange = e => { names.group.visible = e.target.checked; };
$('life').onchange = e => { traffic.group.visible = people.group.visible = e.target.checked; };
$('detail').onchange = e => { detailOn = e.target.checked; };
$('street').onclick = () => {                         // drop to street level, looking along the road
  const t = controls.target; camera.position.set(t.x + 14, 3, t.z + 14); controls.update();
};

// keyboard: WASD / arrows move the view across the map
const keys = new Set();
addEventListener('keydown', e => { if (e.target.tagName !== 'SELECT') keys.add(e.key.toLowerCase()); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function keyMove(dt) {
  const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
  const rgt = new THREE.Vector3(-f.z, 0, f.x), v = new THREE.Vector3();
  if (keys.has('w') || keys.has('arrowup')) v.add(f);
  if (keys.has('s') || keys.has('arrowdown')) v.sub(f);
  if (keys.has('d') || keys.has('arrowright')) v.add(rgt);
  if (keys.has('a') || keys.has('arrowleft')) v.sub(rgt);
  if (!v.lengthSq()) return;
  const speed = Math.max(15, camera.position.distanceTo(controls.target) * 0.8);
  v.normalize().multiplyScalar(speed * dt); camera.position.add(v); controls.target.add(v);
}

// start over Victoria Parade, looking north up the city
flyTo(findPlace('Victoria Parade') || { x: 0, z: 0 }, 260);
traffic.start(controls.target); people.start(controls.target);
status('');
$('hud').classList.add('ready');

const clock = new THREE.Clock(); let t = 0, frames = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1); t += dt;
  keyMove(dt); controls.update();
  sky.follow(controls.target); sea.tick(t);
  updateDetail(controls.target);
  names.update(camera, controls.target);
  traffic.update(dt, controls.target); people.update(dt, controls.target);
  renderer.render(scene, camera);
  if (++frames === 30) window.__cityReady = true;      // for tests
});
window.__city = { scene, camera, controls, map, roads, buildings, tiles, busStand, onLand: (x, z) => onLand(map, x, z) };
