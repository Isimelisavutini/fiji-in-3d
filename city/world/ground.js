/*
  The land: the Suva peninsula outlined by the real coastline, then the ground cover drawn on top of
  it from the map (parks, sports fields, school grounds, car parks, market, woods, ponds and reef).
  With the terrain loaded (world/terrain/) the land outline and the large, quiet land uses are painted
  onto the hills (tint) and the sharper areas (parks, pitches, car parks, ponds, reef) and piers are
  draped over them. Without it (the Node tests) everything is drawn flat at sea level as before.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { points } from '../map/projection.js';
import { drape } from './terrain/drape.js';
import { GLOBAL_LOOK } from '../graphics/index.js';

const COVER = {
  beach: ['#d8c39a', 0.025],
  residential: ['#c9cfa9', 0.01], commercial: ['#cfc7b8', 0.01], industrial: ['#c2bdb2', 0.01], campus: ['#cfd3a4', 0.015],
  park: ['#6e9b4c', 0.02], grass: ['#86ad5a', 0.02], pitch: ['#5f9e46', 0.025], wood: ['#3f6f37', 0.02], wetland: ['#6f8f6a', 0.02],
  parking: ['#9b9b97', 0.03], busyard: ['#5a5e63', 0.03], market: ['#b8aa92', 0.03], water: ['#2a86ad', 0.035], pool: ['#3fb6d6', 0.04], reef: ['#4fb8b8', -0.45]
};

function shapeGeo(flat, y) {
  const pts = points(flat).map(p => new THREE.Vector2(p.x, -p.z));
  if (pts.length < 3) return null;
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  geo.deleteAttribute('uv');
  return geo;
}

const TINTED = new Set(['residential', 'commercial', 'industrial', 'campus']);

export function buildGround(scene, map, land3d = null, look = GLOBAL_LOOK) {
  const cover = k => look.ground.cover[k] || COVER[k][0];           // colours from the look, heights from COVER
  const landColour = map.kind === 'town' ? look.ground.town : look.ground.city;
  const group = new THREE.Group(); group.name = 'ground';
  if (land3d) {
    const layers = map.id === 'denarau' && land3d.terrain.denarau ? [] : [{ rings: map.land, colour: landColour }];
    for (const k of TINTED) layers.push({ rings: map.areas.filter(a => a.k === k).map(a => a.p), colour: cover(k) });
    land3d.tint(map.bounds, layers);
  }
  const land = land3d ? [] : map.land.map(r => shapeGeo(r, 0)).filter(Boolean);
  // country towns sit on the island's green; Suva's peninsula keeps its paler built-up ground
  if (land.length) {
  const landMesh = new THREE.Mesh(mergeGeometries(land), new THREE.MeshStandardMaterial({ color: landColour, roughness: 1 }));
  landMesh.receiveShadow = true; group.add(landMesh);
  }
  const byKind = {};
  for (const a of map.areas) {
    const c = COVER[a.k]; if (!c || (land3d && TINTED.has(a.k))) continue;
    const g = shapeGeo(a.p, c[1]); if (g) (byKind[a.k] ||= []).push(g);
  }
  for (const [k, geos] of Object.entries(byKind)) {
    const m = new THREE.MeshStandardMaterial({ color: cover(k), roughness: k === 'water' || k === 'pool' ? 0.3 : 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const mesh = new THREE.Mesh(drape(mergeGeometries(geos)), m); mesh.receiveShadow = true; mesh.name = 'cover-' + k;
    group.add(mesh);
  }
  // piers and wharves, as raised concrete strips
  const pier = [];
  for (const p of map.piers) {
    const P = points(p);
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], len = Math.hypot(b.x - a.x, b.z - a.z); if (len < 0.5) continue;
      const g = new THREE.BoxGeometry(6, 1, len); g.deleteAttribute('uv');
      g.rotateY(Math.atan2(b.x - a.x, b.z - a.z)); g.translate((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
      pier.push(g);
    }
  }
  if (pier.length) group.add(new THREE.Mesh(drape(mergeGeometries(pier)), new THREE.MeshStandardMaterial({ color: '#b5b0a5', roughness: 0.9 })));
  scene.add(group);
  return group;
}

/* is (x, z) on land? used to keep trees, people and cars out of the sea */
export function onLand(map, x, z) {
  for (const r of map.land) {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    if (c) return true;
  }
  return false;
}
