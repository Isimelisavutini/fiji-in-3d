/*
  The low parking deck behind ANZ House, along Joske Street: one storey with cars on its roof, as the
  satellite view shows it. Its walls and openings are estimates. The cars are put on by ../site.js.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { bx } from '../../../../../../../../../../city/shared/facade.js';

export function buildParkingDeck(root, { x0, x1, z0, z1, y }) {
  const std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const M = { concrete: std('#bdb6a8'), floor: std('#a9a59b'), dark: std('#2b2d2f'), line: std('#e9e7e0'), grille: std('#8d9194') };
  bx(root, x0 + 0.4, x1 - 0.4, 0, y - 0.3, z0 + 0.4, z1, M.dark);                      // the shaded floor below
  bx(root, x0, x1, y - 0.3, y, z0, z1, M.floor);
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.22], [x0, x0 + 0.22, z0, z1], [x1 - 0.22, x1, z0, z1]]) bx(root, a, b, y, y + 0.95, c, d, M.concrete);
  bx(root, x0, x1, y - 0.45, y, z0 - 0.05, z0 + 0.1, M.concrete);
  const n = 6, w = (x1 - x0 - 0.4) / n;
  for (let i = 0; i <= n; i++) bx(root, x0 + i * w, x0 + i * w + 0.4, 0, y, z0, z0 + 0.4, M.concrete);          // the Joske Street side: openings between posts
  for (let i = 0; i < n; i++) for (let k = 1; k < 9; k++) bx(root, x0 + 0.4 + i * w, x0 + (i + 1) * w, 0.15 + k * 0.3, 0.2 + k * 0.3, z0 + 0.15, z0 + 0.22, M.grille);
  for (const x of [x0, x1 - 0.4]) bx(root, x, x + 0.4, 0, y, z0, z1, M.concrete);
  for (let x = x0 + 1; x < x1 - 1; x += 2.6) bx(root, x, x + 0.1, y, y + 0.02, z0 + 0.6, z0 + 5.2, M.line);
}
