/*
  Viti Levu's water: rivers, creeks, canals and drains (rivers.js), lakes, reservoirs and wide river
  surfaces (lakes.js) and the coastline's surf (coastline.js), all from OpenStreetMap
  (map/data/global/water/, built by tools/fetch-viti-levu-water.mjs).
    load.js      the GeoJSON, in the game's metres (map/projection.js)
    squares.js   the water shared out into the terrain's 4.8 km squares
    material.js  the water and surf materials
  Only the squares near the camera are built, each laid over the real ground heights
  (terrain/drape.js) once the fine heights under it are loaded, so the water lies exactly on the
  hills drawn there. It follows the terrain's own distances: the fine ground is drawn within about
  2.6 km of the camera, and that is where the water shows. Far squares are dropped again.
*/
import * as THREE from '../../shared/three.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { terrain } from '../terrain/heights.js';
import { drape } from '../terrain/drape.js';
import { loadWater } from './load.js';
import { cutLine, cutRing, key } from './squares.js';
import { riverStrips } from './rivers.js';
import { lakeShapes } from './lakes.js';
import { surfLines } from './coastline.js';
import { riverMaterial, lakeMaterial, surfMaterial, uTime } from './material.js';

export const SQUARE = 4800;                  // the terrain's fine squares
const SHOW = 2600, DROP = 9000;              // metres from the camera target, as the terrain's fine ground

/* the water's pieces, per square: key -> { tx, tz, lines, bodies, coast } */
export function shareOut(water, size = SQUARE) {
  const lines = new Map(), bodies = new Map(), coast = new Map();
  for (const l of water.lines) cutLine(l.P, size, lines, l);
  for (const b of water.bodies) cutRing(b.P, size, bodies, b);
  for (const c of water.coast) cutLine(c.P, size, coast, c);
  const squares = new Map();
  for (const [name, src] of [['lines', lines], ['bodies', bodies], ['coast', coast]]) for (const [k, items] of src) {
    if (!squares.has(k)) { const [tx, tz] = k.split(',').map(Number); squares.set(k, { tx, tz, lines: [], bodies: [], coast: [] }); }
    squares.get(k)[name] = items;
  }
  return squares;
}

/* the meshes for one square, laid on the ground */
export function buildSquare(s) {
  const group = new THREE.Group(); group.name = 'water-' + key(s.tx, s.tz); group.matrixAutoUpdate = false;
  for (const [geos, material, name] of [[lakeShapes(s.bodies), lakeMaterial, 'lakes'], [riverStrips(s.lines, s.bodies), riverMaterial, 'rivers'], [surfLines(s.coast), surfMaterial, 'surf']]) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos); for (const g of geos) g.dispose();
    const mesh = new THREE.Mesh(drape(merged), material);
    mesh.name = name; mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  return group;
}

export function createWater(scene, base) {
  const group = new THREE.Group(); group.name = 'water'; scene.add(group);
  let squares = null, busy = false;
  const ready = loadWater(base).then(w => { squares = shareOut(w); return squares; })
    .catch(e => { console.warn('rivers and coastline not loaded', e); squares = new Map(); });
  const dist = (s, p) => Math.hypot(Math.max(s.tx * SQUARE - p.x, 0, p.x - (s.tx + 1) * SQUARE), Math.max(s.tz * SQUARE - p.z, 0, p.z - (s.tz + 1) * SQUARE));

  function update(target) {
    if (!squares) return;
    let next = null, nd = Infinity;
    for (const s of squares.values()) {
      const d = dist(s, target);
      if (s.mesh) {
        s.mesh.visible = d < SHOW;
        if (d > DROP) { group.remove(s.mesh); s.mesh.traverse(o => o.geometry && o.geometry.dispose()); s.mesh = null; }
      } else if (d < SHOW && d < nd) { next = s; nd = d; }
    }
    // one square at a time, nearest first, once the fine heights under it are in
    if (next && !busy) {
      busy = true;
      const box = [next.tx * SQUARE, next.tz * SQUARE, (next.tx + 1) * SQUARE, (next.tz + 1) * SQUARE];
      (terrain.index ? terrain.ensure(box, 60) : Promise.resolve())
        .then(() => { if (!next.mesh) { next.mesh = buildSquare(next); group.add(next.mesh); } })
        .catch(e => { console.warn('water square', key(next.tx, next.tz), e); next.mesh = new THREE.Group(); })
        .finally(() => { busy = false; });
    }
  }

  return { group, ready, update, tick(t) { uTime.value = t; }, get squares() { return squares; } };
}
