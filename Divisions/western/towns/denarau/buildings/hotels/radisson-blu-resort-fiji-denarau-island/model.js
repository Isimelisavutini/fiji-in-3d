import * as THREE from '../../../../../../../city/shared/three.js';
import { box, cyl, gable, group, hip, windows } from '../../../../../../../city/shared/parts.js';
import { signBoard } from '../../../../../../../city/shared/sign.js';
import { build as palm } from '../../../../../../../city/trees/coconut-palm/coconut-palm.js';

export const meta = { id: 'radisson-blu-denarau', name: 'Radisson Blu Resort Fiji Denarau Island', storeys: 3, size: [152, 160] };

const WHITE = '#f5eee4', ROOF = '#635650', GLASS = '#394b50', TRIM = '#463e38';
const WINGS = [
  [-46, -68, 37, 14, 0.03], [4, -69, 55, 15, 0.05],
  [-51, -47, 34, 14, 0], [-6, -47, 45, 14, 0.03],
  [43, -62, 35, 13, Math.PI / 2 - 0.10],
  [30, -12, 43, 13, Math.PI / 2 - 0.22],
  [50, -17, 48, 12, Math.PI / 2 - 0.23],
  [-22, 69, 48, 15, 0.06], [24, 57, 34, 14, 0.44]
];

function guestWing(root, [x, z, w, d, yaw]) {
  const wing = group('Guest wing');
  root.add(wing);
  wing.position.set(x, 0, z);
  wing.rotation.y = yaw;
  box(wing, w, 9.3, d, WHITE);
  gable(wing, w, d, 1.7, '#ddd6c5', 9.3, 0.45);
  for (const side of [-1, 1]) {
    // Dark rooftop strips follow the reference, with the pitched façade bays below.
    box(wing, w - 2, .09, .65, '#454644', 0, 10.52, side * 1.5);
    box(wing, w - 2, .09, .65, '#454644', 0, 10.24, side * 2.7);
    const count = Math.floor(w / 5.5);
    windows(wing, { across: count, rows: 3, w: 2.4, h: 1.65,
      gapX: w / count - 2.4, gapY: 1.45, y0: .85, face: side === 1 ? 0 : 2,
      at: d / 2, color: GLASS, frame: TRIM });
    for (let i = 0; i < count; i++) {
      const bay = (i + .5) * w / count - w / 2;
      hip(wing, 4.2, 2.9, 1.2, ROOF, 8.6, .16, bay, side * (d / 2 + .4));
      for (const y of [3.1, 6.2]) {
        box(wing, 3.7, .18, 1.05, WHITE, bay, y, side * (d / 2 + .48));
        box(wing, 3.7, .12, .1, TRIM, bay, y + .88, side * (d / 2 + .98));
        for (const dx of [-1.7, 1.7]) {
          box(wing, .1, .79, .1, TRIM, bay + dx, y + .18, side * (d / 2 + .98));
        }
      }
    }
  }
}

function groundPatch(root, points, y, color) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  root.add(mesh);
}

function lagoon(root, x, z, rx, rz, phase, color) {
  const edge = (extra) => Array.from({ length: 36 }, (_, i) => {
    const angle = i * Math.PI / 18;
    const curve = 1 + .12 * Math.sin(3 * angle + phase) + .08 * Math.cos(5 * angle);
    return [x + (rx + extra) * curve * Math.cos(angle), z + (rz + extra) * curve * Math.sin(angle)];
  });
  groundPatch(root, edge(2.4), .20, '#d8c5a4');
  groundPatch(root, edge(0), .23, color);
}

function beam(root, a, b) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mesh = box(root, .23, from.distanceTo(to), .22, WHITE);
  mesh.position.copy(from).lerp(to, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
}

function lobby(root) {
  box(root, 26, 5.5, 25, WHITE, 42, .4, 36);
  hip(root, 28, 27, 6.4, ROOF, 5.8, .7, 42, 36);
  box(root, 8, 1.8, 8, TRIM, 42, 10.8, 36);
  hip(root, 9, 9, 2.1, ROOF, 12, .35, 42, 36);

  const canopy = group('Resort Drive porte-cochère');
  canopy.position.set(57, .65, 24);
  canopy.rotation.y = Math.PI * .45;
  root.add(canopy);
  box(canopy, 15, .15, 23, '#aca49b');
  for (const z of [-9, -3, 3, 9]) {
    const eave = 5.2, ridge = 9.5, half = 6;
    for (const x of [-half, half]) box(canopy, .48, eave, .48, WHITE, x, 0, z);
    beam(canopy, [-half, eave, z], [half, eave, z]);
    beam(canopy, [-half, eave, z], [0, ridge, z]);
    beam(canopy, [half, eave, z], [0, ridge, z]);
    beam(canopy, [0, eave, z], [0, ridge, z]);
    for (const x of [-3, 3]) beam(canopy, [0, eave, z], [x, (eave + ridge) / 2, z]);
  }
  // Two thin roof planes leave the timber trusses visible from the road.
  for (const side of [-1, 1]) {
    const panel = box(canopy, Math.hypot(6.6, 4.73), .23, 21, ROOF,
      side * 3.3, 7.09, 0);
    panel.rotation.z = -side * Math.atan2(4.73, 6.6);
  }
  box(canopy, 9.2, 1.15, .65, '#625c54', -3, 0, 12.7);
  signBoard(canopy, 'RADISSON BLU', 7.2, .62, -3, .28, 13.07, 0, '#394650');
}

export function build({ preview = false } = {}) {
  const resort = group(meta.name);
  if (preview) box(resort, 155, .24, 162, '#7d9059', -1, -.24, -1);
  for (const wing of WINGS) guestWing(resort, wing);
  lobby(resort);
  box(resort, 28, 4.1, 22, WHITE, -58, 0, 25);
  hip(resort, 28, 22, 3.8, ROOF, 4.1, .55, -58, 25);
  for (const [x, z, rx, rz, phase, color] of [
    [-46, -12, 21, 15, .3, '#55b7b4'], [-20, -22, 13, 11, 2, '#68c2bd'],
    [-21, 26, 13, 15, 3, '#50b0ae'], [13, 10, 11, 23, 1, '#4fa9a7']
  ]) lagoon(resort, x, z, rx, rz, phase, color);
  for (const [x, z] of [[-52,-13],[-39,-7],[-28,24],[4,-10],[10,23]]) {
    cyl(resort, .12, .12, 2.9, '#b1a18a', x, .2, z);
    hip(resort, 4.7, 4.7, 1.05, '#f7efe0', 2.95, .16, x, z);
  }
  const palms = [[-65,-33],[-46,-31],[-30,-31],[-3,-35],[-2,-15],[1,30],
    [-43,47],[-29,44],[-12,49],[13,34],[22,14],[60,12],[70,40],[64,57]];
  for (const [seed, [x, z]] of palms.entries()) {
    const tree = palm({ seed: seed + 1 });
    tree.position.set(x, 0, z);
    resort.add(tree);
  }
  return resort;
}
