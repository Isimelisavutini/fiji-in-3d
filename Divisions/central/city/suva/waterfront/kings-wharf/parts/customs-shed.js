/*
  The long customs shed on Harris Road, on its stepped OpenStreetMap outline: two storeys of offices at
  the gate end, then a long blank store, all under one low iron roof with a deep blue eave.
  Frame: x north along the road wall (z = 0), +z out to the road.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { block, along } from './kit.js';

/* the outline's steps: [x0, x1, back z, front z] */
export const STEPS = [[-18.1, -10, -13.4, -1.7], [-10, -0.3, -17.9, -1.7], [-0.3, 12.9, -20.2, 0], [12.9, 78.1, -23.2, 0], [78.1, 91.6, -19.5, 0]];
const EAVE = 6.4, TOP = 8.5;

export function buildCustoms(M) {
  const g = new THREE.Group();
  for (const [x0, x1, zb, zf] of STEPS) {
    const knee = zf - 3, mid = -11, side = [[zf, -2.5], [zf, EAVE], [knee, TOP - 0.5], [mid, TOP]]; if (zb < mid - 1) side.push([zb, 6]); else side.push([zb, TOP - 0.4]); side.push([zb, -2.5]);
    along(g, x0, x1, side, M.block);
    const over = [[zf + 0.7, EAVE - 0.12], [zf + 0.7, EAVE + 0.02], [knee, TOP - 0.38], [mid, TOP + 0.12], ...(zb < mid - 1 ? [[zb - 0.5, 5.95], [zb - 0.5, 5.8]] : [[zb - 0.5, TOP - 0.3], [zb - 0.5, TOP - 0.45]]), [mid, TOP - 0.02], [knee, TOP - 0.52]];
    along(g, x0 - (x0 < -18 ? 0.5 : 0), x1 + (x1 > 91 ? 0.5 : 0), over, M.iron);
    block(g, x0, x1, EAVE - 0.95, EAVE + 0.02, zf, zf + 0.75, M.blue);
  }
  const front = x => (x < -0.3 ? -1.7 : 0), pane = (x0, x1, y0, y1, n = 3) => {
    const z = front(x0); block(g, x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, z, z + 0.05, M.lightBlue); block(g, x0, x1, y0, y1, z, z + 0.09, M.glass);
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; block(g, x - 0.05, x + 0.05, y0, y1, z, z + 0.13, M.lightBlue); }
  };
  // the offices: upper windows, coolers, the ground floor's openings
  pane(-17.2, -13, 3.6, 5.2, 4); pane(-11.2, -8, 3.6, 5.2, 3); pane(-5.6, -4.2, 3.9, 5, 1); pane(-2.4, -1, 3.9, 5, 1);
  for (const x of [-16.6, -9.6]) block(g, x, x + 1.3, 0, 2.2, -1.7, -1.62, M.dark);
  block(g, -12.4, -11.5, 3.2, 3.8, -1.7, -1.25, M.white); block(g, 0.4, 5.2, 0, 2.7, 0, 2.2, M.wallDark);
  // its end wall towards the gate
  for (const [z0, z1] of [[-12.4, -9.4], [-7.6, -4.6]]) { block(g, -18.17, -18.1, 3.5, 5.1, z0, z1, M.lightBlue); block(g, -18.21, -18.1, 3.62, 4.98, z0 + 0.12, z1 - 0.12, M.glass); const a = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, z1 - z0 + 0.6), M.iron); a.position.set(-18.7, 5.3, (z0 + z1) / 2); a.rotation.z = 0.4; a.castShadow = true; g.add(a); }
  block(g, -18.55, -18.1, 2.5, 3.1, -8.9, -8, M.white); block(g, -18.18, -18.1, 0, 2.2, -8.9, -7.8, M.lightBlue);
  // the store: pilasters down both sides, roller doors to the yard
  for (let x = 6.4; x < 91; x += 6.5) { block(g, x - 0.2, x + 0.2, 0, EAVE - 0.9, 0, 0.22, M.wallDark); const s = STEPS.find(q => x > q[0] && x <= q[1]); block(g, x - 0.2, x + 0.2, 0, 5.8, s[2] - 0.2, s[2], M.wallDark); if (x > 20 && x < 74 && Math.round(x / 6.5) % 2) block(g, x + 0.9, x + 5.4, 0, 4.4, s[2] - 0.1, s[2], M.lightBlue); }
  return g;
}
