/*
  RB Patel's supermarket corner at Rodwell Road and Robertson Road, from the user's photo and sketches
  (Dec 2026): two storeys with a round corner carrying tall concrete fins and the shop's name, long
  sun-louvre screens down both streets, a deep canopy over the footpath, black tiled wall along Robertson
  Road and shopfronts round the corner. The shop's logo and slogans are left out.

  Model frame: map axes (x east, z south) from ORIGIN, floor at y = 0. The plan follows the
  OpenStreetMap block (© OpenStreetMap contributors, ODbL), drawn back to leave Rodwell Road's footpath.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, run, arc, fill, painted, write, sign, wrapSign } from '../../../../../../../../../city/shared/facade.js';
import { hip } from '../../../../../../../../../city/shared/parts.js';
import { paints } from './parts/paints.js';

export const meta = { id: 'rb-patel-market-point', name: 'RB Patel Market Point', storeys: 2, size: [32, 34] };
export const ORIGIN = { x: -987, z: -392 };
const v = (x, z) => ({ x: x - ORIGIN.x, z: z - ORIGIN.z });
const A = v(-974, -407.4), BEND = arc(v(-991.6, -398.4), 9, 0, Math.PI / 2, 14), S1 = v(-1001.2, -383.4), S2 = v(-1001.4, -377), BACK = v(-974, -377);
export const OUTLINE = [A, ...BEND, S1, S2, BACK];
const CAN = 3.75, SILL = 4.95, HEAD = 7.35, TOP = 8.5;

/* a screen of concrete sun louvres: uprights with short blades between */
function louvres(g, M, x0, x1) {
  bx(g, x0, x1, SILL, HEAD, 0, 0.06, M.shade); bx(g, x0 - 0.1, x1 + 0.1, HEAD, HEAD + 0.16, 0, 0.75, M.fin); bx(g, x0 - 0.1, x1 + 0.1, SILL - 0.16, SILL, 0, 0.75, M.fin);
  const n = Math.round((x1 - x0) / 1.25), w = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) bx(g, x0 + i * w - 0.06, x0 + i * w + 0.06, SILL, HEAD, 0, 0.72, M.fin);
  for (let k = 1; k < 7; k++) { const b = bx(g, x0, x1, 0, 0.06, 0.12, 0.6, M.fin); b.position.y = SILL + k * (HEAD - SILL) / 7; }
}

export function build() {
  const root = new THREE.Group(), M = paints(); root.name = meta.name;
  fill(root, OUTLINE, 0, TOP, M.cream); hip(root, 22, 24, 1.3, M.roof, TOP, 0, 0.8, 0.5);
  const north = wall(root, A, BEND[0]), west = wall(root, BEND[BEND.length - 1], S1), link = wall(root, S1, S2), street = [A, ...BEND, S1, S2];
  // the parapet, canopy and its dark edge all the way round
  run(root, street, TOP, TOP + 0.35, -0.3, 0.06, M.pale); run(root, street, CAN, CAN + 0.22, 0, 2.1, M.canopy); run(root, street, CAN - 0.12, CAN + 0.3, 2.1, 2.22, M.black);
  louvres(north, M, 1.2, north.L - 0.8); louvres(west, M, 1.1, west.L - 0.3);
  bx(north, -0.2, 0.25, 0, TOP + 0.35, -0.2, 0.3, M.pale);
  // the round corner: fins over a dark strip of windows, a ledge, and the name above
  run(root, BEND, SILL - 0.3, HEAD + 0.25, 0, 0.07, M.shade); run(root, BEND, SILL - 0.5, SILL - 0.3, 0, 0.95, M.fin); run(root, BEND, HEAD + 0.25, HEAD + 0.45, 0, 0.95, M.fin);
  run(root, BEND, HEAD + 0.45, TOP + 0.9, 0, 0.25, M.pale);
  for (let i = 0; i < BEND.length - 1; i++) { const g = wall(root, BEND[i], BEND[i + 1]); bx(g, 0.16, g.L - 0.16, SILL + 0.1, HEAD - 0.2, 0.07, 0.1, M.glass); for (const x of [0, g.L / 2]) bx(g, x - 0.06, x + 0.06, SILL - 0.3, HEAD + 0.25, 0, 0.85, M.fin); }
  wrapSign(root, BEND.slice(2, 13), HEAD + 0.62, TOP + 0.75, 0.3, painted(1536, 192, '#2b3330', (g, w, h) => { g.fillStyle = '#2b3330'; g.fillRect(0, 0, w, h); write(g, 'RB PATEL', w / 2, h / 2 + 6, 170, w * 0.72, '#e2582c', '900'); }), 'RB Patel');
  bx(west, -0.05, 0.55, CAN, TOP + 2.1, -0.3, 1.05, M.pale);                 // the tall blade beside it
  // street level: black tiles on Robertson Road, then money changers and shops, then the supermarket's way in
  bx(north, 0.2, north.L, 0, CAN, 0, 0.06, M.black); for (let x = 2; x < north.L - 1; x += 3) bx(north, x, x + 0.25, 1.9, 2.2, 0.06, 0.09, M.fin);
  for (let i = 1; i < BEND.length - 1; i += 1) {
    const g = wall(root, BEND[i], BEND[i + 1]), c = i < 5 ? M.yellow : i < 9 ? M.red : M.yellow; bx(g, 0, g.L, 2.75, CAN, 0, 0.1, c); bx(g, 0, g.L, 0, 0.45, 0, 0.08, M.shade);
    bx(g, 0.06, g.L - 0.06, 0.45, 2.7, 0, 0.07, i === 6 || i === 10 ? M.dark : i % 2 ? M.glass : M.lit);
  }
  bx(west, 0.6, west.L, 0, 2.85, 0, 0.05, M.dark); bx(west, 0.6, 3, 0.4, 2.7, 0, 0.09, M.glass); bx(west, 11.6, west.L - 0.3, 0.4, 2.7, 0, 0.09, M.glass);
  for (let x = 3.2; x < 11.6; x += 2.1) { bx(west, x - 0.12, x + 0.12, 0, 2.85, 0, 0.16, M.pale); bx(west, x + 0.5, x + 1.6, 0.1, 2.3, 0.05, 0.08, M.lit); }
  sign(west, 5.4, 0.75, 5.2, 3.3, 0.12, painted(720, 100, '#d9d5c9', (g, w, h) => { g.fillStyle = '#dcd8cc'; g.fillRect(0, 0, w, h); write(g, 'RB PATEL', w / 2, h / 2 + 4, 84, w * 0.9, '#b23a2c', '900'); }), 'RB Patel');
  sign(west, 5.4, 0.75, 10.8, 3.3, 0.12, painted(720, 100, '#d9d5c9', (g, w, h) => { g.fillStyle = '#dcd8cc'; g.fillRect(0, 0, w, h); write(g, 'MARKET POINT', w / 2, h / 2 + 4, 84, w * 0.92, '#2f4a3b', '900'); }), 'Market Point');
  bx(west, 0.6, west.L, 2.85, CAN, 0, 0.08, M.cream);
  // the plain bay joining it to the 1930 building
  for (let i = 0; i < 3; i++) bx(link, 0.8 + i * 1.8, 1.9 + i * 1.8, 5.4, 6.7, 0, 0.07, M.glass); bx(link, 0.4, link.L - 0.4, 0.3, 2.8, 0, 0.07, M.glass); bx(link, 0, link.L, 2.85, CAN, 0, 0.08, M.red);
  run(root, street, 0, 0.1, 0, 1.8, M.fin);
  root.userData.lit = M.lit;
  return root;
}
