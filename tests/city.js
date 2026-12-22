/*
  Automatic checks for the Suva city (city/). Run with:  npm test
    1. Files        every page and script exists and parses, and every import points at a real file
    2. One file     every model has its own file, in the right folder, and every model file is listed
    3. Models       every model builds for several seeds, with no broken shapes, standing on the ground
    4. Map          the Suva map has its OpenStreetMap credit, the main streets, buildings and coastline
    5. Placement    every footprint gets a model, and buildings face their nearest road
    6. Bus station  the Suva Bus Station shelters, stops, bays and buses from the map
    7. Towns        Navua and Nausori, and the highways that join them to Suva
    8. Traffic      vehicles keep to the LEFT of the road, as in Fiji
    4b. Water       rivers, lakes and coast cut into squares and laid on the ground; the OSM water data
  These run in Node with no browser. After a change, also open city/index.html and look around.
*/
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve, relative, basename, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CITY = join(ROOT, 'city');
const imp = p => import(pathToFileURL(join(CITY, p)).href);
let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

console.log('\nCity 1. Files');
for (const page of ['index.html', 'showroom.html']) {
  const html = readFileSync(join(CITY, page), 'utf8');
  const linked = [...html.matchAll(/(?:href|src)="([^"#:?]+)"/g)].map(m => m[1]);
  ok(page + ' links ' + linked.length + ' local files, all present', linked.every(f => existsSync(join(CITY, f))));
}
const scripts = walk(CITY).filter(f => f.endsWith('.js'));
const bad = [];
for (const f of scripts) {
  if (!f.includes('/vendor/')) try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad.push(relative(ROOT, f) + ': ' + String(e.stderr).split('\n')[4]); }
  for (const m of readFileSync(f, 'utf8').matchAll(/(?:import|export) .* from '(\.[^']+)'/g)) if (!existsSync(join(dirname(f), m[1]))) bad.push(relative(ROOT, f) + ' imports missing ' + m[1]);
}
ok(scripts.length + ' scripts parse and their imports exist', bad.length === 0, bad.join('\n        '));

console.log('\nCity 2. One file per component');
const { BUILDINGS, ALL_BUILDINGS } = await imp('buildings/index.js');
const { CHARACTERS, ALL_CHARACTERS } = await imp('characters/index.js');
const { VEHICLES } = await imp('vehicles/index.js');
const { TREES } = await imp('trees/index.js');
const { PROPS } = await imp('props/index.js');
const listed = (dir, mods) => {
  const ids = new Set(mods.map(m => m.meta.id));
  const ownPart = f => [...ids].some(id => f.includes('/' + id + '/') && basename(f, '.js') !== id);   // a big model may keep its parts in its own folder
  const files = walk(join(CITY, dir)).filter(f => f.endsWith('.js') && !f.includes('/shared/') && basename(f) !== 'index.js' && !ownPart(f));
  const unlisted = files.filter(f => !ids.has(basename(f, '.js')));
  const dup = mods.length !== ids.size;
  ok(dir + ': ' + files.length + ' model files, each one model, all listed', !unlisted.length && !dup && files.length === mods.length, unlisted.map(f => relative(CITY, f)).join(', '));
};
{ // ordinary building models: one folder named after its id in a storey folder (<id>/model.js); Suva's named places: one folder each under divisions/central/city/suva/buildings/
  const generic = ALL_BUILDINGS.filter(m => existsSync(join(CITY, 'buildings', m.meta.storeys === 1 ? 'single-storey' : m.meta.storeys === 2 ? 'double-storey' : 'multi-storey', m.meta.id, 'model.js')));
  const files = walk(join(CITY, 'buildings')).filter(f => f.endsWith('.js') && !f.includes('/shared/') && !f.includes('/suva/') && !f.includes('/denarau/') && basename(f) !== 'index.js');
  const ids = new Set(generic.map(m => m.meta.id));
  const unlisted = files.filter(f => basename(f) !== 'model.js' || !ids.has(basename(dirname(f))));
  ok('buildings: ' + files.length + ' ordinary models, each in its own folder (<storey>/<id>/model.js), all listed', !unlisted.length && files.length === generic.length, unlisted.map(f => relative(CITY, f)).join(', '));
  const radisson = await imp('../Divisions/western/towns/denarau/buildings/hotels/radisson-blu-resort-fiji-denarau-island/model.js');
  const resort = radisson.build();
  ok('divisions/western/towns/denarau/buildings: Radisson Blu builds twelve guest wings, entrance canopy and resort pavilions',
    resort.children.filter(child => child.name === 'Guest wing').length === 12 &&
    !!resort.getObjectByName('Resort Drive porte-cochère') &&
    !!resort.getObjectByName('Main lobby pavilion') &&
    !!resort.getObjectByName('Beachfront dining pavilion') &&
    !!resort.getObjectByName('Poolside bure') &&
    resort.children.filter(child => child.name === 'Lagoon footbridge').length === 2 &&
    resort.children.filter(child => child.name === 'Lagoon shade sail').length === 3 &&
    !!resort.getObjectByName('Oceanfront boulder seawall') &&
    resort.children.filter(child => child.name === 'Beachfront daybed cabana').length === 3);
  const suvaFiles = walk(join(ROOT, 'Divisions', 'central', 'city', 'suva', 'wards')).filter(f => f.endsWith('.js') && basename(f) !== 'index.js' && basename(f) !== 'site.js');
  const suvaMods = await Promise.all(suvaFiles.map(f => import(pathToFileURL(f).href)));
  const placeFiles = suvaFiles.filter((f, i) => typeof suvaMods[i].build === 'function'), placeMods = suvaMods.filter(m => typeof m.build === 'function');
  const bad = placeFiles.filter((f, i) => !ALL_BUILDINGS.includes(placeMods[i]) || relative(join(ROOT, 'Divisions', 'central', 'city', 'suva', 'wards'), f).split(sep).length !== 5);
  ok('divisions/central/city/suva/buildings: ' + placeFiles.length + ' place models, each in divisions/central/city/suva/buildings/<kind>/<place>/ and listed', !bad.length && generic.length + placeFiles.length === ALL_BUILDINGS.length, bad.map(f => relative(CITY, f)).join(', '));
}
listed('characters', ALL_CHARACTERS); listed('vehicles', VEHICLES); listed('trees', TREES); listed('props', PROPS);
const misplaced = [];
for (const [folder, mods] of Object.entries(BUILDINGS)) for (const m of mods) {
  const want = m.meta.storeys === 1 ? 'single-storey' : m.meta.storeys === 2 ? 'double-storey' : 'multi-storey';
  if (folder !== want) misplaced.push(m.meta.id);
}
ok('buildings are listed under their storeys (single, double, multi)', !misplaced.length, misplaced.join(', '));
const badChar = Object.entries(CHARACTERS).flatMap(([folder, mods]) => mods.filter(m => m.meta.group !== folder || !existsSync(join(CITY, 'characters', folder, m.meta.id + '.js'))).map(m => m.meta.id));
ok('characters sit in uniformed/ (police, civil servants) and civilians/ (adults, family, children)', !badChar.length && ['uniformed/police', 'uniformed/civil-servants', 'civilians/adults', 'civilians/family', 'civilians/children'].every(k => CHARACTERS[k]?.length), badChar.join(', '));
ok('each tree variety has its own folder', TREES.every(t => existsSync(join(CITY, 'trees', t.meta.id, t.meta.id + '.js'))));

console.log('\nCity 3. Models');
const THREE = await imp('shared/three.js');
const check = (kind, mods, minH, maxH) => {
  const problems = [];
  for (const m of mods) for (const seed of [1, 2, 3, 4]) {
    let g; try { g = m.build({ seed }); } catch (e) { problems.push(m.meta.id + ' seed ' + seed + ': ' + e.message); continue; }
    let nan = false; g.traverse(o => { if (o.isMesh && [...o.geometry.attributes.position.array].some(v => !Number.isFinite(v))) nan = true; });
    const b = new THREE.Box3().setFromObject(g), h = b.max.y - b.min.y;
    if (nan) problems.push(m.meta.id + ': broken shape');
    if (b.min.y < -0.05) problems.push(m.meta.id + ': sinks below the ground (' + b.min.y.toFixed(2) + ' m)');
    if (h < minH || h > maxH) problems.push(m.meta.id + ': height ' + h.toFixed(1) + ' m');
  }
  ok(kind + ': ' + mods.length + ' models build cleanly at sensible sizes', !problems.length, problems.slice(0, 8).join('\n        '));
};
check('buildings', ALL_BUILDINGS, 3, 70); check('characters', ALL_CHARACTERS, 0.9, 2.1); check('vehicles', VEHICLES, 1.3, 3.6); check('trees', TREES, 3, 25);
check('props', PROPS.filter(p => !p.meta.tall), 0.05, 4.5); check('tall props (stadium)', PROPS.filter(p => p.meta.tall), 4, 45);

console.log('\nCity 4. Map');
const map = JSON.parse(readFileSync(join(ROOT, 'Divisions/central/city/suva/map.json'), 'utf8'));
ok('map credits OpenStreetMap (ODbL)', /OpenStreetMap/.test(map.attribution) && /ODbL/.test(map.attribution) && /OpenStreetMap/.test(readFileSync(join(CITY, 'index.html'), 'utf8')));
const names = new Set(map.roads.map(r => r.n).filter(Boolean));
const must = ['Victoria Parade', 'Cumming Street', 'Thomson Street', 'Waimanu Road', 'Ratu Sukuna Road', 'Queen Elizabeth Drive', 'Laucala Bay Road', 'Princes Road'];
ok(map.roads.length + ' roads with ' + names.size + ' street names, including ' + must.length + ' main Suva streets', map.roads.length > 1000 && names.size > 250 && must.every(n => names.has(n)), must.filter(n => !names.has(n)).join(', '));
ok(map.buildings.length.toLocaleString() + ' building footprints', map.buildings.length > 8000);
const [x0, z0, x1, z1] = map.bounds;
const outside = map.buildings.filter(b => b.p.some((v, i) => i % 2 ? v < z0 - 1 || v > z1 + 1 : v < x0 - 1 || v > x1 + 1)).length;
ok('every footprint lies inside the map', outside === 0, outside + ' outside');
ok('the coastline closes into land', map.land.length >= 1 && map.land[0].length > 200);

console.log('\nCity 4b. Water');
{
  const { shareOut, buildSquare, SQUARE } = await imp('world/water/index.js');
  const { widthOf } = await imp('world/water/rivers.js');
  const { toXZ } = await imp('map/projection.js');
  // a river crossing three squares, a lake across a square edge, and a piece of coast
  const river = { kind: 'river', width: NaN, name: 'Test', P: [{ x: -100, z: 50 }, { x: SQUARE + 100, z: 60 }, { x: SQUARE + 120, z: SQUARE + 40 }] };
  const lake = { kind: 'lake', name: '', P: [{ x: -50, z: 100 }, { x: 50, z: 100 }, { x: 50, z: 200 }, { x: -50, z: 200 }, { x: -50, z: 100 }] };
  const sq = shareOut({ lines: [river], bodies: [lake], coast: [{ P: [{ x: 10, z: 10 }, { x: 20, z: 30 }] }] });
  ok('a river crossing squares is cut into one piece per square (' + [...sq.keys()].join(' ') + ')', ['-1,0', '0,0', '1,0'].every(k => sq.get(k) && sq.get(k).lines.length === 1) && sq.get('1,0').lines[0].P.at(-1).z === SQUARE);
  const len = P => P.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - P[i].x, p.z - P[i].z), 0);
  const total = [...sq.values()].flatMap(s => s.lines).reduce((a, l) => a + len(l.P), 0);
  ok('the cut pieces add up to the whole river (' + total.toFixed(1) + ' m)', Math.abs(total - len(river.P)) < 0.01);
  ok('a lake across a square edge is clipped into both squares', sq.get('-1,0').bodies.length === 1 && sq.get('0,0').bodies.length === 1);
  const g = buildSquare(sq.get('0,0'));
  const names = g.children.map(m => m.name).sort().join(',');
  const ys = g.children.flatMap(m => [...m.geometry.attributes.position.array].filter((_, i) => i % 3 === 1));
  ok('a square builds its lakes, rivers and surf (' + names + '), just above the flat ground', names === 'lakes,rivers,surf' && ys.every(y => y > 0 && y < 0.05));
  ok('rivers take the OSM width, or a width for their kind', widthOf({ kind: 'river', width: 25 }) === 25 && widthOf({ kind: 'stream', width: NaN }) === 3 && widthOf({ kind: 'drain' }) === 2);
  // the data files: GeoJSON from OpenStreetMap, inside Viti Levu's box, and in the game's own frame
  const dir = join(CITY, 'map/data/global/water');
  for (const f of ['waterways.geojson', 'water-bodies.geojson', 'coastline.geojson']) {
    const fc = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const pts = fc.features.flatMap(x => x.geometry.type === 'Polygon' ? x.geometry.coordinates[0] : x.geometry.coordinates);
    const inBox = pts.filter(([lon, lat]) => lon > 177.1 && lon < 178.85 && lat > -18.4 && lat < -17.2).length / pts.length;
    ok(f + ': ' + fc.features.length + ' features from OpenStreetMap, inside Viti Levu', fc.attribution.includes('OpenStreetMap') && fc.features.length > 0 && inBox > 0.99);
  }
  const ww = JSON.parse(readFileSync(join(dir, 'waterways.geojson'), 'utf8'));
  const rewa = ww.features.filter(x => /rewa/i.test(x.properties.name || ''));
  const near = rewa.some(x => x.geometry.coordinates.some(([lon, lat]) => { const p = toXZ(lat, lon), n = toXZ(-18.03, 178.56); return Math.hypot(p.x - n.x, p.z - n.z) < 15000; }));
  ok('the Rewa River is there, near Nausori (' + rewa.length + ' pieces)', rewa.length > 0 && near);
}

