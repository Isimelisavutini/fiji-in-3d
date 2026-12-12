/*
  Checks for the route finder (city/trip/router.js, routing-graph.js, issue #40). Run:  node tests/router.js
  Small hand-made road networks, offline. Coordinates are game metres: x east, z SOUTH (map/projection.js).
*/
import { readFileSync } from 'node:fs';
import { compileGraph, loadGraph, ONEWAY, NO_CAR, NO_FOOT, URBAN } from '../city/trip/routing-graph.js';
import { route, snap } from '../city/trip/router.js';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const near = (a, b, e = 0.5) => Math.abs(a - b) <= e;
const names = r => r.stretches.map(s => s.name).join(' > ');
const P = (x, z) => ({ x, z });

/*
  A town block, 100 m squares (z grows SOUTH):
      A(0,0) ---- B(100,0) ---- C(200,0)
        |           |             |
      D(0,100) -- E(100,100) -- F(200,100)
  plus G(400,0) - H(400,100) far east joined by a fast highway C-G-H-F? (see below)
*/
const grid = (extra = {}) => ({
  nodes: [['A', 0, 0], ['B', 100, 0], ['C', 200, 0], ['D', 0, 100], ['E', 100, 100], ['F', 200, 100], ...(extra.nodes || [])],
  ways: [
    ['A', 'B', 'residential', 'North Road', 0, 0, 1, []],
    ['B', 'C', 'residential', 'North Road', 0, 0, 2, []],
    ['D', 'E', 'residential', 'South Road', 0, 0, 3, []],
    ['E', 'F', 'residential', 'South Road', 0, 0, 4, []],
    ['A', 'D', 'residential', 'West Lane', 0, 0, 5, []],
    ['B', 'E', 'residential', 'Middle Street', 0, 0, 6, []],
    ['C', 'F', 'residential', 'East Lane', 0, 0, 7, []],
    ...(extra.ways || []),
  ],
  restrictions: extra.restrictions || [],
});

console.log('\nRoutes: the network');
const g0 = compileGraph([grid()]);
ok('nodes and roads are read', g0.nodeCount === 6 && g0.edgeCount === 7);
ok('road length follows its bends', (() => { const g = compileGraph([{ nodes: [['a', 0, 0], ['b', 100, 0]], ways: [['a', 'b', 'track', '', 0, 0, 1, [50, 50]]] }]); return near(g.length[0], 2 * Math.hypot(50, 50), 0.01); })());
ok('Fiji speeds: residential 30, town cap 50, maxspeed wins', (() => {
  const g = compileGraph([{ nodes: [['a', 0, 0], ['b', 1, 0]], ways: [['a', 'b', 'residential', '', 0, 0, 1, []], ['a', 'b', 'trunk', '', URBAN, 0, 2, []], ['a', 'b', 'trunk', '', 0, 0, 3, []], ['a', 'b', 'trunk', '', URBAN, 60, 4, []]] }]);
  return near(g.speed[0] * 3.6, 30, 0.01) && near(g.speed[1] * 3.6, 50, 0.01) && near(g.speed[2] * 3.6, 80, 0.01) && near(g.speed[3] * 3.6, 60, 0.01);
})());

console.log('\nRoutes: snapping the ends');
const s = snap(g0, P(40, 7), 'drive');
ok('a point beside a road lands on it, mid-street', s && s.e === 0 && near(s.x, 40) && near(s.z, 0) && near(s.t, 0.4, 0.001), JSON.stringify(s));
const r1 = route(g0, { from: P(30, -5), to: P(70, 5), mode: 'drive' }).routes[0];
ok('a trip along one street starts and ends mid-street', r1 && near(r1.distance_m, 40) && near(r1.points[0].x, 30) && near(r1.points[r1.points.length - 1].x, 70), JSON.stringify(r1?.points));
const far = route(g0, { from: P(30, 0), to: P(5000, 5000), mode: 'drive' });
ok('an end far from any road gives a plain reason', !far.routes.length && /destination is more than 500 m/.test(far.reason), far.reason);

