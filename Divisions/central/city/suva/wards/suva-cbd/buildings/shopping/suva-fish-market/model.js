/*
  The fish market by Nabukalou Creek: a long, low open hall under a blue-edged iron roof, with yellow
  mesh screens and rows of stalls. Photo 8 of the user's set (Dec 2026) shows its Scott Street end;
  the rest is an estimate on the OpenStreetMap outline.
  Model frame: the origin is the west end of the creek side, +x towards Scott Street, the hall at z < 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box } from '../../../../../../../../../city/shared/parts.js';

export const meta = { id: 'suva-fish-market', name: 'Suva fish market', storeys: 1, size: [73.6, 7.1] };
export function build() {
  const g = new THREE.Group(), L = 73.6, D = 7.1; g.name = meta.name;
  box(g, L, 0.1, D, '#98948b', L / 2, 0, -D / 2);
  for (let i = 0; i <= 14; i++) for (const z of [-0.2, -D + 0.2]) box(g, 0.16, 3.1, 0.16, '#d8d6cc', 0.2 + i * (L - 0.4) / 14, 0.1, z);
  const roof = box(g, L + 1, 0.12, D + 1.4, '#a9b1b3', L / 2, 3.35, -D / 2); roof.rotation.x = -0.05;
  for (const z of [0.62, -D - 0.62]) box(g, L + 1, 0.36, 0.1, '#2c6796', L / 2, 3.1, z);
  for (const x of [-0.45, L + 0.45]) box(g, 0.1, 0.36, D + 1.3, '#2c6796', x, 3.12, -D / 2);
  for (let i = 0; i < 14; i++) {
    const x = 0.2 + (i + 0.5) * (L - 0.4) / 14;
    if (i % 3 !== 1) for (const y of [1, 1.45, 1.9, 2.35]) box(g, 4.9, 0.05, 0.05, '#d9b52c', x, y, -0.2);
    for (const k of [-2, -1, 0, 1, 2]) if (i % 3 !== 1) box(g, 0.05, 1.5, 0.05, '#d9b52c', x + k * 1.1, 0.9, -0.2);
    for (const z of [-2, -5]) { box(g, 4, 0.85, 1.1, '#cfd6d6', x, 0.1, z); box(g, 3.7, 0.14, 0.9, ['#7f98a6', '#b9785f', '#8fa7a0'][(i + (z < -3)) % 3], x, 0.95, z); }
  }
  return g;
}
