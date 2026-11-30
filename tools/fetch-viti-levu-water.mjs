#!/usr/bin/env node
/*
  Rivers, creeks, canals, drains, lakes, reservoirs, wide river surfaces and the coastline of
  Viti Levu, from OpenStreetMap, written as small GeoJSON files for the city game.

    node tools/fetch-viti-levu-water.mjs

  Only Node built-ins (fetch, fs, path, zlib); no packages. Writes, in city/map/data/global/water/:
    waterways.geojson     LineStrings: waterway = river | stream | canal | drain
    water-bodies.geojson  Polygons: natural = water (ways and multipolygon outer rings), waterway = riverbank
    coastline.geojson     LineStrings: natural = coastline
  Coordinates are [lon, lat] rounded to 5 decimals (about 1.1 m). Properties keep only the tags the
  game uses (waterway, natural, water, name, width, tunnel, intermittent) plus the OSM id.

  Where the data comes from:
    1. The Overpass API (out body geom, so no converter is needed), if it answers.
    2. Otherwise the main OpenStreetMap API (/api/0.6/map), box by box over the island: boxes that
       hold too much data are split in four. Raw boxes are kept in data/raw/osm-water/ (ignored by
       git), so a re-run only downloads what is missing. One request at a time, with a pause.

  Map data (c) OpenStreetMap contributors, ODbL. The credit is on screen in the game.
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT_DIR = path.join(ROOT, 'city/map/data/global/water');
const RAW_DIR = path.join(ROOT, 'data/raw/osm-water');
const BBOX = { s: -18.30, w: 177.20, n: -17.30, e: 178.75 };          // Viti Levu
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const OSM_API = 'https://api.openstreetmap.org/api/0.6/map';
const AGENT = 'virtual-city-map-builder/1.0';
const KEEP = ['waterway', 'natural', 'water', 'name', 'width', 'tunnel', 'intermittent'];
const LINES = /^(river|stream|canal|drain)$/;

const round = n => Number(n.toFixed(5));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 1. Overpass ---------- */
async function overpass(ql) {
  const res = await fetch(OVERPASS_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': AGENT },
    body: 'data=' + encodeURIComponent(ql), signal: AbortSignal.timeout(180000)
  });
  if (!res.ok) throw new Error('Overpass HTTP ' + res.status);
  return (await res.json()).elements || [];
}

async function fromOverpass() {
  const b = `${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}`;
  const lines = await overpass(`[out:json][timeout:180];way["waterway"~"^(river|stream|canal|drain)$"](${b});out body geom;`);
  const bodies = await overpass(`[out:json][timeout:180];(way["natural"="water"](${b});relation["natural"="water"](${b});way["waterway"="riverbank"](${b}););out body geom;`);
  const coast = await overpass(`[out:json][timeout:180];way["natural"="coastline"](${b});out body geom;`);
  const geom = g => g.map(p => [p.lon, p.lat]);
  const ways = [], rels = [];
  for (const el of [...lines, ...bodies, ...coast]) {
    if (el.type === 'way' && el.geometry) ways.push({ id: el.id, tags: el.tags || {}, coords: geom(el.geometry) });
    if (el.type === 'relation') rels.push({ id: el.id, tags: el.tags || {}, outers: (el.members || []).filter(m => m.type === 'way' && m.role === 'outer' && m.geometry).map(m => geom(m.geometry)) });
  }
  return { ways, rels };
}

