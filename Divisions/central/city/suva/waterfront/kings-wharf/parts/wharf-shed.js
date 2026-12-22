/*
  The long wharf shed. Its two-storey office end faces Harris Road: a wide, low gable in grey sheeting
  with blue trim, two iron awnings over blue-framed windows, an aerial on the ridge and a flat-roofed
  annexe on the wharf side. Frame: the gable stands at z = 0 facing +z, the shed runs back to -DEEP.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { block, through, bar } from './kit.js';

export const WIDE = 20.1, DEEP = 90.3;
const W = WIDE / 2, EAVE = 4.6, RIDGE = 8.7;
const slope = x => RIDGE - (RIDGE - EAVE) * Math.abs(x) / W;

function window(g, M, x0, x1, y0, y1, panes) {
  block(g, x0 - 0.1, x1 + 0.1, y0 - 0.12, y1 + 0.1, 0, 0.05, M.lightBlue); block(g, x0, x1, y0, y1, 0, 0.09, M.glass);
  for (let i = 1; i < panes; i++) { const x = x0 + (x1 - x0) * i / panes; block(g, x - 0.05, x + 0.05, y0, y1, 0.05, 0.13, M.lightBlue); }
}
function awning(g, M, x0, x1, y, out = 1.5) {
  const w = x1 - x0, o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, Math.hypot(out, 0.75)), M.iron);
  o.position.set((x0 + x1) / 2, y - 0.36, out / 2); o.rotation.x = Math.atan2(0.75, out); o.castShadow = true; g.add(o);
  for (const x of [x0 + 0.05, x1 - 0.05]) bar(g, [x, y - 0.75, out], [x, y - 1.1, 0], 0.06, M.steel);
}

export function buildShed(M) {
  const g = new THREE.Group();
  through(g, 0, -DEEP, [[-W, -2.5], [W, -2.5], [W, EAVE], [0, RIDGE], [-W, EAVE]], M.wall);
  for (const s of [1, -1]) {                                              // the roof, with blue barge boards and gutters
    const L = Math.hypot(W + 0.6, (RIDGE - EAVE) * (W + 0.6) / W), a = Math.atan2(RIDGE - EAVE, W), r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, DEEP + 0.9), M.cream);
    r.position.set(s * (W + 0.6) / 2, slope((W + 0.6) / 2) + 0.1, -DEEP / 2); r.rotation.z = -s * a; r.castShadow = r.receiveShadow = true; g.add(r);
    const barge = new THREE.Mesh(new THREE.BoxGeometry(L, 0.32, 0.1), M.blue); barge.position.set(s * (W + 0.6) / 2, slope((W + 0.6) / 2) - 0.02, 0.48); barge.rotation.z = -s * a; g.add(barge);
    block(g, s * (W + 0.6) - 0.12, s * (W + 0.6) + 0.12, EAVE - 0.62, EAVE - 0.2, -DEEP - 0.4, 0.4, M.blue);
    for (let z = -4; z > -DEEP; z -= 6.6) {                               // downpipes and doors down the long walls
      block(g, s * W - 0.1, s * W + 0.1, 0, EAVE - 0.3, z - 0.14, z + 0.14, M.blue);
      const n = Math.round(-z / 6.6); if (n % 3 === 1 && !(s > 0 && z > -42)) block(g, s * W - 0.07, s * W + 0.07, 0, 3.7, z - 5.4, z - 1.4, s > 0 ? M.lightBlue : M.wallDark);
    }
  }
  block(g, -0.25, 0.25, RIDGE + 0.08, RIDGE + 0.24, -DEEP - 0.4, 0.4, M.cream);
  // the office end
  block(g, -W, W, 3.42, 3.56, 0, 0.06, M.wallDark);
  awning(g, M, -6.1, 5.6, 6.5); window(g, M, -5.6, -2.4, 4.2, 5.35, 3); window(g, M, -1.6, 1.6, 4.2, 5.35, 3); window(g, M, 2.4, 5.2, 4.2, 5.35, 3);
  awning(g, M, -1.9, 4.1, 3.4, 1.2); window(g, M, -1.6, 0.8, 0.95, 2.35, 3); window(g, M, 1.4, 3.8, 0.95, 2.35, 3);
  window(g, M, -5.6, -3.2, 1.1, 2.3, 2); window(g, M, 6.4, 8.4, 1.1, 2.3, 2);
  block(g, 1.2, 2.05, 3.6, 4.1, 0, 0.45, M.white); block(g, -7.4, -6.5, 0, 2.1, 0, 0.07, M.dark);
  // the aerial on the ridge
  bar(g, [0, RIDGE, -1.5], [0, RIDGE + 5.2, -1.5], 0.07, M.steel);
  for (const [y, w] of [[2.2, 1.7], [2.9, 1.3], [3.7, 1.7], [4.6, 0.9]]) { bar(g, [-w / 2, RIDGE + y, -1.5], [w / 2, RIDGE + y, -1.5], 0.045, M.steel); for (const s of [1, -1]) bar(g, [s * w / 2, RIDGE + y - 0.4, -1.5], [s * w / 2, RIDGE + y + 0.4, -1.5], 0.04, M.steel); }
  // the annexe on the wharf side
  block(g, -W - 7, -W, -2.5, 3.1, -19, -7.5, M.wallDark); block(g, -W - 7.3, -W, 3.1, 3.3, -19.3, -7.2, M.iron);
  for (let i = 0; i < 3; i++) block(g, -W - 6.3 + i * 2.2, -W - 4.8 + i * 2.2, 1.1, 2.2, -7.52, -7.43, M.glass);
  return g;
}