console.log('\nRoutes: driving rules');
const plain = route(g0, { from: P(50, 0), to: P(150, 100), mode: 'drive' }).routes[0];
ok('a route is found with its distance', plain && near(plain.distance_m, 200), plain && plain.distance_m);
// one-way: Middle Street only southbound (B -> E)
const g1 = compileGraph([grid({ ways: [] })].map(f => { f.ways[5] = ['B', 'E', 'residential', 'Middle Street', ONEWAY, 0, 6, []]; return f; }));
const up = route(g1, { from: P(100, 90), to: P(100, 10), mode: 'drive' }).routes[0];
const northbound = r => r.points.some((p, i) => i && near(p.x, 100, 0.01) && near(r.points[i - 1].x, 100, 0.01) && p.z < r.points[i - 1].z - 0.01);
ok('cars never drive up a one-way the wrong way (they go round the block)', up && !northbound(up) && up.distance_m > 300, up && names(up));
const upWalk = route(g1, { from: P(100, 90), to: P(100, 10), mode: 'walk' }).routes[0];
ok('people walk either way along a one-way', upWalk && near(upWalk.distance_m, 80), upWalk && upWalk.distance_m);
// turn ban: no right turn from North Road (way 1, heading east) onto Middle Street (way 6) at B
const g2 = compileGraph([grid({ restrictions: [['B', 1, 6, 'no']] })]);
const banned = route(g2, { from: P(50, 0), to: P(100, 60), mode: 'drive' }).routes[0];
ok('a no-turn ban is obeyed', banned && !names(banned).match(/^North Road > Middle Street/), banned && names(banned));
ok('the ban is for cars only', near(route(g2, { from: P(50, 0), to: P(100, 60), mode: 'walk' }).routes[0].distance_m, 110));
const g3 = compileGraph([grid({ restrictions: [['B', 1, 2, 'only']] })]);
const only = route(g3, { from: P(50, 0), to: P(100, 60), mode: 'drive' }).routes[0];
ok('an only-straight-on rule is obeyed', only && !names(only).match(/^North Road > Middle Street/), only && names(only));
// left-hand traffic: from E heading north on Middle Street, F (east) is a right turn, D (west) a left turn
const leftRight = compileGraph([{ nodes: [['s', 0, 100], ['j', 0, 0], ['l', -100, 0], ['r', 100, 0]],
  ways: [['s', 'j', 'residential', 'Stem', 0, 0, 1, []], ['j', 'l', 'residential', 'West', 0, 0, 2, []], ['j', 'r', 'residential', 'East', 0, 0, 3, []]] }]);
const L = route(leftRight, { from: P(0, 90), to: P(-90, 0), mode: 'drive' }).routes[0];
const R = route(leftRight, { from: P(0, 90), to: P(90, 0), mode: 'drive' }).routes[0];
ok('same distance either way', near(L.distance_m, R.distance_m));
ok('turning right (across traffic, we drive on the left) takes longer than turning left', R.duration_s > L.duration_s + 3, `${L.duration_s.toFixed(1)} vs ${R.duration_s.toFixed(1)}`);
// fastest, not shortest: a fast bypass
const bypass = compileGraph([{ nodes: [['a', 0, 0], ['b', 1000, 0], ['m', 500, 400]],
  ways: [['a', 'b', 'track', 'Old Track', 0, 0, 1, []], ['a', 'm', 'trunk', 'Kings Road', 0, 0, 2, []], ['m', 'b', 'trunk', 'Kings Road', 0, 0, 3, []]] }]);
const fast = route(bypass, { from: P(0, 0), to: P(1000, 0), mode: 'drive' }).routes[0];
ok('driving takes the faster road, not the shortest', fast && fast.via[0] === 'Kings Road' && fast.distance_m > 1200, fast && names(fast));
const short = route(bypass, { from: P(0, 0), to: P(1000, 0), mode: 'walk' }).routes[0];
ok('walking takes the shortest way', short && near(short.distance_m, 1000), short && short.distance_m);
ok('times use the speed: 1.28 km of trunk road at 80 km/h, plus the bend', near(fast.duration_s, 2 * Math.hypot(500, 400) / (80 / 3.6), 20), fast.duration_s);

