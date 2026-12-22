#!/usr/bin/env node
/*
  Deterministic Viti Levu main-road bridge auditor.
  1. Parses every cities and towns bridges/README.md inventory for Main road OSM bridge ways
     (plus Denarau's 3 named main/access bridges) and checks modelled/planned status.
  2. Intersects all trunk and primary roads in city/map/data/global/highways/*.json with
     city/map/data/global/water/waterways.geojson using the exact city projection, clustering
     hits within 60 m to identify every inter-town main-highway waterway crossing.
  3. Writes:
       - city/map/data/global/main-road-bridges.json
       - docs/main-road-bridges.md
*/
import { PLACES } from '../places/index.js';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toLatLon as projToLatLon, toXZ as projToXZ } from '../city/map/projection.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const toXZ = (lon, lat) => {
  const p = projToXZ(lat, lon);
  return [p.x, p.z];
};

const toLatLon = (x, z) => {
  const p = projToLatLon(x, z);
  return [Number(p.lat.toFixed(5)), Number(p.lon.toFixed(5))];
};

function walkBridgeReadmes(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkBridgeReadmes(full));
    else if (full.endsWith(`${sep}bridges${sep}README.md`)) out.push(full);
  }
  return out.sort();
}

function titleCase(str) {
  return str.replace(/(^|\s|-)\w/g, m => m.toUpperCase());
}

function loadTownCenters() {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'city/map/data/areas.json'), 'utf8'));
  const towns = manifest.filter(a => a.kind === 'town' && a.centre).map(a => ({
    id: a.id,
    name: a.name,
    x: a.centre.x,
    z: a.centre.z,
    bounds: a.bounds,
    division: ['navua', 'nausori', 'pacificharbour', 'korovou'].includes(a.id) ? 'central' : 'western',
  }));
  const suvaMap = JSON.parse(readFileSync(join(ROOT, 'cities/suva/map.json'), 'utf8'));
  const [sx0, sz0, sx1, sz1] = suvaMap.bounds;
  towns.unshift({
    id: 'suva',
    name: 'Suva',
    x: (sx0 + sx1) / 2,
    z: (sz0 + sz1) / 2,
    bounds: suvaMap.bounds,
    division: 'central',
  });
  return towns;
}

function approxRoadPoint(placeMap, roadName, fallback) {
  if (!placeMap) return fallback;
  const target = roadName.toLowerCase();
  if (placeMap.places) {
    const hit = placeMap.places.find(p => (p.n || '').toLowerCase().includes(target));
    if (hit && Number.isFinite(hit.x) && Number.isFinite(hit.z)) return [Math.round(hit.x), Math.round(hit.z)];
  }
  const match = (placeMap.roads || []).find(r => r.n && r.n.toLowerCase() === target && r.p && r.p.length >= 2);
  if (match) {
    const mid = Math.floor(match.p.length / 4) * 2;
    return [Math.round(match.p[mid]), Math.round(match.p[mid + 1])];
  }
  return fallback;
}

