/*
  MHCC's landmark corner on Thomson Street by the creek bridge: the green glass stair box that
  rises above the parapet with the lit "MHCC" letters on its roof, and the long red banner hung
  beside it. Built in a Thomson Street wall frame: along +x, outside towards -z.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { PODIUM_HEIGHT, BANDS } from './podium.js';

const glassMat = new THREE.MeshStandardMaterial({ color: '#3f8f76', roughness: 0.12, metalness: 0.45, emissive: '#0f3b2f', emissiveIntensity: 0.45 });
const mullionMat = new THREE.MeshStandardMaterial({ color: '#d9dee2', roughness: 0.4, metalness: 0.4 });
const capMat = new THREE.MeshStandardMaterial({ color: '#2a2f33', roughness: 0.6 });

export function glassCorner(x0, x1, inward, tex) {
  const g = new THREE.Group(); g.name = 'mhcc-glass-corner';
  const w = x1 - x0, y0 = BANDS[0] - 0.2, top = PODIUM_HEIGHT + 3.4, out = 0.9;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, top - y0, inward + out), glassMat);
  box.position.set((x0 + x1) / 2, (y0 + top) / 2, (inward - out) / 2);
  box.castShadow = true; g.add(box);
  // mullion grid on the street face and the end face
  const cols = Math.round(w / 1.8), rows = Math.round((top - y0) / 1.8);
  for (let i = 0; i <= cols; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, top - y0, 0.12), mullionMat); m.position.set(x0 + w * i / cols, (y0 + top) / 2, -out - 0.02); g.add(m); }
  for (let j = 0; j <= rows; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.12), mullionMat); m.position.set((x0 + x1) / 2, y0 + (top - y0) * j / rows, -out - 0.02); g.add(m); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.6, inward + out + 0.8), capMat);
  cap.position.set((x0 + x1) / 2, top + 0.3, (inward - out) / 2); g.add(cap);
  // the letters on the roof of the box, facing Thomson Street
  const lw = w * 0.85, lh = lw * 0.3;
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), tex
    ? new THREE.MeshStandardMaterial({ map: tex.letters, transparent: true, emissive: '#ffe4dc', emissiveMap: tex.letters, emissiveIntensity: 1.1 })
    : new THREE.MeshStandardMaterial({ color: '#c92a2a' }));
  letters.rotation.y = Math.PI; letters.position.set((x0 + x1) / 2, top + 0.6 + lh / 2, -out + 0.3);
  letters.userData.sign = true; letters.name = 'sign: MHCC';
  g.add(letters);
  return g;
}

export function banner(x, tex) {
  const h = 9, w = 2.6;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tex
    ? new THREE.MeshStandardMaterial({ map: tex.banner, emissive: '#ffffff', emissiveMap: tex.banner, emissiveIntensity: 0.2, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ color: '#b91c1c' }));
  m.rotation.y = Math.PI; m.position.set(x, BANDS[1] - 0.6 + h / 2 - 2.5, -0.5);
  m.userData.sign = true; m.name = 'mhcc-banner';
  return m;
}
