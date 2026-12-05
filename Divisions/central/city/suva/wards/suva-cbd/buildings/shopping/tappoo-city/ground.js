/*
  TappooCity at street level, from the photos: lit shopfronts behind slim columns, a deep flat
  canopy with downlights all the way round, the red phone-shop corner at Thomson Street, LED
  screens on the corners and palms in low planters along the footpath.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { tiled } from '../../../../../shared/canvas-texture.js';
import { build as palm } from '../../../../../../../../../city/trees/coconut-palm/coconut-palm.js';

const columnMat = new THREE.MeshStandardMaterial({ color: '#e5e8eb', roughness: 0.5, metalness: 0.3 });
const canopyMat = new THREE.MeshStandardMaterial({ color: '#eef1f3', roughness: 0.6, metalness: 0.15 });
const soffitMat = new THREE.MeshStandardMaterial({ color: '#3b3f44', roughness: 0.7 });
const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffd27a', emissiveIntensity: 1.2 });
const planterMat = new THREE.MeshStandardMaterial({ color: '#7a7d80', roughness: 0.9 });
const shrubMat = new THREE.MeshStandardMaterial({ color: '#3f6b2a', roughness: 0.9 });

export function groundFloor(L, D, base, tex) {
  const g = new THREE.Group(); g.name = 'tappoo-ground';
  const inset = 2.2;
  // shopfronts: a lit glass band all round, set back under the canopy
  const smap = (w) => tiled(tex?.shops, w, base, 8, base);
  for (const [w, x, z, ry] of [[L - 2 * inset, 0, D / 2 - inset, 0], [L - 2 * inset, 0, -D / 2 + inset, Math.PI], [D - 2 * inset, L / 2 - inset, 0, Math.PI / 2], [D - 2 * inset, -L / 2 + inset, 0, -Math.PI / 2]]) {
    const map = smap(w);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, base - 0.6), new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : '#f0dcb8', map, emissive: '#ffcf8a', emissiveMap: map, emissiveIntensity: map ? 0.35 : 0.2, roughness: 0.3 }));
    front.position.set(x, (base - 0.6) / 2, z); front.rotation.y = ry;
    g.add(front);
  }
  const core = new THREE.Mesh(new THREE.BoxGeometry(L - 2 * inset - 0.2, base, D - 2 * inset - 0.2), soffitMat);
  core.position.y = base / 2; g.add(core);
  // slim columns on the building line
  const col = new THREE.BoxGeometry(0.5, base, 0.5);
  const cols = [];
  for (let i = 0; i <= Math.round(L / 7); i++) { const x = -L / 2 + 0.4 + (L - 0.8) * i / Math.round(L / 7); cols.push([x, D / 2 - 0.4], [x, -D / 2 + 0.4]); }
  for (let i = 1; i < Math.round(D / 7); i++) { const z = -D / 2 + D * i / Math.round(D / 7); cols.push([L / 2 - 0.4, z], [-L / 2 + 0.4, z]); }
  const im = new THREE.InstancedMesh(col, columnMat, cols.length), o = new THREE.Object3D();
  cols.forEach(([x, z], i) => { o.position.set(x, base / 2, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  g.add(im);
  // the canopy, 3.4 m deep, with a dark soffit and a row of downlights
  const deep = 3.4, cy = base - 0.4;
  for (const [w, d, x, z] of [[L + 2 * deep, deep, 0, D / 2 + deep / 2], [L + 2 * deep, deep, 0, -D / 2 - deep / 2], [deep, D, L / 2 + deep / 2, 0], [deep, D, -L / 2 - deep / 2, 0]]) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), canopyMat); top.position.set(x, cy + 0.22, z);
    const under = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.05, d - 0.1), soffitMat); under.position.set(x, cy - 0.02, z);
    top.castShadow = true; g.add(top, under);
    const n = Math.floor(Math.max(w, d) / 3);
    const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.06, 0.35), lampMat, n);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      o.position.set(w > d ? x + t * w : x, cy - 0.06, w > d ? z : z + t * d); o.updateMatrix(); lights.setMatrixAt(i, o.matrix);
    }
    g.add(lights);
  }
  return g;
}

/* the red phone shop on the corner (sx, sz are +1/-1: which corner) */
export function phoneShopCorner(L, D, base, sx, sz, tex) {
  const g = new THREE.Group(); g.name = 'phone-shop-corner';
  const red = new THREE.MeshStandardMaterial({ color: '#d0141e', roughness: 0.5 });
  const face = tex ? new THREE.MeshStandardMaterial({ map: tex.phoneShop, emissive: '#ffffff', emissiveMap: tex.phoneShop, emissiveIntensity: 0.35 }) : red;
  // along the long side and round the end
  const a = new THREE.Mesh(new THREE.BoxGeometry(10, 1.1, 0.2), [red, red, red, red, face, face]);
  a.position.set(sx * (L / 2 - 2.2 - 5), base - 1.6, sz * (D / 2 - 2.0)); if (sz < 0) a.rotation.y = Math.PI;
  const b = new THREE.Mesh(new THREE.BoxGeometry(8, 1.1, 0.2), [red, red, red, red, face, face]);
  b.position.set(sx * (L / 2 - 2.0), base - 1.6, sz * (D / 2 - 2.2 - 4)); b.rotation.y = sx * Math.PI / 2;
  a.userData.sign = b.userData.sign = true;
  // red-lit interior behind the glass
  const glow = new THREE.Mesh(new THREE.BoxGeometry(9, base - 2.4, 7), new THREE.MeshStandardMaterial({ color: '#c81e28', emissive: '#a3121a', emissiveIntensity: 0.5 }));
  glow.position.set(sx * (L / 2 - 2.4 - 4.5), (base - 2.4) / 2, sz * (D / 2 - 2.4 - 3.5));
  g.add(a, b, glow);
  return g;
}

/* an LED screen on the corner of a long side, next to the sail */
export function ledScreen(tex) {
  const frame = new THREE.MeshStandardMaterial({ color: '#30353a', roughness: 0.5, metalness: 0.4 });
  const face = tex ? new THREE.MeshStandardMaterial({ map: tex.screen, emissive: '#ffffff', emissiveMap: tex.screen, emissiveIntensity: 0.9 }) : frame;
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.0, 0.35), [frame, frame, frame, frame, face, frame]);
  m.userData.sign = true; m.name = 'led-screen';
  return m;
}

/* palms in a low planter, along the footpath in front of the canopy */
export function palmRow(length, seed) {
  const g = new THREE.Group();
  const n = Math.max(2, Math.round(length / 9));
  for (let i = 0; i < n; i++) {
    const x = -length / 2 + length * (i + 0.5) / n;
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.6), planterMat); box.position.set(x, 0.3, 0);
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), shrubMat); shrub.scale.set(1.2, 0.6, 0.8); shrub.position.set(x, 0.85, 0);
    const p = palm({ seed: seed + i, scale: 0.75 }); p.position.set(x, 0.6, 0);
    g.add(box, shrub, p);
  }
  return g;
}
