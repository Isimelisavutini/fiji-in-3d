/*
  Tests for the real-data Fiji flood layer:
    1. Real datasets integrity (FMS 25 Viti Levu stations, verified events, Sentinel-1 TC Cody SAR,
       UNOSAT RADARSAT-2 TC Winston SAR)
    2. Sloped HAND + multi-gauge IDW water surface elevation (upstream > downstream, coastal tide taper)
    3. Hydraulically connected flood fill (ridge protection + overtopping) & SAR satellite fusion
    4. Manning currents, ARR H1-H6 hazard classification, and RGBA shader texture packing
*/
import fs from 'node:fs';
import {
  sampleGround,
  seedCells,
  computeDrainage,
  gaugeStageAt,
  computeFloodGrid,
  currents,
  hazardClass,
  packWaterTexture,
} from '../city/world/flood/grid.js';
import {
  decodeSarBitmask,
  sampleSarMask,
  resolveStationStages,
  nearestStation,
} from '../city/world/flood/data.js';

let passed = 0, failed = 0;
const ok = (label, cond, detail = '') => {
  if (cond) { passed++; console.log('  pass ', label); }
  else { failed++; console.error('  FAIL ', label, detail ? '— ' + detail : ''); }
};

console.log('Real-data Fiji flood layer');

// 1. Authoritative datasets on disk
const fmsDoc = JSON.parse(fs.readFileSync('city/map/data/global/flood/fms-stations.json', 'utf8'));
const eventsDoc = JSON.parse(fs.readFileSync('city/map/data/global/flood/events.json', 'utf8'));
const codyRaw = JSON.parse(fs.readFileSync('city/map/data/global/flood/sar-tc-cody-2022-ba.json', 'utf8'));
const winstonRaw = JSON.parse(fs.readFileSync('city/map/data/global/flood/sar-tc-winston-2016-rewa.json', 'utf8'));

ok('FMS station catalog has >= 20 real Viti Levu gauges', fmsDoc.stations.length >= 20, String(fmsDoc.stations.length));
const nadiBridge = fmsDoc.stations.find(s => s.id === 62);
const votualevu = fmsDoc.stations.find(s => s.id === 79);
const fscBa = fmsDoc.stations.find(s => s.id === 56);
const waimanu = fmsDoc.stations.find(s => s.id === 80);
ok('Key FMS gauges present with Alert < Warning thresholds',
  nadiBridge && votualevu && fscBa && waimanu &&
  nadiBridge.alertM === 2.5 && nadiBridge.warningM === 3.5 &&
  votualevu.alertM < votualevu.warningM && fscBa.alertM < fscBa.warningM
);

ok('Verified events include live, official FMS thresholds, historical floods, and SAR layers',
  eventsDoc.events.some(e => e.id === 'live') &&
  eventsDoc.events.some(e => e.id === 'fms-alert') &&
  eventsDoc.events.some(e => e.id === 'fms-warning') &&
  eventsDoc.events.some(e => e.id === 'hist-2017-feb') &&
  eventsDoc.events.some(e => e.id === 'hist-2012-mar') &&
  eventsDoc.events.some(e => e.id === 'sar-2022-cody') &&
  eventsDoc.events.some(e => e.id === 'sar-2016-winston')
);

const codySar = await decodeSarBitmask(codyRaw);
const winstonSar = await decodeSarBitmask(winstonRaw);
let codyWet = 0, winstonWet = 0;
for (let i = 0; i < codySar.mask.length; i++) codyWet += codySar.mask[i];
for (let i = 0; i < winstonSar.mask.length; i++) winstonWet += winstonSar.mask[i];
ok('Sentinel-1 TC Cody (Ba) 10 m SAR decodes to real observed flood pixels', codyWet === codyRaw.wetPixels && codyWet > 1000, `${codyWet}`);
ok('UNOSAT RADARSAT-2 TC Winston (Rewa) SAR decodes to real observed flood pixels', winstonWet === winstonRaw.wetPixels && winstonWet > 5000, `${winstonWet}`);

// Station stage resolution
const evWarn = eventsDoc.events.find(e => e.id === 'fms-warning');
const ev2017 = eventsDoc.events.find(e => e.id === 'hist-2017-feb');
const warnStages = resolveStationStages(evWarn, fmsDoc.stations, 0);
const st2017 = resolveStationStages(ev2017, fmsDoc.stations, 0);
const nbWarn = warnStages.find(s => s.id === 62);
const nb2017 = st2017.find(s => s.id === 62);
ok('FMS Warning sets Nadi Bridge to exact official 3.50 m warning threshold', nbWarn.stageM === 3.5 && nbWarn.stateLabel === 'WARNING');
ok('Feb 2017 Bulletin #27 sets Nadi Bridge to recorded 5.33 m peak', nb2017.stageM === 5.33 && nb2017.basis === 'Recorded peak');
ok('Nearest gauge lookup finds Nadi Bridge near Nadi Town', nearestStation(st2017, -107601, -37676)?.station.id === 62);

