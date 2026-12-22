/*
  Fiji fan palm (masei): a short, slim palm with a round head of big pleated fans on stiff stalks, planted
  along the streets of Suva.
*/
import * as THREE from '../../shared/three.js';
import { group } from '../../shared/parts.js';
import { mat } from '../../graphics/materials.js';
import { rng } from '../../shared/rng.js';
import { trunk } from '../shared/canopy.js';

export const meta = { id: 'fan-palm', name: 'Fiji fan palm (masei)', height: 7.5 };

/* one leaf: a stalk along +x and a pleated fan at its end, its tips drooping a little */
function fan(stalk, size) {
  const N = 14, pos = [], hub = [stalk, 0, 0], tip = (i, k) => { const a = (i / N - 0.5) * 4.1; return [stalk + Math.cos(a) * size * k, (i % 2 ? 0.07 : -0.07) * size * k - 0.22 * size * k * k, Math.sin(a) * size * k]; };
  for (let i = 0; i < N; i++) {
    const a = tip(i, 0.72), b = tip(i + 1, 0.72), p = tip(i + 0.5, 1); pos.push(...hub, ...b, ...a, ...a, ...b, ...p);
  }
  pos.push(0, 0, -0.03, 0, 0, 0.03, stalk + 0.1, 0, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale, h = (5.2 + r() * 0.6) * s, a = r() * 6.28;
  const top = trunk(g, h, 0.17 * s, 0.12 * s, '#8b8074', Math.cos(a) * 0.15 * s, Math.sin(a) * 0.15 * s, 8);
  for (let i = 0; i < 20; i++) {
    const up = 1.25 - i / 19 * 1.95, f = new THREE.Mesh(fan((1 + r() * 0.25) * s, (0.95 + r() * 0.2) * s), leaf());
    f.position.set(top.x, h, top.z); f.rotation.set(0, i * 2.4, up, 'YXZ'); f.castShadow = true; g.add(f);
  }
  return g;
}

let lm;
function leaf() { if (!lm) { lm = mat('#3f6b2c').clone(); lm.side = THREE.DoubleSide; lm.name = 'fan-palm-leaf'; } return lm; }
