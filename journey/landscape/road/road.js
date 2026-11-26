/* The road: surface by chapter (coral sand, red earth, sealed), edge lines on the sealed road, and the orange journey line. */
import * as THREE from '../vendor/three.module.min.js';
import { ROAD_END, roadY, zoneA, zoneB } from '../../route/route.js';
import { fbm } from '../noise/noise.js';
import { xc, zc } from '../ground/ground.js';

export function buildRoad(scene) {
  /* ---------- the road: surface by chapter, edge lines on the sealed road, orange journey line ---------- */
  const roadCols = [new THREE.Color('#e6d4aa'), new THREE.Color('#a06c46'), new THREE.Color('#55595e')];
  function ribbon(offsets, colourFn, lift, mat) {
    const P = [], Cc = [], I = [], step = 0.06;
    const us = []; for (let u = -1.5; u <= ROAD_END; u += step) us.push(u);
    us.forEach((u, k) => {
      const x = xc(u), z = zc(u), dxdz = (xc(u + 0.01) - xc(u - 0.01)) / (zc(u + 0.01) - zc(u - 0.01));
      const nx = 1 / Math.hypot(1, dxdz), nz = -dxdz * nx;        // unit normal to the road direction in the ground plane
      const y = roadY(u) + lift;
      offsets.forEach((o, j) => { P.push(x + nx * o, y - 0.03 * Math.abs(o), z + nz * o); const c = colourFn(u, j); Cc.push(c.r, c.g, c.b); });
      if (k) { const n = offsets.length, b0 = (k - 1) * n, b1 = k * n; for (let j = 0; j < n - 1; j++) I.push(b0 + j, b1 + j, b0 + j + 1, b0 + j + 1, b1 + j, b1 + j + 1); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  const roadColour = u => roadCols[0].clone().lerp(roadCols[1], zoneA(u)).lerp(roadCols[2], zoneB(u));
  ribbon([-4.6, -2, 0, 2, 4.6], u => roadColour(u).multiplyScalar(0.95 + fbm(u * 3, 1, 2) * 0.1), 0.05,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  const white = new THREE.Color('#f2f2ee');
  for (const s of [-1, 1]) ribbon([s * 4.0, s * 4.25], u => roadColour(u).lerp(white, zoneB(u)), 0.07,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
  ribbon([-0.42, 0.42], () => white, 0.08, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
  ribbon([-0.2, 0.2], () => new THREE.Color('#ff6c00'), 0.09, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 }));
}
