/*
  The sail walls on TappooCity's two short ends: plain silver stone-tiled walls in two big
  curved panels that meet at a vertical crease. The panel nearer the creek sweeps up to a sharp
  point at the corner, as in the photos from Terry Walk.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { tiled } from '../../../../../shared/canvas-texture.js';

/* one curved panel from z0 to z1, base y0, top running from t0 to t1; bulges out along +x */
function panel(z0, z1, y0, t0, t1, bulge, material) {
  const segU = 12, segV = 6, pos = [], uv = [], idx = [];
  for (let j = 0; j <= segV; j++) for (let i = 0; i <= segU; i++) {
    const u = i / segU, v = j / segV;
    const z = z0 + (z1 - z0) * u, top = t0 + (t1 - t0) * Math.pow(u, 1.6);
    const y = y0 + (top - y0) * v;
    const x = bulge * Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(v * Math.PI * 0.9));
    pos.push(x, y, z); uv.push((z - z0) / 2.4, y / 1.2);
  }
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = j * (segU + 1) + i, b = a + 1, c = a + segU + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/*
  sailEnd(D, base, roof, peakSide, tex): the end wall, built facing +x at x = 0, spanning z from
  -D/2 to D/2. peakSide (+1 or -1) is the z side where the sail rises to its point.
*/
export function sailEnd(D, base, roof, peakSide, tex) {
  const g = new THREE.Group(); g.name = 'tappoo-sail';
  const map = tiled(tex?.tiles, 2.4, 1.2, 2.4, 1.2);
  const stone = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : '#d6d9dc', map, roughness: 0.55, metalness: 0.18, side: THREE.DoubleSide });
  if (map) map.repeat.set(1, 1);
  const half = D / 2, s = peakSide;
  // the low panel (away from the creek) and the high panel that ends in the point
  const low = panel(-s * half, 0, base, roof + 1.5, roof - 0.5, 1.2, stone);
  const high = panel(0, s * half, base, roof - 0.5, roof + 7.5, 2.0, stone);
  g.add(low, high);
  // the crease between the panels: a narrow recessed strip of louvres
  const crease = new THREE.Mesh(new THREE.BoxGeometry(0.5, roof - base, 0.9), new THREE.MeshStandardMaterial({ color: '#8f969c', roughness: 0.5, metalness: 0.4 }));
  crease.position.set(-0.2, (roof + base) / 2, 0);
  g.add(crease);
  return g;
}

/* the blue lit TAPPOOCITY letters, standing just proud of the low panel */
export function nameSign(D, y, peakSide, tex) {
  const w = Math.min(13, D * 0.42), h = w * 0.16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tex
    ? new THREE.MeshStandardMaterial({ map: tex.name, transparent: true, emissive: '#ffffff', emissiveMap: tex.name, emissiveIntensity: 0.9, roughness: 0.4 })
    : new THREE.MeshStandardMaterial({ color: '#2f6dff' }));
  m.rotation.y = Math.PI / 2;
  m.position.set(1.45, y, -peakSide * D / 4);
  m.userData.sign = true; m.name = 'sign: TAPPOOCITY';
  return m;
}
