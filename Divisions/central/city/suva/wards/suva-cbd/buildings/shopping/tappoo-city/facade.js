/*
  TappooCity's two long sides (Usher Street and the creek walk), from the photos at the Thomson
  Street corner: grey aluminium louvres over the lower three floors, green glass with white
  spandrels and deep sun-shade blades on the top three, and tall silver fins that run up the face
  and finish in points above the roof.
  longSide(L, base, roof, floors, tex) builds one side facing +z at z = 0, from x = -L/2 to L/2.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { tiled } from '../../../../../shared/canvas-texture.js';

const glassMat = new THREE.MeshStandardMaterial({ color: '#4d7f7a', roughness: 0.12, metalness: 0.55, emissive: '#0d2420', emissiveIntensity: 0.25 });
glassMat.name = 'tappoo-glass';
const whiteMat = new THREE.MeshStandardMaterial({ color: '#e9edf0', roughness: 0.5, metalness: 0.2 });
const finMat = new THREE.MeshStandardMaterial({ color: '#d5dade', roughness: 0.35, metalness: 0.55 });
const bladeMat = new THREE.MeshStandardMaterial({ color: '#b9c0c6', roughness: 0.4, metalness: 0.6 });

/* a fin: a thin blade standing out from the wall, tapering to a point above the roof */
function fin(base, top, depth) {
  const s = new THREE.Shape();
  s.moveTo(0, base); s.lineTo(depth, base); s.lineTo(depth, top - 6);
  s.quadraticCurveTo(depth * 0.9, top - 1.5, 0.15, top); s.lineTo(0, top - 2); s.lineTo(0, base);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -0.175);
  g.rotateY(-Math.PI / 2);                      // shape x (depth) now runs along +z, out of the wall
  const m = new THREE.Mesh(g, finMat); m.castShadow = true;
  return m;
}

export function longSide(L, base, roof, floors, tex) {
  const g = new THREE.Group(); g.name = 'tappoo-long-side';
  const floorH = (roof - base) / floors, split = base + floorH * 3;
  // lower floors: louvre cladding
  const lmap = tiled(tex?.louvres, L, split - base, 4, 0.9);
  const louvre = new THREE.Mesh(new THREE.BoxGeometry(L, split - base, 0.4),
    new THREE.MeshStandardMaterial({ color: lmap ? '#ffffff' : '#c3c8cc', map: lmap, roughness: 0.45, metalness: 0.45 }));
  louvre.position.set(0, (base + split) / 2, -0.2);
  g.add(louvre);
  // upper floors: glass bands with white spandrels and a sun-shade blade per floor
  for (let f = 0; f < floors - 3; f++) {
    const y0 = split + f * floorH;
    const spandrel = new THREE.Mesh(new THREE.BoxGeometry(L, floorH * 0.32, 0.4), whiteMat);
    spandrel.position.set(0, y0 + floorH * 0.16, -0.2);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(L, floorH * 0.68, 0.3), glassMat);
    glass.position.set(0, y0 + floorH * 0.66, -0.45); glass.name = 'tappoo-glass';
    const blade = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 1.5), bladeMat);
    blade.position.set(0, y0 + floorH * 0.98, 0.55);
    blade.rotation.x = 0.18;
    g.add(spandrel, glass, blade);
  }
  // mullions on the glass bands
  const bays = Math.max(4, Math.round(L / 3));
  const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, roof - split, 0.2), whiteMat, bays - 1);
  const o = new THREE.Object3D();
  for (let i = 1; i < bays; i++) { o.position.set(-L / 2 + L * i / bays, (split + roof) / 2, -0.25); o.updateMatrix(); mull.setMatrixAt(i - 1, o.matrix); }
  g.add(mull);
  // the tall fins, one every 8-9 m, the middle ones tallest
  const n = Math.max(3, Math.round(L / 8.5));
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + 1.2 + (L - 2.4) * i / n;
    const mid = 1 - Math.abs(i / n - 0.5) * 2;
    const f = fin(base - 0.2, roof + 2.5 + mid * 2.5, 1.7); f.position.x = x; g.add(f);
  }
  // parapet
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(L, 1.1, 0.5), whiteMat);
  parapet.position.set(0, roof + 0.55, -0.25);
  g.add(parapet);
  return g;
}