console.log('\nRoutes: who may go where');
const paths = compileGraph([{ nodes: [['a', 0, 0], ['b', 100, 0], ['c', 100, 300], ['d', 0, 300]],
  ways: [['a', 'b', 'footway', 'Seawall Walk', NO_CAR, 0, 1, []], ['b', 'c', 'residential', 'Side Road', 0, 0, 2, []], ['c', 'd', 'residential', 'Side Road', 0, 0, 3, []], ['d', 'a', 'motorway', 'Expressway', NO_FOOT, 0, 4, []]] }]);
const walkP = route(paths, { from: P(0, 10), to: P(100, 10), mode: 'walk' }).routes[0];
ok('walking uses the footpath and keeps off the motorway', walkP && /Seawall Walk/.test(names(walkP)) && !/Expressway/.test(names(walkP)), walkP && names(walkP));
const driveP = route(paths, { from: P(0, 10), to: P(100, 10), mode: 'drive' }).routes[0];
ok('driving keeps off the footpath', driveP && !/Seawall Walk/.test(names(driveP)), driveP && names(driveP));

console.log('\nRoutes: when there is no route');
const islands = compileGraph([{ nodes: [['a', 0, 0], ['b', 100, 0], ['c', 5000, 0], ['d', 5100, 0]],
  ways: [['a', 'b', 'residential', 'Viti Levu Road', 0, 0, 1, []], ['c', 'd', 'residential', 'Ovalau Road', 0, 0, 2, []]] }]);
const none = route(islands, { from: P(50, 0), to: P(5050, 0), mode: 'drive' });
ok('separate islands: no route, a plain reason', !none.routes.length && /different islands/.test(none.reason), none.reason);
const trap = compileGraph([{ nodes: [['a', 0, 0], ['b', 100, 0], ['c', 200, 0]],
  ways: [['a', 'b', 'residential', 'In Road', 0, 0, 1, []], ['c', 'b', 'residential', 'One Way', ONEWAY, 0, 2, []]] }]);
const trapped = route(trap, { from: P(50, 0), to: P(180, 0), mode: 'drive' });
ok('a one-way trap says it is the one-ways', !trapped.routes.length && /One-way/.test(trapped.reason), trapped.reason);
ok('U-turn at a dead end is allowed (back out of a cul-de-sac)', !!route(trap, { from: P(150, 0), to: P(50, 0), mode: 'drive' }).routes[0]);

console.log('\nRoutes: alternatives and stops on the way');
const alts = route(g0, { from: P(0, 50), to: P(200, 50), mode: 'drive' }).routes;
ok('up to 2 other routes, each different', alts.length >= 2 && alts.length <= 3, alts.map(names).join(' | '));
ok('alternatives are not much slower than the best (under 1.4x)', alts.every(r => r.duration_s <= alts[0].duration_s * 1.4 + 1e-6));
ok('the first route is the fastest', alts.every(r => r.duration_s >= alts[0].duration_s - 1e-6));
const viaR = route(g0, { from: P(0, 50), to: P(200, 50), mode: 'drive', via: [P(100, 100)] });
ok('a stop on the way is passed through', viaR.routes.length === 1 && viaR.routes[0].points.some(p => near(p.x, 100, 1) && near(p.z, 100, 1)), JSON.stringify(viaR.routes[0]?.points));
ok('every route gives road names along the way', alts[0].via.length > 0 && alts[0].stretches.every(s => s.distance_m > 0));

console.log('\nRoutes: reading the files (#39 format)');
const fixture = new URL('./fixtures/routing/', import.meta.url);
const gf = await loadGraph(fixture.href, async url => JSON.parse(readFileSync(new URL(url))));
ok('tiles that share a junction join up', gf.nodeCount === 4 && gf.edgeCount === 3);
const across = route(gf, { from: P(10, 0), to: P(204, 45), mode: 'drive' }).routes[0];
ok('a route runs across tiles and round the bend', across && /West Street > East Street > Bend Road/.test(names(across)), across && names(across));
ok('an unknown file format is refused', await loadGraph(fixture.href, async () => ({ format: 'x', files: [] })).then(() => false, () => true));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
