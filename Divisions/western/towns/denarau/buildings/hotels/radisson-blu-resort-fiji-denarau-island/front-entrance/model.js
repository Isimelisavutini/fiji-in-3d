/*
  Front Entrance: Resort Drive porte-cochère, tall round white columns on stone pedestals,
  exposed white-painted A-frame timber trusses, warm uplighted soffit, curved split-face stone
  retaining wall, cascading dark-slate water-wall with the Radisson BLU sign, cycads, hedges,
  and tiki torches.
*/
import { ball, box, cyl, group } from '../../../../../../../../city/shared/parts.js';
import { signBoard } from '../../../../../../../../city/shared/sign.js';
import { beam } from '../shared/helpers.js';
import {
  M_APRON, M_HEDGE, M_PLINTH, M_ROOF, M_SOFFIT_GLOW, M_STONE, M_TIMBER, M_TORCH, M_WALL, M_WATERWALL,
} from '../shared/materials.js';

function cycad(root, x, z, scale = 1) {
  cyl(root, 0.22 * scale, 0.18 * scale, 0.55 * scale, M_TIMBER, x, 0, z, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = box(root, 0.24 * scale, 0.08 * scale, 1.35 * scale, M_HEDGE,
      x + Math.sin(a) * 0.65 * scale, 0.68 * scale, z + Math.cos(a) * 0.65 * scale);
    frond.rotation.y = a;
    frond.rotation.x = -0.35;
  }
}

function tikiTorch(root, x, z) {
  cyl(root, 0.05, 0.06, 2.2, M_TIMBER, x, 0, z, 6);
  ball(root, 0.14, M_TORCH, x, 2.32, z, 0.9, 1.4, 0.9, 6);
}

export function buildFrontEntrance(root) {
  const canopy = group('Resort Drive porte-cochère');
  canopy.position.set(60, 0, 22);
  canopy.rotation.y = Math.PI * 0.45;
  root.add(canopy);

  box(canopy, 16, 0.6, 24, M_PLINTH, 0, -0.55, 0);
  box(canopy, 15, 0.16, 23, M_APRON, 0, 0.05, 0);

  for (const z of [-9, -3, 3, 9]) {
    const eave = 5.4, ridge = 10.0, half = 6.0;
    for (const x of [-half, half]) {
      box(canopy, 1.05, 1.15, 1.05, M_STONE, x, 0.15, z);
      cyl(canopy, 0.34, 0.32, eave - 1.1, M_WALL, x, 1.3, z, 10);
    }
    beam(canopy, [-half, eave, z], [half, eave, z], M_WALL);
    beam(canopy, [-half, eave, z], [0, ridge, z], M_WALL);
    beam(canopy, [half, eave, z], [0, ridge, z], M_WALL);
    beam(canopy, [0, eave, z], [0, ridge, z], M_WALL);
    for (const x of [-3.1, 3.1]) {
      beam(canopy, [0, eave, z], [x, (eave + ridge) / 2, z], M_WALL);
    }
  }

  const slopeLen = Math.hypot(6.8, 5.1);
  const slopeAng = Math.atan2(5.1, 6.8);
  for (const side of [-1, 1]) {
    const panel = box(canopy, slopeLen, 0.22, 21.5, M_ROOF, side * 3.4, 7.65, 0);
    panel.rotation.z = -side * slopeAng;
    const liner = box(canopy, slopeLen - 0.5, 0.08, 20.6, M_SOFFIT_GLOW, side * 3.35, 7.46, 0);
    liner.rotation.z = -side * slopeAng;
  }

  // Curved split-face stone retaining wall + cascading slate water-wall with Radisson BLU sign.
  box(canopy, 4.8, 1.45, 0.65, M_STONE, -7.2, 0, 12.1).rotation.y = 0.22;
  box(canopy, 4.8, 1.45, 0.65, M_STONE, 7.2, 0, 12.1).rotation.y = -0.22;
  box(canopy, 9.6, 1.85, 0.85, M_STONE, 0, 0, 12.7);
  box(canopy, 6.8, 1.6, 0.14, M_WATERWALL, 0, 0.15, 13.15);
  signBoard(canopy, 'Radisson BLU', 6.4, 0.92, 0, 0.55, 13.26, 0, '#1e6b9c', '#ffffff');

  cycad(canopy, -5.2, 13.5, 1.05);
  cycad(canopy, 5.2, 13.5, 1.05);
  box(canopy, 4.6, 0.55, 0.9, M_HEDGE, -7.8, 0, 13.4);
  box(canopy, 4.6, 0.55, 0.9, M_HEDGE, 7.8, 0, 13.4);
  tikiTorch(canopy, -9.8, 14.2);
  tikiTorch(canopy, 9.8, 14.2);
}