/* ---------- 2. the main OSM API, box by box ---------- */
function attrs(s) { const o = {}; for (const m of s.matchAll(/(\w+)="([^"]*)"/g)) o[m[1]] = m[2]; return o; }
const unxml = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function tagsOf(body) { const t = {}; for (const m of body.matchAll(/<tag k="([^"]*)" v="([^"]*)"\s*\/>/g)) t[unxml(m[1])] = unxml(m[2]); return t; }
const isWater = t => LINES.test(t.waterway || '') || t.natural === 'water' || t.waterway === 'riverbank' || t.natural === 'coastline';

/* read one box of OSM XML into the shared stores (nodes only for the ways and relations we keep) */
function absorb(xml, store) {
  const keepWays = [];
  for (const m of xml.matchAll(/<way ([^>]*)>([\s\S]*?)<\/way>/g)) {
    const t = tagsOf(m[2]), id = attrs(m[1]).id;
    const nds = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map(x => x[1]);
    store.wayNodes.set(id, nds);                       // every way, in case a water relation uses it
    if (isWater(t)) { store.ways.set(id, t); keepWays.push(nds); }
  }
  for (const m of xml.matchAll(/<relation ([^>]*)>([\s\S]*?)<\/relation>/g)) {
    const t = tagsOf(m[2]); if (t.natural !== 'water') continue;
    const outers = [...m[2].matchAll(/<member type="way" ref="(\d+)" role="outer"/g)].map(x => x[1]);
    store.rels.set(attrs(m[1]).id, { tags: t, outers });
  }
  for (const m of xml.matchAll(/<node ([^>]*?)\/?>/g)) {
    const a = attrs(m[1]); if (a.lat) store.nodes.set(a.id, [Number(a.lon), Number(a.lat)]);
  }
}

async function getBox(b, depth = 0) {
  const name = [b.w, b.s, b.e, b.n].map(v => v.toFixed(4)).join('_');
  const file = path.join(RAW_DIR, name + '.osm');
  try { const buf = await fs.readFile(file); return [buf.toString('utf8')]; } catch {}
  for (let attempt = 0; attempt < 4; attempt++) {
    let res;
    try {
      res = await fetch(`${OSM_API}?bbox=${b.w},${b.s},${b.e},${b.n}`, { headers: { 'User-Agent': AGENT, 'Accept-Encoding': 'gzip' }, signal: AbortSignal.timeout(300000) });
    } catch (e) { console.log('  retry', name, e.message); await sleep(5000 * (attempt + 1)); continue; }
    if (res.status === 400 || res.status === 509) {               // too many nodes (or too big): split in four
      await res.arrayBuffer();
      const mx = (b.w + b.e) / 2, my = (b.s + b.n) / 2, out = [];
      console.log('  split', name);
      for (const q of [{ s: b.s, w: b.w, n: my, e: mx }, { s: b.s, w: mx, n: my, e: b.e }, { s: my, w: b.w, n: b.n, e: mx }, { s: my, w: mx, n: b.n, e: b.e }]) out.push(...await getBox(q, depth + 1));
      return out;
    }
    if (!res.ok) { console.log('  HTTP', res.status, name); await sleep(10000 * (attempt + 1)); continue; }
    let buf = Buffer.from(await res.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b) buf = gunzipSync(buf);
    const xml = buf.toString('utf8');
    await fs.writeFile(file, xml);
    console.log('  box', name, (buf.length / 1e6).toFixed(1) + ' MB');
    await sleep(1500);
    return [xml];
  }
  throw new Error('could not download box ' + name);
}

async function fromOsmApi() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  const store = { nodes: new Map(), wayNodes: new Map(), ways: new Map(), rels: new Map() };
  const STEP = 0.25;                                   // the API's largest box is 0.25 square degrees
  for (let s = BBOX.s; s < BBOX.n - 1e-9; s += STEP) for (let w = BBOX.w; w < BBOX.e - 1e-9; w += STEP) {
    const b = { s, w, n: Math.min(s + STEP, BBOX.n), e: Math.min(w + STEP, BBOX.e) };
    for (const xml of await getBox(b)) absorb(xml, store);
  }
  const coords = ids => { const c = []; for (const id of ids) { const p = store.nodes.get(id); if (!p) return null; c.push(p); } return c; };
  const ways = [], rels = [];
  for (const [id, tags] of store.ways) { const c = coords(store.wayNodes.get(id)); if (c) ways.push({ id: Number(id), tags, coords: c }); }
  for (const [id, r] of store.rels) {
    const outers = r.outers.map(w => store.wayNodes.has(w) ? coords(store.wayNodes.get(w)) : null).filter(Boolean);
    rels.push({ id: Number(id), tags: r.tags, outers });
  }
  return { ways, rels };
}

