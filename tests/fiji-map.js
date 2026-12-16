// Fiji map (issue #123): map <-> city maths across the 180° line, where a tap lands, and the tile fallback.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unwrapLon, lngLatToWorld, worldToLngLat, builtAreas, builtAreaAt, townsGeoJSON, boxRing } from '../city/fiji-map/geo.js';
import { loadStyle, useBackup, usesPlanet, PLANET, BACKUP_PLANET, STYLE_URL, ATTRIBUTION } from '../city/fiji-map/tiles.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// round trip near Albert Park and in Nadi
for (const [lng, lat] of [[178.435, -18.14], [177.44, -17.80], [178.0, -17.5]]) {
  const p = lngLatToWorld(lng, lat), [lng2, lat2] = worldToLngLat(p.x, p.z);
  near(lng2, lng, 1e-9, 'lng round trip'); near(lat2, lat, 1e-9, 'lat round trip');
}
assert.deepEqual(lngLatToWorld(178.435, -18.14), { x: 0, z: 0 });

// the 180° line: Taveuni (-179.9) is east of Vanua Levu (179.9), about 21 km apart, not 38,000 km
assert.equal(unwrapLon(-179.9), 180.1);
assert.equal(unwrapLon(178.4), 178.4);
const west = lngLatToWorld(179.9, -16.8), east = lngLatToWorld(-179.9, -16.8);
assert.ok(east.x > west.x, 'east of the line is further east');
near(east.x - west.x, 0.2 * 111320 * Math.cos(-18.14 * Math.PI / 180), 1, '0.2° across the line');
// and back: the map gets a longitude past 180 that MapLibre draws next to Fiji
near(worldToLngLat(east.x, east.z)[0], 180.1, 1e-9, 'unwrapped lng');

// built areas from the real manifest
const manifest = JSON.parse(readFileSync(new URL('../city/map/data/areas.json', import.meta.url)));
const areas = builtAreas(manifest, [-3000, -3000, 3000, 3000]);
assert.equal(areas[0].id, 'suva');
const towns = areas.filter(a => a.kind === 'town').map(a => a.id);
for (const id of ['nadi', 'denarau', 'lautoka', 'sigatoka', 'nausori', 'navua', 'rakiraki']) assert.ok(towns.includes(id), id + ' is a town');
// a tap in central Nadi flies to Nadi, even where a highway square overlaps it
const nadi = manifest.find(a => a.id === 'nadi');
assert.equal(builtAreaAt(nadi.centre.x, nadi.centre.z, areas).id, 'nadi');
assert.equal(builtAreaAt(0, 0, areas).id, 'suva');
// the middle of the sea and Taveuni are not built yet
assert.equal(builtAreaAt(...Object.values(lngLatToWorld(178.0, -19.5)), areas), null);
assert.equal(builtAreaAt(...Object.values(lngLatToWorld(-179.9, -16.8)), areas), null);
// a highway square counts (Queens Road between towns)
const hw = manifest.find(a => a.kind !== 'town');
const hx = (hw.bounds[0] + hw.bounds[2]) / 2, hz = (hw.bounds[1] + hw.bounds[3]) / 2;
assert.ok(builtAreaAt(hx, hz, areas), 'highway square is built');

// town outlines on the map: towns and Suva only, closed rings
const gj = townsGeoJSON(areas);
assert.equal(gj.features.length, towns.length + 1);
for (const f of gj.features) { const r = f.geometry.coordinates[0]; assert.deepEqual(r[0], r[4]); }
assert.equal(boxRing([0, 0, 10, 10]).length, 5);

// tiles: switch to /backup_planet when /planet is blocked
const style = { version: 8, sources: { openmaptiles: { type: 'vector', url: PLANET }, other: { type: 'raster', tiles: [PLANET + '/1/{z}/{x}/{y}.png', 'https://example.org/{z}.png'] } }, layers: [] };
const b = useBackup(style);
assert.equal(b.sources.openmaptiles.url, BACKUP_PLANET);
assert.equal(b.sources.other.tiles[0], BACKUP_PLANET + '/1/{z}/{x}/{y}.png');
assert.equal(b.sources.other.tiles[1], 'https://example.org/{z}.png');
assert.equal(style.sources.openmaptiles.url, PLANET, 'original left alone');
assert.ok(usesPlanet(style) && !usesPlanet(b));

const fakeFetch = blocked => async url => {
  if (url === STYLE_URL) return { ok: true, json: async () => style };
  if (url === PLANET && blocked) throw new TypeError('Failed to fetch');
  return { ok: true, json: async () => ({}) };
};
assert.equal((await loadStyle(fakeFetch(false))).backup, false);
const fell = await loadStyle(fakeFetch(true));
assert.equal(fell.backup, true);
assert.equal(fell.style.sources.openmaptiles.url, BACKUP_PLANET);
await assert.rejects(loadStyle(async () => ({ ok: false, status: 503 })));

// the credit names all three
for (const name of ['OpenFreeMap', 'OpenMapTiles', 'OpenStreetMap']) assert.ok(ATTRIBUTION.includes(name), name + ' credited');
const html = readFileSync(new URL('../city/index.html', import.meta.url), 'utf8');
assert.ok(html.includes('openfreemap.org') && html.includes('id="map-open"') && html.includes('id="fiji-map"'));

console.log('fiji-map: ok');
