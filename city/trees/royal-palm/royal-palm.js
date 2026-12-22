/*
  Royal palm: the tall avenue palm of Stinson Parade, Suva: a smooth pale trunk, a green crownshaft
  and a round crown of long feathery fronds that arch over and hang down.
*/
import * as THREE from '../../shared/three.js';
import { group } from '../../shared/parts.js';
import { mat } from '../../graphics/materials.js';
import { rng } from '../../shared/rng.js';
import { trunk } from '../shared/canopy.js';

export const meta = { id: 'royal-palm', name: 'Royal palm', height: 14 };

/* one frond: a curved rib with a row of hanging leaflets down each side */
function frond(len, rise, droop, r) {
  const N = 13, pos = [], rib = t => [len * (t - 0.22 * t * t * t), rise * t - droop * t * t];
  for (let i = 0; i < N; i++) {
    const t0 = 0.1 + 0.9 * i / N, t1 = t0 + 0.9 / N, [x0, y0] = rib(t0), [x1, y1] = rib(t1);
    const w = len * 0.24 * Math.sin(Math.PI * Math.min(1, 0.25 + t0 * 0.72)) + 0.12, sweep = len * 0.1;
    for (const s of [1, -1]) {
      const tip = [x1 + sweep, y1 - w * (0.45 + r() * 0.35), s * w];
      const a = [x0, y0, 0], b = [x1, y1, 0];
      pos.push(...(s > 0 ? [...a, ...tip, ...b] : [...a, ...b, ...tip]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale, h = (9.6 + r() * 1.2) * s, a = r() * 6.28;
  const top = trunk(g, h, 0.3 * s, 0.19 * s, '#a39c90', Math.cos(a) * 0.3 * s, Math.sin(a) * 0.3 * s, 10);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.22 * s, 1.5 * s, 10), mat('#6f9440'));
  shaft.position.set(top.x, h + 0.7 * s, top.z); shaft.castShadow = true; g.add(shaft);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const high = i % 3, f = new THREE.Mesh(frond((3.5 + r() * 0.5) * s, (high === 0 ? 3.2 : high === 1 ? 1.9 : 0.8) * s, (high === 0 ? 3 : high === 1 ? 3.2 : 2.9) * s, r), leaf());
    f.position.set(top.x, h + 1.35 * s, top.z); f.rotation.y = i / n * Math.PI * 2 + r() * 0.25; f.castShadow = true; g.add(f);
  }
  return g;
}

let lm;
function leaf() { if (!lm) { lm = mat('#47742c').clone(); lm.side = THREE.DoubleSide; lm.name = 'royal-palm-frond'; } return lm; }
