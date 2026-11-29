/*
  TappooCity's map model uses the supplied showcase's six-level proportions, curved sails,
  glazed atrium and street-side fins. The full architectural experience is in showcase.html.
*/
import * as THREE from '../../../../shared/three.js';
import { box, group } from '../../../../shared/parts.js';
import { mat } from '../../../../shared/materials.js';
import { signBoard } from '../../../../shared/sign.js';

const WIDTH = 38, DEPTH = 22, GROUND = 4.4, FLOOR = 3.6, LEVELS = 6;
const ROOF = GROUND + (LEVELS - 1) * FLOOR;
const CLADDING = mat('#dce4e8', 'satin');
const STEEL = mat('#f1f5f9', 'satin');
const GLASS = mat('#21666d', 'glass');
const BLUE = mat('#1668d4', 'satin');
const CORE = mat('#384454');
const SIGN = '#145ca6';

export const meta = { id: 'tappoocity', name: 'TappooCity', storeys: LEVELS, size: [WIDTH, DEPTH] };

function sail(g, { x, z, width, left, right, curve, yaw = 0 }) {
  const across = 20, vertical = 10;
  const positions = [], indices = [];
  for (let row = 0; row <= vertical; row++) {
    const v = row / vertical;
    for (let col = 0; col <= across; col++) {
      const u = col / across;
      const crown = THREE.MathUtils.lerp(left, right, u) + Math.sin(u * Math.PI);
      positions.push((u - 0.5) * width, THREE.MathUtils.lerp(GROUND, crown, v),
        Math.sin(u * Math.PI) * curve + Math.sin(v * Math.PI) * 1.3);
      if (row < vertical && col < across) {
        const i = row * (across + 1) + col, j = i + across + 1;
        indices.push(i, i + 1, j + 1, i, j + 1, j);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const panel = new THREE.Mesh(geometry, SAIL);
  panel.position.set(x, 0, z);
  panel.rotation.y = yaw;
  g.add(panel);
}

const SAIL = CLADDING.clone();
SAIL.side = THREE.DoubleSide;

function fin(g, x, z, height, side) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.15, 0);
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    shape.lineTo(1.15 + Math.sin(t * Math.PI * 0.92) * 1.5 * (1 - t * 0.22), t * height);
  }
  shape.lineTo(0, height - 1.4);
  shape.closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.44, bevelEnabled: false }), CLADDING);
  blade.position.set(x, 0, z - side * 0.22);
  blade.rotation.y = side < 0 ? Math.PI : 0;
  g.add(blade);
}

function sideFacade(g, side) {
  const x = (WIDTH / 2 - 0.45) * side;
  box(g, 0.12, ROOF - 0.6, DEPTH - 1.1, GLASS, x, 0.3);
  box(g, 0.44, ROOF - 1.1, 2.45, BLUE, x + side * 0.14, 0.55, -2);
  const fins = [-9, -4.8, -0.6, 3.6, 7.8];
  fins.forEach((z, i) => fin(g, x, z, 24.6 + i * 0.55, side));
  for (let level = 1; level < LEVELS; level++) {
    const y = GROUND + (level - 0.12) * FLOOR;
    for (let i = 1; i < fins.length; i++) {
      const z = (fins[i] + fins[i - 1]) / 2;
      for (let slat = 0; slat < 4; slat++) {
        box(g, 0.27, 0.09, 3.65, CLADDING, x + side * (0.43 + slat * 0.38), y, z);
      }
    }
  }
  box(g, 2.7, 0.32, DEPTH, CLADDING, x + side * 1.15, GROUND);
}

function canopies(g) {
  for (const x of [-4.8, 1.2]) {
    const peak = new THREE.Vector3(x, GROUND + 2.85, 13.2);
    for (const end of [x - 2.55, x + 2.55]) {
      const start = new THREE.Vector3(end, GROUND + 0.14, 13.2);
      const span = new THREE.Vector3().subVectors(peak, start);
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, span.length(), 6), STEEL);
      brace.position.copy(start).add(peak).multiplyScalar(0.5);
      brace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize());
      g.add(brace);
    }
    box(g, 5.15, 0.12, 0.12, STEEL, x, GROUND + 0.1, 13.2);
  }
}

export function build() {
  const g = group(meta.name);
  box(g, WIDTH - 3.5, ROOF, DEPTH - 2.6, CORE, 0, 0, -0.45);
  box(g, WIDTH - 0.65, 0.65, DEPTH - 0.65, CORE, 0, ROOF);
  box(g, 12, 2.5, 7, CLADDING, 2, ROOF + 0.65, -3);
  box(g, WIDTH - 1.2, GROUND - 0.32, 0.18, GLASS, 0, 0.18, 10.22);

  for (const side of [-1, 1]) {
    const z = side * 10.5;
    box(g, 17.2, ROOF - 0.45, 0.12, GLASS, -1.15, 0.12, z);
    for (let i = 0; i <= 10; i++) box(g, 0.15, ROOF, 0.26, CLADDING, -9.75 + i * 1.72, 0.1, z);
    for (let i = 0; i < LEVELS; i++) box(g, 17.35, 0.20, 0.28, CLADDING, -1.15, GROUND + i * FLOOR, z);
    sideFacade(g, side);
  }

  sail(g, { x: -14.1, z: 10.9, width: 11.4, left: 28.4, right: 24.4, curve: 2.3 });
  sail(g, { x: 11.4, z: 11.2, width: 11.6, left: 28.6, right: 24.2, curve: 2.4 });
  sail(g, { x: 17.6, z: 8.7, width: 10.6, left: 25, right: 23.8, curve: 2.5, yaw: 0.58 });
  sail(g, { x: -12.5, z: -10.9, width: 12.5, left: 24.2, right: 26.8, curve: 2, yaw: Math.PI });
  sail(g, { x: 12.5, z: -10.9, width: 12.5, left: 26.8, right: 24.2, curve: 2, yaw: Math.PI });
  box(g, WIDTH + 0.6, 0.3, 2.9, CLADDING, 0, GROUND - 0.30, 11.5);
  canopies(g);

  signBoard(g, 'TAPPOOCITY', 7.4, 1.75, 21, 10.5, 12.7, 0.58, SIGN, '#ffffff');
  signBoard(g, 'TAPPOOCITY', 5.8, 1.35, 13.2, 10.1, 15.2, 0, SIGN, '#ffffff');
  return g;
}
