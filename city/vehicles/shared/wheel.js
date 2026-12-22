/*
  Wheels and lights shared by every vehicle. A vehicle's front faces +z and its wheels sit on y = 0.
  wheels(g, list, r) adds a tyre and rim at each [x, z] and stores them in g.userData.wheels, so the
  city can spin them as the vehicle drives.
*/
import * as THREE from '../../shared/three.js';
import { mat, C } from '../../graphics/materials.js';
import { box } from '../../shared/parts.js';

export function wheels(g, list, r = 0.33, width = 0.24) {
  const tyre = new THREE.CylinderGeometry(r, r, width, 14); tyre.rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(r * 0.55, r * 0.55, width + 0.02, 10); rim.rotateZ(Math.PI / 2);
  g.userData.wheels = g.userData.wheels || [];
  for (const [x, z] of list) {
    const w = new THREE.Mesh(tyre, mat(C.tyre)); w.position.set(x, r, z); w.castShadow = true; w.userData.keep = true;
    w.add(new THREE.Mesh(rim, mat(C.rim, 'metal')));
    g.add(w); g.userData.wheels.push(w);
  }
  g.userData.wheelRadius = r;
}

/* headlights at the front (+z) and tail lights at the back, at height y, half-spacing x */
export function lights(g, x, y, front, back) {
  for (const s of [-1, 1]) {
    box(g, 0.22, 0.12, 0.04, mat(C.lamp, 'emissive'), s * x, y, front);
    box(g, 0.2, 0.12, 0.04, mat(C.brake, 'emissive'), s * x, y, back - 0.04);
  }
}

/* a glass band (windscreen and side windows) wrapped around a cabin box */
export function glassCabin(g, w, h, d, x, y, z) {
  box(g, w + 0.02, h * 0.75, d - 0.2, mat(C.glassDark, 'glass'), x, y + h * 0.15, z);
}

/* Fiji number plate: white with black letters, front and back */
export function plates(g, y, front, back) {
  box(g, 0.5, 0.14, 0.02, '#f5f5f5', 0, y, front + 0.01);
  box(g, 0.5, 0.14, 0.02, '#f5f5f5', 0, y, back - 0.06);
}
