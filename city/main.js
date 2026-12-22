/*
  Virtual City: Suva. Puts the pieces together:
    divisions/  one folder per place by division: <division>/<city|towns|villages>/<id>/ (named buildings, bridges, own look)
    map/        the real Suva map (OpenStreetMap): roads, street names, building footprints, planting
    world/      land and sea, sky and sun; terrain/ the real ground heights (Copernicus DEM); water/ rivers, creeks, lakes, coastline
    buildings/  characters/  vehicles/  trees/   the models, one file each; divisions/central/city/suva/buildings/ Suva's named places
    life/       traffic (keeping left) and people on the footpaths
    graphics/   how everything is drawn: quality and renderers, the look (look.js; a place's own style.js), sky, light, textures, materials
  Detail follows the camera: the whole city shows as simple blocks, and the 200 m tiles near the
  camera are rebuilt with the real models and trees, a few tiles per frame.
*/
import * as THREE from './shared/three.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { loadMap } from './map/load.js';
import { buildGround, onLand } from './world/ground.js';
import { buildSea } from './world/sea.js';
import { buildSky } from './graphics/sky.js';
import { getTimeOfDay, onTimeOfDayChange } from './graphics/time-of-day.js';
import { buildCountryside } from './world/countryside.js';
import { buildIsland } from './world/island.js';
import { createTerrain, terrain } from './world/terrain/index.js';
import { createWater } from './world/water/index.js';
import { createFlood } from './world/flood/index.js';
import { bindFloodPanel } from './world/flood/ui.js';
import { buildRoads } from './map/roads.js';
import { buildStreetNames, pointAt } from './map/street-names.js';
import { planBuildings, buildFarTile, buildNearTile } from './map/buildings.js';
import { buildTreesTile, prepareAreas } from './map/planting.js';
import { buildRadissonBlu, isRadissonFootprint, isRadissonPool } from '../Divisions/western/towns/denarau/buildings/hotels/radisson-blu-resort-fiji-denarau-island/site.js';
import { TILE, tileOf } from './map/grid.js';
import { buildBusStand, buildStadium, buildDamodar, buildCWM, buildHolidayInn, buildGPH, buildGovernmentBuildings, buildSchools, SCHOOLS, buildGasStations, SUVA_GAS_STATIONS, REPLACED_GAS_FOOTPRINTS, buildSuvaCentralSdaChurch, SDA_CHURCH_OSM_INDICES, buildAlbertPark, markAlbertPark, buildTltb, markTltb, buildFbc, markFbc, buildSuvavou, markSuvavou, buildVictoriaParadeBlock, markVictoriaParadeBlock, buildTikos, markTikos } from '../Divisions/central/city/suva/index.js';
import { buildNabua, markNabua, tuneRoundabout } from '../Divisions/central/city/suva/index.js';
import { buildSeawall, markSeawall } from '../Divisions/central/city/suva/waterfront/seawall.js';
import { buildAnzHouse, markAnzHouse } from '../Divisions/central/city/suva/index.js';
import { buildYwca, markYwca, buildCarPark, markCarPark } from '../Divisions/central/city/suva/index.js';
import { buildBridge, markBridge, raiseDeck, buildCreekMouth, markCreekMouth } from '../Divisions/central/city/suva/index.js';
import { buildKingsWharf, markKingsWharf, buildScottStreetCorner, markScottStreetCorner, buildRodwellBlock, markRodwellBlock } from '../Divisions/central/city/suva/index.js';
import { buildScottStreetRow, markScottStreetRow } from '../Divisions/central/city/suva/index.js';
import { buildHandicraftBlock, markHandicraftBlock } from '../Divisions/central/city/suva/index.js';
import { buildCrossings } from './map/crossings.js';
import { buildBusinessSigns, businessPlace } from './map/business-signs.js';
import { createTraffic } from './life/traffic.js';
import { chooseSuvaTurn } from './life/suva-routing.js';
import { createPeople } from './life/people.js';
import { lookFor, createRenderer } from './graphics/index.js';
import { createPost } from './graphics/post.js';
import { createAtmosphere } from './graphics/atmosphere.js';
import { buildMHCC } from '../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/mhcc/model.js';
import { markMarket, buildMarket } from '../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/suva-municipal-market/site.js';
import { addTappooFrontage } from '../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/tappoo-city/site.js';
import { buildTappooCity } from '../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/tappoo-city/model.js';
import { buildFhlTower } from '../Realestate-business/featured-property/fhl-tower/model.js';
import { fhlTowerSite, connectFhlTowerTap, FHL_SHOWCASE_URL } from '../Realestate-business/featured-property/fhl-tower/showcase.js';
import { tappooSite, connectTappooShowcase } from '../Divisions/central/city/suva/index.js';
import { PLACES as DIVISION_OF, DIVISIONS, placeLabel } from '../Divisions/index.js';
import { createFijiMap } from './fiji-map/index.js';

const $ = id => document.getElementById(id);
const status = t => { $('status').textContent = t; };
const nextFrame = () => new Promise(res => requestAnimationFrame(res));

const renderer = createRenderer($('view'), { logarithmicDepthBuffer: true });   // graphics/: quality and the shared settings; exposure comes from the look
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 12000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 6; controls.maxDistance = 3500;
controls.screenSpacePanning = false;

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

