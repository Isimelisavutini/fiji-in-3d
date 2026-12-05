/*
  MHCC's four-storey podium, raised on its own OpenStreetMap outline. Each wall is dressed by
  what it faces (from the photos): Thomson Street and Renwick Road get lit shopfronts, a white
  canopy hung with fairy lights and framed posters; the Nubukalou Creek side gets the dark
  colonnade walk; party walls are plain. All walls have charcoal cladding, pale floor bands and
  slim pilasters.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { tiled } from '../../../../../shared/canvas-texture.js';

export const BANDS = [5.2, 9.4, 13.6, 17.8];
export const PODIUM_HEIGHT = BANDS.at(-1);

const bandMat = new THREE.MeshStandardMaterial({ color: '#c9ced2', roughness: 0.5, metalness: 0.25 });
const canopyMat = new THREE.MeshStandardMaterial({ color: '#f1f3f4', roughness: 0.6 });
const soffitMat = new THREE.MeshStandardMaterial({ color: '#d8d2c4', roughness: 0.8 });
const fairyMat = new THREE.MeshStandardMaterial({ color: '#fff1b8', emissive: '#ffcf5a', emissiveIntensity: 1.6 });
const shopMat = new THREE.MeshStandardMaterial({ color: '#f4dfb9', emissive: '#ffc070', emissiveIntensity: 0.45, roughness: 0.25 });
const darkShopMat = new THREE.MeshStandardMaterial({ color: '#3a3f43', emissive: '#6b4a24', emissiveIntensity: 0.25, roughness: 0.3 });
const columnMat = new THREE.MeshStandardMaterial({ color: '#2f3438', roughness: 0.6 });
const frameMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.5 });
const coreMat = new THREE.MeshStandardMaterial({ color: '#3b4044', roughness: 0.85 });
const roofMat = new THREE.MeshStandardMaterial({ color: '#8d9194', roughness: 0.95 });

/* the solid podium: the outline extruded to the parapet */
export function podiumCore(local) {
  const shape = new THREE.Shape(local.map(p => new THREE.Vector2(p.x, -p.z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: PODIUM_HEIGHT - 0.4, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const core = new THREE.Mesh(g, [roofMat, coreMat]);
  core.castShadow = core.receiveShadow = true;
  return core;
}

/* one wall of the podium, built along +x from 0 to len with its outside towards -z */
export function podiumWall(len, kind, tex, seed) {
  const g = new THREE.Group(); g.name = 'mhcc-wall-' + kind;
  const H = PODIUM_HEIGHT, b0 = BANDS[0];
  const map = tiled(tex?.cladding, len, H - b0, 3, 3);
  const clad = new THREE.Mesh(new THREE.PlaneGeometry(len, H - b0), new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : '#2e3337', map, roughness: 0.55, metalness: 0.2 }));
  clad.rotation.y = Math.PI; clad.position.set(len / 2, (H + b0) / 2, -0.08);
  g.add(clad);
  for (const y of BANDS) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(len, y === H ? 0.6 : 0.22, 0.3), bandMat);
    band.position.set(len / 2, y === H ? H + 0.1 : y, -0.2); g.add(band);
  }
  const n = Math.max(1, Math.round(len / 8));
  for (let i = 0; i <= n; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, H - b0 + 0.6, 0.25), bandMat);
    p.position.set(len * i / n, (H + b0 + 0.6) / 2, -0.25); g.add(p);
  }
  if (kind === 'back') {
    const lower = new THREE.Mesh(new THREE.PlaneGeometry(len, b0), coreMat);
    lower.rotation.y = Math.PI; lower.position.set(len / 2, b0 / 2, -0.08); g.add(lower);
    return g;
  }
  // ground floor
  const smap = kind === 'creek' ? null : tiled(tex?.shops, len, b0 - 0.5, 7, b0 - 0.5);
  const lit = smap ? new THREE.MeshStandardMaterial({ map: smap, emissive: '#ffffff', emissiveMap: smap, emissiveIntensity: 0.35, roughness: 0.3 }) : shopMat;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.4, b0 - 0.5), kind === 'creek' ? darkShopMat : lit);
  front.rotation.y = Math.PI; front.position.set(len / 2, (b0 - 0.5) / 2, -0.06); g.add(front);
  if (kind === 'creek') {
    // the colonnade walk along the creek: dark columns carrying the upper floors
    const m = Math.round(len / 4.5);
    const cols = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, b0, 0.5), columnMat, m + 1), o = new THREE.Object3D();
    for (let i = 0; i <= m; i++) { o.position.set(len * i / m, b0 / 2, -2.6); o.updateMatrix(); cols.setMatrixAt(i, o.matrix); }
    const over = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 2.8), coreMat); over.position.set(len / 2, b0 - 0.25, -1.4);
    g.add(cols, over);
    return g;
  }
  // street walls: canopy with fairy lights, and posters between the pilasters
  const deep = 3.0;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, deep), canopyMat);
  canopy.position.set(len / 2, b0 - 0.55, -deep / 2); canopy.castShadow = true;
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, 0.04, deep - 0.1), soffitMat);
  soffit.position.set(len / 2, b0 - 0.74, -deep / 2);
  g.add(canopy, soffit);
  const strings = Math.floor(len / 0.9);
  const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), fairyMat, strings * 3), o = new THREE.Object3D();
  for (let i = 0; i < strings; i++) for (let k = 0; k < 3; k++) {
    o.position.set(i * 0.9 + 0.3, b0 - 0.85 - k * 0.28 - (i % 3) * 0.08, -deep + 0.05 + k * 0.02); o.updateMatrix(); bulbs.setMatrixAt(i * 3 + k, o.matrix);
  }
  g.add(bulbs);
  const garland = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), fairyMat); garland.position.set(len / 2, b0 - 0.78, -deep - 0.02); g.add(garland);
  if (tex) {
    for (let i = 0; i < n; i++) {
      if ((i + seed) % 2) continue;
      const w = Math.min(5.2, len / n - 1.2), h = w * 0.75;
      const x = len * (i + 0.5) / n, y = BANDS[1] + 0.4 + h / 2;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, h + 0.4, 0.2), frameMat);
      frame.position.set(x, y, -0.35);
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex.posters[(i + seed) % 4], emissive: '#ffffff', emissiveMap: tex.posters[(i + seed) % 4], emissiveIntensity: 0.35 }));
      poster.rotation.y = Math.PI; poster.position.set(x, y, -0.46); poster.userData.sign = true;
      g.add(frame, poster);
    }
  }
  return g;
}