function detectPlaceBridgeModels(bridgesDir) {
  const dirs = readdirSync(bridgesDir, { withFileTypes: true }).filter(d => d.isDirectory());
  const statusBySlug = new Map();
  for (const d of dirs) {
    const sitePath = join(bridgesDir, d.name, 'site.js');
    let status = 'planned';
    if (existsSync(sitePath)) {
      const src = readFileSync(sitePath, 'utf8');
      if (!/status:\s*['"]planned['"]/.test(src)) status = 'modelled';
    }
    statusBySlug.set(d.name, status);
  }
  return statusBySlug;
}

function auditTownMainRoadBridges(townCenters) {
  const byId = new Map(townCenters.map(t => [t.id, t]));
  const items = [];
  const readmes = ['cities', 'towns'].flatMap(g => walkBridgeReadmes(join(ROOT, g)));

  for (const file of readmes) {
    const rel = file.slice(ROOT.length + 1);
    const parts = rel.split(sep);
    const group = parts[0];
    const placeId = parts[1];
    const division = PLACES[placeId].division.toLowerCase();
    const townInfo = byId.get(placeId);
    const placeName = townInfo ? townInfo.name : titleCase(placeId);
    const mapPath = join(ROOT, group, placeId, 'map.json');
    const placeMap = existsSync(mapPath) ? JSON.parse(readFileSync(mapPath, 'utf8')) : null;
    const fallback = townInfo ? [Math.round(townInfo.x), Math.round(townInfo.z)] : [0, 0];
    const bridgesDir = dirname(file);
    const modelSlugs = detectPlaceBridgeModels(bridgesDir);

    const lines = readFileSync(file, 'utf8').split('\n');
    const tableRows = lines.filter(l => l.startsWith('|') && !l.startsWith('| ---') && !/^\| Bridge(\s+name)?\s*\|/.test(l));

    let idx = 0;
    for (const row of tableRows) {
      const cells = row.split('|').slice(1, -1).map(s => s.trim());
      if (cells.length < 3) continue;

      // Special format for Denarau bridges/README.md (3 named main/access bridges)
      if (placeId === 'denarau') {
        const [name, locationDesc] = cells;
        idx++;
        const [x, z] = approxRoadPoint(placeMap, name, fallback);
        const [lat, lon] = toLatLon(x, z);
        items.push({
          id: `town-${placeId}-${idx}`,
          scope: 'town',
          name,
          corridor: 'Denarau Access Road',
          routeType: 'Main road',
          division,
          placeId,
          placeName,
          waterway: locationDesc,
          osmWayId: null,
          osmUrl: null,
          x,
          z,
          lat,
          lon,
          status: 'unmodelled',
          folder: `${group}/${placeId}/bridges/`,
        });
        continue;
      }

      const [name, routeType, osmCell] = cells;
      if (!/^main road$/i.test(routeType)) continue;
      idx++;
      const wayMatch = osmCell.match(/way\/(\d+)/);
      const osmWayId = wayMatch ? Number(wayMatch[1]) : null;
      const osmUrl = osmWayId ? `https://www.openstreetmap.org/way/${osmWayId}` : null;
      const [x, z] = approxRoadPoint(placeMap, name, fallback);
      const [lat, lon] = toLatLon(x, z);

      // Check if Suva has a planned stub matching this route
      let status = 'unmodelled';
      if (placeId === 'suva') {
        const lower = name.toLowerCase();
        if (lower.includes('fletcher') && modelSlugs.has('vatuwaqa-bridge')) status = modelSlugs.get('vatuwaqa-bridge');
        else if (lower.includes('foster') && modelSlugs.has('walubay-bridge')) status = modelSlugs.get('walubay-bridge');
        else if ((lower.includes('thomson') || lower.includes('renwick') || lower.includes('scott')) && modelSlugs.has('nabukalou-creek')) {
          status = modelSlugs.get('nabukalou-creek');
        }
      }

      items.push({
        id: `town-${placeId}-${osmWayId || idx}`,
        scope: 'town',
        name,
        corridor: name === 'Unnamed crossing' ? `${placeName} Main Road` : name,
        routeType: 'Main road',
        division,
        placeId,
        placeName,
        waterway: 'Mapped OSM main-road bridge way',
        osmWayId,
        osmUrl,
        x,
        z,
        lat,
        lon,
        status,
        folder: `${group}/${placeId}/bridges/`,
      });
    }
  }
  return applyBuilt(items);
}

/* a bridge that has been built says so in its own site.js, with its real name and place */
function applyBuilt(items) {
  for (const b of items) {
    const dir = join(ROOT, b.folder);
    if (!b.osmWayId || !existsSync(dir)) continue;
    const own = readdirSync(dir).find(d => d.endsWith(`-way-${b.osmWayId}`)), file = own && join(dir, own, 'site.js');
    if (!file || !existsSync(file)) continue;
    const src = readFileSync(file, 'utf8'), read = k => (src.match(new RegExp(`"${k}":\\s*("[^"]*"|-?[\\d.]+)`)) || [])[1];
    if (read('status') !== '"modelled"') continue;
    for (const k of ['name', 'waterway', 'x', 'z', 'lat', 'lon', 'status']) b[k] = JSON.parse(read(k));
    b.folder += own + '/';
  }
  return items;
}

function segIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const denom = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / denom;
  const u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return [ax + t * (bx - ax), az + t * (bz - az)];
  }
  return null;
}

