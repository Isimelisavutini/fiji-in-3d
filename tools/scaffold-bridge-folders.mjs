#!/usr/bin/env node
/*
  Scaffolds individual bridge folders (<bridge-slug>/site.js + model.js) and bridges/index.js
  inside each location under Divisions/<division>/<city|towns>/<placeId>/bridges/ for every
  main-road bridge identified in city/map/data/global/main-road-bridges.json.
  Preserves any existing custom bridge folders (e.g. Suva's nabukalou-creek, vatuwaqa-bridge,
  walubay-bridge).
*/
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_PATH = join(ROOT, 'city/map/data/global/main-road-bridges.json');

const PLACE_GROUPS = {
  suva: 'city',
  lautoka: 'city',
};

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCamel(slug) {
  return slug.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());
}

function uniqueSlug(bridge, used) {
  let base = slugify(bridge.name);
  if (bridge.osmWayId) base = `${base}-way-${bridge.osmWayId}`;
  else if (bridge.scope === 'highway') base = `${bridge.id}-${slugify(bridge.corridor)}`;
  let slug = base;
  let n = 2;
  while (used.has(slug)) {
    slug = `${base}-${n++}`;
  }
  used.add(slug);
  return slug;
}

const data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
const byPlace = new Map();

for (const bridge of data.bridges) {
  const group = PLACE_GROUPS[bridge.placeId] || 'towns';
  const key = `${bridge.division}/${group}/${bridge.placeId}`;
  if (!byPlace.has(key)) byPlace.set(key, []);
  byPlace.get(key).push(bridge);
}

let createdFolders = 0;
let placesUpdated = 0;

for (const [placeKey, bridges] of [...byPlace.entries()].sort()) {
  const bridgesDir = join(ROOT, 'Divisions', placeKey, 'bridges');
  mkdirSync(bridgesDir, { recursive: true });

  // Keep existing manually created bridge folders (e.g. Suva's 3 planned stubs)
  const existingDirs = readdirSync(bridgesDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();
  const usedSlugs = new Set(existingDirs);
  const exportsList = existingDirs.map(slug => ({ slug, exportName: toCamel(slug) }));

  for (const b of bridges) {
    const slug = uniqueSlug(b, usedSlugs);
    const dir = join(bridgesDir, slug);
    mkdirSync(dir, { recursive: true });

    const sitePath = join(dir, 'site.js');
    const modelPath = join(dir, 'model.js');

    const siteObj = {
      id: slug,
      bridgeId: b.id,
      name: b.name,
      scope: b.scope,
      corridor: b.corridor,
      routeType: b.routeType,
      division: b.division,
      placeId: b.placeId,
      waterway: b.waterway,
      osmWayId: b.osmWayId,
      osmUrl: b.osmUrl,
      x: b.x,
      z: b.z,
      lat: b.lat,
      lon: b.lon,
      overtureVerified: Boolean(b.overtureVerified),
      overtureLengthM: b.overtureLengthM ?? null,
      status: b.status === 'modelled' ? 'modelled' : 'planned',
    };

    writeFileSync(sitePath, `export default Object.freeze(${JSON.stringify(siteObj, null, 2)});\n`);
    if (!existsSync(modelPath)) {
      writeFileSync(modelPath, `// Model slot reserved until crossing geometry is verified.\nexport const model = null;\n`);
    }

    exportsList.push({ slug, exportName: toCamel(slug) });
    createdFolders++;
  }

  // Deduplicate export names safely and write bridges/index.js
  const seenNames = new Set();
  const lines = [];
  for (const item of exportsList) {
    let name = item.exportName;
    if (/^[0-9]/.test(name)) name = `bridge_${name}`;
    let unique = name;
    let i = 2;
    while (seenNames.has(unique)) unique = `${name}_${i++}`;
    seenNames.add(unique);
    lines.push(`export { default as ${unique} } from './${item.slug}/site.js';`);
  }
  writeFileSync(join(bridgesDir, 'index.js'), lines.join('\n') + '\n');
  placesUpdated++;
}

console.log(`Scaffolded ${createdFolders} bridge folders across ${placesUpdated} locations.`);