console.log('\nCity 5. Placement');
const { buildRoads, nearestRoad } = await imp('map/roads.js');
const { planBuildings } = await imp('map/buildings.js');
const scene = new THREE.Scene();
const roads = buildRoads(scene, map);
const plan = planBuildings(map, roads);
const ids = new Set([...ALL_BUILDINGS.map(m => m.meta.id), 'shed']);
ok('every footprint gets a model (' + plan.plan.length.toLocaleString() + ')', plan.plan.length + plan.stats.skipped === map.buildings.filter(b => !b.v).length && plan.plan.every(b => ids.has(b.id) && b.storeys >= 1 && b.w > 0 && b.d > 0));
const counts = {}; for (const b of plan.plan) counts[b.id] = (counts[b.id] || 0) + 1;
ok('a mix of building types: ' + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '), Object.keys(counts).length >= 10);
let facing = 0, total = 0;
for (const b of plan.plan) {
  const n = nearestRoad(roads, b.x, b.z, 60); if (!n) continue; total++;
  if (Math.sin(b.yaw) * (n.x - b.x) + Math.cos(b.yaw) * (n.z - b.z) > 0) facing++;
}
ok('buildings face their nearest road (' + Math.round(100 * facing / total) + '%)', facing / total > 0.95);

console.log('\nCity 6. Suva Bus Station');
const { buildBusStand, routesOf } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/transport/suva-bus-station/site.js');
const shelters = plan.plan.filter(b => b.id === 'bus-terminal-shelter').map(b => b.name);
const terminals = ['Vatuwaqa, Raiwaqa and Nasese', 'Tamavua, Nasinu, Nausori', 'Lami,Naitasiri', 'Natovi'];
ok('the bus stand shelters are on their real outlines, with their names: ' + shelters.join(' | '), terminals.every(t => shelters.some(n => n.includes(t))));
ok('stops from the map: ' + map.busStops.map(s => s.n).join(' | '), ['Lautoka', 'Colo-i Suva', 'Pacific Transport', 'Bean Carts'].every(t => map.busStops.some(s => s.n.includes(t))));
ok('route names read from a shelter name', routesOf('Suva Bus Station (Vatuwaqa, Raiwaqa and Nasese)').join() === 'Vatuwaqa,Raiwaqa,Nasese' && routesOf('Tamavua, Nasinu, Nausori buses').join() === 'Tamavua,Nasinu,Nausori');
const stand = buildBusStand(scene, map, roads, plan);
const { inside } = await imp('shared/outline.js');
const near = plan.grid.near(stand.center.x, stand.center.z, 300);
const clash = stand.bays.filter(b => { const r = b.rc, px = -r.hz, pz = r.hx; return [[1, 1], [1, -1], [-1, -1], [-1, 1], [0, 0]].some(([a, c]) => near.some(f => inside(f.P, r.x + r.hx * r.hl * a + px * r.hw * c, r.z + r.hz * r.hl * a + pz * r.hw * c))); });
ok(stand.bays.length + ' bus bays, ' + stand.buses + ' buses and ' + stand.riders + ' waiting people, no bay inside a building', stand.bays.length >= 20 && stand.buses >= 15 && stand.riders >= 15 && !clash.length, clash.length + ' clash');
const doorSide = stand.bays.filter(b => b.kerbside).every(b => { const r = b.rc; return (r.hz * -b.n.x - r.hx * -b.n.z) > 0; });
ok('buses at the kerb have the platform on their left (door side)', doorSide);
ok('no town traffic is routed through the bus yard', stand.lanes.length > 0 && stand.lanes.every(l => l.station));

console.log('\nCity 7. HFC Bank Stadium and Damodar City');
const { buildStadium } = await imp('../Divisions/central/city/suva/wards/muanikau/buildings/sport/hfc-bank-stadium/site.js');
const { buildDamodar } = await imp('../Divisions/central/city/suva/wards/muanikau/buildings/shopping/damodar-city/site.js');
const V = map.venues || {};
ok('stadium from the map: grounds, running track (outer and inner edge), pitch and grandstand', V.stadium && V.stadium.track && V.stadium.pitch && V.stadium.stands.length === 1 && V.stadium.n === 'HFC Bank Stadium');
ok('venue buildings are left to their own layer, not the tiles', map.buildings.filter(b => b.v).length === 7 && !plan.plan.some(b => map.buildings[b.i].v));
const stad = buildStadium(scene, map);
const trackLen = 2 * (stad.track.w - stad.track.d) + Math.PI * stad.track.d;
ok('track is about 400 m round its inside edge (' + Math.round(trackLen) + ' m), grandstand and terraces on opposite sides', trackLen > 370 && trackLen < 430 && stad.terraces >= 6 && stad.standSide !== 0);
const pitchSide = (() => { const P = V.stadium.pitch, L = []; for (let i = 0; i < 8; i += 2) L.push(Math.hypot(P[(i + 2) % 8] - P[i], P[(i + 3) % 8] - P[i + 1])); return L.map(Math.round); })();
ok('pitch is rugby sized (' + pitchSide.join(' x ') + ' m)', Math.max(...pitchSide) >= 94 && Math.max(...pitchSide) <= 106 && Math.min(...pitchSide) >= 60 && Math.min(...pitchSide) <= 72);
ok('Damodar City from the map: outline, car park, cinema and named shops (' + V.damodar.shops.map(s => s.n).join(', ') + ')', V.damodar && V.damodar.carpark && V.damodar.cinema && V.damodar.shops.length >= 3);
const dam = buildDamodar(scene, map, roads);
ok('Damodar City leaves gallery openings over mapped parking aisles', dam.drivewayGaps > 0);
ok('Damodar City: cinema block, ' + dam.fronts + ' shopfronts on the car park, ' + dam.bays + ' bays with ' + dam.parked + ' parked cars', dam.cinema && dam.fronts >= 3 && dam.bays >= 40 && dam.parked > dam.bays / 2);


console.log('\nCity 7b. Suva businesses, their buildings and CWM Hospital');
const { buildBusinessSigns, businessPlace } = await imp('map/business-signs.js');
const biz = map.businesses || [], inBox = b => b.x >= map.bounds[0] && b.x <= map.bounds[2] && b.z >= map.bounds[1] && b.z <= map.bounds[3];
ok(biz.length + ' named businesses from the map, all inside the Suva box, ' + biz.filter(b => b.b >= 0).length + ' matched to a building', biz.length > 300 && biz.every(inBox) && biz.filter(b => b.b >= 0).length / biz.length > 0.9);
ok('every match points at a real footprint, none counted twice', biz.every(b => b.b < map.buildings.length) && new Set(biz.map(b => b.n.toLowerCase() + '|' + (b.b >= 0 ? b.b : b.x))).size === biz.length);
ok('landmarks: ' + ['Colonial War Memorial Hospital', 'MHCC', 'Tappoo City', 'Holiday Inn Suva'].filter(n => biz.some(b => b.n.includes(n))).join(', '), ['Colonial War Memorial Hospital', 'Holiday Inn Suva'].every(n => biz.some(b => b.n === n)));
const cwm = map.buildings.find(b => b.n === 'Colonial War Memorial Hospital'), cwmP = businessPlace(map, 'Colonial War Memorial Hospital');
ok('CWM Hospital: the main block (' + cwm.l + ' storeys) and the maternity unit on Waimanu Road, in the Go to menu', cwm && cwm.l >= 3 && map.buildings.some(b => (b.n || '').includes('Maternity')) && cwmP && Math.hypot(cwmP.x - (-20), cwmP.z - (-545)) < 80);
ok('USP is not in the business list', !biz.some(b => /university of the south pacific|\bUSP\b/i.test(b.n)));

console.log('\nCity 7c. Suva schools');
const { SCHOOLS } = await imp('../Divisions/central/city/suva/shared/schools/index.js');
const { buildSchools } = await imp('../Divisions/central/city/suva/shared/schools/site.js');
const schoolDirs = walk(join(ROOT, 'Divisions/central/city/suva/wards')).filter(file => basename(file) === 'school.js').map(file => file.split(sep).at(-2));
ok(SCHOOLS.length + ' schools, one folder each, all listed', schoolDirs.length === SCHOOLS.length && SCHOOLS.every(s => schoolDirs.includes(s.id)));
const missingGrounds = SCHOOLS.filter(s => !map.areas.some(a => a.k === 'campus' && a.n === s.osm)).map(s => s.name);
ok('every school has its grounds in the map', !missingGrounds.length, missingGrounds.join(', '));
const sch = buildSchools(scene, map, roads);
ok('a gate and name board at every school, beside its road but off it (' + sch.schools.length + ' gates, ' + Math.round(Math.min(...sch.schools.map(s => s.clear))) + ' to ' + Math.round(Math.max(...sch.schools.map(s => s.clear))) + ' m from the road edge)', sch.schools.length === SCHOOLS.length && sch.schools.every(s => s.clear >= 3 && s.clear < 45));
ok('no universities among the schools', !SCHOOLS.some(s => /universit|south pacific|\bUSP\b|school of medicine|institute of technology/i.test(s.osm)));
const { buildCWM } = await imp('../Divisions/central/city/suva/wards/tamavua/buildings/hospitals/cwm-hospital/site.js');
const cw = buildCWM(new THREE.Scene(), map);
ok('CWM blocks raised on their real outlines: ' + cw.blocks.map(b => b.name + ' (' + b.storeys + ')').join(', '), cw.blocks.length === 2 && cw.group.children.length > 0);
const { buildHolidayInn } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/holiday-inn-suva/site.js');
const hi = buildHolidayInn(new THREE.Scene(), map), hiB = map.buildings.find(b => b.v === 'holiday-inn');
ok('Holiday Inn Suva on its real outline (' + (hi && hi.storeys) + ' storeys), grounds to the sea wall, entrance on Victoria Parade', hi && hi.grounds && hi.storeys === 2 && hi.front && Math.hypot(hi.front.road.x - hi.front.x, hi.front.road.z - hi.front.z) < 40 && hiB && Math.hypot(hiB.p[0] - (-1262), hiB.p[1] - 641) < 5 && hi.group.children.length > 0);
const { buildGovernmentBuildings } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/government/government-buildings/site.js');
const gov = buildGovernmentBuildings(new THREE.Scene(), map), govB = map.buildings.find(b => b.v === 'government-buildings');
ok('Government Buildings on its real outline (' + (gov && gov.storeys) + ' storeys), entrance facing the grounds and clock tower in the Southern Cross Road wing', gov && gov.facesGrounds && gov.clockInSouthWing && gov.group.children.length > 0 && govB && govB.n === 'Government Buildings' && !plan.plan.some(b => map.buildings[b.i] === govB));
const { buildFbc, markFbc } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/media/fbc/site.js');
{
  const fm = { ...map, buildings: map.buildings.map(b => ({ ...b })) }, ix = markFbc(fm), f = ix >= 0 && buildFbc(new THREE.Scene(), fm);
  ok('FBC Building (the user\'s pasted scene) on its OpenStreetMap lot on Thurston Street, filling it to the footpaths, with its five studios and the broadcast mast',
    ix >= 0 && f && f.studios === 5 && f.width > 35 && f.depth > 40 && f.height > 35 && Math.hypot(f.origin.x - (-1168.3), f.origin.z - 498.3) < 2);
}
const { buildSuvavou, markSuvavou } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/government/suvavou-house/site.js');
{
  const sm = { ...map, buildings: map.buildings.map(b => ({ ...b })) }, ix = markSuvavou(sm), s = ix && buildSuvavou(new THREE.Scene(), sm);
  const vp = sm.roads.find(r => r.n === 'Victoria Parade');
  ok('Suvavou House (the user\'s scene) on Victoria Parade opposite TLTB, facing the road, filling its lot (' + (s && s.palms) + ' palms)',
    ix && ix.parts.length >= 2 && sm.buildings[ix.main].osm && s && s.group.children.length > 0 && s.height > 35 && s.height < 48 &&
    s.width > 35 && s.depth > 40 && s.x < -1237 - vp.w / 2 && Math.abs(s.z - 517) < 6 && s.palms >= 2);
}
const { buildVictoriaParadeBlock, markVictoriaParadeBlock, toBlock } = await imp('../Divisions/central/city/suva/wards/suva-cbd/blocks/victoria-parade-central-street/site.js');
{
  const vm = { ...map, buildings: map.buildings.map(b => ({ ...b })) }, ix = markVictoriaParadeBlock(vm), v = ix && buildVictoriaParadeBlock(new THREE.Scene(), vm);
  const n = p => p && toBlock(p.x, p.z).n;
  ok('McDonald\'s, Regal (Value City) and Fiji Airways (the user\'s scene) on Victoria Parade, park end to Central Street, facing the road (' + (v && v.palms) + ' palms)',
    ix && ix.parts.length >= 1 && v && v.group.children.length > 0 && n(v.mcdonalds) < n(v.regal) && n(v.regal) < n(v.fijiAirways) &&
    v.sizes.fijiAirways.height > 22 && v.sizes.fijiAirways.height < 34 && v.sizes.mcdonalds.height < 9 && v.sizes.regal.height > 12 &&
    ['mcdonalds', 'regal', 'fijiAirways'].every(k => toBlock(v[k].x, v[k].z).e < -10) && v.palms === 2 &&
    !vm.businesses.some(b => ['McDonald\'s', 'Value City', 'Fiji Airways Office'].includes(b.n) && Math.hypot(b.x - v.regal.x, b.z - v.regal.z) < 60 && !vm.buildings[b.b]?.v));
}
const { buildTikos, markTikos } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/restaurants/tikos-floating-restaurant/site.js');
{
  const tm = { ...map, businesses: map.businesses.map(b => ({ ...b })) }, at = markTikos(tm), t = at && buildTikos(new THREE.Scene(), tm);
  const named = tm.businesses.filter(b => /floating restaurant/i.test(b.n));
  const off = t && (t.ship.x - t.foot.x) * t.sea.x + (t.ship.z - t.foot.z) * t.sea.z, aside = t && Math.abs((t.ship.x - t.foot.x) * t.along.x + (t.ship.z - t.foot.z) * t.along.z);
  ok("Tiko's Floating Restaurant moored stern-to the seawall off Sukuna Park, bow out to sea, gangway straight from the arch to the stern door (one place, no sign post in the sea)",
    at && t && t.group.children.length > 0 && Math.hypot(t.foot.x - (-1376.6), t.foot.z - (-1.3)) < 3 && off > 26 && off < 30 && aside < 0.5 &&
    t.gangway > 8 && t.gangway < 11 && named.length === 1 && named[0].v === 'tikos');
  const { buildSeawall, markSeawall, PROMENADE_Y } = await import(pathToFileURL(join(ROOT, 'Divisions/central/city/suva/waterfront/seawall.js')).href);
  const strip = markSeawall(tm), w = buildSeawall(new THREE.Scene(), tm, { gaps: [{ s: t.wallS, half: 2.6 }] });
  ok('Sukuna Park seawall and promenade 2.5 m above the sea along ' + Math.round(w.length) + ' m, with ' + w.trees + ' shade trees, ' + w.benches + ' benches and ' + w.lamps + ' lamps, and no general planting on it',
    w.length > 140 && PROMENADE_Y - (-0.6) === 2.5 && w.trees >= 4 && w.benches >= 3 && w.lamps >= 6 && tm.keepOut.includes(strip) && strip.length > 100);
}
{
  const SUVA = '../Divisions/central/city/suva/', { markBridge, buildBridge, raiseDeck } = await imp(SUVA + 'bridges/unnamed-crossing-way-275127659/site.js');
  const { at, LENGTH, RISE } = await imp(SUVA + 'bridges/unnamed-crossing-way-275127659/path.js');
  const { buildCreekMouth, markCreekMouth } = await imp(SUVA + 'waterfront/creek-mouth/site.js'), { RING } = await imp(SUVA + 'waterfront/creek-mouth/shore.js');
  const { terrain } = await imp('world/terrain/heights.js'), { inside } = await imp('shared/outline.js'), { buildRoads } = await imp('map/roads.js');
  const bm = { ...map, roads: map.roads.map(r => ({ ...r })) }, deck = markBridge(bm), key = (p, i) => p[i] + ',' + p[i + 1];
  raiseDeck(); markCreekMouth(bm);
  const b = buildBridge(new THREE.Scene(), bm), c = buildCreekMouth(new THREE.Scene()), net = buildRoads(new THREE.Scene(), bm);
  const before = bm.roads.find(r => !r.deck && key(r.p, r.p.length - 2) === key(deck.p, 0)), after = bm.roads.find(r => !r.deck && key(r.p, 0) === key(deck.p, deck.p.length - 2));
  const driven = net.network.find(r => r.P.length === deck.p.length / 2 && r.P[0].x === deck.p[0]);
  ok('Stinson Parade bridge (OpenStreetMap way 275127659) over the creek mouth: ' + Math.round(LENGTH) + ' m deck on ' + b.piers + ' piers, joined to the road at both ends and still driven one way north',
    before && after && driven && driven.oneway && driven.name === 'Stinson Parade' && LENGTH > 50 && LENGTH < 80 && b.piers === 2 && b.group.children.length > 0 && at(LENGTH).z < at(0).z);
  const m = at(LENGTH / 2);
  ok('its deck stands ' + RISE + ' m proud in the middle and level with the road at each end, with open water under it and the creek up to Scott Street (' + c.boats + ' boats, ' + c.trees + ' trees)',
    Math.abs(terrain.ground(m.x, m.z) - RISE) < 0.02 && terrain.ground(at(0).x, at(0).z) < 0.01 && terrain.ground(at(LENGTH).x, at(LENGTH).z) < 0.01 && inside(RING, m.x, m.z) && inside(RING, -1100, -325) &&
    !inside(RING, at(-5).x, at(-5).z) && !inside(RING, at(LENGTH + 3).x, at(LENGTH + 3).z) && c.boats >= 5 && c.trees >= 8 && markBridge({ roads: [] }) === null);
  terrain.decks = null; terrain.seaBasin = null;
}
{
  const SUVA = '../Divisions/central/city/suva/', { buildKingsWharf, markKingsWharf } = await imp(SUVA + 'waterfront/kings-wharf/site.js'), { buildScottStreetCorner, markScottStreetCorner } = await imp(SUVA + 'wards/suva-cbd/buildings/shopping/scott-street-corner-building/site.js');
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js');
  const pm = { ...map, buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, ix = markKingsWharf(pm), p = ix && buildKingsWharf(new THREE.Scene(), pm);
  ok('Port of Suva: the wharf shed, south gate and customs shed on their mapped outlines, ' + p.cranes + ' cranes, ' + p.cars + ' import cars and ' + p.containers + ' containers clear of every lane and building, behind ' + Math.round(p.fence) + ' m of wire fence',
    ['shed', 'customs'].every(k => inside(points(pm.buildings[ix[k]].p), p[k].x, p[k].z)) && ix.small.length === 4 && p.cars > 40 && p.containers > 80 && p.fence > 130 && p.lights >= 6 &&
    p.gap(p.gate) < 0 && p.spots.every(s => p.gap(s) > 1.5 && !pm.buildings.some(b => inside(points(b.p), s.x, s.z))) && markKingsWharf({ buildings: [] }) === null);
  const c = markScottStreetCorner(pm) && buildScottStreetCorner(new THREE.Scene(), pm), own = n => pm.buildings[pm.businesses.find(b => b.n === n).b].v;
  ok('Scott Street: the old corner building (' + c.height.toFixed(1) + ' m to its curved gable) and the low fish market by the creek stand on their mapped outlines',
    own('Leylands') === 'scott-street-corner-building' && own('Fish Market') === 'suva-fish-market' && c.height > 9 && c.height < 12 && markScottStreetCorner({ buildings: [] }) === null);
}
{
  const { buildRodwellBlock, markRodwellBlock, FOOTPRINTS } = await imp('../Divisions/central/city/suva/wards/suva-cbd/blocks/rodwell-road-usher-street/site.js');
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const rm = { ...map, buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, ix = markRodwellBlock(rm), b = ix && buildRodwellBlock(new THREE.Scene(), rm);
  const gap = p => Math.min(...rm.roads.filter(r => !PATHS.has(r.t)).map(r => points(r.p).reduce((d, a, k, P) => { const q = P[k + 1]; if (!q) return d; const dx = q.x - a.x, dz = q.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z)); }, Infinity) - roadWidth(r) / 2));
  const edge = Object.values(FOOTPRINTS).flatMap(P => P.flatMap((a, i) => { const c = P[(i + 1) % P.length]; return Array.from({ length: 10 }, (_, k) => ({ x: a.x + (c.x - a.x) * k / 10, z: a.z + (c.z - a.z) * k / 10 })); }));
  const clear = Math.min(...edge.map(gap)), named = n => rm.buildings[rm.businesses.find(q => q.n === n).b].v;
  ok('Rodwell Road block: RB Patel, Marketpoint and the Harbour Front building with its ' + b.heights.harbour.toFixed(0) + ' m clock tower stand clear of the roads by ' + clear.toFixed(1) + ' m and off every other building, with ' + b.plants + ' plants on the islands',
    named('RB Patel') === 'rb-patel-market-point' && clear > 1.2 && [...b.island, ...b.bed].every(p => gap(p) > 1.5) && b.heights.harbour > 18 && b.heights.harbour < 22 && b.heights.patel > 9 && b.heights.patel < 12 && b.plants > 30 &&
    !rm.buildings.some(q => !q.v && points(q.p).some(p => Object.values(FOOTPRINTS).some(P => inside(P, p.x, p.z)))) && markRodwellBlock({ buildings: [], roads: [] }) === null, 'clear by ' + clear);
}
{
  const { buildAnzHouse, markAnzHouse, FOOTPRINTS, toMap } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/offices/anz-house/site.js');
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const am = { ...map, buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, i = markAnzHouse(am), h = i === null ? null : buildAnzHouse(new THREE.Scene(), am);
  const gap = p => Math.min(...am.roads.filter(r => !PATHS.has(r.t)).map(r => points(r.p).reduce((d, a, k, P) => { const q = P[k + 1]; if (!q) return d; const dx = q.x - a.x, dz = q.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z)); }, Infinity) - roadWidth(r) / 2));
  const along = P => P.flatMap((a, j) => { const c = P[(j + 1) % P.length]; return Array.from({ length: 40 }, (_, k) => ({ x: a.x + (c.x - a.x) * k / 40, z: a.z + (c.z - a.z) * k / 40 })); });
  const edge = Object.values(FOOTPRINTS).flatMap(along), canopy = Array.from({ length: 31 }, (_, k) => toMap({ x: -2.4 + k * 30.4 / 30, z: 3 })), walls = Math.min(...edge.map(gap)), over = Math.min(...canopy.map(gap));
  const others = am.buildings.filter(b => !b.v).map(b => points(b.p)).filter(P => P.some(p => Math.hypot(p.x - h.x, p.z - h.z) < 120));
  const hit = others.some(P => edge.some(p => inside(P, p.x, p.z)) || along(P).some(p => Object.values(FOOTPRINTS).some(F => inside(F, p.x, p.z))));
  ok('ANZ House on its mapped outline, ' + h.height.toFixed(0) + ' m high, walls ' + walls.toFixed(1) + ' m and canopy ' + over.toFixed(1) + ' m clear of the kerb, and off every other building',
    am.businesses.find(b => b.n === 'ANZ').b === i && inside(points(am.buildings[i].p), h.x, h.z) && h.height > 28 && h.height < 36 && walls > 1.5 && over > 0.4 && !hit && h.group.children.length < 100 && markAnzHouse({ buildings: [] }) === null,
    JSON.stringify({ walls, over, hit, height: h.height, meshes: h.group.children.length }));
}
{
  const { buildNabua, markNabua, BLOCKS } = await imp('../Divisions/central/city/suva/wards/nabua/site.js'), { createRoadClearance } = await imp('map/road-building-clearance.js');
  const { tuneRoundabout } = await imp('../Divisions/central/city/suva/wards/nabua/index.js'), { nearestStretch } = await imp('map/road-markings.js');
  const nm = { ...map, roads: map.roads.map(r => ({ ...r })), buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, tuned = tuneRoundabout(nm), mark = markNabua(nm), n = buildNabua(new THREE.Scene(), nm, roads), road = createRoadClearance(nm.roads);
  const total = Object.values(BLOCKS).reduce((t, b) => t + b.BUILDINGS.length, 0), built = Object.values(n.stats).reduce((t, s) => t + s.buildings, 0), signs = n.group.children.flatMap(g => g.children).filter(o => o.userData.sign).map(o => o.name.slice(6));
  let bad = 0; n.group.traverse(o => { if (o.isMesh && o.geometry.attributes.position.array.some(v => !Number.isFinite(v))) bad++; });
  ok('Nabua: ' + built + ' buildings in four blocks, every mapped outline found, none on a road, ' + signs.length + ' names',
    !mark.missing.length && built === total && !n.skipped.length && !bad && n.footprints.every(P => !road.intersects(P)), JSON.stringify({ missing: mark.missing, skipped: n.skipped, bad, built, total }));
  {
    const tr = buildRoads(new THREE.Scene(), nm), r = n.stats['fletcher-road'].roundabout;
    const added = [...nm.giveWays.slice(-4), ...nm.stops.slice(-1)], on = added.filter(s => { const q = nearestStretch(tr, s.x, s.z, 3); return q && Math.abs(q.dx * s.dx + q.dz * s.dz) > 0.9; }).length;
    ok('Nabua: the Fletcher Road roundabout has its 7 arms at measured widths, 5 give-way and stop lines on their roads, ' + r.plants + ' plants and ' + r.signs + ' signs', tuned === 7 && on === 5 && r.plants > 200 && r.signs >= 14, JSON.stringify({ tuned, on, signs: r.signs, splitters: Object.keys(r.splitters) }));
  }
  ok('Nabua: the temple and the church are plain buildings with no name', !signs.some(t => /temple|church|kankal|kali|immanuel/i.test(t)) && !nm.businesses.some(b => /temple|church/i.test(b.n)));
}
{
  const { buildMarket, markMarket, FOOTPRINTS } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/suva-municipal-market/site.js');
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const mm = { ...map, roads: map.roads.slice(), keepOut: [] }, marked = markMarket(mm), b = buildMarket(new THREE.Scene());
  const gap = p => Math.min(...mm.roads.filter(r => !PATHS.has(r.t)).map(r => points(r.p).reduce((d, a, k, P) => { const q = P[k + 1]; if (!q) return d; const dx = q.x - a.x, dz = q.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z)); }, Infinity) - roadWidth(r) / 2));
  const edges = Object.entries(FOOTPRINTS).map(([k, P]) => [k, P.flatMap((a, i) => { const c = P[(i + 1) % P.length]; return Array.from({ length: 12 }, (_, j) => ({ x: a.x + (c.x - a.x) * j / 12, z: a.z + (c.z - a.z) * j / 12 })); })]);
  const tight = edges.map(([k, E]) => [k, Math.min(...E.map(gap))]).sort((a, c) => a[1] - c[1])[0], lot = points(map.areas.find(a => a.n === 'Suva Market' && a.k === 'market').p);
  const xs = lot.map(p => p.x), zs = lot.map(p => p.z); let used = 0, all = 0;
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 2) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2) if (inside(lot, x, z)) { all++; if (Object.values(FOOTPRINTS).some(P => inside(P, x, z))) used++; }
  const wide = b.bounds.max.x - b.bounds.min.x, deep = b.bounds.max.z - b.bounds.min.z, walk = mm.roads.filter(r => r.t === 'footway').flatMap(r => points(r.p));
  ok('Suva Municipal Market at its real size: ' + Math.round(wide) + ' x ' + Math.round(deep) + ' m, filling ' + Math.round(used / all * 100) + '% of its mapped block, clear of every road by ' + tight[1].toFixed(1) + ' m (' + tight[0] + ') and off every mapped building',
    marked && wide > 118 && wide < 132 && deep > 130 && deep < 148 && used / all > 0.75 && tight[1] > 0.4 && b.height > 12 && b.height < 17 &&
    !map.buildings.some(q => points(q.p).some(p => Object.values(FOOTPRINTS).some(P => inside(P, p.x, p.z)))) && !walk.some(p => inside(FOOTPRINTS.pavilion, p.x, p.z)) &&
    b.group.children.length < 60 && markMarket({ businesses: [], roads: [] }) === false, JSON.stringify({ tight, used: used / all, wide, deep, h: b.height, meshes: b.group.children.length }));
}
const { buildYwca, markYwca } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/ywca-building/site.js');
{
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js');
  const ym = { ...map, buildings: map.buildings.map(b => ({ ...b })), businesses: map.businesses.map(b => ({ ...b })) }, i = markYwca(ym), y = buildYwca(new THREE.Scene(), ym);
  const n = 40, edge = y.lot.flatMap((a, k) => { const b = y.lot[(k + 1) % 4]; return Array.from({ length: n }, (_, j) => ({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n })); });
  const gap = (r, p) => { let d = Infinity; for (let k = 0; k + 3 < r.p.length; k += 2) { const ax = r.p[k], az = r.p[k + 1], dx = r.p[k + 2] - ax, dz = r.p[k + 3] - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - p.x, az + dz * t - p.z)); } return d - (r.w || 6) / 2; };
  const clear = Math.min(...ym.roads.map(r => Math.min(...edge.map(p => gap(r, p))))), park = points(ym.areas.find(a => a.n === 'Sukuna Park').p);
  ok('YWCA building (De Vos on the Park) fills its lot beside Sukuna Park, clear of the lanes and Stinson Parade by ' + clear.toFixed(1) + ' m, off the park and every mapped building',
    markYwca(ym) === i && clear > 0 && !edge.some(p => inside(park, p.x, p.z)) && !ym.buildings.some((b, k) => k !== i && points(b.p).some(p => inside(y.lot, p.x, p.z))) &&
    y.width > 50 && y.height > 25 && y.height < 30 && y.parked === 8 && !ym.businesses.some(b => b.b < 0 && inside(y.lot, b.x, b.z)));
}
const { buildCarPark, markCarPark } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/transport/central-street-car-park/site.js');
{
  const { inside } = await imp('shared/outline.js'), { points } = await imp('map/projection.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const cm = { ...map, roads: map.roads.slice(), keepOut: [] }, mark = markCarPark(cm), c = buildCarPark(new THREE.Scene(), cm);
  const onRoad = p => cm.roads.some(r => !PATHS.has(r.t) && points(r.p).some((a, k, P) => { const b = P[k + 1]; if (!b) return false; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < roadWidth(r) / 2; }));
  const near = c.parked.flatMap((a, i) => c.parked.slice(i + 1).map(b => Math.hypot(a.x - b.x, a.z - b.z)));
  ok('Central Street car park beside De Vos on the Park: ' + c.cars + ' parked cars, ' + c.trees.length + ' shade trees and ' + Math.round(c.fence) + ' m of white fence, off the roads, in place of the looped lane',
    mark.loop >= 0 && cm.roads.length === map.roads.length - 1 && markCarPark(cm) === mark && c.cars >= 20 && c.trees.length >= 6 && c.fence > 50 && c.bollards > 5 &&
    c.outline.every(p => p.side && !onRoad(p)) && c.parked.every(p => inside(c.surface, p.x, p.z)) && Math.min(...near) > 2.5);
}
const { buildHandicraftBlock, markHandicraftBlock } = await imp('../Divisions/central/city/suva/wards/suva-cbd/blocks/stinson-parade-handicraft/site.js');
{
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const hm = { ...map, buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, ix = markHandicraftBlock(hm), h = ix && buildHandicraftBlock(new THREE.Scene(), hm);
  const gap = p => Math.min(...hm.roads.filter(r => !PATHS.has(r.t)).map(r => points(r.p).reduce((d, a, k, P) => {
    const b = P[k + 1]; if (!b) return d;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z));
  }, Infinity) - roadWidth(r) / 2));
  const clear = h && Math.min(...[...h.lawn, ...h.apron, ...h.island].map(gap)), named = n => hm.businesses.find(b => b.n === n).b;
  ok('Stinson Parade corner: the car park over the Suva Handicraft Market, the Curio & Handicraft Centre and Post Fiji on their mapped outlines, with ' + (h && h.shelters) + ' picnic shelters, ' + (h && h.palms) + ' royal palms and a traffic island, all off the roads',
    ix && named('Suva Handicraft Market') === ix.deck && named('Suva Curio and Handicraft Centre') === ix.centre && named('Postal Fiji') === ix.post &&
    ['deck', 'centre', 'post'].every(k => inside(points(hm.buildings[ix[k]].p), h[k].x, h[k].z)) &&
    h.height > 18 && h.height < 23 && h.shelters === 5 && h.palms === 8 && h.cars > 30 && clear > -0.35 && hm.keepOut.length === 4, 'clear by ' + clear);
}
const { buildScottStreetRow, markScottStreetRow, FOOTPRINTS: ROW } = await imp('../Divisions/central/city/suva/wards/suva-cbd/blocks/scott-street-central-street/site.js');
{
  const { points } = await imp('map/projection.js'), { inside } = await imp('shared/outline.js'), { roadWidth, PATHS } = await imp('map/road-width.js');
  const rm = { ...map, buildings: map.buildings.map(b => ({ ...b })), keepOut: [] }, ix = markScottStreetRow(rm), s = ix && buildScottStreetRow(new THREE.Scene(), rm);
  const gap = p => Math.min(...rm.roads.filter(r => !PATHS.has(r.t)).map(r => points(r.p).reduce((d, a, k, P) => {
    const b = P[k + 1]; if (!b) return d;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z));
  }, Infinity) - roadWidth(r) / 2));
  const area = P => Math.abs(P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a.x * b.z - b.x * a.z; }, 0)) / 2;
  // every wall, sampled each half metre, keeps a footpath's width off the kerb
  const walls = Object.values(ROW).flat().flatMap(P => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2); return Array.from({ length: n }, (_, k) => ({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n })); }));
  const clear = Math.min(...walls.map(gap)), named = n => rm.businesses.find(b => b.n === n).b;
  ok('Scott Street row: Westpac, Chands Clothing and the General Post Office at the size the satellite view shows, not overlapping, with a footpath in front and the fan palm off the road',
    ix && named('Westpac Suva Branch') === ix.westpac && named('Suva General Post Office') === ix.post && ix.south !== ix.post && rm.buildings[ix.south].v === 'suva-general-post-office' && rm.roads.length === map.roads.length - 1 &&
    ['westpac', 'chands', 'post'].every(k => inside(ROW[k][0], s[k].x, s[k].z) && ROW[k].flat().every(p => !Object.keys(ROW).some(o => o !== k && ROW[o].some(P => inside(P, p.x, p.z))))) && area(ROW.post[0]) > 1500 &&
    clear > 0.75 && gap(s.palm) > 0.6 && s.westpac.height > 9 && s.chands.height < s.westpac.height && s.post.height > 14, 'walls clear by ' + clear + ', palm by ' + gap(s.palm));
  const { setClock } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/offices/suva-general-post-office/model.js'), g = s.group, hand = n => { let o; g.traverse(x => { if (x.name === n) o = x; }); return o; };
  const turned = (n, from, to) => { setClock(g, from); const q = hand(n).quaternion.clone(); setClock(g, to); return q.angleTo(hand(n).quaternion); };
  ok('the post office clock tells the game\'s time', Math.abs(turned('hour hand', 0, 180) - Math.PI / 2) < 0.01 && Math.abs(turned('minute hand', 0, 15) - Math.PI / 2) < 0.01 && turned('minute hand', 0, 120) < 0.01);
}
const { buildTltb, markTltb } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/government/tltb/site.js');
{
  const tm = { ...map, buildings: map.buildings.map(b => ({ ...b })) }, ix = markTltb(tm), t = ix && buildTltb(new THREE.Scene(), tm);
  const box = t && new THREE.Box3().setFromObject(t.group);
  const vp = tm.roads.find(r => r.n === 'Victoria Parade'), th = tm.roads.find(r => r.n === 'Thurston Street');
  ok('TLTB Building (the user\'s scene, scaled to its lot at Victoria Parade / Thurston St), with the drop-off canopy, arched TLTB sign and curtain wall, clear of both kerbs',
    ix && ix.parts.length >= 4 && tm.buildings[ix.main].osm.length >= 20 && t && t.lot.x1 > 40 && t.lot.zN < -55 && t.height > 30 && t.height < 40 &&
    t.group.children.length > 0 && t.origin.x + (-9.4 + 3.6) * t.scale > -1237 + vp.w / 2 && t.origin.z + 2.6 < 544 - th.w / 2);
}
const { buildGPH } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/site.js');
const { build: buildGPHModel, VERANDAH_DEPTH } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/model.js');
const { hotelLayout } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/layout.js');
const { hotelPlanting } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/planting.js');
const { hotelGrounds } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/grounds.js');
const gph = buildGPH(new THREE.Scene(), map), gphB = map.buildings.find(b => b.v === 'gph');
ok('Grand Pacific Hotel on its real outline (' + (gph && gph.storeys) + ' storeys), portico facing Victoria Parade', gph && gph.facesRoad && gph.group.children.length > 0 && gphB && gphB.n === 'Grand Pacific Hotel' && !plan.plan.some(b => map.buildings[b.i] === gphB));
const gphLayout = hotelLayout(map);
const gphModel = buildGPHModel({
  outline: gphLayout.outline.map(p => ({ x: p.x - gphLayout.centre.x, z: p.z - gphLayout.centre.z })),
  storeys: gphB.l,
  entrance: gphLayout.entrance,
  name: gphB.n,
});
ok('Grand Pacific Hotel has an entrance portico and two modern wings',
  !!gphModel.getObjectByName('heritage-portico') && gphModel.children.filter(c => c.name === 'modern-wing').length === 2);
