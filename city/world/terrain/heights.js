/*
  Ground heights for Viti Levu (Copernicus DEM, built by tools/build-terrain.py into
  map/data/global/terrain/). One shared lookup that everything sitting on the land asks:
    heightAt(x, z)  the terrain surface, exactly as the terrain mesh draws it (below 0 out at sea)
    ground(x, z)    the same, but never below sea level, for things that stand on land or wharves
    normalAt(x, z)  the surface's up direction, for tilting flat things to the slope
  The whole island is always known on a coarse 240 m grid; 4.8 km squares on a 30 m grid load
  near the camera (ensure() waits for them before a town is laid out, so its roads and buildings use
  the fine heights). Until anything is loaded (and in the Node tests) the ground is flat at 0.
  Inside a grid cell the height is linear on two triangles split from (i+1, j) to (i, j+1), the same
  split the mesh uses, so objects sit exactly on what you see.
*/
import { createTerrariumProvider } from './terrariumProvider.js';
let outerProvider = null;
// Explicit opt-in; callers must await prefetch before constructing outer-island geometry.
export function enableOuterTerrain(options = {}) {
  outerProvider = options.provider ?? createTerrariumProvider(options);
}
export function disableOuterTerrain() { outerProvider = null; }
function localCoverage(x,z) {
  const d = terrain.denarau;
  if (d && x >= d.bounds[0] && z >= d.bounds[1] && x <= d.bounds[2] && z <= d.bounds[3]) return true;
  const ix = terrain.index;
  if (!ix) return true; // never override uninitialised local data
  const F = ix.fine, key = fineKey(Math.floor(x/F.tile),Math.floor(z/F.tile));
  if (ix.fineSet?.has(key) || terrain.fine.has(key)) return true;
  const C = ix.coarse;
  return x >= C.x0 && z >= C.z0 && x <= C.x0+(C.w-1)*C.cell && z <= C.z0+(C.h-1)*C.cell;
}
export async function prefetchOuterHeight(x,z) {
  if (!outerProvider || localCoverage(x,z)) return heightAt(x,z);
  await outerProvider.ensurePoint(x,z);
  return heightAt(x,z);
}
export const fineKey = (tx, tz) => tx + ',' + tz;
const tileName = n => (n < 0 ? 'm' + -n : '' + n);

export const terrain = {
  index: null, coarse: null, denarau: null, fine: new Map(), loading: new Map(), base: null,
  heightAt, ground, normalAt, ensure, tilesIn, fineKey, enableOuterTerrain, disableOuterTerrain, prefetchOuterHeight
};