function auditHighwayWaterwayCrossings(townCenters) {
  const wwPath = join(ROOT, 'city/map/data/global/water/waterways.geojson');
  const ww = JSON.parse(readFileSync(wwPath, 'utf8'));
  const waterSegs = [];
  for (const f of ww.features) {
    const g = f.geometry;
    const props = f.properties || {};
    const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    for (const line of lines) {
      const pts = line.map(([lo, la]) => toXZ(lo, la));
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of pts) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      waterSegs.push({
        name: props.name || 'Unnamed waterway',
        kind: props.waterway || 'waterway',
        pts,
        box: [x0, z0, x1, z1],
      });
    }
  }

  const hwDir = join(ROOT, 'city/map/data/global/highways');
  const rawHits = [];
  for (const file of readdirSync(hwDir).filter(f => f.endsWith('.json')).sort()) {
    const m = JSON.parse(readFileSync(join(hwDir, file), 'utf8'));
    for (const r of m.roads || []) {
      if (r.t !== 'trunk' && r.t !== 'primary') continue;
      const P = r.p;
      let rx0 = Infinity, rx1 = -Infinity, rz0 = Infinity, rz1 = -Infinity;
      for (let i = 0; i < P.length; i += 2) {
        const x = P[i], z = P[i + 1];
        if (x < rx0) rx0 = x;
        if (x > rx1) rx1 = x;
        if (z < rz0) rz0 = z;
        if (z > rz1) rz1 = z;
      }
      for (const w of waterSegs) {
        if (rx1 < w.box[0] || rx0 > w.box[2] || rz1 < w.box[1] || rz0 > w.box[3]) continue;
        for (let i = 2; i < P.length; i += 2) {
          for (let j = 1; j < w.pts.length; j++) {
            const hit = segIntersect(
              P[i - 2], P[i - 1], P[i], P[i + 1],
              w.pts[j - 1][0], w.pts[j - 1][1], w.pts[j][0], w.pts[j][1]
            );
            if (hit) {
              rawHits.push({
                corridor: r.n || 'Unnamed Highway',
                roadClass: r.t,
                waterway: w.name,
                waterKind: w.kind,
                x: Math.round(hit[0]),
                z: Math.round(hit[1]),
                tile: file,
              });
            }
          }
        }
      }
    }
  }

  // Cluster crossings within 60 m so dual carriageways / multi-segment intersections count once
  const clusters = [];
  for (const c of rawHits) {
    const existing = clusters.find(k => Math.hypot(k.x - c.x, k.z - c.z) < 60);
    if (existing) {
      if (existing.waterway === 'Unnamed waterway' && c.waterway !== 'Unnamed waterway') {
        existing.waterway = c.waterway;
      }
      if (existing.waterKind !== 'river' && c.waterKind === 'river') {
        existing.waterKind = c.waterKind;
      }
    } else {
      clusters.push({ ...c });
    }
  }

  clusters.sort((a, b) => a.corridor.localeCompare(b.corridor) || a.x - b.x || a.z - b.z);

  return clusters.map((c, idx) => {
    let nearest = townCenters[0];
    let bestD = Infinity;
    for (const t of townCenters) {
      const d = Math.hypot(t.x - c.x, t.z - c.z);
      if (d < bestD) { bestD = d; nearest = t; }
    }
    const [lat, lon] = toLatLon(c.x, c.z);
    const label = c.waterway !== 'Unnamed waterway'
      ? `${c.corridor} over ${c.waterway}`
      : `${c.corridor} crossing (${c.waterKind}, near ${nearest.name})`;
    return {
      id: `hw-${String(idx + 1).padStart(3, '0')}`,
      scope: 'highway',
      name: label,
      corridor: c.corridor,
      routeType: c.roadClass === 'trunk' ? 'Trunk highway' : 'Primary road',
      division: nearest.division,
      placeId: nearest.id,
      placeName: `Near ${nearest.name} (${(bestD / 1000).toFixed(1)} km)`,
      waterway: `${c.waterway} (${c.waterKind})`,
      osmWayId: null,
      osmUrl: `https://www.openstreetmap.org/#map=17/${lat}/${lon}`,
      x: c.x,
      z: c.z,
      lat,
      lon,
      tile: c.tile,
      status: 'unmodelled',
      folder: `city/map/data/global/highways/${c.tile}`,
    };
  });
}

