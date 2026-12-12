/*
  Checks for Overture Maps Foundation Fiji layers (Places & Main-Road Bridges) and fetcher tool.
*/
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
let failed = 0;

function ok(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log('  pass ', label);
  } else {
    failed++;
    console.error('  FAIL ', label, detail ? `— ${detail}` : '');
  }
}

console.log('Overture Maps Fiji layers (Places & Main-Road Bridges)');

const toolPath = join(ROOT, 'tools/fetch-overture.py');
const placesPath = join(ROOT, 'city/map/data/global/overture-places.json');
const bridgesPath = join(ROOT, 'city/map/data/global/overture-main-bridges.json');
const mainBridgesPath = join(ROOT, 'city/map/data/global/main-road-bridges.json');

ok('fetch-overture.py and generated Overture JSON layers exist',
  existsSync(toolPath) && existsSync(placesPath) && existsSync(bridgesPath));

const placesData = JSON.parse(readFileSync(placesPath, 'utf8'));
ok('Overture Places credits Overture Maps Foundation under CDLA-Permissive-2.0',
  /Overture Maps Foundation/.test(placesData.source) && /CDLA-Permissive-2\.0/.test(placesData.license));

ok('Overture Places covers all 13 Viti Levu towns with >2000 high-confidence entries',
  placesData.places.length >= 2000 &&
  Object.keys(placesData.summary.byTown).length === 13 &&
  placesData.places.every(p => p.confidence >= 0.7 && Number.isFinite(p.x) && Number.isFinite(p.z)),
  `total=${placesData.places.length}, towns=${Object.keys(placesData.summary.byTown).length}`);

const bridgesData = JSON.parse(readFileSync(bridgesPath, 'utf8'));
ok('Overture Main Bridges contains >100 explicit trunk/primary is_bridge spans',
  bridgesData.bridges.length >= 100 &&
  (bridgesData.summary.byClass.trunk || 0) >= 80 &&
  bridgesData.bridges.every(b => Number.isFinite(b.x) && Number.isFinite(b.z) && b.lengthM >= 0),
  JSON.stringify(bridgesData.summary));

const mainBridges = JSON.parse(readFileSync(mainBridgesPath, 'utf8'));
ok('main-road-bridges.json cross-references Overture is_bridge spans',
  mainBridges.summary.overtureMainBridges === bridgesData.bridges.length &&
  mainBridges.summary.overtureMatched >= 40,
  `overtureMainBridges=${mainBridges.summary.overtureMainBridges}, matched=${mainBridges.summary.overtureMatched}`);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