status('Loading the Suva map…');
const map = await loadMap();
const sky = buildSky(scene, renderer, lookFor('suva'));
sky.setTimeOfDay(getTimeOfDay(), true);
const post = createPost(renderer, scene, camera);                       // glow on lights (High, Ultra)
const atmosphere = createAtmosphere({ scene, camera, sky, post });      // night lights, street lights, wet roads, rain
onTimeOfDayChange(minutes => sky.setTimeOfDay(minutes));
const island = await (await fetch(new URL('./map/data/global/island.json', import.meta.url))).json();
const sea = buildSea(scene, island);
buildIsland(scene, island);
status('Raising the hills…');
let land3d = null;                       // the island's real ground heights; the city stays flat if they fail to load
try { land3d = await createTerrain(scene, new URL('./map/data/global/terrain/', import.meta.url)); }
catch (e) { console.warn('terrain not loaded, the ground stays flat', e); }
const water = createWater(scene, new URL('./map/data/global/water/', import.meta.url));   // rivers, creeks, lakes and the coastline (loads in the background)
const tiles = new Map();                 // every 200 m tile of every loaded area (keys are world tiles)
const areas = [];                        // loaded areas: Suva first, then the towns and highway squares near the camera
const flood = createFlood(
  scene,
  new URL('./map/data/global/water/', import.meta.url),
  new URL('./map/data/global/flood/', import.meta.url),
  { getAreas: () => areas }
);   // real-data Fiji flood layer (FMS gauges, GloFAS, Sentinel-1/UNOSAT SAR; off until switched on)

const MANIFEST = await (await fetch(new URL('./map/data/areas.json', import.meta.url))).json();

