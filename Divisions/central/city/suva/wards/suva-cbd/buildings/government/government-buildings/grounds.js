/*
  The lawns of Government Buildings (the user's satellite view, Dec 2026): three big lawns on the
  Victoria Parade side, split by the two drives from the map, with the paved walk to the garden
  portico and the round bed of the Cakobau statue in the middle one (a plain stone plinth here); a
  lawn strip along Gladstone Road and one along the Southern Cross Road (Constitution Avenue) front.
  Positions are world metres read off the map's roads and outline; the building stands over them.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box, cyl } from '../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';

const LAWN = mat('#5b8f3f'), PATH = mat('#cfc8b8'), STONE = mat('#b9b2a3');

function flat(root, P, y, material) {
  const s = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true; root.add(m); return m;
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function buildGovernmentLawns(root) {
  // Victoria Parade side: between Thurston Street, the two drives and Constitution Avenue
  flat(root, rect(-1231, 550, -1174, 594.5), 0.05, LAWN);
  flat(root, rect(-1231, 601, -1174, 637.5), 0.05, LAWN);
  flat(root, rect(-1231, 644.5, -1174, 677.5), 0.05, LAWN);
  // the walk from Victoria Parade to the portico, and the statue's round bed and plinth
  flat(root, rect(-1231, 617.2, -1160, 620.8), 0.07, PATH);
  const c = { x: -1205, z: 619 };
  const ring = new THREE.Mesh(new THREE.CircleGeometry(6.5, 32), PATH); ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, 0.075, c.z); root.add(ring);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(5, 32), LAWN); bed.rotation.x = -Math.PI / 2; bed.position.set(c.x, 0.08, c.z); root.add(bed);
  box(root, 2.4, 1.6, 2.4, STONE, c.x, 0, c.z);
  cyl(root, 0.7, 0.6, 2.4, STONE, c.x, 1.6, c.z, 12);
  // along Gladstone Road: a strip on the building side of the road
  flat(root, [[-1046, 586], [-1022, 607], [-990, 641], [-952, 680], [-962, 681], [-997, 645], [-1029, 612], [-1051, 593]], 0.05, LAWN);
  // along the Constitution Avenue front, between the building and the footpath
  flat(root, rect(-1170, 671.5, -1022, 678), 0.05, LAWN);
}
