/*
  The way aboard Tiko's, on the seawall (from the photos):
    arch()     the curved white board "SEA FOOD  Tiko's  STEAK HOUSE" with its rope trim, on two
               round concrete pillars that stand on the concrete blocks either side of the gap in
               the seawall, with the little wall lamps
    gangway()  the timber walkway with white lattice rails from the gap out to the stern door, with the
               yellow float in the water at the foot of the wall
    anchor()   the big old iron anchor standing on the promenade beside the arch
    pontoon()  the small timber raft moored off the stern
  Frames: arch and anchor stand on y 0 with their front (the promenade side) towards +z; the gangway
  runs along +z from its shore end at the origin, and drops by `drop` metres over its length.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';

const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const doc = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
export const concrete = std('#9c9a91', { roughness: 0.92 });
const white = std('#f4f3ee', { roughness: 0.5 });
const iron = std('#3a2f28', { roughness: 0.8, metalness: 0.3 });
const timber = std('#8a6440', { roughness: 0.85 });
const yellow = std('#e8c521');
export const lampMat = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffcf73', emissiveIntensity: 0.3 });

const R_IN = 1.75, R_OUT = 2.35, A0 = 15 * Math.PI / 180, A1 = 165 * Math.PI / 180, CY = 2.6, PILLAR_X = 1.98;

/* the board: drawn on a square canvas that maps [-R_OUT, R_OUT] in x and y, so the ring's own UVs
   put the arc text where it belongs */
function boardTexture() {
  const S = 1024, c = doc.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  const px = x => (x / R_OUT + 1) / 2 * S, py = y => (R_OUT - y) / (2 * R_OUT) * S, k = S / (2 * R_OUT);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  // rope binding: grey diagonal lashings round both edges
  g.strokeStyle = '#a9a9a4'; g.lineWidth = 3;
  for (let a = A0; a <= A1; a += 0.07) for (const r of [R_IN + 0.06, R_OUT - 0.06]) {
    g.beginPath(); g.moveTo(px(r * Math.cos(a) - 0.04), py(r * Math.sin(a) - 0.05)); g.lineTo(px(r * Math.cos(a + 0.03) + 0.04), py(r * Math.sin(a + 0.03) + 0.05)); g.stroke();
  }
  // words along the arc, read left to right (angle falling), letters standing out from the centre
  const R = (R_IN + R_OUT) / 2 - 0.02;
  const write = (text, from, font, colour, spacing = 1) => {
    g.font = font; g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle';
    let a = from;
    for (const ch of text) {
      const mw = g.measureText(ch).width, w = (typeof mw === 'number' ? mw : 40) * spacing / k;   // metres (no canvas in Node)
      a -= w / R / 2;
      g.save(); g.translate(px(R * Math.cos(a)), py(R * Math.sin(a))); g.rotate(Math.PI / 2 - a); g.fillText(ch, 0, 0); g.restore();
      a -= w / R / 2;
    }
    return a;
  };
  const deg = Math.PI / 180;
  write('SEA FOOD', 158 * deg, 'bold 74px Arial, sans-serif', '#c8202b', 1.12);
  write("tiko's", 106 * deg, 'italic bold 104px "Brush Script MT", "Segoe Script", cursive', '#1f3f8f', 0.96);
  write('STEAK HOUSE', 70 * deg, 'bold 74px Arial, sans-serif', '#c8202b', 1.1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function arch() {
  const g = new THREE.Group(); g.name = "Tiko's arch";
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(1.25, 1.0, 1.6), concrete, s * PILLAR_X, 0.5, 0);           // the block at the end of the wall
    add(new THREE.CylinderGeometry(0.3, 0.34, 2.0, 16), concrete, s * PILLAR_X, 2.0, 0);  // pillar
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), white, s * PILLAR_X, 3.15, 0);    // white post up to the board
    const lamp = add(new THREE.SphereGeometry(0.11, 10, 6), lampMat, s * (PILLAR_X - 0.64), 0.55, 0.35);   // the bulkhead lamps on the inner faces
    lamp.scale.set(0.6, 1, 1);
  }
  const board = new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT, 48, 1, A0, A1 - A0), new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.6 }));
  board.position.set(0, CY, 0.06); board.name = "Tiko's sign"; board.userData.sign = true; g.add(board);
  const back = new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT, 48, 1, A0, A1 - A0), white);
  back.position.set(0, CY, -0.06); back.rotation.y = Math.PI; g.add(back);   // a turn about y keeps the 15-165 degree span
  for (const r of [R_IN, R_OUT]) {                                                          // the rope-bound tubes along both edges
    const tube = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 8, 48, A1 - A0), white);
    tube.position.set(0, CY, 0); tube.rotation.z = A0; g.add(tube);
  }
  // the little cross-trees and lights on the right-hand end
  add(new THREE.BoxGeometry(0.05, 0.9, 0.05), white, PILLAR_X + 0.35, CY + 1.1, 0).rotation.z = -0.35;
  add(new THREE.BoxGeometry(0.5, 0.05, 0.05), white, PILLAR_X + 0.4, CY + 1.05, 0);
  return g;
}