/* ---------- GeoJSON ---------- */
function props(id, type, tags) { const p = { osm: type + '/' + id }; for (const k of KEEP) if (tags[k] !== undefined) p[k] = tags[k]; return p; }
const line = c => c.map(([x, y]) => [round(x), round(y)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);

/* join pieces of one ring that share end nodes (multipolygon outers are often split) */
function joinRings(pieces) {
  const key = p => p[0] + ',' + p[1], rings = [], todo = pieces.map(line).filter(p => p.length >= 2);
  while (todo.length) {
    let ch = todo.shift(), grew = true;
    while (grew && key(ch[0]) !== key(ch[ch.length - 1])) {
      grew = false;
      for (let i = 0; i < todo.length; i++) {
        const w = todo[i];
        if (key(w[0]) === key(ch[ch.length - 1])) ch = ch.concat(w.slice(1));
        else if (key(w[w.length - 1]) === key(ch[ch.length - 1])) ch = ch.concat(w.slice().reverse().slice(1));
        else if (key(w[w.length - 1]) === key(ch[0])) ch = w.slice(0, -1).concat(ch);
        else if (key(w[0]) === key(ch[0])) ch = w.slice().reverse().slice(0, -1).concat(ch);
        else continue;
        todo.splice(i, 1); grew = true; break;
      }
    }
    if (key(ch[0]) !== key(ch[ch.length - 1])) ch.push(ch[0]);
    if (ch.length >= 4) rings.push(ch);
  }
  return rings;
}

const inBox = c => c.some(([x, y]) => x >= BBOX.w && x <= BBOX.e && y >= BBOX.s && y <= BBOX.n);

function toLayers({ ways, rels }) {
  const waterways = [], bodies = [], coast = [];
  for (const w of ways) {
    if (!inBox(w.coords)) continue;
    const t = w.tags, c = line(w.coords);
    if (t.natural === 'coastline') { if (c.length >= 2) coast.push({ type: 'Feature', properties: props(w.id, 'way', t), geometry: { type: 'LineString', coordinates: c } }); }
    else if (t.natural === 'water' || t.waterway === 'riverbank') { for (const r of joinRings([w.coords])) bodies.push({ type: 'Feature', properties: props(w.id, 'way', t), geometry: { type: 'Polygon', coordinates: [r] } }); }
    else if (LINES.test(t.waterway || '')) { if (c.length >= 2) waterways.push({ type: 'Feature', properties: props(w.id, 'way', t), geometry: { type: 'LineString', coordinates: c } }); }
  }
  for (const r of rels) for (const ring of joinRings(r.outers)) if (inBox(ring)) bodies.push({ type: 'Feature', properties: props(r.id, 'relation', r.tags), geometry: { type: 'Polygon', coordinates: [ring] } });
  const sort = a => a.sort((p, q) => p.properties.osm.localeCompare(q.properties.osm));   // stable output, small diffs on re-runs
  return { waterways: sort(waterways), bodies: sort(bodies), coast: sort(coast) };
}

async function save(name, features) {
  const fc = { type: 'FeatureCollection', attribution: 'Map data (c) OpenStreetMap contributors, ODbL', features };
  // one feature per line keeps git diffs readable
  const text = '{"type":"FeatureCollection","attribution":' + JSON.stringify(fc.attribution) + ',"features":[\n' + features.map(f => JSON.stringify(f)).join(',\n') + '\n]}\n';
  await fs.writeFile(path.join(OUT_DIR, name), text);
  console.log(`Saved ${name}: ${features.length} features, ${(text.length / 1e6).toFixed(2)} MB`);
}

await fs.mkdir(OUT_DIR, { recursive: true });
let data;
try { console.log('Asking Overpass…'); data = await fromOverpass(); }
catch (e) { console.log('Overpass unavailable (' + e.message + '), using the OpenStreetMap API box by box'); data = await fromOsmApi(); }
const { waterways, bodies, coast } = toLayers(data);
await save('waterways.geojson', waterways);
await save('water-bodies.geojson', bodies);
await save('coastline.geojson', coast);