/* build one area (a town, or the highways between towns) into the scene and the shared tiles */
async function setupArea(m, { busStand = false } = {}) {
  if (land3d && m.id === 'denarau') {
    try {
      const bounds = await land3d.pinDenarau(new URL('../Divisions/western/towns/denarau/terrain.png', import.meta.url));
      sea.addShoreSurface(bounds);
    } catch (error) {
      console.warn('Denarau terrain unavailable, using regional elevations', error);
    }
  }
  if (land3d && m.bounds) await land3d.pin(m.bounds);      // fine heights first, so everything below sits on them
  if (m.kind === 'highways') {
    const roads = buildRoads(scene, m, lookFor(m.id));
    buildCrossings(scene, m, roads);
    atmosphere.streetLights(roads.network, (x, z) => terrain.ground(x, z));
    const area = { id: m.id, map: m, roads, names: buildStreetNames(scene, roads), countryside: buildCountryside(scene, roads), traffic: createTraffic(scene, roads, { count: 30, radius: 900, seed: 21 }) };
    areas.push(area); return area;
  }
  if (m.id === 'denarau') {
    buildRadissonBlu(scene, m);
    m = {
      ...m,
      buildings: m.buildings.filter(b => !isRadissonFootprint(b)),
      areas: (m.areas || []).filter(a => !isRadissonPool(a)),
    };
  }
  const look = lookFor(m.id || 'suva');
  buildGround(scene, m, land3d, look);
  status('Laying the roads…'); await nextFrame();
  if ((m.id || 'suva') === 'suva') markCarPark(m);      // before the roads: the lane looping round it is part of the car park
  if ((m.id || 'suva') === 'suva') markMarket(m);       // before the roads too: a footpath goes round the market's pavilion
  if ((m.id || 'suva') === 'suva' && markBridge(m)) { raiseDeck(); markCreekMouth(m); }   // the Stinson Parade bridge draws its own deck
  if ((m.id || 'suva') === 'suva') tuneRoundabout(m);   // Fletcher Road roundabout, Nabua: measured widths, give-way and stop lines
  if ((m.id || 'suva') === 'suva') markScottStreetRow(m);   // Westpac, Chands Clothing and the General Post Office on Scott Street: the post office stands over a mapped footpath
  const roads = buildRoads(scene, m, look);
  atmosphere.streetLights(roads.network, (x, z) => terrain.ground(x, z));
  const names = buildStreetNames(scene, roads);
  status('Placing ' + m.buildings.length.toLocaleString() + ' buildings…'); await nextFrame();
  if ((m.id || 'suva') === 'suva') markYwca(m);         // the YWCA building beside Sukuna Park, which the map has no outline for
  if ((m.id || 'suva') === 'suva') { markAlbertPark(m); markTltb(m); }   // the pavilion and TLTB are built by their own layers
  if ((m.id || 'suva') === 'suva') markFbc(m);          // so is the FBC Building
  if ((m.id || 'suva') === 'suva') markAnzHouse(m);     // ANZ House on Renwick Road
  if ((m.id || 'suva') === 'suva') markSuvavou(m);      // and Suvavou House, opposite TLTB
  if ((m.id || 'suva') === 'suva') markVictoriaParadeBlock(m);   // McDonald's, Regal and Fiji Airways, by Sukuna Park
  if ((m.id || 'suva') === 'suva') markHandicraftBlock(m);   // the car park, Handicraft Centre and Post Fiji on Stinson Parade
  if ((m.id || 'suva') === 'suva') { markKingsWharf(m); markScottStreetCorner(m); markRodwellBlock(m); }   // the Port of Suva sheds and gate; the old corner building and fish market by the creek; RB Patel and the Harbour Front building
  if ((m.id || 'suva') === 'suva') markTikos(m);        // Tiko's floats on the seawall: no sign post in the sea
  if ((m.id || 'suva') === 'suva') markSeawall(m);      // the Sukuna Park seawall and promenade plant their own trees
  if ((m.id || 'suva') === 'suva') markNabua(m);        // Nabua town centre: the shops, SPC, MGM High School and the houses round them
  const buildings = planBuildings(m, roads);
  // coast test for planting palms: within 60 m of the sea
  const coastPts = [];
  for (const ring of m.land) for (let i = 0; i < ring.length; i += 2) {
    const x = ring[i], z = ring[i + 1], [x0, z0, x1, z1] = m.bounds;
    if (x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1) coastPts.push(x, z);
  }
  const coastNear = (x, z) => { for (let i = 0; i < coastPts.length; i += 2) if (Math.abs(coastPts[i] - x) < 60 && Math.abs(coastPts[i + 1] - z) < 60 && Math.hypot(coastPts[i] - x, coastPts[i + 1] - z) < 60) return true; return false; };
  const ctx = { map: m, roads, buildings, areas: prepareAreas(m), coastNear };
  const mhcc = m === map && m.businesses?.find(b => b.n === 'MHCC Mall' && b.k === 'shop:mall');
  // tiles: far blocks for all, near detail around the camera
  for (const [key, cellItems] of buildings.grid.cells) {
    const mall = cellItems.find(item => item.landmark === 'tappoo-city');
    if (mall) {
      addTappooFrontage(scene);
      scene.add(buildTappooCity(mall));
    }
    const mallFootprint = mhcc && cellItems.find(item => item.i === mhcc.b);
    if (mallFootprint) scene.add(buildMHCC(m.buildings[mhcc.b].p, mallFootprint.y));   // on its OSM outline
    const fhl = cellItems.find(item => item.landmark === 'fhl-tower');
    if (fhl) scene.add(buildFhlTower(fhl));
    const isReplacedGas = item => m === map && REPLACED_GAS_FOOTPRINTS.has(item.i);
    const isReplacedSda = item => m === map && SDA_CHURCH_OSM_INDICES.has(item.i);
    const items = mall || mallFootprint || fhl || cellItems.some(isReplacedGas) || cellItems.some(isReplacedSda)
      ? cellItems.filter(item => item !== mall && item !== mallFootprint && item !== fhl && !isReplacedGas(item) && !isReplacedSda(item))
      : cellItems;
    const [tx, tz] = key.split(',').map(Number);
    const far = buildFarTile(items); scene.add(far);
    tiles.set(key, { tx, tz, items, far, near: null, trees: null, ctx });
  }
  // tiles with no buildings can still have trees (parks, sea front)
  const [bx0, bz0, bx1, bz1] = m.bounds;
  for (let tx = Math.floor(bx0 / TILE); tx <= Math.floor(bx1 / TILE); tx++) for (let tz = Math.floor(bz0 / TILE); tz <= Math.floor(bz1 / TILE); tz++) {
    const key = tx + ',' + tz; if (!tiles.has(key)) tiles.set(key, { tx, tz, items: [], far: null, near: null, trees: null, ctx });
  }
  const crossings = buildCrossings(scene, m, roads, { centre: (MANIFEST.find(a => a.id === m.id) || {}).centre });
  let stand = null;
  if (busStand) { status('Setting up the Suva Bus Station…'); await nextFrame(); stand = buildBusStand(scene, m, roads, buildings); }
  let stadium = null, damodar = null;
  if (m.venues) {
    status('Setting up HFC Bank Stadium and Damodar City…'); await nextFrame();
    stadium = buildStadium(scene, m); damodar = buildDamodar(scene, m, roads);
  }
  const cwm = m.buildings.some(b => b.v === 'cwm') ? buildCWM(scene, m) : null;
  const holidayInn = m.buildings.some(b => b.v === 'holiday-inn') ? buildHolidayInn(scene, m) : null;
  const gph = m.buildings.some(b => b.v === 'gph') ? buildGPH(scene, m) : null;
  const government = m.buildings.some(b => b.v === 'government-buildings') ? buildGovernmentBuildings(scene, m) : null;
  const ywca = m.buildings.some(b => b.v === 'ywca-building') ? buildYwca(scene, m) : null;
  const anz = m.buildings.some(b => b.v === 'anz-house') ? buildAnzHouse(scene, m) : null;
  const carPark = m.carPark ? buildCarPark(scene, m) : null;
  const albertPark = m.buildings.some(b => b.v === 'albert-park-pavilion') ? buildAlbertPark(scene, m) : null;
  const tltb = m.buildings.some(b => b.v === 'tltb') ? buildTltb(scene, m) : null;
  const fbc = m.buildings.some(b => b.v === 'fbc') ? buildFbc(scene, m) : null;
  const suvavou = m.buildings.some(b => b.v === 'suvavou-house') ? buildSuvavou(scene, m) : null;
  const vpBlock = m.buildings.some(b => b.v === 'mcdonalds-suva') ? buildVictoriaParadeBlock(scene, m) : null;
  const handicraft = m.buildings.some(b => b.v === 'stinson-parade-car-park') ? buildHandicraftBlock(scene, m) : null;
  const tikos = (m.businesses || []).some(b => b.v === 'tikos') ? buildTikos(scene, m) : null;
  const seawall = (m.id || 'suva') === 'suva' ? buildSeawall(scene, m, { gaps: tikos ? [{ s: tikos.wallS, half: 2.6 }] : [] }) : null;
  const bridge = m.roads.some(r => r.deck) ? buildBridge(scene, m) : null, creek = bridge ? buildCreekMouth(scene) : null;   // Stinson Parade bridge, over the creek mouth
  const port = m.buildings.some(b => b.v === 'suva-wharf-shed') ? buildKingsWharf(scene, m) : null, scottCorner = m.buildings.some(b => b.v === 'scott-street-corner-building') ? buildScottStreetCorner(scene, m) : null;
  const rodwell = m.buildings.some(b => b.v === 'harbour-front-building') ? buildRodwellBlock(scene, m) : null;
  const nabua = m.nabua ? buildNabua(scene, m, roads) : null;
  const scottRow = m.buildings.some(b => b.v === 'westpac-building') ? buildScottStreetRow(scene, m) : null;
  const tappoo = busStand ? tappooSite(buildings.plan) : null;
  const fhlTower = busStand ? fhlTowerSite(buildings.plan) : null;
  const sdaChurch = (m.id || 'suva') === 'suva' ? buildSuvaCentralSdaChurch(scene) : null;
  const schools = m.areas.some(a => a.k === 'campus' && SCHOOLS.some(s => s.osm === a.n)) ? buildSchools(scene, m, roads) : null;
  const gasStations = (m.id || 'suva') === 'suva' ? buildGasStations(scene, m) : null;
  let signs = null;
  if (m.businesses) { status('Putting up ' + m.businesses.length + ' business signs…'); await nextFrame(); signs = buildBusinessSigns(scene, m, buildings, roads); }
  const area = { id: m.id || 'suva', map: m, roads, names, buildings, busStand: stand, crossings, stadium, damodar, cwm, holidayInn, gph, government, albertPark, tltb, fbc, suvavou, vpBlock, tikos, seawall, schools, gasStations, tappoo, fhlTower, sdaChurch, signs,
    traffic: createTraffic(scene, roads, (m.id || 'suva') === 'suva' ? { chooseTurn: chooseSuvaTurn } : {}), people: createPeople(scene, roads, buildings) };
  areas.push(area);
  area.anz = anz;
  area.ywca = ywca; area.carPark = carPark; area.handicraft = handicraft; area.bridge = bridge; area.creek = creek; area.port = port; area.scottCorner = scottCorner; area.rodwell = rodwell; area.scottRow = scottRow; area.nabua = nabua;
  applyToggles();
  return area;
}

