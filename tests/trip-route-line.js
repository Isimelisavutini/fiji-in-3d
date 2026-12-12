/*
  Checks for drawing a route in the 3D world (city/trip/route-geometry.js, issue #44). Run:  node tests/trip-route-line.js
  The drawing itself (route-line.js) needs a browser; these check the shape it is built from.
*/
import { readFileSync } from 'node:fs';
import { densify, ribbonArrays, routeBounds, fitView } from '../city/trip/route-geometry.js';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const near = (a, b, e = 1e-3) => Math.abs(a - b) < e;

console.log('\nTrips: following the hills');
const L = [{ x: 0, z: 0 }, { x: 100, z: 0 }, { x: 100, z: 50 }];
const d = densify(L, 10);
const gaps = d.slice(1).map((p, i) => Math.hypot(p.x - d[i].x, p.z - d[i].z));
ok('no gap longer than the step', Math.max(...gaps) <= 10 + 1e-9, Math.max(...gaps));
ok('every road corner is kept', L.every(c => d.some(p => p.x === c.x && p.z === c.z)));
ok('the length is unchanged', near(gaps.reduce((a, b) => a + b, 0), 150));
ok('repeated and broken points are dropped', densify([{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: NaN, z: 1 }, { x: 5, z: 0 }], 10).length === 2);

console.log('\nTrips: the band');
const ground = (x, z) => x * 0.1 + z * 0.01;        // a gentle slope
const r = ribbonArrays(d, ground);
ok('two corners per point', r.position.length === d.length * 6 && r.side.length === d.length * 4);
ok('two triangles per stretch', r.index.length === (d.length - 1) * 6);
ok('every point sits on the ground under it', d.every((p, i) => near(r.position[i * 6 + 1], ground(p.x, p.z))));
ok('distance along the route ends at the route length', near(r.along[r.along.length - 1], 150) && near(r.length, 150));
ok('the band is square to the road on a straight', near(r.side[2 * 2], 0) && near(Math.abs(r.side[2 * 2 + 1]), 1));
const corner = d.findIndex(p => p.x === 100 && p.z === 0);
const cs = Math.hypot(r.side[corner * 4], r.side[corner * 4 + 1]);
ok('a right-angle corner is mitred so both stretches keep their width', near(cs, Math.SQRT2), cs);
const hair = ribbonArrays([{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 0.01 }]);
ok('a hairpin never makes a spike', Math.hypot(hair.side[4], hair.side[5]) <= 4 + 1e-6);
ok('the two edges sit either side of the centre', near(r.side[0], -r.side[2]) && near(r.side[1], -r.side[3]));
ok('a single point makes no triangles', ribbonArrays([{ x: 1, z: 1 }]).index.length === 0);

console.log('\nTrips: fitting the camera');
ok('the box around the route', JSON.stringify(routeBounds(L)) === '[0,0,100,50]');
ok('no points, no box', routeBounds([]) === null && fitView(null) === null);
const wide = fitView([0, 0, 1000, 400]);
ok('a town trip is seen whole from its middle', wide.whole && wide.target.x === 500 && wide.target.z === 200 && wide.dist >= 1000, JSON.stringify(wide));
const phone = fitView([0, 0, 1000, 400], { narrow: true });
ok('on a phone the camera stands further back and aims nearer, above the sheet', phone.dist > wide.dist && phone.target.x > 500 && phone.target.z > 200, JSON.stringify(phone));
const short = fitView([0, 0, 20, 10]);
ok('a very short trip is not zoomed in too close', short.dist >= 180);
const long = fitView([-150000, -20000, 0, 0], { start: { x: 0, z: 0 } });
ok('Suva to Nadi starts at the beginning, close enough to see the roads', !long.whole && long.target.x === 0 && long.dist <= 3400, JSON.stringify(long));

console.log('\nTrips: the page');
const html = readFileSync(new URL('../city/index.html', import.meta.url), 'utf8');
ok('the city page loads the route line after the trip panel', html.indexOf('trip/route-line.js') > html.indexOf('trip/panel.js'));
const src = readFileSync(new URL('../city/trip/route-line.js', import.meta.url), 'utf8');
ok('the line listens for trip-route and trip-clear', src.includes("'trip-route'") && src.includes("'trip-clear'"));
ok('the line works with the logarithmic depth buffer', src.includes('logdepthbuf_vertex') && src.includes('logdepthbuf_fragment'));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
