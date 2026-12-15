/*
  Automated tests for Suva's retail gas stations dataset and 3D Virtual Map markers.
  Run with:  node tests/gas-stations.js
*/
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(ROOT, p)).href);

let passed = 0, failed = 0;
const ok = (name, cond, detail = '') => {
  if (cond) { passed++; console.log('  pass  ' + name); }
  else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); }
};

const THREE = await imp('city/shared/three.js');
const { toXZ } = await imp('city/map/projection.js');
const { onLand } = await imp('city/world/ground.js');
const { buildRoads, nearestRoad } = await imp('city/map/roads.js');
const { SUVA_GAS_STATIONS, OPERATOR_COLOURS, findGasStation } = await imp('Divisions/central/city/suva/shared/gas-stations/index.js');
const { buildGasStations } = await imp('Divisions/central/city/suva/shared/gas-stations/site.js');

const map = JSON.parse(readFileSync(join(ROOT, 'Divisions/central/city/suva/map.json'), 'utf8'));
const [bx0, bz0, bx1, bz1] = map.bounds;
const roads = buildRoads(new THREE.Scene(), map);

console.log('\nSuva Gas Stations');
ok('lists all 11 verified retail gas stations in Suva with unique IDs',
  SUVA_GAS_STATIONS.length === 11 && new Set(SUVA_GAS_STATIONS.map(s => s.id)).size === 11);

ok('every gas station has operator colour, street, suburb, and source',
  SUVA_GAS_STATIONS.every(s => s.name && s.shortName && OPERATOR_COLOURS[s.operator] && s.street && s.suburb && s.source));

ok('every gas station lies inside Suva bounds and on land',
  SUVA_GAS_STATIONS.every(s => s.x >= bx0 && s.x <= bx1 && s.z >= bz0 && s.z <= bz1 && onLand(map, s.x, s.z)));

const maxProjErr = Math.max(...SUVA_GAS_STATIONS.map(s => {
  const p = toXZ(s.lat, s.lon);
  return Math.hypot(p.x - s.x, p.z - s.z);
}));
ok('every station (lat, lon) matches its projected Virtual City (x, z) within 2 m (max ' + maxProjErr.toFixed(2) + ' m)',
  maxProjErr < 2.0);

const maxRoadDist = Math.max(...SUVA_GAS_STATIONS.map(s => {
  const r = nearestRoad(roads, s.x, s.z, 120);
  return r ? r.dist : 999;
}));
ok('every gas station sits next to a mapped Suva road (furthest ' + Math.round(maxRoadDist) + ' m)',
  maxRoadDist < 60);

ok('every distinct OSM amenity:fuel site in Suva map.json is represented within 40 m',
  map.businesses.filter(b => b.k === 'amenity:fuel').every(b =>
    SUVA_GAS_STATIONS.some(s => Math.hypot(s.x - b.x, s.z - b.z) < 40)
  ));

ok('findGasStation looks up stations cleanly by ID',
  findGasStation('totalenergies-hibiscus')?.suburb === 'Suva CBD' && findGasStation('unknown') === null);

const scene = new THREE.Scene();
const built = buildGasStations(scene, map);
let hasLight = false, hasNan = false;
for (const grp of [built.group, built.models]) {
  grp.traverse(o => {
    if (o.isLight) hasLight = true;
    if (o.isMesh && [...o.geometry.attributes.position.array].some(v => !Number.isFinite(v))) hasNan = true;
  });
}
ok('buildGasStations places all 11 3D map pins cleanly with zero dynamic lights and no NaN vertices',
  built.stations.length === 11 && built.group.children.length === 11 && !hasLight && !hasNan);

const s1Shop = built.station1?.getObjectByName('bonjour-shop');
const s1Bay = built.station1?.getObjectByName('service-bay');
ok('Station 1 (TotalEnergies Hibiscus) builds canopy, 6 dispensers, Bonjour Shop (left wing), Service Bay (right wing), and price pylon',
  Boolean(
    built.station1 &&
    built.station1.getObjectByName('canopy') &&
    built.station1.getObjectByName('fuel-dispensers')?.children.length === 6 &&
    s1Shop && s1Bay && s1Shop.position.x < s1Bay.position.x &&
    built.station1.getObjectByName('price-pylon')
  ));

ok('Station 2 (Mobil Victoria Parade) builds bespoke T-canopy, 6 dispensers, Mobil Mart, and price pylon',
  Boolean(
    built.station2 &&
    built.station2.getObjectByName('t-canopy') &&
    built.station2.getObjectByName('fuel-dispensers')?.children.length === 6 &&
    built.station2.getObjectByName('mobil-mart') &&
    built.station2.getObjectByName('price-pylon')
  ));

const html = readFileSync(join(ROOT, 'city/index.html'), 'utf8');
ok('city/index.html includes the Gas stations HUD toggle (#gas)', html.includes('id="gas"'));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