function buildMarkdown(data) {
  const lines = [
    '# Viti Levu Main-Road Bridges Inventory',
    '',
    'Generated by `node tools/audit-main-road-bridges.mjs`. Tracks **main roads only** (Queens Road, King\'s Highway, Princes Road, and `Main road` arterials inside the 13 mapped towns/cities). Map data © OpenStreetMap contributors (ODbL).',
    '',
    '## Summary',
    `- **Total main-road bridge entries:** ${data.summary.total}`,
    `- **Town / city mapped main-road bridge ways:** ${data.summary.townBridges} (Central: ${data.summary.centralTown}, Western: ${data.summary.westernTown})`,
    `- **Inter-town main-highway waterway crossings:** ${data.summary.highwayCrossings} (King's Highway: ${data.summary.byHighway["King's Highway"] || 0}, Queens Road: ${data.summary.byHighway['Queens Road'] || 0}, Princes Road: ${data.summary.byHighway['Princes Road'] || 0}, Other primary: ${data.summary.highwayCrossings - (data.summary.byHighway["King's Highway"] || 0) - (data.summary.byHighway['Queens Road'] || 0) - (data.summary.byHighway['Princes Road'] || 0)})`,
    `- **Status:** ${data.summary.byStatus.modelled} modelled · ${data.summary.byStatus.planned} planned stub · ${data.summary.byStatus.unmodelled} unmodelled`,
    '',
    '## 1. Central Division Town & City Main-Road Bridges',
    '',
    '| Status | Place | Bridge / Road | OpenStreetMap | Folder |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (const b of data.bridges.filter(x => x.scope === 'town' && x.division === 'central')) {
    const link = b.osmWayId ? `[Way ${b.osmWayId}](${b.osmUrl})` : '—';
    lines.push(`| ${b.status} | ${b.placeName} | ${b.name} | ${link} | \`${b.folder}\` |`);
  }

  lines.push(
    '',
    '## 2. Western Division Town & City Main-Road Bridges',
    '',
    '| Status | Place | Bridge / Road | OpenStreetMap | Folder |',
    '| --- | --- | --- | --- | --- |'
  );

  for (const b of data.bridges.filter(x => x.scope === 'town' && x.division === 'western')) {
    const link = b.osmWayId ? `[Way ${b.osmWayId}](${b.osmUrl})` : b.waterway;
    lines.push(`| ${b.status} | ${b.placeName} | ${b.name} | ${link} | \`${b.folder}\` |`);
  }

  lines.push(
    '',
    '## 3. Inter-Town Main-Highway Waterway Crossings (51 Highway Tiles)',
    '',
    '| ID | Highway | Waterway | Division / Nearest Town | Coords (lat, lon) | Tile |',
    '| --- | --- | --- | --- | --- | --- |'
  );

  for (const b of data.bridges.filter(x => x.scope === 'highway')) {
    lines.push(`| \`${b.id}\` | ${b.corridor} | ${b.waterway} | ${titleCase(b.division)} · ${b.placeName} | [${b.lat}, ${b.lon}](${b.osmUrl}) | \`${b.tile}\` |`);
  }

  lines.push('');
  return lines.join('\n');
}

const townCenters = loadTownCenters();
const townBridges = auditTownMainRoadBridges(townCenters);
const highwayCrossings = auditHighwayWaterwayCrossings(townCenters);
const bridges = [...townBridges, ...highwayCrossings];

// Cross-reference explicit Overture Maps is_bridge spans (when city/map/data/global/overture-main-bridges.json exists)
const overturePath = join(ROOT, 'city/map/data/global/overture-main-bridges.json');
let overtureCount = 0;
let overtureMatched = 0;
if (existsSync(overturePath)) {
  const ov = JSON.parse(readFileSync(overturePath, 'utf8'));
  const ovBridges = ov.bridges || [];
  overtureCount = ovBridges.length;
  for (const b of bridges) {
    let best = null;
    let bestD = 120;
    for (const o of ovBridges) {
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      if (d < bestD) { bestD = d; best = o; }
    }
    if (best) {
      b.overtureVerified = true;
      b.overtureId = best.id;
      b.overtureLengthM = best.lengthM;
      overtureMatched++;
    } else {
      b.overtureVerified = false;
    }
  }
}

const byHighway = {};
const byStatus = { modelled: 0, planned: 0, unmodelled: 0 };
for (const b of bridges) {
  if (b.scope === 'highway') byHighway[b.corridor] = (byHighway[b.corridor] || 0) + 1;
  byStatus[b.status] = (byStatus[b.status] || 0) + 1;
}

const output = {
  attribution: 'Map data © OpenStreetMap contributors (ODbL) & Overture Maps Foundation',
  scope: 'Viti Levu main roads only (trunk, primary, and mapped Main road town/city arterials)',
  summary: {
    total: bridges.length,
    townBridges: townBridges.length,
    centralTown: townBridges.filter(b => b.division === 'central').length,
    westernTown: townBridges.filter(b => b.division === 'western').length,
    highwayCrossings: highwayCrossings.length,
    overtureMainBridges: overtureCount,
    overtureMatched,
    byHighway,
    byStatus,
  },
  bridges,
};

writeFileSync(join(ROOT, 'city/map/data/global/main-road-bridges.json'), JSON.stringify(output, null, 2) + '\n');
writeFileSync(join(ROOT, 'docs/main-road-bridges.md'), buildMarkdown(output));

console.log('Main-road bridge audit complete:', output.summary);