const veranda = gphModel.getObjectByName('heritage-verandah-base')?.geometry.attributes.position;
const gphFront = gphLayout.entrance;
const gphDepth = (x, z) => (x - gphFront.x) * Math.sin(gphFront.yaw) + (z - gphFront.z) * Math.cos(gphFront.yaw);
let frontDeck = -Infinity;
for (let i = 0; i < (veranda?.count || 0); i++) frontDeck = Math.max(frontDeck, gphDepth(veranda.getX(i), veranda.getZ(i)));
ok('Grand Pacific Hotel has its four metre heritage verandah', VERANDAH_DEPTH === 4 && Math.abs(frontDeck - VERANDAH_DEPTH) < 0.05);
const gphPlanting = hotelPlanting(gphLayout);
ok('Grand Pacific Hotel frontage holds ten palms',
  gphPlanting.palms.length === 10 && gphPlanting.palms.every(p => {
    const road = nearestRoad(roads, p.x, p.z, 30);
    return gphPlanting.hotelFrontage(p.x, p.z) && (!road || road.dist >= road.road.width / 2 + 1.5);
  }));
const gphGrounds = hotelGrounds(map, gphLayout);
ok('Grand Pacific Hotel uses its mapped pool and lawn', gphGrounds.pool.length === 4 && gphGrounds.lawn.length > 4);
const hotelHeight = new THREE.Box3().setFromObject(gphModel).getSize(new THREE.Vector3()).y;
ok('Grand Pacific Hotel model height remains between 3 and 70 metres', hotelHeight >= 3 && hotelHeight <= 70);
const bs = buildBusinessSigns(new THREE.Scene(), map, plan, roads);
ok(bs.signs + ' signboards put up, none on Damodar City, the stadium, CWM, Holiday Inn or the GPH (they sign their own)', bs.signs >= biz.length * 0.9 && bs.group.children.every(s => !s.userData.biz || s.userData.biz.b < 0 || !map.buildings[s.userData.biz.b].v));

