/*
  The land: the Suva peninsula outlined by the real coastline, then the ground cover drawn on top of
  it from the map (parks, sports fields, school grounds, car parks, market, woods, ponds and reef).
  The ground is flat: Suva's hills are not modelled yet.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { points } from '../map/projection.js';

const COVER = {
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

export function buildGround(scene, map) {
  const group = new THREE.Group(); group.name = 'ground';
  const land = map.land.map(r => shapeGeo(r, 0)).filter(Boolean);
  // country towns sit on the island's green; Suva's peninsula keeps its paler built-up ground
  const landMesh = new THREE.Mesh(mergeGeometries(land), new THREE.MeshStandardMaterial({ color: map.kind === 'town' ? '#8fab62' : '#c3c9a0', roughness: 1 }));
  landMesh.receiveShadow = true; group.add(landMesh);
  const byKind = {};
  for (const a of map.areas) {
    const c = COVER[a.k]; if (!c) continue;
    const g = shapeGeo(a.p, c[1]); if (g) (byKind[a.k] ||= []).push(g);
  }
  for (const [k, geos] of Object.entries(byKind)) {
    const m = new THREE.MeshStandardMaterial({ color: COVER[k][0], roughness: k === 'water' || k === 'pool' ? 0.3 : 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const mesh = new THREE.Mesh(mergeGeometries(geos), m); mesh.receiveShadow = true; mesh.name = 'cover-' + k;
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
  if (pier.length) group.add(new THREE.Mesh(mergeGeometries(pier), new THREE.MeshStandardMaterial({ color: '#b5b0a5', roughness: 0.9 })));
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
