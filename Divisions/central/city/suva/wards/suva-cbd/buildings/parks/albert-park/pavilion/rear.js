/*
  The back of the pavilion, on Ratu Cakobau Road (the user's street photos): the upper rooms show a
  row of tall louvred windows to the road; the centre wing on the map is the open rear entrance,
  where a wide concrete stair with steel rails climbs to the deck under a pointed roof on dark
  columns with Y-shaped struts; beside it the ground floor opens as a covered walk-through to the field.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { box, cyl, group } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';
import { beam } from './beam.js';
import { louvred, REAR_LIMIT } from './ground-floor.js';

export function buildRear(g, { L, D, outline }) {
  const y = DIMS.deckY;
  // windows on the road side of the upper rooms (built facing +z, turned round)
  const back = group('rear windows'); back.rotation.y = Math.PI; back.position.z = -D - 0.02; g.add(back);
  for (let x = -L / 2 + 3; x < L / 2 - 2; x += 4.2) louvred(back, 2.4, 2.2, x, y + 2.2, 0, 9);
  // the centre wing: its x extent and depth from the mapped outline
  const deep = outline.filter(p => p.z < -REAR_LIMIT - 1);
  if (!deep.length) return;
  const x0 = Math.min(...deep.map(p => p.x)), x1 = Math.max(...deep.map(p => p.x)), zEnd = Math.min(...deep.map(p => p.z));
  const cx = (x0 + x1) / 2, w = x1 - x0;
  // paved floor of the entrance court
  box(g, w, 0.12, -REAR_LIMIT - zEnd, P.concrete, cx, 0, (zEnd - REAR_LIMIT) / 2);
  // the grand stair: 22 risers, climbing from the road side up to the deck, rails both sides
  const SW = 5, n = 22, rise = y / n, run = 0.32, zTop = -REAR_LIMIT + 0.2, sx = cx + w / 2 - SW / 2 - 1.2;
  for (let i = 0; i < n; i++) {
    const z = zTop - (n - i - 0.5) * run;
    box(g, SW, rise * (i + 1), run + 0.01, P.concrete, sx, 0, z);
  }
  box(g, SW, y, -REAR_LIMIT - (-D) + 0.4, P.concrete, sx, 0, (zTop - D) / 2);   // landing up to the deck
  const zBot = zTop - n * run;
  for (const s of [-1, 1]) {
    const rx = sx + s * (SW / 2 - 0.05);
    beam(g, { x: rx, y: 1.0, z: zBot }, { x: rx, y: y + 1.0, z: zTop }, 0.06, P.rail);
    beam(g, { x: rx, y: 0.5, z: zBot }, { x: rx, y: y + 0.5, z: zTop }, 0.04, P.rail);
    for (let k = 0; k <= 7; k++) { const t = k / 7; box(g, 0.05, 1.0, 0.05, P.rail, rx, y * t, zBot + (zTop - zBot) * t); }
  }
  // the covered walk-through beside the stair: a dark opening under the upper floor
  box(g, Math.min(6, w - SW - 3), 2.6, 0.1, mat2(), cx - SW / 2 - 2, 0, -REAR_LIMIT + 0.02);
  // the pointed canopy over the entrance, on two dark columns with Y struts
  const cy = y + 6.2, cz = (zEnd + -REAR_LIMIT) / 2 - 1;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 3, 0.45, -REAR_LIMIT - zEnd + 6), P.roofTop);
  roof.position.set(cx, cy + 0.6, cz); roof.rotation.x = -0.06; roof.castShadow = true; g.add(roof);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(w + 2.6, 0.06, -REAR_LIMIT - zEnd + 5.6), P.soffit);
  soffit.position.set(cx, cy + 0.35, cz); soffit.rotation.x = -0.06; g.add(soffit);
  for (const s of [-1, 1]) {
    const px = cx + s * (w / 2 - 2.5), pz = zEnd + 3;
    cyl(g, 0.32, 0.28, cy - 2, P.column, px, 0, pz, 12);
    const a = { x: px, y: cy - 2, z: pz };
    for (const [dx, dz] of [[-2.4, 0], [2.4, 0], [0, -3], [0, 3]]) beam(g, a, { x: px + dx, y: cy + 0.3, z: pz + dz }, 0.28, P.strut, 0.36);
  }
}

const DARK = new THREE.MeshStandardMaterial({ color: '#2a2e31', roughness: 1 });
function mat2() { return DARK; }
