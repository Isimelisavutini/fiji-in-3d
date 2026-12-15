/*
  Checks for real road widths, painted markings and traffic-light stop lines (issue #113).
*/
import { readFileSync } from 'node:fs';
import * as THREE from '../city/shared/three.js';
import { parseWidth, roadWidth, widthSource } from '../city/map/road-width.js';
import { barEnds } from '../city/map/road-markings.js';
import { buildRoads } from '../city/map/roads.js';
import { buildCrossings } from '../city/map/crossings.js';

let passed = 0, failed = 0;
const ok = (label, cond) => { cond ? passed++ : failed++; console.log((cond ? '  pass  ' : '  FAIL  ') + label); };

console.log('Road widths');
ok('a measured OSM width wins over lanes', roadWidth({ t: 'primary', l: 4, width: '11.5' }) === 11.5 && widthSource({ t: 'primary', width: '11.5' }) === 'osm');
ok('a street override is reported as a measurement', widthSource({ t: 'primary', width: 14, ws: 'override' }) === 'override');
ok('lanes x 3.2 m when no width is mapped', roadWidth({ t: 'primary', l: 4 }) === 12.8 && widthSource({ t: 'primary', l: 4 }) === 'lanes');
ok('class default when nothing is mapped', widthSource({ t: 'residential' }) === 'class');
ok('feet are converted', Math.abs(parseWidth('30 ft') - 9.144) < 1e-9);

console.log('Stop and give-way lines (Fiji keeps left)');
{
  // heading north (-z): the driver's left is west (-x)
  const [a, b] = barEnds(0, 0, 0, -1, 8, false);
  ok('two-way: the line runs from the centre to the left kerb', Math.abs(a.x + 0.15) < 1e-9 && Math.abs(b.x + 3.7) < 1e-9);
  const [c, d] = barEnds(0, 0, 0, -1, 8, true);
  ok('one-way: the line spans the whole road', Math.abs(c.x - 3.7) < 1e-9 && Math.abs(d.x + 3.7) < 1e-9);
}

console.log('Suva');
const map = JSON.parse(readFileSync(new URL('../Divisions/central/city/suva/map.json', import.meta.url)));
ok('roads refreshed from OSM with signs: ' + (map.stops || []).length + ' stop, ' + (map.giveWays || []).length + ' give way', Array.isArray(map.stops) && Array.isArray(map.giveWays) && /OpenStreetMap/.test(map.roadsSource));
ok('stop and give-way signs carry a unit travel direction', [...map.stops, ...map.giveWays].every(s => Math.abs(Math.hypot(s.dx, s.dz) - 1) < 0.01));
ok('clearway route (McGregor Road, Bau Street, Rewa Street) is marked', ['McGregor Road', 'Bau Street', 'Rewa Street'].every(n => map.roads.some(r => r.n === n && r.cw)));
const scene = new THREE.Scene(), roads = buildRoads(scene, map);
const mesh = name => roads.group.getObjectByName(name);
ok('clearway lines are drawn in yellow', !!mesh('clearway-lines') && mesh('clearway-lines').material.color.getHexString() !== 'ffffff');
{
  // an unpainted road gets no lines: lines with and without the flag differ
  const um = map.roads.filter(r => r.um && r.t !== 'service');
  const count = m => { const s = new THREE.Scene(), r = buildRoads(s, m); return r.group.getObjectByName('centre-lines')?.geometry.attributes.position.count || 0; };
  const sample = { ...map, roads: um.map(r => ({ ...r, l: 2 })) };
  ok(um.length + ' roads mapped with no painted lines get none', um.length > 0 && count(sample) === 0 && count({ ...map, roads: um.map(({ um: _, ...r }) => ({ ...r, l: 2, t: 'primary' })) }) > 0);
}
const x = buildCrossings(new THREE.Scene(), map, roads);
ok('every signalised junction approach has a stop line (' + x.stopLines + ' lines, ' + x.lights + ' lights)', x.stopLines >= x.junctions * 2);
ok('stop and give-way signs get their lines (' + x.stopSigns + ' stop, ' + x.giveWaySigns + ' give way)', x.stopSigns >= 2 && x.giveWaySigns >= 2);
ok('the network reports where each width came from', roads.network.every(r => ['osm', 'override', 'lanes', 'class'].includes(r.widthSource)));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