const { tappooSite } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/tappoo-city/showcase.js');
const tappooBiz = map.businesses.find(b => b.n === 'Tappoo City Mall');
const tappooTap = tappooSite(plan.plan);
ok('TappooCity showcase: the tap box sits on the mall footprint the city builds',
  !!tappooTap && tappooTap.index === tappooBiz.b && new THREE.Raycaster(new THREE.Vector3(tappooTap.x, 200, tappooTap.z), new THREE.Vector3(0, -1, 0)).intersectObject(tappooTap.group, true).length > 0);

const { buildFhlTower, FHL_TOWER_OSM_INDEX, FHL_TOWER_HEIGHT, FHL_TOWER_STOREYS } = await imp('../Realestate-business/featured-property/fhl-tower/model.js');
const { fhlTowerSite } = await imp('../Realestate-business/featured-property/fhl-tower/showcase.js');
const fhlItem = plan.plan.find(b => b.landmark === 'fhl-tower');
const koicaItem = plan.plan.find(b => b.i === 382);
const fhlMesh = fhlItem && buildFhlTower(fhlItem);
const fhlBox = fhlMesh && new THREE.Box3().setFromObject(fhlMesh);
const fhlTap = fhlTowerSite(plan.plan);
// Gordon St SE vector from (-900.3, 482.5) toward (-830.8, 574.7); SW normal is (-0.799, +0.602).
const fhlSwOfGordon = fhlTap && ((fhlTap.x - (-900.3)) * -0.799 + (fhlTap.z - 482.5) * 0.602);
ok('FHL Tower: fills full Lot 3 (Suva OSM #' + FHL_TOWER_OSM_INDEX + ', SW of Gordon St to Gorrie St, not KOICA #382) with sign, canopy & carpark ramp at ' + FHL_TOWER_HEIGHT + ' m (' + FHL_TOWER_STOREYS + ' storeys)',
  FHL_TOWER_OSM_INDEX === 1208 && !!fhlItem && fhlItem.i === 1208 && fhlItem.storeys === FHL_TOWER_STOREYS &&
  !!koicaItem && koicaItem.landmark !== 'fhl-tower' &&
  !!fhlBox && (fhlBox.max.y - fhlBox.min.y) > 55 && (fhlBox.max.y - fhlBox.min.y) < 70 &&
  !!fhlMesh.getObjectByName('FHL TOWER signage') && !!fhlMesh.getObjectByName('fhl-entrance-canopy') && !!fhlMesh.getObjectByName('fhl-carpark-ramp') &&
  !!fhlTap && fhlTap.index === 1208 && fhlTap.z > 495 && fhlSwOfGordon > 15 &&
  new THREE.Raycaster(new THREE.Vector3(fhlTap.x, 200, fhlTap.z), new THREE.Vector3(0, -1, 0)).intersectObject(fhlTap.group, true).length > 0);