/* triangle interpolation in a grid of h (row-major, w wide) at fractional cell coords (u, v) */
function sample(h, w, rows, u, v) {
  const i = Math.max(0, Math.min(w - 2, Math.floor(u))), j = Math.max(0, Math.min(rows - 2, Math.floor(v)));
  const fx = Math.max(0, Math.min(1, u - i)), fz = Math.max(0, Math.min(1, v - j));
  const a = h[j * w + i], b = h[j * w + i + 1], c = h[(j + 1) * w + i], d = h[(j + 1) * w + i + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}

function heightAt(x, z) {
  const region = terrain.denarau;
  if (region && x >= region.bounds[0] && z >= region.bounds[1] &&
      x <= region.bounds[2] && z <= region.bounds[3]) {
    const { bounds, h, size, cell } = region;
    return sample(h, size, size, (x - bounds[0]) / cell, (z - bounds[1]) / cell);
  }
  const ix = terrain.index; if (!ix) return 0;
  const F = ix.fine, tx = Math.floor(x / F.tile), tz = Math.floor(z / F.tile), t = terrain.fine.get(fineKey(tx, tz));
  if (t) return sample(t.h, F.size, F.size, (x - tx * F.tile) / F.cell, (z - tz * F.tile) / F.cell);
  const C = ix.coarse; if (!terrain.coarse) return 0;
  const u = (x - C.x0) / C.cell, v = (z - C.z0) / C.cell;
  if (u < 0 || v < 0 || u > C.w - 1 || v > C.h - 1) {
    if (outerProvider && !localCoverage(x,z)) return outerProvider.sample(x,z);
    return ix.seabed;
  }
  return sample(terrain.coarse, C.w, C.h, u, v);
}

/*
  Sea cuts: built sea walls (a quay face straight down into deep water) where the 30 m grid still
  has shallow land just offshore. Each cut is a wall segment {x0, z0, x1, z1}, land on its left as drawn on a north-up map
  (with z south, the land on the side (z1-z0, x0-x1)); the terrain is not drawn within `reach` metres seaward of it, so the sea
  shows right up to the wall. Up to MAX_SEA_CUTS segments.
*/
export const MAX_SEA_CUTS = 8;
export function addSeaCut(x0, z0, x1, z1, reach = 80) {
  if (!terrain.seaCuts) terrain.seaCuts = [];
  if (terrain.seaCuts.length < MAX_SEA_CUTS) terrain.seaCuts.push({ x0, z0, x1, z1, reach });
  if (terrain.onSeaCut) terrain.onSeaCut();
}

/*
  The sea basin: water cut into the land with a hard edge (a harbour and the creek mouth running into
  it) where the 30 m grid still has land or shallows. Neither the terrain nor any flat water laid on
  it is drawn inside the ring [{x, z}, ...], so the real sea shows; whoever adds it builds the banks.
  One basin of up to MAX_BASIN points.
*/
export const MAX_BASIN = 64;
export function setSeaBasin(ring) {
  if (ring.length > MAX_BASIN) throw new Error('Sea basin has more than ' + MAX_BASIN + ' points');
  terrain.seaBasin = ring;
  if (terrain.onSeaCut) terrain.onSeaCut();
}

/*
  Bridge decks: over a deck the ground things stand on is the deck, not the land or water below it.
  Each deck is { P, half, lift(s) }: its centre line [{x, z}, ...], half its width, and how far it stands
  above the natural ground s metres along. ground() includes it, so vehicles, people and route lines
  ride over the bridge.
*/
export function addDeck({ P, half, lift }) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  const xs = P.map(p => p.x), zs = P.map(p => p.z);
  const deck = { P, S, half, lift, length: S[S.length - 1], box: [Math.min(...xs) - half, Math.min(...zs) - half, Math.max(...xs) + half, Math.max(...zs) + half] };
  (terrain.decks ||= []).push(deck);
  return deck;
}
function deckLift(x, z) {
  for (const d of terrain.decks) {
    if (x < d.box[0] || z < d.box[1] || x > d.box[2] || z > d.box[3]) continue;
    let best = d.half, s = -1;
    for (let i = 1; i < d.P.length; i++) {
      const a = d.P[i - 1], b = d.P[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      const off = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
      if (off < best) { best = off; s = d.S[i - 1] + (d.S[i] - d.S[i - 1]) * t; }
    }
    if (s >= 0) return d.lift(s);
  }
  return 0;
}

function ground(x, z) { return Math.max(0, heightAt(x, z)) + (terrain.decks ? deckLift(x, z) : 0); }

function normalAt(x, z, out = { x: 0, y: 1, z: 0 }) {
  const e = 4, dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  const L = Math.hypot(dx, 2 * e, dz); out.x = -dx / L; out.y = 2 * e / L; out.z = -dz / L;
  return out;
}

/* the fine tiles that cover a box [x0, z0, x1, z1] (only the ones that have land) */
function tilesIn([x0, z0, x1, z1]) {
  const ix = terrain.index; if (!ix) return [];
  const T = ix.fine.tile, have = ix.fineSet, out = [];
  for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) for (let tz = Math.floor(z0 / T); tz <= Math.floor(z1 / T); tz++) if (have.has(fineKey(tx, tz))) out.push([tx, tz]);
  return out;
}

async function decode(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Terrain HTTP ' + response.status);
  const blob = await response.blob();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
  const px = cx.getImageData(0, 0, bmp.width, bmp.height).data, h = new Float32Array(bmp.width * bmp.height);
  for (let k = 0; k < h.length; k++) h[k] = (px[k * 4] * 256 + px[k * 4 + 1]) / 10 - 10;
  bmp.close && bmp.close();
  return h;
}

/* load the index and the coarse island grid */
export async function loadTerrain(base) {
  terrain.base = base;
  const ix = await (await fetch(new URL('index.json', base))).json();
  ix.fineSet = new Set(ix.fine.tiles.map(([tx, tz]) => fineKey(tx, tz)));
  terrain.coarse = await decode(new URL(ix.coarse.file, base));
  terrain.index = ix;
  return terrain;
}

/* load one fine tile (once); resolves to the tile, or null where there is no land */
export function loadFine(tx, tz) {
  const k = fineKey(tx, tz), ix = terrain.index;
  if (!ix || !ix.fineSet.has(k)) return Promise.resolve(null);
  if (!terrain.loading.has(k)) terrain.loading.set(k, decode(new URL('t_' + tileName(tx) + '_' + tileName(tz) + '.png', terrain.base))
    .then(h => { const t = { tx, tz, h }; terrain.fine.set(k, t); return t; })
    .catch(e => { console.warn('terrain tile', k, e); terrain.loading.delete(k); return null; }));
  return terrain.loading.get(k);
}

/* wait for the fine heights under a box (with a margin), so what is built there sits on them */
async function ensure(bounds, margin = 200) {
  const [x0, z0, x1, z1] = bounds;
  return Promise.all(tilesIn([x0 - margin, z0 - margin, x1 + margin, z1 + margin]).map(([tx, tz]) => loadFine(tx, tz)));
}

export async function loadDenarauTerrain(url) {
  if (terrain.denarau) return terrain.denarau;
  const h = await decode(url);
  const size = 301, cell = 15, bounds = [-114540, -42510, -110040, -38010];
  if (h.length !== size * size) throw new Error('Unexpected Denarau terrain grid size');
  terrain.denarau = { h, size, cell, bounds };
  return terrain.denarau;
}
