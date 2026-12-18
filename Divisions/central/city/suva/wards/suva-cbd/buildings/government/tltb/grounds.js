/*
  The TLTB street front, from section 5 and 10 of the user's pasted scene, at its true size on the lot
  (model frame of model.js, metres): the cream knee wall with maroon pickets and grey piers
  (buildFenceRun as in the scene) along Victoria Parade north of the driveway, round the south-west
  corner and along Thurston Street; the hedge behind it; the white flagpole on its corner lawn; the
  white vehicle gate at the east end; red cordylines by the corner; coconut palms on the footpaths;
  and a paved service yard on the north side of the lot.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import * as coconutPalm from '../../../../../../../../../city/trees/coconut-palm/coconut-palm.js';
import { materials } from './parts/textures.js';
import { fromScene } from './model.js';

const addBox = (parent, w, h, d, x, y, z, mat) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

function buildFenceRun(root, mats, x1, z1, x2, z2, fixedPiers = null) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const ang = Math.atan2(x2 - x1, z2 - z1);
  const g = new THREE.Group(); g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); g.rotation.y = ang;
  addBox(g, 0.24, 0.46, len, 0, 0.23, 0, mats.kneeWall);
  addBox(g, 0.06, 0.055, len, 0, 1.28, 0, mats.maroon);
  addBox(g, 0.06, 0.055, len, 0, 0.56, 0, mats.maroon);
  const count = Math.max(2, Math.floor(len / 0.18));
  for (let i = 0; i < count; i++) addBox(g, 0.028, 0.72, 0.028, 0, 0.92, -len / 2 + 0.1 + (i / (count - 1)) * (len - 0.2), mats.maroon);
  const pierCount = fixedPiers || Math.max(2, Math.round(len / 2.6) + 1);
  for (let i = 0; i < pierCount; i++) {
    const p = -len / 2 + (i / (pierCount - 1)) * len;
    addBox(g, 0.36, 1.32, 0.36, 0, 0.66, p, mats.pierGrey);
    addBox(g, 0.42, 0.08, 0.42, 0, 1.35, p, mats.pierGrey);
  }
  root.add(g);
}

export function buildGrounds(root, lot) {
  const mats = materials();
  const canopyN = fromScene(0, -2.8).z, north = fromScene(0, -25.47).z;
  const fx = -5.5, south = 2.4, east = lot.x1;
  // Victoria Parade: fence from the north boundary to the driveway north of the canopy, hedge behind
  buildFenceRun(root, mats, fx, lot.zN + 0.6, fx, canopyN - 5);
  addBox(root, 1.2, 1.25, canopyN - 5 - lot.zN - 1.2, fx + 1.0, 0.62, (lot.zN + 0.6 + canopyN - 5) / 2, mats.hedge);
  // south-west corner return and the Thurston Street run, with the white gate at the east end
  buildFenceRun(root, mats, fx, -1.0, -3.2, south);
  buildFenceRun(root, mats, -3.2, south, east - 4.4, south);
  addBox(root, 0.44, 1.9, 0.44, east - 4.2, 0.95, south, mats.pierGrey);
  addBox(root, 0.44, 1.9, 0.44, east - 0.2, 0.95, south, mats.pierGrey);
  addBox(root, 3.8, 1.48, 0.08, east - 2.2, 0.85, south, mats.whiteMetal);
  // tall white flagpole on the corner lawn
  addBox(root, 2.4, 0.05, 2.2, -4.0, 0.0, -2.6, mats.yardGrass);
  const fp = (r0, r1, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), mat); m.position.set(-4.0, y, -2.6); m.castShadow = true; root.add(m); };
  fp(0.24, 0.3, 0.28, 0.14, mats.whiteMetal); fp(0.048, 0.09, 11.5, 5.85, mats.whiteMetal);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.yellow); ball.position.set(-4.0, 11.65, -2.6); root.add(ball);
  // red cordylines by the corner window box (scene positions)
  [[-4.2, 11.8], [-3.4, 12.2], [-2.5, 12.1]].forEach(([sx, sz], k) => {
    const c = fromScene(sx, sz);
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.85), mats.cordyline);
      blade.position.set(c.x, 0.55, c.z + 0.6);
      blade.rotation.set(-0.35 + ((i * 37 + k * 11) % 10) / 20, (i / 6) * Math.PI * 2, 0.25);
      root.add(blade);
    }
  });
  // paved service yard on the north side of the lot (between the building and the Mobil station)
  addBox(root, east, 0.06, north - lot.zN, east / 2, 0, (north + lot.zN) / 2, mats.courtyard);
  // coconut palms on the Victoria Parade footpath, and inside the Thurston Street fence
  const palms = [[-7.0, lot.zN + 12], [-7.0, lot.zN + 25], [10, 1.3], [32, 1.3]];
  palms.forEach(([x, z], i) => { const t = coconutPalm.build({ seed: 61 + i, scale: 1.05, upright: true }); t.position.set(x, 0, z); t.rotation.y = i * 1.9; root.add(t); });
  return palms.length;
}
