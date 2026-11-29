import * as THREE from '../../../../shared/three.js';
import { batch } from '../../../../shared/batch.js';
import { slab } from '../../../../shared/outline.js';
import { fitRect } from '../../../../map/buildings.js';
import { points } from '../../../../map/projection.js';
import { terrain } from '../../../../world/terrain/heights.js';
import { build } from './model.js';

export const TAPPOO_BUSINESS = 'Tappoo City Mall';
const VENUE = 'tappoocity';
const EDGE_CLEARANCE = 0.55;

export function reserveTappooCity(map) {
  const business = map.businesses?.find(item => item.n === TAPPOO_BUSINESS);
  const index = business?.b;
  const building = map.buildings[index];
  if (!building || building.p.length < 6 || (building.v && building.v !== VENUE)) return null;
  const outline = points(building.p);
  const rectangle = fitRect(outline);
  if (!rectangle || Math.min(rectangle.w, rectangle.d) <= 2 * EDGE_CLEARANCE) return null;
  building.v = VENUE;
  return { index, outline, rectangle };
}

export function buildTappooCity(scene, site) {
  const { outline, rectangle } = site;
  const { x, z } = rectangle;
  const wide = rectangle.w >= rectangle.d;
  const w = wide ? rectangle.w : rectangle.d, d = wide ? rectangle.d : rectangle.w;
  let fx = wide ? -rectangle.uz : rectangle.ux;
  let fz = wide ? rectangle.ux : rectangle.uz;
  // The southern long façade faces Nubukalou Creek.
  if (fz < 0) { fx = -fx; fz = -fz; }

  const root = new THREE.Group();
  const building = build();
  const bounds = new THREE.Box3().setFromObject(building);
  const size = bounds.getSize(new THREE.Vector3());
  const centre = bounds.getCenter(new THREE.Vector3());
  building.scale.set((w - 2 * EDGE_CLEARANCE) / size.x, 1, (d - 2 * EDGE_CLEARANCE) / size.z);
  building.position.set(-centre.x * building.scale.x, -bounds.min.y, -centre.z * building.scale.z);

  const placed = new THREE.Group();
  const ground = outline.map(point => terrain.ground(point.x, point.z));
  const grade = terrain.ground(x, z), base = Math.min(grade, ...ground);
  placed.position.set(x, grade + 0.18, z);
  placed.rotation.y = Math.atan2(fx, fz);
  placed.add(building);
  root.add(placed);
  slab(root, outline, base - 0.20, grade - base + 0.38, '#cecbd0');

  const group = batch(root, VENUE);
  scene.add(group);
  return { group, x, z, index: site.index };
}
