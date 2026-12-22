/*
  The rest of the Market Point block: the low round-ended store at Robertson Road and Nina Street with
  its painted wall, the shops under a brown canopy beside it, the blue gates and yard on Nina Street, the
  stained white building, and the long iron roofs behind. From the user's photo, sketches and satellite
  view (Dec 2026). Same frame as model.js. The shop's logo and slogans are left out.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { wall, bx, run, arc, fill, painted, write, wrapSign } from '../../../../../../../../../../city/shared/facade.js';
import { gable, cyl } from '../../../../../../../../../../city/shared/parts.js';
import { ORIGIN } from '../model.js';
import { paints } from './paints.js';

const v = (x, z) => ({ x: x - ORIGIN.x, z: z - ORIGIN.z });
const N0 = v(-948.1, -396.5), ROUND = arc(v(-955.6, -399.9), 7.5, -Math.PI / 2, 0, 14), W0 = v(-974, -407.4), W1 = v(-974, -396.5);
export const FRONT = [N0, ...ROUND, W0];
const box = (x0, x1, z0, z1) => [v(x1, z0), v(x0, z0), v(x0, z1), v(x1, z1)];
/* every part's outline, going round anticlockwise: for the footings and the clearance test */
export const PARTS = { round: [N0, ...ROUND, W0, W1], white: box(-974, -947.6, -381, -373), gable: box(-979, -947, -372.8, -353), nina: box(-959, -945.8, -349, -325), middle: [v(-960, -352.6), v(-980, -352.6), v(-980, -351), v(-963, -326), v(-960, -326)] };