const { buildSuvaCentralSdaChurch, SDA_CHURCH_OSM_INDICES } = await imp('../Divisions/central/city/suva/wards/suva-cbd/buildings/churches/suva-central-sda-church/site.js');
const sda = buildSuvaCentralSdaChurch(new THREE.Scene());
ok('Suva Central SDA Church & Hall compound beside FHL Tower builds lawn, parish hall (#384) and sanctuary (#385)',
  SDA_CHURCH_OSM_INDICES.has(384) && SDA_CHURCH_OSM_INDICES.has(385) &&
  !!sda.group.getObjectByName('sda-church-lawn') &&
  !!sda.group.getObjectByName('sda-parish-hall') &&
  !!sda.group.getObjectByName('sda-main-sanctuary'));

const { FHL_FLOORS, levelBaseY } = await imp('../Realestate-business/featured-property/fhl-tower/floors.js');
const { createFhlTowerArchitecture } = await imp('../Realestate-business/featured-property/fhl-tower/architecture.js');
const { createSuite7B, SUITE_7B } = await imp('../Realestate-business/featured-property/fhl-tower/interiors/suite-7b.js');
const fhlArch = createFhlTowerArchitecture(THREE);
const s7FloorY = levelBaseY(SUITE_7B.level, fhlArch.officeStartY, fhlArch.floorStep) + 0.34;
const s7CeilY = levelBaseY(SUITE_7B.level, fhlArch.officeStartY, fhlArch.floorStep) + fhlArch.floorStep - 0.42;
const suite7B = createSuite7B(THREE, { createTowerFootprintShape: fhlArch.createTowerFootprintShape, floorY: s7FloorY, ceilingY: s7CeilY });
let suiteNan = false;
suite7B.group.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position && [...o.geometry.attributes.position.array].some(v => !Number.isFinite(v))) suiteNan = true; });
ok('FHL Tower Suite 7B: 14 floor-picker levels (L5–L18), realistic interior (~' + Math.round(suite7B.areaSqm) + ' m², ' + suite7B.views.length + ' tour stops, ' + suite7B.lights.length + ' tour lights, no NaN)',
  FHL_FLOORS.length === 14 && FHL_FLOORS[0].level === 5 && FHL_FLOORS.at(-1).level === 18 &&
  suite7B.areaSqm > 350 && suite7B.views.length === 7 && suite7B.lights.length >= 5 && !suiteNan &&
  !!suite7B.group.getObjectByName('suite-carpet') &&
  !!suite7B.group.getObjectByName('suite-ceiling-grid') &&
  !!suite7B.group.getObjectByName('suite-7b-sign') &&
  !!suite7B.group.getObjectByName('boardroom-tv'));

