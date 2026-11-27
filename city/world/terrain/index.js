/*
  The land of Viti Levu with its real heights, from sea level to the mountains.
    heights.js  the shared height lookup (and the data loading)
    mesh.js     a grid of heights as a mesh, coloured by height and slope
    tint.js     town ground painted onto it
    drape.js    flat things (roads, parks) laid over it, objects stood on it
  The whole island is drawn from the coarse 240 m grid in 4.8 km squares near the camera; the squares
  close to the camera, and the ones under any loaded town or highway, are swapped for the fine 30 m
  grid. Far squares are dropped again to keep phones light.
*/
import * as THREE from '../../shared/three.js';
import { terrain, loadTerrain, loadFine, fineKey } from './heights.js';
import { terrainGeometry, terrainMaterial } from './mesh.js';
import { addTint, painter } from './tint.js';

export { terrain };

const COARSE_SHOW = 16000, COARSE_DROP = 20000;   // metres from the camera target
const FINE_SHOW = 2600, PINNED_SHOW = 7000, FINE_DROP = 9000;

export async function createTerrain(scene, base) {
  await loadTerrain(base);
  const ix = terrain.index, T = ix.fine.tile, Cc = ix.coarse;
  const group = new THREE.Group(); group.name = 'terrain'; scene.add(group);
  const squares = new Map();             // key -> { tx, tz, coarse: mesh|null, fine: mesh|null, pinned }
  for (const [tx, tz] of ix.fine.tiles) squares.set(fineKey(tx, tz), { tx, tz, coarse: null, fine: null, pinned: false, building: false });
  const dist = (s, p) => Math.hypot(Math.max(s.tx * T - p.x, 0, p.x - (s.tx + 1) * T), Math.max(s.tz * T - p.z, 0, p.z - (s.tz + 1) * T));

  function coarseMesh(s) {
    const n = T / Cc.cell + 1, ci = (s.tx * T - Cc.x0) / Cc.cell, cj = (s.tz * T - Cc.z0) / Cc.cell, h = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = terrain.coarse[Math.min(Cc.h - 1, cj + j) * Cc.w + Math.min(Cc.w - 1, ci + i)];
    const m = new THREE.Mesh(terrainGeometry(h, n, s.tx * T, s.tz * T, Cc.cell, { skirt: 60 }), terrainMaterial);
    m.receiveShadow = true; m.name = 'terrain-coarse'; m.matrixAutoUpdate = false; return m;
  }
  function fineMesh(s) {
    const t = terrain.fine.get(fineKey(s.tx, s.tz)), S = ix.fine.size, x0 = s.tx * T, z0 = s.tz * T;
    const m = new THREE.Mesh(terrainGeometry(t.h, S, x0, z0, ix.fine.cell, { skirt: 20, paint: painter(S, x0, z0, ix.fine.cell) }), terrainMaterial);
    m.receiveShadow = true; m.name = 'terrain-fine'; m.matrixAutoUpdate = false; return m;
  }
  const drop = (s, k) => { if (s[k]) { group.remove(s[k]); s[k].geometry.dispose(); s[k] = null; } };

  let built = 0;
  function update(target) {
    built = 0;
    for (const s of squares.values()) {
      const d = dist(s, target);
      const wantFine = d < FINE_SHOW || (s.pinned && d < PINNED_SHOW);
      if (wantFine && !s.fine) {
        if (terrain.fine.has(fineKey(s.tx, s.tz))) { if (built < 1) { s.fine = fineMesh(s); group.add(s.fine); built++; } }
        else loadFine(s.tx, s.tz);
      }
      if (s.fine) s.fine.visible = wantFine;
      if (s.fine && d > FINE_DROP) drop(s, 'fine');
      const showFine = !!(s.fine && s.fine.visible);
      if (!showFine && d < COARSE_SHOW && !s.coarse && built < 6) { s.coarse = coarseMesh(s); group.add(s.coarse); built++; }
      if (s.coarse) s.coarse.visible = !showFine;
      if (s.coarse && d > COARSE_DROP) drop(s, 'coarse');
    }
  }

  return {
    group, terrain, update,
    /* fine heights under a place, kept loaded and drawn while near, before the place is laid out */
    async pin(bounds) {
      const tiles = await terrain.ensure(bounds);
      // drawn straight away, so the place never shows the flat sheet under it while the rest catches up
      for (const t of tiles) if (t) { const s = squares.get(fineKey(t.tx, t.tz)); if (s) { s.pinned = true; if (!s.fine) { s.fine = fineMesh(s); group.add(s.fine); } if (s.coarse) s.coarse.visible = false; } }
    },
    /* paint a place's town ground; squares already drawn are repainted */
    tint(box, layers) {
      addTint(box, layers);
      for (const s of squares.values()) if (s.fine && s.tx * T <= box[2] && (s.tx + 1) * T >= box[0] && s.tz * T <= box[3] && (s.tz + 1) * T >= box[1]) { const v = s.fine.visible; drop(s, 'fine'); s.fine = fineMesh(s); s.fine.visible = v; group.add(s.fine); }
    }
  };
}
