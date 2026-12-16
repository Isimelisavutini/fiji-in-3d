/*
  Checks for the flood layer's fill (city/world/flood/grid.js) on a made-up valley:
  a river down the middle, a low floodplain beside it, a ridge, and a hollow behind the ridge.
*/
import { sampleGround, seedCells, baseLevel, fill, currents, edgeMask, riseFor } from '../city/world/flood/grid.js';

let passed = 0, failed = 0;
const ok = (label, cond, detail = '') => {
  if (cond) { passed++; console.log('  pass ', label); }
  else { failed++; console.error('  FAIL ', label, detail ? '— ' + detail : ''); }
};

console.log('Flood layer fill');

// 40 x 40 cells of 10 m. Ground rises 0.1 m per cell away from the river at x = 200 m,
// a ridge (8 m) at x = 300 m, and a hollow (1 m) behind it at x = 340 m. The whole valley also
// falls 0.05 m per cell towards z = 0, so the current should run towards -z and away from the banks.
const N = 40, CELL = 10;
const ground = (x, z) => {
  const i = x / CELL, j = z / CELL;
  if (Math.abs(x - 300) < 15) return 8;
  if (Math.abs(x - 340) < 15) return 1;
  return 1 + Math.abs(i - 20) * 0.1 + j * 0.05;
};
const h = sampleGround(ground, 0, 0, CELL, N);
const seeds = seedCells([[{ x: 205, z: 0 }, { x: 205, z: 400 }]], 0, 0, CELL, N);
const idx = (x, z) => Math.floor(z / CELL) * N + Math.floor(x / CELL);

ok('the river line marks a column of seed cells', seeds[idx(205, 5)] === 1 && seeds[idx(205, 395)] === 1 && seeds[idx(105, 200)] === 0);
ok('rain turns into a rise: none for 0 mm, 1.2 m for 100 mm', riseFor(0) === 0 && Math.abs(riseFor(100) - 1.2) < 1e-9);
const base = baseLevel(h, seeds, N);
ok('the normal river level is about the ground along the river', base > 1 && base < 3, String(base));

const low = fill(h, seeds, N, base + 0.3), high = fill(h, seeds, N, base + 3);
ok('a small rise floods less than a big one', low.count > 0 && high.count > low.count, low.count + ' < ' + high.count);
ok('ground beside the river goes under before ground further away',
  high.wet[idx(215, 200)] === 1 && (low.wet[idx(215, 100)] === 1 || low.wet[idx(205, 100)] === 1) && low.wet[idx(105, 100)] === 0);
ok('the hollow behind the ridge stays dry while the ridge holds', high.wet[idx(340, 100)] === 0);
const over = fill(h, seeds, N, 9);
ok('once the water tops the ridge the hollow fills too', over.wet[idx(340, 100)] === 1);
ok('depth is the water level less the ground', Math.abs(high.depth[idx(205, 100)] - (base + 3 - h[idx(205, 100)])) < 1e-4);

const flow = currents(h, high.wet, high.depth, N, CELL);
const k = idx(215, 200);
ok('the current runs downhill (towards z = 0) in the flooded valley', flow.vz[k] < 0, String(flow.vz[k]));
ok('dry cells (the ridge) have no current', high.wet[idx(300, 200)] === 0 && flow.vx[idx(300, 200)] === 0 && flow.vz[idx(300, 200)] === 0);
const mask = edgeMask(high.wet, N);
ok('the edge mask reaches one cell past the water', mask[idx(205, 100)] === 255 && mask.some((v, m) => v === 255 && !high.wet[m]));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
