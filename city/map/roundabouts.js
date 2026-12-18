/*
  Roundabouts: a road the map draws as a small closed ring (under 90 m across) is a roundabout. It
  gets a raised grass island inside the ring, edged with a kerb. Traffic in Fiji goes round them
  clockwise (keeping left).
*/
import * as THREE from '../shared/three.js';
import { roadWidth, drawnWidth } from './road-width.js';

export function findRoundabouts(map, points, drive) {
  const out = [];
  for (const r of map.roads) {
    if (!drive.has(r.t) || r.t === 'service' || r.p.length < 10) continue;
    const n = r.p.length;
    if (Math.hypot(r.p[0] - r.p[n - 2], r.p[1] - r.p[n - 1]) > 0.5) continue;
    const P = points(r.p).slice(0, -1);
    const xs = P.map(p => p.x), zs = P.map(p => p.z), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    if (span > 90 || span < 8) continue;
    const c = { x: xs.reduce((a, b) => a + b, 0) / P.length, z: zs.reduce((a, b) => a + b, 0) / P.length };
    const R = P.reduce((s, p) => s + Math.hypot(p.x - c.x, p.z - c.z), 0) / P.length;
    out.push({ road: r, x: c.x, z: c.z, R, island: R - drawnWidth(r) / 2 - 0.4 });
  }
  return out;
}

const GRASS = new THREE.MeshStandardMaterial({ color: '#6f9e4c', roughness: 0.95 });
const KERB = new THREE.MeshStandardMaterial({ color: '#d6d2c8', roughness: 0.9 });

export function buildRoundaboutIslands(list) {
  const g = new THREE.Group(); g.name = 'roundabouts';
  for (const rb of list) {
    if (rb.island < 1.2) continue;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(rb.island - 0.3, rb.island - 0.3, 0.2, 28), GRASS);
    top.position.set(rb.x, 0.1, rb.z); top.receiveShadow = true; g.add(top);
    const kerb = new THREE.Mesh(new THREE.CylinderGeometry(rb.island, rb.island, 0.18, 28, 1, true), KERB);
    kerb.position.set(rb.x, 0.09, rb.z); kerb.material.side = THREE.DoubleSide; g.add(kerb);
    const ring = new THREE.Mesh(new THREE.RingGeometry(rb.island - 0.3, rb.island, 28), KERB);
    ring.rotation.x = -Math.PI / 2; ring.position.set(rb.x, 0.181, rb.z); g.add(ring);
  }
  return g;
}