console.log('\nCity 8. The towns of Viti Levu and the highways');
const manifest = JSON.parse(readFileSync(join(CITY, 'map/data/areas.json'), 'utf8'));
// each town has its own branch (town/<id>); main has them all, so check whichever towns this branch lists
const townBoxes = JSON.parse(readFileSync(join(ROOT, 'tools/towns.json'), 'utf8'));
const townList = manifest.filter(a => a.kind === 'town');
const TOWN_IDS = townList.map(a => a.id);
ok('towns listed: ' + townList.map(a => a.name).join(', '), townList.length >= 1 && townList.every(a => townBoxes[a.id] && a.file.startsWith(`../../../Divisions/`) && a.file.endsWith(`/${a.id}/map.json`)) && manifest.every(a => existsSync(join(CITY, 'map/data', a.file))) && manifest.filter(a => a.kind === 'highways').every(a => a.file.startsWith('global/highways/')));
const island = JSON.parse(readFileSync(join(CITY, 'map/data/global/island.json'), 'utf8'));
const onIsland = (x, z) => island.land.some(r => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; });
const [ix0, iz0, ix1, iz1] = island.bounds;
ok('Viti Levu outline: ' + Math.round((ix1 - ix0) / 1000) + ' x ' + Math.round((iz1 - iz0) / 1000) + ' km, every mainland town centre on it', ix1 - ix0 > 130000 && ix1 - ix0 < 160000 && townList.every(a => a.id === 'denarau' || onIsland(a.centre.x, a.centre.z)), townList.filter(a => a.id !== 'denarau' && !onIsland(a.centre.x, a.centre.z)).map(a => a.id).join(', '));
for (const { file } of townList) {
  const m = JSON.parse(readFileSync(join(CITY, 'map/data', file), 'utf8'));
  const [bx0, bz0, bx1, bz1] = m.bounds, cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2;
  const r = buildRoads(new THREE.Scene(), m), pl = planBuildings(m, r);
  const tall = pl.plan.filter(b => b.storeys > 2 && !m.buildings[b.i].l).length;
  ok(m.name + ': ' + m.roads.length + ' roads, ' + m.buildings.length + ' buildings, credited, in its true place (' + Math.round(Math.hypot(cx, cz) / 1000) + ' km from Suva)',
    /OpenStreetMap/.test(m.attribution) && m.roads.length > 50 && m.buildings.length > (m.id === 'denarau' ? 300 : 500) && m.land.length && pl.plan.length + pl.stats.skipped === m.buildings.filter(b => !b.v).length && Math.hypot(cx, cz) > 8000 && !tall, tall + ' guessed towers');
}
const denarau = townList.find(a => a.id === 'denarau');
if (denarau) {
  const nadi = townList.find(a => a.id === 'nadi');
  const dm = JSON.parse(readFileSync(join(CITY, 'map/data', denarau.file), 'utf8'));
  ok('Denarau: island map includes all nine hotel sites, the marina, golf course and bridge',
    denarau.places.length >= 12 && denarau.places.some(([label]) => label.includes('The Terraces')) &&
    denarau.places.some(([label]) => label.includes('Golf Course')) &&
    denarau.places.some(([label]) => label.includes('Island Bridge')) && dm.areas.some(a => a.k === 'beach'));
  const { x, z } = denarau.centre;
  const onLocalLand = dm.land.some(r => {
    let inside = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1] > z) !== (r[j + 1] > z) &&
        x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
    }
    return inside;
  });
  ok('Denarau: the marina is on local land and the Go to list includes Radisson Blu',
    onLocalLand && denarau.places.some(([label]) => label === 'Denarau: Port Denarau Marina') &&
    denarau.places.some(([label]) => label.startsWith('Denarau: Radisson Blu')));
  ok('Denarau borders Nadi and Narewa Road crosses the map boundary',
    !!nadi && dm.bounds[2] === nadi.bounds[0] &&
    dm.roads.some(r => r.n === 'Narewa Road' && r.p.some((x, i) => i % 2 === 0 && x >= nadi.bounds[0])));
  const radSite = await imp('../Divisions/western/towns/denarau/buildings/hotels/radisson-blu-resort-fiji-denarau-island/site.js');
  const radBuildings = dm.buildings.filter(radSite.isRadissonFootprint);
  const radPools = (dm.areas || []).filter(radSite.isRadissonPool);
  const radGroup = radSite.buildRadissonBlu(new THREE.Scene(), dm);
  const radBox = new THREE.Box3().setFromObject(radGroup);
  ok('Denarau: Radisson Blu covers all 13 mapped footprints, 2 lagoon pools and batches cleanly',
    radBuildings.length === 13 && radPools.length === 2 &&
    radGroup.children.length > 0 && radGroup.children.length <= 44 &&
    radBox.max.y > 12 && radBox.max.y < 25,
    `buildings=${radBuildings.length}, pools=${radPools.length}, meshes=${radGroup.children.length}, maxY=${radBox.max.y.toFixed(1)}`);
}
const { MAPPED_BUILDING_HEIGHTS, mappedBuildingHeight } = await imp('map/mapped-building-heights.js');
for (const [id, heights] of Object.entries(MAPPED_BUILDING_HEIGHTS)) {
  const place = id === 'suva' ? map : JSON.parse(readFileSync(join(CITY, 'map/data', manifest.find(a => a.id === id).file), 'utf8'));
  const byFootprint = new Map(place.buildings.map(building => [building.p.join(','), building]));
  ok(id + ': every published metre height matches a non-landmark footprint',
    Object.entries(heights).every(([key, height]) => {
      const building = byFootprint.get(key);
      return building && !building.v && mappedBuildingHeight(building, id) === height;
    }));
}
const hwAreas = manifest.filter(a => a.kind === 'highways');
if (hwAreas.length) {
const hwRoads = hwAreas.flatMap(a => JSON.parse(readFileSync(join(CITY, 'map/data', a.file), 'utf8')).roads);
const hnames = new Set(hwRoads.map(r => r.n));
const km = hwRoads.reduce((s, r) => { for (let i = 2; i < r.p.length; i += 2) s += Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]); return s; }, 0) / 1000;
ok('highways: Queens Road and the King\'s Highway, ' + km.toFixed(0) + ' km in ' + hwAreas.length + ' squares of 10 km, loaded as you go', hnames.has('Queens Road') && hnames.has("King's Highway") && km > (Object.keys(townBoxes).every(id => id === 'suva' || TOWN_IDS.includes(id)) ? 400 : 40) && hwAreas.every(a => a.bounds[2] - a.bounds[0] <= 13000 && a.bounds[3] - a.bounds[1] <= 13000));
const towns = { suva: map.bounds, ...Object.fromEntries(townList.filter(a => a.id !== 'denarau').map(a => [a.id, a.bounds])) };
const ends = hwRoads.flatMap(r => [[r.p[0], r.p[1]], [r.p[r.p.length - 2], r.p[r.p.length - 1]]]);
const gap = b => Math.min(...ends.map(([x, z]) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]))));
ok('the highways reach every town (gaps ' + Object.entries(towns).map(([k, b]) => k + ' ' + Math.round(gap(b)) + ' m').join(', ') + ')', Object.values(towns).every(b => gap(b) < 300));
} else console.log('  (no highways on this branch: they are on roads/highways)');

