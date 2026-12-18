import * as THREE from '../../../../../../../../../city/shared/three.js';
import { ball, box } from '../../../../../../../../../city/shared/parts.js';
import { inside, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { frontCoordinates, frontPoint } from './layout.js';

const LAWN = '#668d45';
const POOL_WATER = mat('#409eb6', 'satin');
const POOL_COPING = '#ded8c6';
const POOL_DECK = '#bcb5a6';
const SEAWALL = '#938d83';
const SEAWALL_CAP = '#d0c6b4';
const SEAWALL_H = 0.92;
const POOL_COPING_W = 0.36;
const POOL_DECK_W = 2.75;
const HEDGE_D = 17;
const HEDGE_INNER = 7.4;
const HEDGE_OUTER = 18;

// Use the mapped leisure pool and grass within the hotel site.
export function hotelGrounds(map, layout) {
  if (!layout?.front) return null;
  const { front } = layout;
  const poolArea = (map.areas || []).find(area => {
    if (area.k !== 'pool') return false;
    const { along, depth } = frontCoordinates(front, area.p[0], area.p[1]);
    return Math.abs(along) < 22 && depth < -42 && depth > -110;
  });
  if (!poolArea) return null;
  const pool = points(poolArea.p);
  const lawnAnchor = frontPoint(front, 16, -87);
  const grass = (map.areas || []).find(area =>
    area.k === 'grass' && inside(points(area.p), lawnAnchor.x, lawnAnchor.z));
  return { pool, lawn: grass ? points(grass.p) : null };
}

function surface(root, boundary, y, colour, hole = null) {
  const vector = p => new THREE.Vector2(p.x, -p.z);
  const shape = new THREE.Shape(boundary.map(vector));
  if (hole) shape.holes.push(new THREE.Path(hole.map(vector)));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  const mesh = new THREE.Mesh(geometry, typeof colour === 'string' ? mat(colour) : colour);
  mesh.receiveShadow = true;
  root.add(mesh);
}

function seawall(root, outline, front) {
  let edge = null;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 25) continue;
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const { depth } = frontCoordinates(front, x, z);
    if (!edge || depth < edge.depth) edge = { a, b, x, z, length, depth };
  }
  if (!edge) return;
  const yaw = Math.atan2(edge.b.x - edge.a.x, edge.b.z - edge.a.z);
  const x = edge.x + front.nx * 0.26, z = edge.z + front.nz * 0.26;
  box(root, 0.7, SEAWALL_H, edge.length, SEAWALL, x, -0.36, z).rotation.y = yaw;
  box(root, 0.88, 0.10, edge.length, SEAWALL_CAP, x, 0.56, z).rotation.y = yaw;
}

function entranceHedges(root, front) {
  for (const side of [-1, 1]) {
    for (let distance = HEDGE_INNER; distance <= HEDGE_OUTER; distance += 0.72) {
      const { x, z } = frontPoint(front, distance * side, HEDGE_D);
      const variant = Math.floor(distance * 10) % 3;
      const green = ['#47623a', '#547044', '#5a7442'][variant];
      ball(root, 0.48, green, x, 0.36 + variant * 0.045, z, 1, 0.74, 0.90, 8);
    }
  }
}

export function buildHotelGrounds(root, map, layout) {
  if (!layout.front) return;
  const grounds = hotelGrounds(map, layout);
  if (grounds) {
    const { lawn, pool } = grounds;
    if (lawn) {
      surface(root, lawn, 0.036, LAWN);
      seawall(root, lawn, layout.front);
    }
    const copingEdge = offsetOutline(pool, POOL_COPING_W);
    surface(root, offsetOutline(pool, POOL_DECK_W), 0.081, POOL_DECK, copingEdge);
    surface(root, copingEdge, 0.115, POOL_COPING, pool);
    surface(root, pool, 0.091, POOL_WATER);
  }
  entranceHedges(root, layout.front);
}