// 2. Sloped river valley hydrology & HAND test
// 48 x 48 grid, 20 m cells (960 m x 960 m).
// Sea along z < 40 m (h = -2 m). River runs down x = 480 m, climbing from 0.5 m at z = 40 m
// to 14 m at z = 960 m. Valley rises sideways away from the river, with a ridge (22 m) at x = 700 m
// and a low hollow (2 m) behind it at x = 820 m.
const N = 48, CELL = 20;
const ground = (x, z) => {
  if (z < 40) return -2;
  const riverBed = 0.5 + ((z - 40) / 920) * 13.5;
  if (Math.abs(x - 700) < 35) return 22;
  if (Math.abs(x - 820) < 40) return 2;
  return riverBed + Math.abs(x - 480) * 0.015;
};
const h = sampleGround(ground, 0, 0, CELL, N);
const seeds = seedCells([[{ x: 480, z: 20 }, { x: 480, z: 950 }]], 0, 0, CELL, N);
const idx = (x, z) => Math.floor(z / CELL) * N + Math.floor(x / CELL);

const { drainElev, seaDist } = computeDrainage(h, seeds, N, CELL);
ok('HAND drainage elevation slopes upward upstream along the valley',
  drainElev[idx(480, 860)] > drainElev[idx(480, 200)] + 6,
  `up=${drainElev[idx(480, 860)].toFixed(1)} down=${drainElev[idx(480, 200)].toFixed(1)}`
);
ok('Sea distance increases inland from the coast', seaDist[idx(480, 800)] > seaDist[idx(480, 120)]);

const testStations = [
  { id: 1, name: 'Downstream', x: 480, z: 200, alertM: 2.5, warningM: 3.5, stageM: 0.6 },
  { id: 2, name: 'Upstream',   x: 480, z: 800, alertM: 4.0, warningM: 5.5, stageM: 0.9 },
];
const normalGrid = computeFloodGrid({ h, seeds, x0: 0, z0: 0, cell: CELL, n: N, stations: testStations, tideM: 0.8 });
const floodStations = [
  { id: 1, name: 'Downstream', x: 480, z: 200, alertM: 2.5, warningM: 3.5, stageM: 5.3 },
  { id: 2, name: 'Upstream',   x: 480, z: 800, alertM: 4.0, warningM: 5.5, stageM: 7.4 },
];
const floodGrid = computeFloodGrid({ h, seeds, x0: 0, z0: 0, cell: CELL, n: N, stations: floodStations, tideM: 2.1 });

ok('Normal live river stage produces far less inundation than a major flood',
  floodGrid.count > normalGrid.count * 2,
  `normal=${normalGrid.count}, flood=${floodGrid.count}`
);
ok('Flood water surface slopes continuously downstream toward the coastal tide',
  floodGrid.wse[idx(480, 840)] > floodGrid.wse[idx(480, 300)] + 4 &&
  floodGrid.wse[idx(480, 60)] < 4.5,
  `up=${floodGrid.wse[idx(480, 840)].toFixed(1)} mid=${floodGrid.wse[idx(480, 300)].toFixed(1)} coast=${floodGrid.wse[idx(480, 60)].toFixed(1)}`
);
ok('Hollow behind the 22 m ridge stays dry while the ridge holds', floodGrid.wet[idx(820, 500)] === 0);
ok('Open ocean cells are not counted as flooded land', floodGrid.wet[idx(200, 10)] === 0);

// 3. SAR satellite fusion test
const sarGrid = computeFloodGrid({
  h, seeds, x0: 0, z0: 0, cell: CELL, n: N, stations: testStations, tideM: 0.8,
  sarBounds: [100, 300, 320, 520],
  sarSampler: (x, z) => (x >= 180 && x <= 260 && z >= 360 && z <= 460) ? 1 : 0,
});
ok('SAR satellite observations directly force observed wet pixels inside footprint',
  sarGrid.sarCoveredCount > 0 && sarGrid.wet[idx(220, 410)] === 1 && sarGrid.observed[idx(220, 410)] === 1 && sarGrid.depth[idx(220, 410)] >= 0.35
);

// 4. Manning currents, ARR hazard classes & shader texture packing
const flow = currents(h, floodGrid.wse, floodGrid.wet, floodGrid.depth, N, CELL);
ok('Currents flow downhill toward the coast (-z) along the sloped water surface',
  flow.vz[idx(480, 500)] < -0.1,
  `vz=${flow.vz[idx(480, 500)].toFixed(3)}`
);
ok('Dry ridge has zero current velocity', flow.vx[idx(700, 500)] === 0 && flow.vz[idx(700, 500)] === 0);

ok('ARR hazard classification covers DRY and H1–H6',
  hazardClass(0, 0).code === 'DRY' &&
  hazardClass(0.2, 0.4).code === 'H1' &&
  hazardClass(0.45, 0.5).code === 'H2' &&
  hazardClass(1.0, 0.4).code === 'H3' &&
  hazardClass(1.6, 0.5).code === 'H4' &&
  hazardClass(2.8, 1.0).code === 'H5' &&
  hazardClass(4.5, 2.0).code === 'H6'
);

const tex = packWaterTexture(floodGrid.wet, floodGrid.depth, flow.vx, flow.vz, floodGrid.observed, N);
const wetOffset = idx(480, 500) * 4;
ok('RGBA shader texture packs positive depth and full alpha on wet cells',
  tex.length === N * N * 4 && tex[wetOffset] > 0 && tex[wetOffset + 3] === 255
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
