/*
  Shared geometry helpers for Radisson Blu Resort Fiji Denarau Island sections:
  structural beams, draped flat polygons, concave-safe coping ribbons, cabanas and loungers.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { box, cyl, group, hip } from '../../../../../../../../city/shared/parts.js';
import {
  M_CANVAS, M_DECK, M_LOUNGER, M_LOUNGER_PAD, M_THATCH, M_TIMBER, M_TRIM, M_UMBRELLA, M_WALL,
} from './materials.js';

export function beam(root, a, b, material = M_WALL) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mesh = box(root, 0.24, from.distanceTo(to), 0.24, material);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
}

/* Flat ground/pool polygon in local coordinates (kept at origin so seatAll drapes it). */
export function flatPoly(root, pts, y, material, name) {
  if (!pts || pts.length < 3) return null;
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  geo.deleteAttribute('uv');
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

/* Outward sandstone coping ribbon around any closed polygon (concave-safe). */
export function copingRibbon(root, pts, width, y, material, name) {
  if (!pts || pts.length < 3) return null;
  const n0 = pts.length;
  const ring = (pts[0][0] === pts[n0 - 1][0] && pts[0][1] === pts[n0 - 1][1]) ? pts.slice(0, -1) : pts;
  const n = ring.length;
  if (n < 3) return null;

  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const sign = area2 >= 0 ? -1 : 1;

  const normals = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    normals.push([sign * (-dz / len), sign * (dx / len)]);
  }

  const outer = [];
  for (let i = 0; i < n; i++) {
    const nPrev = normals[(i - 1 + n) % n];
    const nNext = normals[i];
    let mx = nPrev[0] + nNext[0], mz = nPrev[1] + nNext[1];
    const mLen = Math.hypot(mx, mz);
    if (mLen < 0.05) { mx = nNext[0]; mz = nNext[1]; }
    else { mx /= mLen; mz /= mLen; }
    const dot = Math.max(0.55, mx * nNext[0] + mz * nNext[1]);
    const scale = Math.min(1.6, 1 / dot) * width;
    outer.push([ring[i][0] + mx * scale, ring[i][1] + mz * scale]);
  }

  const pos = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = ring[i], b = ring[j], c = outer[j], d = outer[i];
    if (sign < 0) {
      pos.push(a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]);
      pos.push(a[0], y, a[1], d[0], y, d[1], c[0], y, c[1]);
    } else {
      pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
      pos.push(a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

export function cabana(root, x, z, yaw = 0, thatched = false) {
  const g = group(thatched ? 'Beachfront daybed cabana' : 'Pool cabana');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  box(g, 4.4, 0.18, 4.4, M_DECK, 0, 0.06, 0);
  for (const dx of [-1.9, 1.9]) {
    for (const dz of [-1.9, 1.9]) {
      cyl(g, 0.09, 0.09, 2.75, M_TIMBER, dx, 0.24, dz, 8);
      if (thatched) {
        cyl(g, 0.22, 0.14, 2.55, M_CANVAS, dx * 0.92, 0.28, dz * 0.92, 6);
      }
    }
  }
  if (thatched) {
    box(g, 2.6, 0.38, 2.4, M_LOUNGER, 0, 0.24, 0);
    hip(g, 4.9, 4.9, 1.55, M_THATCH, 2.95, 0.25, 0, 0);
  } else {
    hip(g, 4.7, 4.7, 1.05, M_CANVAS, 2.95, 0.16, 0, 0);
  }
}

export function loungerRow(root, x, z, yaw, count = 4, withUmbrellas = true) {
  const g = group('Sun loungers');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  const span = (count - 1) * 1.55;
  for (let i = 0; i < count; i++) {
    const u = -span / 2 + i * 1.55;
    box(g, 0.72, 0.24, 1.9, M_LOUNGER, u, 0.08, 0);
    box(g, 0.66, 0.08, 1.82, M_LOUNGER_PAD, u, 0.32, 0);
    box(g, 0.66, 0.42, 0.12, M_LOUNGER_PAD, u, 0.36, -0.82);
    if (withUmbrellas && i % 2 === 0) {
      cyl(g, 0.05, 0.05, 2.45, M_TRIM, u + 0.75, 0.08, -0.95, 6);
      cyl(g, 1.45, 0.08, 0.48, (i / 2) % 2 === 0 ? M_CANVAS : M_UMBRELLA, u + 0.75, 2.3, -0.95, 10);
    }
  }
}