export function buildMarketpoint() {
  const root = new THREE.Group(), M = paints(), H = 5.4; root.name = 'Marketpoint';
  // ---- the round store ----
  fill(root, PARTS.round, 0, 4.5, M.white);
  const front = wall(root, ROUND[ROUND.length - 1], W0), side = wall(root, N0, ROUND[0]);
  run(root, [N0, ...ROUND], 4.5, H, -0.25, 0, M.white); run(root, [N0, ...ROUND], 3.95, 4.35, 0, 0.05, M.band); run(root, [N0, ...ROUND], H, H + 0.12, -0.3, 0.08, M.fin); run(root, [N0, ...ROUND], 0, 0.3, 0, 0.05, M.fin);
  gable(root, 21, 9.6, 1.5, M.roof, 4.5, 0.1, (N0.x + W0.x) / 2 - 2, W0.z + 5.6);
  wrapSign(root, ROUND.slice(2, 12), 0.55, 3.75, 0.05, painted(1400, 512, '#e0d6bd', (g, w, h) => {
    g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a53a'; g.fillRect(0, 0, 60, h * 0.6); g.fillStyle = '#2f5b4e'; g.fillRect(0, h * 0.46, w, h * 0.13);
    write(g, 'MARKETPOINT', w / 2 + 20, h * 0.22, 170, w * 0.8, '#2d4a43', '900'); write(g, 'RB PATEL', w * 0.42, h * 0.79, 130, w * 0.4, '#b23a2c', '900');
    g.fillStyle = '#c23a30'; g.fillRect(w * 0.7, h * 0.74, w * 0.1, h * 0.1); g.beginPath(); g.moveTo(w * 0.8, h * 0.66); g.lineTo(w * 0.87, h * 0.79); g.lineTo(w * 0.8, h * 0.92); g.fill();
  }), 'Marketpoint');
  bx(side, 0.4, 2.8, 0.1, 2.9, 0, 0.09, M.shutter); { const g = wall(root, ROUND[12], ROUND[14]); bx(g, 0, g.L + 0.6, 0.1, 3.3, 0, 0.1, M.shutter); bx(g, 0.8, 0.9, 0.1, 3.3, 0.1, 0.13, M.shade); for (const y of [0.9, 2.3]) bx(g, 0.1, g.L + 0.5, y, y + 0.5, 0.1, 0.12, M.shade); }
  // ---- the shops under the brown canopy ----
  const L = front.L; bx(front, 0.8, L, 0, 3.5, 0, 0.05, M.black); bx(front, 0.6, L, 3.55, 4.25, 0, 2.9, M.brown); bx(front, 0.6, L, 4.25, 4.5, -0.2, 0.1, M.brown);
  for (const [a, b, m] of [[1.4, 3.8, M.dark], [4.6, 6.4, M.glass], [7.2, 9.4, M.glass], [10.2, 11.8, M.lit], [12.4, 14, M.dark], [14.6, 16.6, M.glass]]) { bx(front, a, b, m === M.dark ? 0.05 : 0.6, 2.7, 0.05, 0.1, m); if (m === M.dark) for (let k = 0; k < 4; k++) bx(front, a + 0.3 + k * 0.45, a + 0.6 + k * 0.45, 1, 2.1, 0.1, 0.3, [M.white, M.red, M.shutter, M.band][k]); }
  for (const x of [4.2, 6.8, 9.8, 12.1, 14.3]) bx(front, x - 0.14, x + 0.14, 0, 3.55, 0, 0.18, M.brown); bx(front, 6.9, 14, 2.85, 3.4, 0.05, 0.16, M.shade);
  run(root, [ROUND[14], W0], 0, 0.1, 0, 2.6, M.fin);
  // ---- Nina Street: the blue gates, then the white building with its tank ----
  const gates = wall(root, v(-948.1, -381), v(-948.1, -396.5)); for (let i = 0; i < 6; i++) bx(gates, i * gates.L / 6 + 0.08, (i + 1) * gates.L / 6 - 0.08, 0.1, 2.3 + (i % 2) * 0.25, -0.06, 0.06, i === 3 ? M.shutter : M.gate); for (let i = 0; i <= 6; i++) bx(gates, i * gates.L / 6 - 0.09, i * gates.L / 6 + 0.09, 0, 2.7, -0.09, 0.09, M.fin);
  fill(root, PARTS.white, 0, 7.6, M.white); const east = wall(root, PARTS.white[3], PARTS.white[0]); run(root, [...PARTS.white, PARTS.white[0]], 7.6, 8.05, -0.25, 0.04, M.fin);
  bx(east, 0.8, 7.2, 3.2, 3.4, 0, 1.6, M.canopy); bx(east, 1, 3.4, 0.1, 2.7, 0, 0.06, M.dark); bx(east, 4.6, 7, 0.6, 2.7, 0, 0.06, M.glass); for (const x of [1.2, 4.9]) { bx(east, x, x + 1.8, 4.9, 6.3, 0, 0.06, M.glass); bx(east, x - 0.2, x + 2, 6.5, 6.6, 0, 0.8, M.fin); }
  const t = v(-953, -377); cyl(root, 1, 1, 1.4, M.shutter, t.x, 7.7, t.z, 14); cyl(root, 1.05, 0.2, 0.35, M.fin, t.x, 9.1, t.z, 14);
  // ---- the long roofs behind ----
  fill(root, PARTS.gable, 0, 6, M.pale); const c = v(-963, -362.9); { const r = gable(root, 19.8, 32, 2, M.roof, 6, 0.25, c.x, c.z); r.rotation.y = 0; }
  fill(root, PARTS.nina, 0, 5.4, M.cream); const d = v(-952.4, -337); gable(root, 13.2, 24, 1.6, M.iron, 5.4, 0.3, d.x, d.z);
  for (const [P, h] of [[PARTS.gable, 6], [PARTS.nina, 5.4]]) { const g = wall(root, P[3], P[0]), n = Math.floor(g.L / 4); bx(g, 0.5, g.L - 0.5, 3.1, 3.3, 0, 1.9, M.canopy); for (let i = 0; i < n; i++) { const x = (i + 0.5) * g.L / n; bx(g, x - 1.4, x + 1.4, 0.2, 2.7, 0, 0.06, i % 3 === 1 ? M.shutter : i % 2 ? M.dark : M.glass); bx(g, x - 0.8, x + 0.8, 3.9, Math.min(h - 0.4, 5), 0, 0.06, M.glass); } }
  fill(root, PARTS.middle, 0, 3.8, M.iron);
  root.userData.lit = M.lit;
  return root;
}
