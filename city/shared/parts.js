/*
  Small helpers for building models from simple shapes. Every model in the city uses these, so the
  models stay small and alike. Each helper adds the mesh to the group g and returns it.
  Units are metres; y is up; a model's own front faces +z.
*/
import * as THREE from './three.js';
import { mat } from '../graphics/materials.js';

const m = c => (typeof c === 'string' ? mat(c) : c);

function put(g, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, m(material));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

/* box centred on (x, z), sitting on height y (its bottom at y) */
export const box = (g, w, h, d, c, x = 0, y = 0, z = 0) => put(g, new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z);

/* upright cylinder (or cone when r1 differs), bottom at y */
export const cyl = (g, r0, r1, h, c, x = 0, y = 0, z = 0, seg = 10) => put(g, new THREE.CylinderGeometry(r1, r0, h, seg), c, x, y + h / 2, z);

/* sphere centred at (x, y, z), squashable */
export function ball(g, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 10) {
  const mesh = put(g, new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), c, x, y, z);
  mesh.scale.set(sx, sy, sz);
  return mesh;
}

/* gable roof over a w x d plan, ridge running along x, eaves at height y, rising rise metres */
export function gable(g, w, d, rise, c, y, over = 0.4, x = 0, z = 0) {
  const W = w + 2 * over, half = d / 2 + over;
  const shape = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
  geo.translate(0, 0, -W / 2);
  geo.rotateY(Math.PI / 2);
  return put(g, geo, c, x, y, z);
}

/* hip roof: four sloping sides over a w x d plan (a stretched square pyramid), eaves at height y */
export function hip(g, w, d, rise, c, y, over = 0.4, x = 0, z = 0) {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, rise, 4, 1);
  geo.rotateY(Math.PI / 4);
  geo.scale(w + 2 * over, 1, d + 2 * over);
  return put(g, geo, c, x, y + rise / 2, z);
}

/* a rectangle of windows on one face: count across, rows, on the face at +z (side 'front') or rotated */
export function windows(g, { across, rows, w, h, gapX, gapY, y0, face = 0, at, color, frame }) {
  // face: 0 front (+z), 1 right (+x), 2 back (-z), 3 left (-x); at = distance of the face from the centre
  const out = [];
  const total = across * w + (across - 1) * gapX;
  for (let r = 0; r < rows; r++) for (let i = 0; i < across; i++) {
    const u = -total / 2 + w / 2 + i * (w + gapX), y = y0 + r * (h + gapY);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), m(color));
    if (frame) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.04), m(frame)); f.position.z = -0.02; pane.add(f); }
    const a = face * Math.PI / 2;
    pane.position.set(Math.sin(a) * (at + 0.03) + Math.cos(a) * u, y + h / 2, Math.cos(a) * (at + 0.03) - Math.sin(a) * u);
    pane.rotation.y = a;
    g.add(pane); out.push(pane);
  }
  return out;
}

/* make a fresh group with a name (shown in the showroom and in debugging) */
export function group(name) { const g = new THREE.Group(); g.name = name; return g; }
