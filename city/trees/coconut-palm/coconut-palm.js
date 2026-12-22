/*
  Coconut palm (niu): the tall, curving palm of Suva's foreshore, sea wall and gardens, with a ringed
  grey trunk, a crown of long arching fronds and a cluster of coconuts.
*/
import * as THREE from '../../shared/three.js';
import { group } from '../../shared/parts.js';
import { mat } from '../../graphics/materials.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump } from '../shared/canopy.js';

export const meta = { id: 'coconut-palm', name: 'Coconut palm', height: 12 };

export function build({ seed = 1, scale = 1, upright = false } = {}) {
  const r = rng(seed), g = group(meta.name);
  // upright: avenue palms planted in a row, all of a height with only a slight lean
  const rh = r(), a = r() * Math.PI * 2, rl = r();
  const h = (upright ? 12.5 : 9 + rh * 6) * scale, lean = (upright ? 0.25 : 1 + rl * 2.5) * scale;
  const top = trunk(g, h, 0.22 * scale, 0.15 * scale, '#8b8378', Math.cos(a) * lean, Math.sin(a) * lean);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const ang = i / n * Math.PI * 2 + r() * 0.3, len = (3.2 + r() * 1.2) * scale, droop = 0.5 + r() * 0.5;
    const frond = new THREE.Group(); frond.position.copy(top); frond.rotation.y = ang; g.add(frond);
    const geo = new THREE.PlaneGeometry(1.0 * scale, len, 1, 6); geo.translate(0, len / 2, 0);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) { const t = pos.getY(k) / len; pos.setZ(k, -droop * len * t * t); pos.setX(k, pos.getX(k) * (1 - t * 0.7)); }
    geo.rotateX(-Math.PI / 2 + 0.6); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, frondMat()); m.castShadow = true; frond.add(m);
  }
  for (let i = 0; i < 5; i++) clump(g, 0.16 * scale, '#6b7a2a', top.x + Math.cos(i * 1.3) * 0.25 * scale, top.y - 0.3 * scale, top.z + Math.sin(i * 1.3) * 0.25 * scale, 1, r);
  return g;
}

let fm;
function frondMat() { if (!fm) { fm = mat('#4f7f2c').clone(); fm.side = THREE.DoubleSide; fm.name = 'palm-frond'; } return fm; }