/* the gangway from the seawall gap (origin) along +z for `len` metres, dropping `drop` metres */
export function gangway(len, drop, toWater = 0.9) {
  const g = new THREE.Group(); g.name = "Tiko's gangway";
  const pitch = Math.atan2(drop, len), W = 1.15, run = new THREE.Group(); run.rotation.x = pitch; g.add(run);
  const L = Math.hypot(len, drop);
  const add = (geo, mat, x, y, z, parent = run) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  add(new THREE.BoxGeometry(W, 0.1, L), timber, 0, 0, L / 2);
  add(new THREE.BoxGeometry(W + 0.1, 0.16, L), white, 0, -0.11, L / 2);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.05, 0.05, L), white, s * W / 2, 1.0, L / 2);               // hand rail
    add(new THREE.BoxGeometry(0.04, 0.04, L), white, s * W / 2, 0.15, L / 2);              // bottom rail
    const n = Math.max(2, Math.round(L / 1.1));
    for (let k = 0; k <= n; k++) {
      const z = L * k / n;
      add(new THREE.BoxGeometry(0.05, 1.0, 0.05), white, s * W / 2, 0.55, z);
      if (k < n) { const d = add(new THREE.BoxGeometry(0.03, Math.hypot(0.85, L / n), 0.03), white, s * W / 2, 0.58, z + L / n / 2); d.rotation.x = (k % 2 ? 1 : -1) * Math.atan2(L / n, 0.85); }
    }
  }
  // the yellow float under the shore end
  const float = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.9), yellow); float.position.set(0, -toWater + 0.15, 0.9); g.add(float);   // floating at the foot of the wall
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function anchor() {
  const g = new THREE.Group(); g.name = 'anchor';
  const add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, iron); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 10), 0, 1.35, 0);                         // shank
  const ring = add(new THREE.TorusGeometry(0.22, 0.05, 8, 16), 0, 2.75, 0);
  ring.rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 0.1, 1.1), 0, 2.35, 0).rotation.x = 0.15;                  // stock
  const arms = add(new THREE.TorusGeometry(0.85, 0.08, 8, 20, Math.PI * 0.75), 0, 1.0, 0);   // the curved arms
  arms.rotation.z = Math.PI + Math.PI * 0.125;
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.16, 0.38, 3), s * 0.82, 1.25, 0).rotation.z = s * 0.9;   // flukes
  add(new THREE.BoxGeometry(0.9, 0.12, 0.6), 0, 0.06, 0);                                   // the foot it stands on
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function pontoon() {
  const g = new THREE.Group(); g.name = 'pontoon';
  for (let k = 0; k < 7; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.7), timber); p.position.set(-0.96 + k * 0.32, 0.32, 0); g.add(p); }
  for (const z of [-0.6, 0.6]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.3, 10), std('#2f3a44')); d.rotation.z = Math.PI / 2; d.position.set(0, 0.05, z); g.add(d); }
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), yellow); buoy.position.set(1.4, 0.05, 0.4); g.add(buoy);
  return g;
}
