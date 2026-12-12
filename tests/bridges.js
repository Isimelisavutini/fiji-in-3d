/*
  Checks for Viti Levu main-road bridges inventory and interactive web explorer.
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

console.log('Main-road bridges inventory & web explorer');

const jsonPath = join(ROOT, 'city/map/data/global/main-road-bridges.json');
const docPath = join(ROOT, 'docs/main-road-bridges.md');
const explorerFiles = [
  'city/bridges/index.html',
  'city/bridges/bridges.css',
  'city/bridges/bridges.js',
  'tools/audit-main-road-bridges.mjs',
];

ok('inventory JSON, Markdown report, audit script and explorer files exist',
  existsSync(jsonPath) && existsSync(docPath) && explorerFiles.every(f => existsSync(join(ROOT, f))));

const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
ok('inventory credits OpenStreetMap (ODbL) and scopes to Viti Levu main roads',
  /OpenStreetMap/.test(data.attribution) && /main roads/i.test(data.scope));

ok('town/city main-road bridges include all 36 mapped entries (18 Central, 18 Western)',
  data.summary.townBridges === 36 && data.summary.centralTown === 18 && data.summary.westernTown === 18,
  JSON.stringify(data.summary));

ok('inter-town main-highway waterway crossings cover Queens Road, King\'s Highway and Princes Road',
  data.summary.highwayCrossings >= 100 &&
  data.summary.byHighway['Queens Road'] >= 40 &&
  data.summary.byHighway["King's Highway"] >= 55 &&
  data.summary.byHighway['Princes Road'] >= 8,
  JSON.stringify(data.summary.byHighway));

const validStatuses = new Set(['modelled', 'planned', 'unmodelled']);
const ids = new Set();
let allValid = true;
for (const b of data.bridges) {
  if (!b.id || ids.has(b.id) || !b.name || !b.corridor || !['central', 'western'].includes(b.division) ||
      !validStatuses.has(b.status) || !Number.isFinite(b.x) || !Number.isFinite(b.z) ||
      !Number.isFinite(b.lat) || !Number.isFinite(b.lon)) {
    allValid = false;
    break;
  }
  ids.add(b.id);
}
ok(`all ${data.bridges.length} bridge entries have unique IDs, valid coordinates, division and status`, allValid);

ok('key iconic main-road bridges are present (Rewa Bridge, Melrose Bridge, Denarau Island Bridge)',
  data.bridges.some(b => /Rewa Bridge/i.test(b.name)) &&
  data.bridges.some(b => /Melrose Bridge/i.test(b.name)) &&
  data.bridges.some(b => /Denarau Island Bridge/i.test(b.name)));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