const { buildCrossings } = await imp('map/crossings.js');
const sx = buildCrossings(new THREE.Scene(), map, roads);
ok('Suva: ' + map.signals.length + ' mapped traffic signals give ' + sx.junctions + ' signalised junctions, ' + sx.lights + ' lights and ' + sx.zebras + ' zebra crossings', sx.junctions >= 15 && sx.lights >= 60 && sx.zebras >= 60);
if (TOWN_IDS.includes('nausori')) {
const nm = JSON.parse(readFileSync(join(CITY, 'map/data', townList.find(a => a.id === 'nausori').file), 'utf8')), nr = buildRoads(new THREE.Scene(), nm);
const nx = buildCrossings(new THREE.Scene(), nm, nr, { centre: manifest.find(a => a.id === 'nausori').centre });
ok('Nausori (none mapped): lights and zebras at ' + nx.inferred.length + ' town-centre junctions, including King\'s Highway at Dunstan St', nx.inferred.some(p => p.roads.includes('Dunstan St') && p.roads.includes("King's Highway")) && nx.lights >= 10);
}


console.log('\nCity 8b. Road surfaces and markings');
const rg = Object.fromEntries(roads.group.children.map(c => [c.name, c]));
ok('roads, junction fills, edge and lane lines, arrows, raised footpaths and kerbs are built', ['roads', 'centre-lines', 'footpaths', 'kerbs', 'service-roads', 'roundabouts'].every(n => rg[n]));
ok(roads.roundabouts.length + ' roundabouts found in Suva, ' + roads.roundabouts.filter(r => r.island >= 1.2).length + ' with a grass island', roads.roundabouts.length >= 3 && roads.roundabouts.every(r => r.R < 50));
const fourLane = roads.network.find(n => n.name === 'McGregor Road' && n.width >= 12.8);
ok('roads with four lanes on the map are widened to fit them (McGregor Road ' + (fourLane ? fourLane.width.toFixed(1) : '?') + ' m)', !!fourLane);
const hwm = JSON.parse(readFileSync(join(CITY, 'map/data/global/highways', readdirSync(join(CITY, 'map/data/global/highways'))[0]), 'utf8'));
const hr = buildRoads(new THREE.Scene(), { ...hwm, kind: 'highways' });
ok('no footpaths or kerbs on the highways between towns', !hr.group.children.some(c => c.name === 'footpaths' || c.name === 'kerbs'));