/* the other areas load only when the camera comes near them, so the first load stays small */
const loading = new Map();
function loadArea(id) {
  if (!loading.has(id)) {
    const task = (async () => {
      const a = MANIFEST.find(x => x.id === id);
      if (!a) throw new Error('Unknown area: ' + id);
      status('Loading ' + a.name + '…');
      const m = await loadMap(new URL('./map/data/' + a.file, import.meta.url));
      const area = await setupArea(m);
      area.traffic.start(controls.target); if (area.people) area.people.start(controls.target);
      applyToggles();
      status('');
      return area;
    })().catch(error => {
      loading.delete(id);
      status('');
      throw error;
    });
    loading.set(id, task);
  }
  return loading.get(id);
}
const distToBox = (p, [x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
function loadNearby(target) {
  for (const a of MANIFEST) {
    if (loading.has(a.id)) continue;
    // towns within 2.5 km of the camera; each 10 km square of highway within 4 km
    if (distToBox(target, a.bounds) < (a.kind === 'town' ? 2500 : 4000)) loadArea(a.id);
  }
}

let labelsOn = true, lifeOn = true, detailOn = true, gasOn = true;
function applyToggles() {
  for (const a of areas) {
    a.names.group.visible = labelsOn; if (a.signs) a.signs.labels.visible = labelsOn;
    a.traffic.group.visible = lifeOn; if (a.people) a.people.group.visible = lifeOn;
    if (a.gasStations) { a.gasStations.group.visible = gasOn; a.gasStations.labels.visible = gasOn; }
  }
}

const suva = await setupArea(map, { busStand: true });
const marketSite = map.businesses?.find(place => place.n === 'Suva Market' && place.k === 'amenity:marketplace');
if (marketSite) buildMarket(scene);
const { roads, buildings } = suva, busStand = suva.busStand;

const NEAR = 2;            // tiles each side of the camera's tile that get full detail
function updateDetail(target) {
  const [cx, cz] = tileOf(target.x, target.z);
  let built = 0;
  // nearest first
  const want = [];
  for (let dx = -NEAR; dx <= NEAR; dx++) for (let dz = -NEAR; dz <= NEAR; dz++) { const t = tiles.get((cx + dx) + ',' + (cz + dz)); if (t) want.push(t); }
  want.sort((a, b) => Math.hypot(a.tx - cx, a.tz - cz) - Math.hypot(b.tx - cx, b.tz - cz));
  for (const t of want) {
    if (!detailOn || built >= 1) break;
    if (!t.near && t.items.length) { t.near = buildNearTile(t.items); scene.add(t.near); built++; }
    if (!t.trees) { t.trees = buildTreesTile(t.tx, t.tz, t.ctx); scene.add(t.trees); built++; }
  }
  for (const t of tiles.values()) {
    if (!t.near && !t.trees) continue;
    const close = detailOn && Math.abs(t.tx - cx) <= NEAR && Math.abs(t.tz - cz) <= NEAR;
    if (t.near) t.near.visible = close;
    if (t.trees) t.trees.visible = close;
    if (t.far) t.far.visible = !(close && t.near);
    // free tiles that are well out of range
    if (!close && Math.max(Math.abs(t.tx - cx), Math.abs(t.tz - cz)) > NEAR + 2) {
      for (const k of ['near', 'trees']) if (t[k]) { scene.remove(t[k]); t[k].traverse(o => o.geometry && o.geometry.dispose()); t[k] = null; }
      if (t.far) t.far.visible = true;
    }
  }
}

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
  ['HFC Bank Stadium', null, 'venue:stadium'],
  ['Damodar City', null, 'venue:damodar'],
  ['CWM Hospital', null, 'biz:Colonial War Memorial Hospital'],
  ['Holiday Inn Suva', null, 'biz:Holiday Inn Suva'],
  ['Grand Pacific Hotel', null, 'biz:Grand Pacific Hotel'],
  ['University of the South Pacific', null, 'University of the South Pacific'],
  ['Suva Point', null, 'Suva Point Park'],
  ['Ratu Sukuna Road', 'Ratu Sukuna Road']
];
function findPlace(street, area) {
  if (street) { const r = roads.network.filter(n => n.name === street).sort((a, b) => b.len - a.len)[0]; if (r) return pointAt(r.P, r.len / 2); }
  if (area && area.startsWith('biz:')) return businessPlace(map, area.slice(4));
  if (area && area.startsWith('venue:')) {
    const v = map.venues && map.venues[area.slice(6)]; if (!v) return null;
    let x = 0, z = 0, n = v.p.length / 2; for (let i = 0; i < v.p.length; i += 2) { x += v.p[i]; z += v.p[i + 1]; } return { x: x / n, z: z / n };
  }
  if (area) {
    const a = map.areas.find(a => area === 'market' ? a.k === 'market' && a.n === 'Suva Market' : area === 'busyard' ? a.k === 'busyard' : (a.n || '').toLowerCase().includes(area.toLowerCase()));
    if (a) { let x = 0, z = 0, n = a.p.length / 2; for (let i = 0; i < a.p.length; i += 2) { x += a.p[i]; z += a.p[i + 1]; } return { x: x / n, z: z / n }; }
  }
  return null;
}
const select = $('goto');
const tappooDialog = $('tappoo-showcase');
const openTappoo = connectTappooShowcase({
  dialog: tappooDialog, canvas: renderer.domElement, camera, site: suva.tappoo,
});
if (suva.fhlTower) {
  connectFhlTowerTap({ canvas: renderer.domElement, camera, site: suva.fhlTower, open: openTappoo });
  select.add(new Option('FHL Tower · Featured Property (3D showcase)', 'showcase:fhl-tower'));
  select.add(new Option('FHL Tower (Gordon & Thurston St)', 'place:fhl-tower'));
}
if (suva.ywca) select.add(new Option('YWCA building / De Vos on the Park (Sukuna Park)', 'place:ywca-building'));
if (suva.anz) select.add(new Option('ANZ House (Renwick Road)', 'place:anz-house'));
if (suva.carPark) select.add(new Option('Central Street car park (beside De Vos on the Park)', 'place:central-street-car-park'));
if (suva.handicraft) {
  select.add(new Option('Suva Curio & Handicraft Centre (Stinson Parade)', 'place:suva-handicraft-centre'));
  select.add(new Option('Stinson Parade car park / Suva Handicraft Market', 'place:stinson-parade-car-park'));
}
if (suva.bridge) select.add(new Option('Stinson Parade bridge (by the Suva Market)', 'place:stinson-parade-bridge'));
if (suva.port) select.add(new Option('Port of Suva south gate (Harris Road)', 'place:port-of-suva'));
if (suva.scottCorner) select.add(new Option('Scott Street corner building (by the Suva Market)', 'place:scott-street-corner'));
if (suva.scottRow) {
  select.add(new Option('Westpac building (Scott Street)', 'place:westpac-building'));
  select.add(new Option('Chands Clothing building (Scott Street)', 'place:chands-clothing-building'));
  select.add(new Option('Suva General Post Office (Scott Street)', 'place:suva-general-post-office'));
}
if (suva.rodwell) {
  select.add(new Option('RB Patel Market Point (Rodwell Road)', 'place:rb-patel-market-point'));
  select.add(new Option('Harbour Front building, 1930 (Usher Street)', 'place:harbour-front-building'));
}
const NABUA = [                                             // [label, place, camera from there]
  ['Nabua town centre (Ratu Mara Road)', 'mas-medical-centre', [75, 62, 70]], ['Shop N Save, Nabua (Fletcher Road)', 'shop-n-save', [38, 34, -62]], ['Rajendras, Nabua (Fletcher Road)', 'rajendras-nabua', [52, 30, -34]],
  ['Pacific Community (SPC), Nabua', 'spc-front', [-46, 34, 52]], ['MGM High School and field (Fletcher Road)', 'mgm-high-school', [60, 60, -120]],
  ['Fletcher Road roundabout, Nabua', 'fletcher-roundabout', [22, 26, 44]]
].filter(([, id]) => suva.nabua && suva.nabua.places[id]);
for (const [label, id] of NABUA) select.add(new Option(label, 'nabua:' + id));
if (suva.tltb) select.add(new Option('TLTB Building (Victoria Parade)', 'place:tltb'));
if (suva.fbc) select.add(new Option('FBC Building (Thurston St)', 'place:fbc'));
if (suva.suvavou) select.add(new Option('Suvavou House (Victoria Parade)', 'place:suvavou-house'));
if (suva.vpBlock) {
  select.add(new Option("McDonald's Suva (Victoria Parade)", 'place:mcdonalds-suva'));
  select.add(new Option('Regal Building / Value City (Victoria Parade)', 'place:regal-building'));
  select.add(new Option('Fiji Airways / FinanceHub (Victoria Parade & Central St)', 'place:fiji-airways-building'));
}
if (suva.tikos) select.add(new Option("Tiko's Floating Restaurant (Stinson Parade seawall)", 'place:tikos'));
if (suva.tappoo && openTappoo) select.add(new Option('TappooCity · 3D showcase', 'showcase:tappoocity'));
const mhccSite = businessPlace(map, 'MHCC Mall');
if (mhccSite && openTappoo) select.add(new Option('MHCC Mall · 3D showcase', 'showcase:mhcc'));
if (marketSite && openTappoo) select.add(new Option('Suva Municipal Market · 360° showcase', 'showcase:suva-market'));
for (const [label, street, area] of PLACES) { if (findPlace(street, area)) { const o = document.createElement('option'); o.textContent = label; o.value = label; select.appendChild(o); } }
// the towns along the highways: loaded when you go there
// grouped by division (Central, Western, ...), then city before towns
const rank = a => { const d = DIVISION_OF[a.id]; return d ? DIVISIONS.indexOf(d.division) * 10 + (d.group === 'City' ? 0 : d.group === 'Town' ? 1 : 2) : 99; };
const TOWNS = MANIFEST.filter(a => a.kind === 'town').sort((a, b) => rank(a) - rank(b));
for (const a of TOWNS) {
  const g = document.createElement('optgroup'); g.label = placeLabel(a.id, a.name) + ' (loads when you go there)';
  for (const [label, x, z] of [[a.name + (DIVISION_OF[a.id]?.group === 'City' ? ' city centre' : ' town centre'), a.centre.x, a.centre.z], ...a.places]) { const o = document.createElement('option'); o.textContent = label; o.value = 'town:' + a.id + ':' + x + ':' + z; g.appendChild(o); }
  select.appendChild(g);
}
const streets = [...new Set(roads.network.filter(n => n.name).map(n => n.name))].sort();
const og = document.createElement('optgroup'); og.label = 'All ' + streets.length + ' streets';
for (const s of streets) { const o = document.createElement('option'); o.textContent = s; o.value = 'street:' + s; og.appendChild(o); }
select.appendChild(og);
const gg = document.createElement('optgroup'); gg.label = 'Suva gas stations (' + SUVA_GAS_STATIONS.length + ')';
for (const s of SUVA_GAS_STATIONS) { const o = document.createElement('option'); o.textContent = s.shortName + ' · ' + s.suburb; o.value = 'gas:' + s.id; gg.appendChild(o); }
select.appendChild(gg);
const sg = document.createElement('optgroup'); sg.label = 'Suva schools';
for (const s of SCHOOLS) if (findPlace(null, s.osm)) { const o = document.createElement('option'); o.textContent = s.name; o.value = 'school:' + s.osm; sg.appendChild(o); }
if (sg.children.length) select.appendChild(sg);
const bizNames = [...new Set((map.businesses || []).map(b => b.n))].sort((a, b) => a.localeCompare(b));
const bg = document.createElement('optgroup'); bg.label = 'All ' + bizNames.length + ' Suva businesses';
for (const n of bizNames) { const o = document.createElement('option'); o.textContent = n; o.value = 'biz:' + n; bg.appendChild(o); }
select.appendChild(bg);

/* every place the trip search can find (trip/search.js entries): the same lists as Go to… */
const tripPlaces = [];
{
  const add = (label, area, kind, p, areaId) => { if (p && Number.isFinite(p.x)) tripPlaces.push({ label, area, kind, x: p.x, z: p.z, areaId }); };
  if (suva.fhlTower) add('FHL Tower', 'Suva', 'place', suva.fhlTower);
  if (suva.ywca) add('YWCA building (De Vos on the Park)', 'Suva', 'place', suva.ywca);
  if (suva.anz) add('ANZ House', 'Suva', 'place', suva.anz);
  if (suva.carPark) add('Central Street car park', 'Suva', 'place', suva.carPark);
  if (suva.handicraft) {
    add('Suva Curio & Handicraft Centre', 'Suva', 'place', suva.handicraft.centre);
    add('Stinson Parade car park (Suva Handicraft Market)', 'Suva', 'place', suva.handicraft.deck);
    add('Post Fiji building', 'Suva', 'place', suva.handicraft.post);
  }
  if (suva.bridge) add('Stinson Parade bridge', 'Suva', 'place', suva.bridge);
  if (suva.port) add('Port of Suva (King\'s Wharf)', 'Suva', 'place', suva.port.gate);
  if (suva.scottCorner) add('Scott Street corner building', 'Suva', 'place', suva.scottCorner);
  if (suva.scottRow) {
    add('Westpac building', 'Suva', 'place', suva.scottRow.westpac);
    add('Chands Clothing building', 'Suva', 'place', suva.scottRow.chands);
    add('Suva General Post Office', 'Suva', 'place', suva.scottRow.post);
  }
  if (suva.rodwell) {
    add('RB Patel Market Point', 'Suva', 'place', suva.rodwell.patel);
    add('Harbour Front building (1930)', 'Suva', 'place', suva.rodwell.harbour);
  }
  for (const [label, id] of NABUA) add(label, 'Suva', 'place', suva.nabua.places[id]);
  if (suva.tltb) add('TLTB Building (iTaukei Land Trust Board)', 'Suva', 'place', suva.tltb);
  if (suva.fbc) add('FBC Building (Fiji Broadcasting Corporation)', 'Suva', 'place', suva.fbc);
  if (suva.suvavou) add('Suvavou House', 'Suva', 'place', suva.suvavou);
  if (suva.vpBlock) {
    add("McDonald's Suva", 'Suva', 'place', suva.vpBlock.mcdonalds);
    add('Regal Building (Value City)', 'Suva', 'place', suva.vpBlock.regal);
    add('Fiji Airways office (FinanceHub building)', 'Suva', 'place', suva.vpBlock.fijiAirways);
  }
  if (suva.tikos) add("Tiko's Floating Restaurant", 'Suva', 'place', suva.tikos);
  for (const [label, street, area] of PLACES) add(label.replace(/^Downtown: /, ''), 'Suva', 'place', findPlace(street, area));
  for (const a of TOWNS) {
    const name = a.name;
    add(a.name + (DIVISION_OF[a.id]?.group === 'City' ? ' city centre' : ' town centre'), name, 'town', a.centre, a.id);
    for (const [label, x, z] of a.places) add(label.replace(name + ': ', ''), name, 'place', { x, z }, a.id);   // "Nadi: Nadi market" -> "Nadi market" in Nadi
  }
  for (const s of streets) add(s, 'Suva', 'street', findPlace(s));
  for (const s of SUVA_GAS_STATIONS) add(s.name, 'Suva · ' + s.suburb, 'fuel', { x: s.x, z: s.z });
  for (const s of SCHOOLS) add(s.name, 'Suva', 'school', findPlace(null, s.osm));
  for (const b of map.businesses || []) add(b.n, 'Suva', 'business', { x: b.x, z: b.z });
}

function flyTo(p, dist = 160) {
  const y = terrain.ground(p.x, p.z);
  controls.target.set(p.x, y, p.z);
  camera.position.set(p.x + dist * 0.55, y + dist * 0.6, p.z + dist * 0.75);
  controls.update();
}
select.onchange = () => {
  const v = select.value; let p = null;
  if (v === 'showcase:fhl-tower' && suva.fhlTower && openTappoo) {
    flyTo(suva.fhlTower, 115);
    select.value = '';
    openTappoo(select, FHL_SHOWCASE_URL, 'FHL Tower Suva — Featured Real-Estate 3D Showcase');
    return;
  }
  if (v === 'place:ywca-building' && suva.ywca) {
    flyTo(suva.ywca, 95);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:central-street-car-park' && suva.carPark) {
    flyTo(suva.carPark, 80);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  const craftPlace = { 'place:suva-handicraft-centre': 'centre', 'place:stinson-parade-car-park': 'deck' }[v];
  if (craftPlace && suva.handicraft) {                    // from over the harbour, where their fronts face
    const p = suva.handicraft[craftPlace], y = terrain.ground(p.x, p.z), k = craftPlace === 'deck' ? 1 : 0.7;
    controls.target.set(p.x, y + 5, p.z); camera.position.set(p.x - 75 * k, y + 34 * k, p.z + (craftPlace === 'deck' ? 48 : -20)); controls.update();
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  const nearCreek = {                                          // [look at, camera from there]: the bridge from up the creek, where its piers show; the port from Harris Road; the corner from the market; the Rodwell Road block from across the junction; the Scott Street row from the street
    'place:stinson-parade-bridge': [suva.bridge, [42, 13, 31], 2], 'place:port-of-suva': [suva.port && suva.port.gate, [48, 13, 33], 3], 'place:scott-street-corner': [suva.scottCorner, [58, 12, -14], 4],
    'place:rb-patel-market-point': [suva.rodwell && suva.rodwell.patel, [-27, 9, -27], 4], 'place:harbour-front-building': [suva.rodwell && suva.rodwell.harbour, [-38, 12, 2], 8],
    'place:westpac-building': [suva.scottRow && suva.scottRow.westpac, [40, 11, 32], 6], 'place:chands-clothing-building': [suva.scottRow && suva.scottRow.chands, [31, 14, 12], 4], 'place:suva-general-post-office': [suva.scottRow && suva.scottRow.post, [46, 12, -26], 7],
  }[v];
  if (v === 'place:anz-house' && suva.anz) {               // from across Renwick Road, where its front faces
    const { x, y, z } = suva.anz;
    controls.target.set(x, y + 13, z); camera.position.set(x - 52, y + 15, z - 42); controls.update();
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (nearCreek && nearCreek[0]) {
    const [{ x, z }, [dx, y, dz], h] = nearCreek;
    controls.target.set(x, h, z); camera.position.set(x + dx, y, z + dz); controls.update();
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v.startsWith('nabua:')) {
    const [, id, [dx, dy, dz]] = NABUA.find(([, id]) => id === v.slice(6)), p = suva.nabua.places[id], y = terrain.ground(p.x, p.z);
    controls.target.set(p.x, y + 4, p.z); camera.position.set(p.x + dx, y + dy, p.z + dz); controls.update();
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:tltb' && suva.tltb) {
    flyTo(suva.tltb, 110);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:fbc' && suva.fbc) {
    flyTo(suva.fbc, 95);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  const vpPlace = { 'place:mcdonalds-suva': 'mcdonalds', 'place:regal-building': 'regal', 'place:fiji-airways-building': 'fijiAirways' }[v];
  if (vpPlace && suva.vpBlock) {
    flyTo(suva.vpBlock[vpPlace], 80);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:suvavou-house' && suva.suvavou) {
    flyTo(suva.suvavou, 110);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:tikos' && suva.tikos) {
    flyTo(suva.tikos, 75);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'place:fhl-tower' && suva.fhlTower) {
    flyTo(suva.fhlTower, 115);
    for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    select.blur();
    return;
  }
  if (v === 'biz:MHCC Mall' && mhccSite) {
    const ground = terrain.ground(-994, -186);
    controls.target.set(-994, ground + 26, -186);
    camera.position.set(-989, ground + 48, -259);
    controls.update();
    for (const area of areas) {
      area.traffic.start(controls.target);
      area.people?.start(controls.target);
    }
    select.blur();
    return;
  }
  if (v === 'showcase:mhcc' && mhccSite && openTappoo) {
    flyTo(mhccSite, 120);
    select.value = '';
    openTappoo(select, new URL('../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/mhcc/showcase.html', import.meta.url), 'MHCC Mall 3D showcase');
    return;
  }
  if (v === 'showcase:suva-market' && marketSite && openTappoo) {
    flyTo(marketSite, 120);
    select.value = '';
    openTappoo(select, new URL('../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/suva-municipal-market/showcase.html', import.meta.url), 'Suva Municipal Market 360° showcase');
    return;
  }
  if (v === 'showcase:tappoocity' && openTappoo) {
    flyTo(suva.tappoo, 92);
    select.value = '';
    openTappoo(select);
    return;
  }
  if (v.startsWith('town:')) {
    const [, id, x, z] = v.split(':'); flyTo({ x: +x, z: +z }, 220);
    loadArea(id).then(a => { a.traffic.start(controls.target); a.people.start(controls.target); });
  } else if (v.startsWith('gas:')) {
    const st = (suva.gasStations && suva.gasStations.stations.find(s => s.id === v.slice(4))) || SUVA_GAS_STATIONS.find(s => s.id === v.slice(4));
    if (st) {
      gasOn = true;
      if ($('gas')) $('gas').checked = true;
      applyToggles();
      if (st.modeled) {
        const y = terrain.ground(st.x, st.z);
        const wide = st.id === 'totalenergies-hibiscus';
        controls.target.set(st.x, y + 2.5, st.z);
        camera.position.set(st.x - (wide ? 42 : 32), y + (wide ? 30 : 22), st.z + (wide ? 40 : 30));
        controls.update();
      } else {
        flyTo(st, 95);
      }
      for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); }
    }
  } else if (v.startsWith('biz:')) { p = businessPlace(map, v.slice(4)); if (p) { flyTo(p, 70); p = null; for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); } } }
  else if (v.startsWith('school:')) p = findPlace(null, v.slice(7));
  else if (v.startsWith('street:')) p = findPlace(v.slice(7)); else { const e = PLACES.find(q => q[0] === v); if (e) p = findPlace(e[1], e[2]); }
  if (p) { flyTo(p); for (const a of areas) { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); } }
  select.blur();
};
$('labels').onchange = e => { labelsOn = e.target.checked; applyToggles(); };
$('life').onchange = e => { lifeOn = e.target.checked; applyToggles(); };
$('detail').onchange = e => { detailOn = e.target.checked; };
if ($('gas')) $('gas').onchange = e => { gasOn = e.target.checked; applyToggles(); };
$('street').onclick = () => {                         // drop to street level, looking along the road
  const t = controls.target; t.y = terrain.ground(t.x, t.z); camera.position.set(t.x + 14, t.y + 3, t.z + 14); controls.update();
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

/* on the hills: the point the camera circles rides on the ground, and the camera never dips below it */
function followGround(dt) {
  const t = controls.target, g = terrain.ground(t.x, t.z), dy = (g - t.y) * Math.min(1, dt * 4);
  t.y += dy; camera.position.y += dy;
  const floor = terrain.ground(camera.position.x, camera.position.z) + 1.6;
  if (camera.position.y < floor) camera.position.y = floor;
}

// start over Victoria Parade, looking north up the city
flyTo(findPlace('Victoria Parade') || { x: 0, z: 0 }, 260);
suva.traffic.start(controls.target); suva.people.start(controls.target);
status('');
$('hud').classList.add('ready');

/* the id of the town or city whose map holds a point (the highways and countryside use the global look) */
function areaAt(p) {
  for (const a of areas) { const b = a.map.bounds; if (a.map.kind !== 'highways' && b && p.x >= b[0] && p.x <= b[2] && p.z >= b[1] && p.z <= b[3]) return a.id; }
  return '';
}

const clock = new THREE.Clock(); let t = 0, frames = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (tappooDialog.open) { keys.clear(); return; }
  t += dt;
  const drive = window.__city && window.__city.drive;      // race/: the player's car drives itself and the camera
  if (drive && drive.active) drive.tick(dt);
  else { keyMove(dt); followGround(dt); controls.update(); }
  if (land3d && frames % 3 === 0) land3d.update(controls.target);
  if (frames % 3 === 1) water.update(controls.target);
  if (frames % 20 === 0) sky.setLook(lookFor(areaAt(controls.target)));   // each city's own sky and light
  sky.tick(dt, t); sky.follow(controls.target); sea.tick(t); water.tick(t);
  atmosphere.tick(dt);
  flood.update(dt, t, camera, controls.target);
  updateDetail(controls.target);
  if (frames % 30 === 0) loadNearby(controls.target);
  for (const a of areas) {
    a.names.update(camera, controls.target); if (a.signs) a.signs.update(camera, controls.target);
    if (a.gasStations) a.gasStations.update(camera, controls.target, t);
    // only the areas near the camera have moving traffic and people
    if (!a.map.bounds || distToBox(controls.target, a.map.bounds) < (a.map.kind === 'highways' ? 3000 : 1500)) {
      a.traffic.update(dt, controls.target); if (a.people) a.people.update(dt, controls.target);
    }
  }
  post.render();
  if (++frames === 30) window.__cityReady = true;      // for tests
});
bindFloodPanel(flood, { flyTo, loadArea, camera, canvas: renderer.domElement });
// the 2D Fiji map and corner minimap (fiji-map/): a tap in a built town flies there
const fijiMap = createFijiMap({
  manifest: MANIFEST, suvaBounds: map.bounds, getPosition: () => controls.target,
  goTo: (p, dist) => {
    flyTo(p, dist);
    const start = a => { a.traffic.start(controls.target); if (a.people) a.people.start(controls.target); };
    if (p.area) loadArea(p.area).then(start).catch(e => console.warn(e));
    for (const a of areas) start(a);
  },
  featured: [
    suva.fhlTower && { name: 'FHL Tower · Featured Property', x: suva.fhlTower.x, z: suva.fhlTower.z, dist: 115 },
    suva.tappoo && { name: 'TappooCity', x: suva.tappoo.x, z: suva.tappoo.z, dist: 92 },
    mhccSite && { name: 'MHCC Mall', x: mhccSite.x, z: mhccSite.z },
    marketSite && { name: 'Suva Municipal Market', x: marketSite.x, z: marketSite.z },
  ].filter(Boolean),
});
window.__city = { fijiMap, flood, scene, camera, renderer, atmosphere, post, sky, controls, map, roads, buildings, tiles, busStand, gasStations: suva.gasStations, areas, loadArea, water, places: tripPlaces, flyTo, onLand: (x, z) => onLand(map, x, z), ground: (x, z) => terrain.ground(x, z) };
window.dispatchEvent(new Event('city-ready'));      // account/ puts the player's person or car in once the city is up
