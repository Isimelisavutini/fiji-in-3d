/*
  Radisson Blu Resort Fiji Denarau Island site placement.
  Excludes the resort's 13 mapped OpenStreetMap building footprints and 2 lagoon pool polygons
  from generic town generation, extracts those real pool shapes for the custom resort model,
  drapes the lagoons and decks onto Denarau's 15 m terrain grid, and seats each wing, pavilion,
  cabana and tree individually on the local ground height.
*/
import { batch } from '../../../../../../../city/graphics/batch.js';
import { seatAll } from '../../../../../../../city/world/terrain/drape.js';
import { build } from './model.js';

// Metre coordinates in the city projection, aligned to the mapped resort wings.
const X = -112978;
const Z = -40280;

function centroidOf(flat) {
  let x = 0, z = 0;
  for (let i = 0; i < flat.length; i += 2) {
    x += flat[i] - X;
    z += flat[i + 1] - Z;
  }
  const n = flat.length / 2 || 1;
  return [x / n, z / n];
}

function inRadissonBounds(x, z) {
  return x >= -126 && x <= 78 && z >= -80 && z <= 82;
}

export function isRadissonFootprint({ p }) {
  const [x, z] = centroidOf(p);
  return inRadissonBounds(x, z);
}

export function isRadissonPool(area) {
  if (!area || area.k !== 'pool' || !area.p) return false;
  const [x, z] = centroidOf(area.p);
  return inRadissonBounds(x, z);
}

function extractLocalPools(map) {
  if (!map || !map.areas) return null;
  const pools = [];
  for (const area of map.areas) {
    if (!isRadissonPool(area)) continue;
    const pts = [];
    for (let i = 0; i < area.p.length; i += 2) {
      pts.push([area.p[i] - X, area.p[i + 1] - Z]);
    }
    if (pts.length >= 3) pools.push(pts);
  }
  return pools.length ? pools : null;
}

export function buildRadissonBlu(scene, map = null) {
  const pools = extractLocalPools(map);
  const model = build({ pools });
  // Shift each top-level child into world (X, Z) while keeping draped flat meshes at origin
  // so seatAll() drapes the lagoon pools/decks and seats every wing, pavilion and tree on its own ground.
  for (const child of model.children) {
    if (child.isMesh && child.position.x === 0 && child.position.z === 0) {
      child.geometry.translate(X, 0, Z);
    } else {
      child.position.x += X;
      child.position.z += Z;
    }
  }
  seatAll(model);
  const resort = batch(model, 'radisson-blu-denarau');
  scene.add(resort);
  return resort;
}