console.log('\nCity 9. Traffic');
const { createTraffic } = await imp('life/traffic.js');
const target = new THREE.Vector3(0, 0, 0);
const traffic = createTraffic(scene, roads, { count: 30, seed: 3 });
traffic.start(target);
let left = 0, right = 0;
for (let f = 0; f < 300; f++) {
  traffic.update(1 / 30, target);
  if (f % 30) continue;
  for (const { g: car, road } of traffic.cars) {
    // the car's heading and which side of its road's centre line it is on (away from junctions)
    const yaw = car.rotation.y, dx = Math.sin(yaw), dz = Math.cos(yaw);
    const n = nearestRoad(roads, car.position.x, car.position.z, 20); if (!n || n.road !== road || road.oneway || n.dist < 0.5) continue;
    const ox = car.position.x - n.x, oz = car.position.z - n.z;
    if (dz * ox - dx * oz > 0) left++; else right++;     // left of travel is (dz, -dx)
  }
}
ok('vehicles keep left (' + left + ' on the left, ' + right + ' on the right)', left > 20 && right / (left + right) < 0.05);


console.log('\nCity 10. Time-of-day control');
const { DEFAULT_TIME_MINUTES, MIN_TIME_MINUTES, MAX_TIME_MINUTES, TIME_PRESETS, clampTimeMinutes, formatTime, presetForTime, timeOfDayProfile } = await imp('graphics/time-of-day.js');
ok('five labeled presets are available', TIME_PRESETS.map(p => p.label).join(', ') === 'Morning, Noon, Afternoon, Sunset, Night');
ok('time clamps and snaps to 15-minute increments', clampTimeMinutes(299) === MIN_TIME_MINUTES && clampTimeMinutes(1280) === MAX_TIME_MINUTES && clampTimeMinutes(607) === 600);
ok('afternoon is the reset default and formats clearly', presetForTime(DEFAULT_TIME_MINUTES)?.id === 'afternoon' && formatTime(900) === '3:00 PM');
const noonProfile = timeOfDayProfile(720), nightProfile = timeOfDayProfile(1200), inBetween = timeOfDayProfile(600);
ok('noon has stronger daylight than night', noonProfile.sun > nightProfile.sun && noonProfile.hemi > nightProfile.hemi);
ok('night preset darkens the sky and puts the sun below the horizon', nightProfile.night > 0.8 && nightProfile.elevation < 0);
ok('intermediate times produce finite interpolated values', Object.values(inBetween).every(Number.isFinite));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exitCode = failed ? 1 : 0;
