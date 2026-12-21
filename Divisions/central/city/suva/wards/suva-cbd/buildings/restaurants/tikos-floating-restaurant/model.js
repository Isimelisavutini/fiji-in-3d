/*
  Tiko's Floating Restaurant: the old white two-deck ship moored against the Suva seawall on
  Stinson Parade, by Sukuna Park, that serves seafood and steaks. Built from Isimeli's photos
  (21 Dec 2026, at dusk):
    - a navy hull with a thin red boot line and a white topside with round portholes, a pointed bow
      and a square stern
    - the main-deck cabin with a row of small windows, a navy rubbing band, wall air conditioners
    - the restaurant deck above it, full width, walled with big white-framed, many-paned windows
      that glow warm after dark, under a flat roof with a navy edge
    - an open deck at the bow end of the upper level with a rail and a blue awning, and the outside
      stair up to it on the seawall side
    - on the roof: the black funnel with its red band, water tanks, air-conditioner boxes, two green
      boxes, floodlights, the mast with its yard, the stern flagpole with the Fiji flag, and the string
      of round bulbs from the bow up to the mast and down to the flagpole
    - the stern door between two orange life rings, where the gangway comes aboard
  Sizes are read from the photos (about 36 m long, 8 m wide, two decks) and are estimates.

  Model frame: origin on the keel line at mid-length, +x towards the bow, +z the sea side, the
  seawall side is -z. The keel is at y 0 and the waterline at y DRAFT, so site.js lowers the ship
  by DRAFT below the sea. parts (in userData.parts) are the materials night.js lights up.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';

export const meta = { id: 'tikos-floating-restaurant', name: "Tiko's Floating Restaurant", storeys: 2, size: [36, 8] };

export const LENGTH = 36, BEAM = 8, DRAFT = 1.3;
const STERN = -LENGTH / 2, BOW = LENGTH / 2, HALF = BEAM / 2;
const DECK = DRAFT + 1.6;            // main deck, 1.6 m above the water
const UPPER = DECK + 2.55;           // restaurant deck floor
const ROOF = UPPER + 2.7;            // restaurant roof
const CABIN_END = 10.5;              // both cabins stop here; the bow is open
export const LEVELS = { deck: DECK, upper: UPPER, roof: ROOF };

/* in Node (the tests) there is no canvas: drawing calls do nothing and textures stay blank */
const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const doc = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

function fijiFlag() {
  const c = doc.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#68bfe3'; g.fillRect(0, 0, 256, 128);
  // the canton: a simple Union Flag
  g.fillStyle = '#16307a'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.fillStyle = '#ffffff'; g.fillRect(52, 0, 24, 64); g.fillRect(0, 22, 128, 20);
  g.fillStyle = '#c8102e'; g.fillRect(57, 0, 14, 64); g.fillRect(0, 26, 128, 12);
  // the shield on the fly: white with a red cross and a red chief
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(168, 34); g.lineTo(212, 34); g.lineTo(212, 76); g.quadraticCurveTo(212, 100, 190, 108); g.quadraticCurveTo(168, 100, 168, 76); g.closePath(); g.fill();
  g.fillStyle = '#c8102e'; g.fillRect(168, 34, 44, 12); g.fillRect(186, 46, 8, 58); g.fillRect(168, 64, 44, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* the deck outline: square stern, straight sides, the bow drawn in over its last 7.5 m */
function hullShape(inset = 0) {
  const s = new THREE.Shape(), h = HALF - inset, tip = BOW - inset * 1.6, start = BOW - 7.5;
  s.moveTo(STERN + inset, -h);
  s.lineTo(start, -h);
  s.quadraticCurveTo(tip - 1.2, -h, tip, 0);
  s.quadraticCurveTo(tip - 1.2, h, start, h);
  s.lineTo(STERN + inset, h);
  s.closePath();
  return s;
}
/* a slab of the hull outline from y0 to y1 */
function hullSlab(inset, y0, y1, material) {
  const geo = new THREE.ExtrudeGeometry(hullShape(inset), { depth: y1 - y0, bevelEnabled: false, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);          // shape (x, y) -> (x, 0, -y), extruded up from 0
  geo.translate(0, y0, 0);
  return new THREE.Mesh(geo, material);
}

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  const m = {
    navy: std('#17213a', { roughness: 0.55 }),
    red: std('#b3242a'),
    white: std('#f2f1ec', { roughness: 0.55 }),
    whiteShade: std('#dcdcd6'),
    trim: std('#1d2b52'),
    deck: std('#8d7356', { roughness: 0.85 }),
    roof: std('#c9cbc8', { roughness: 0.8 }),
    black: std('#16171a', { roughness: 0.5 }),
    steel: std('#9aa1a6', { roughness: 0.45, metalness: 0.5 }),
    green: std('#8fbf3a'),
    awning: std('#3f6fb8', { side: THREE.DoubleSide }),
    orange: std('#e2541f'),
    glass: new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.2, metalness: 0.3, emissive: '#ffb45e', emissiveIntensity: 0.12 }),
    door: new THREE.MeshStandardMaterial({ color: '#f3dfa6', roughness: 0.7, emissive: '#ffcf73', emissiveIntensity: 0.25 }),
    bulb: new THREE.MeshStandardMaterial({ color: '#fff1c9', roughness: 0.4, emissive: '#ffc35a', emissiveIntensity: 0.3 }),
    rope: std('#5a5140', { roughness: 0.95 }),
  };
  const box = (w, h, d, mat, x, y, z, parent = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); parent.add(b); return b; };
  const cyl = (r0, r1, h, mat, x, y, z, seg = 12, parent = g) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); c.position.set(x, y, z); parent.add(c); return c; };

  // ---- hull: navy below, the red boot line, white topside, the main deck
  g.add(hullSlab(0.45, 0, 0.5, m.navy));                       // the narrower bottom
  g.add(hullSlab(0, 0.5, DRAFT + 0.5, m.navy));
  g.add(hullSlab(-0.02, DRAFT + 0.5, DRAFT + 0.68, m.red));
  g.add(hullSlab(0, DRAFT + 0.68, DECK, m.white));
  g.add(hullSlab(-0.06, DECK - 0.08, DECK + 0.06, m.trim));      // a navy rubbing strake at the deck edge
  const deck = hullSlab(0.12, DECK + 0.06, DECK + 0.1, m.deck); g.add(deck);
  // portholes along both sides of the topside
  const port = new THREE.CircleGeometry(0.16, 12);
  for (let x = STERN + 3; x < BOW - 8; x += 2.4) for (const side of [-1, 1]) {
    const p = new THREE.Mesh(port, m.black); p.position.set(x, DRAFT + 1.15, side * (HALF + 0.01)); p.rotation.y = side > 0 ? 0 : Math.PI; g.add(p);
  }
  // bulwark rail round the open bow
  for (const side of [-1, 1]) {
    const rail = box(7.5, 0.05, 0.05, m.white, BOW - 6.2, DECK + 1.0, side * (HALF - 0.45));
    rail.rotation.y = side * 0.18;
  }
  box(0.6, 0.5, 0.6, m.black, BOW - 2.5, DECK + 0.35, 0);       // the windlass on the foredeck
  for (const x of [STERN + 1.2, BOW - 4]) for (const side of [-1, 1]) cyl(0.14, 0.16, 0.45, m.black, x, DECK + 0.3, side * (HALF - 0.4), 8);   // bollards

  // ---- the main-deck cabin: white walls, a row of small windows, the navy band on top
  const cabinW = BEAM - 0.5, cabinL = CABIN_END - STERN;
  box(cabinL, UPPER - DECK, cabinW, m.white, (STERN + CABIN_END) / 2, (DECK + UPPER) / 2, 0);
  box(cabinL + 0.1, 0.22, BEAM + 0.1, m.trim, (STERN + CABIN_END) / 2, UPPER - 0.05, 0);
  for (let x = STERN + 2.2; x < CABIN_END - 1; x += 1.55) for (const side of [-1, 1]) {
    if (side < 0 && x > 4.5 && x < 7) continue;                     // the stair passes here on the seawall side
    const big = (x > -6 && x < -1) || (x > 1.8 && x < 4.5);          // the wider saloon windows mid-ships
    box(big ? 1.2 : 0.75, big ? 1.0 : 0.8, 0.06, m.glass, x, DECK + 1.45, side * (cabinW / 2 + 0.02));
  }
  // wall air conditioners on the main cabin, under the upper windows
  for (const [x, side] of [[-6.5, -1], [-4.8, -1], [-12.5, -1], [-3.2, 1], [-9, 1]]) box(0.75, 0.5, 0.28, m.whiteShade, x, UPPER - 0.55, side * (cabinW / 2 + 0.16));
  // small top-hung vents by the stern on both sides (the three little hatches)
  for (let k = 0; k < 3; k++) for (const side of [-1, 1]) box(0.45, 0.32, 0.08, m.whiteShade, STERN + 6.5 + k * 1.1, DECK + 1.8, side * (cabinW / 2 + 0.05));

  // ---- the restaurant deck: full width, big many-paned windows in white frames
  const upperL = CABIN_END - STERN;
  box(upperL, 0.5, BEAM, m.white, (STERN + CABIN_END) / 2, UPPER + 0.25, 0);                // sill wall
  box(upperL, 0.35, BEAM, m.white, (STERN + CABIN_END) / 2, ROOF - 0.18, 0);                // head wall
  box(upperL - 0.1, ROOF - UPPER - 0.85, BEAM - 0.2, m.glass, (STERN + CABIN_END) / 2, (UPPER + 0.5 + ROOF - 0.35) / 2, 0);   // the glazing all round
  const winH = ROOF - UPPER - 0.85, winY = UPPER + 0.5 + winH / 2;
  // frames along both sides: wide piers between window bays, thin mullions and a transom in each bay
  for (const side of [-1, 1]) {
    const z = side * (HALF + 0.02);
    for (let x = STERN + 0.2; x <= CABIN_END - 0.1; x += 2.35) {
      box(0.36, winH, 0.08, m.white, x, winY, z);                                            // pier
      for (const f of [0.78, 1.56]) if (x + f < CABIN_END - 0.2) box(0.07, winH, 0.07, m.white, x + f, winY, z);   // mullions
    }
    box(upperL, 0.07, 0.07, m.white, (STERN + CABIN_END) / 2, winY + 0.15, z);                // transom
  }
  // the stern end and the bow end of the restaurant: two rows of five big panes
  for (const [x, dir] of [[STERN - 0.02, -1], [CABIN_END + 0.02, 1]]) {
    for (let k = -2; k <= 3; k++) box(0.08, winH, 0.09, m.white, x, winY, k * (BEAM - 0.6) / 5 - (BEAM - 0.6) / 10);
    box(0.08, 0.09, BEAM - 0.3, m.white, x, winY - 0.1, 0);
    box(0.06, 0.28, BEAM, m.white, x - dir * 0.0, UPPER + 0.3, 0);
  }
  // roof: navy edge and a light deck
  box(upperL + 0.4, 0.26, BEAM + 0.4, m.trim, (STERN + CABIN_END) / 2, ROOF + 0.13, 0);
  box(upperL, 0.05, BEAM, m.roof, (STERN + CABIN_END) / 2, ROOF + 0.28, 0);
  for (const side of [-1, 1]) box(upperL, 0.5, 0.04, m.white, (STERN + CABIN_END) / 2, ROOF + 0.55, side * (HALF + 0.1));   // low roof rail panel at the stern end
  // lower deck stern face: the door between two life rings
  box(0.1, 2.1, 1.3, m.door, STERN - 0.03, DECK + 1.05, 0);
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 18), m.orange);
    ring.position.set(STERN - 0.09, DECK + 1.25, side * 1.55); ring.rotation.y = Math.PI / 2; g.add(ring);
    for (let k = 0; k < 4; k++) {                                      // the white bands on the ring
      const band = box(0.24, 0.07, 0.24, m.white, STERN - 0.09, DECK + 1.25 + Math.sin(k * Math.PI / 2) * 0.36, side * 1.55 + Math.cos(k * Math.PI / 2) * 0.36);
      band.rotation.x = k * Math.PI / 2;
    }
    box(0.05, 1.1, 0.05, m.white, STERN - 0.08, DECK + 1.3, side * 0.95);      // the lattice posts beside the door
  }
  const lamp = box(0.18, 0.24, 0.18, m.door, STERN - 0.12, UPPER - 0.3, 0);       // the lamp over the door
  lamp.name = 'door lamp';
  box(0.4, 0.25, 0.3, m.steel, STERN - 0.2, ROOF + 0.55, -1.2);                     // floodlights on the stern roof edge
  box(0.4, 0.25, 0.3, m.steel, STERN - 0.2, ROOF + 0.55, 1.0);

  // ---- the open upper deck at the bow end: rail and the blue awning
  const fwd = CABIN_END + 1.6;
  box(3.2, 0.12, BEAM - 0.8, m.deck, CABIN_END + 1.5, UPPER + 0.06, 0);
  box(3.2, 0.12, BEAM - 0.8, m.white, CABIN_END + 1.5, UPPER - 0.03, 0);
  for (const side of [-1, 1]) {
    box(3.2, 0.06, 0.06, m.white, CABIN_END + 1.5, UPPER + 1.05, side * (HALF - 0.4));
    for (let x = CABIN_END + 0.2; x <= CABIN_END + 3.1; x += 0.7) box(0.05, 1.0, 0.05, m.white, x, UPPER + 0.55, side * (HALF - 0.4));
  }
  box(0.06, 0.06, BEAM - 0.8, m.white, CABIN_END + 3.1, UPPER + 1.05, 0);
  for (const z of [-HALF + 0.4, HALF - 0.4]) cyl(0.04, 0.04, 2.2, m.white, CABIN_END + 3.05, UPPER + 1.1, z, 6);
  for (const z of [-HALF + 0.4, HALF - 0.4]) cyl(0.04, 0.04, 2.6, m.white, fwd - 1.5, UPPER + 1.3, z, 6);
  box(3.1, 0.08, BEAM - 0.6, m.awning, CABIN_END + 1.55, UPPER + 2.4, 0);
  // the outside stair on the seawall side, from the main deck up to the open deck
  {
    const z = -HALF - 0.45, x0 = 4.6, x1 = CABIN_END + 0.6, n = 14;
    for (let k = 0; k < n; k++) box(0.24, 0.05, 0.8, m.steel, x0 + (x1 - x0) * k / n, DECK + 0.1 + (UPPER - DECK) * k / n, z);
    const len = Math.hypot(x1 - x0, UPPER - DECK), ang = Math.atan2(UPPER - DECK, x1 - x0);
    for (const dz of [-0.42, 0.42]) {
      const s = box(len, 0.16, 0.05, m.white, (x0 + x1) / 2, (DECK + UPPER) / 2 + 0.05, z + dz); s.rotation.z = ang;
      const r = box(len, 0.05, 0.05, m.white, (x0 + x1) / 2, (DECK + UPPER) / 2 + 1.0, z + dz); r.rotation.z = ang;
    }
    box(0.9, 0.06, 1.0, m.steel, x1 + 0.2, UPPER + 0.06, -HALF - 0.4);         // the landing
  }

  // ---- on the roof
  const funnel = cyl(0.55, 0.6, 2.2, m.black, 4.6, ROOF + 1.4, 0, 16); funnel.name = 'funnel';
  cyl(0.62, 0.62, 0.35, m.red, 4.6, ROOF + 2.35, 0, 16);
  cyl(0.64, 0.64, 0.08, m.black, 4.6, ROOF + 2.55, 0, 16);
  for (const [x, z] of [[7.4, -1.6], [7.4, -0.6], [8.3, -1.1]]) cyl(0.42, 0.42, 1.2, m.white, x, ROOF + 0.88, z, 12);   // water tanks
  for (const [x, z] of [[5.8, 1.7], [6.8, 1.7], [2.5, 2.4]]) box(0.8, 0.8, 0.8, m.whiteShade, x, ROOF + 0.68, z);   // air conditioner boxes
  box(1.3, 0.55, 0.9, m.green, -2.6, ROOF + 0.55, 1.1);
  box(1.3, 0.55, 0.9, m.green, -9.8, ROOF + 0.55, -1.2);
  box(1.0, 0.7, 0.8, m.steel, 2.2, ROOF + 0.62, -1.9);
  // the mast, with its yard and the gaff stays, just aft of the open deck
  const mastX = CABIN_END - 0.6, mastTop = ROOF + 6.6;
  cyl(0.11, 0.15, mastTop - ROOF, m.white, mastX, (ROOF + mastTop) / 2, 0, 10);
  box(0.09, 0.09, 3.4, m.white, mastX, mastTop - 1.6, 0);
  const gaff = box(2.4, 0.07, 0.07, m.white, mastX - 1.0, mastTop - 2.4, 0); gaff.rotation.z = 0.5;
  // the stern flagpole and the Fiji flag
  const poleX = STERN + 0.6, poleTop = ROOF + 4.2;
  cyl(0.05, 0.06, poleTop - ROOF, m.white, poleX, (ROOF + poleTop) / 2, 0, 8);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: fijiFlag(), side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(poleX - 0.85, poleTop - 0.45, 0); flag.name = 'Fiji flag'; g.add(flag);

  // ---- the string of bulbs: bow -> mast top -> flagpole top, hanging in shallow loops
  const bulbs = [];
  const run = (a, b, sag, step) => {
    const len = a.distanceTo(b), n = Math.max(2, Math.round(len / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag; bulbs.push(p);
    }
  };
  const bowTop = new THREE.Vector3(BOW - 0.3, DECK + 1.1, 0), mastHead = new THREE.Vector3(mastX, mastTop, 0), flagTop = new THREE.Vector3(poleX, poleTop, 0);
  run(bowTop, mastHead, 0.35, 1.0);
  run(mastHead, flagTop, 1.4, 1.15);
  const bulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
  for (const p of bulbs) { const s = new THREE.Mesh(bulbGeo, m.bulb); s.position.copy(p); g.add(s); }
  // the wire itself
  for (let k = 0; k + 1 < bulbs.length; k++) {
    const a = bulbs[k], b = bulbs[k + 1], len = a.distanceTo(b); if (len > 3) continue;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len, 4), m.black);
    w.position.copy(a).add(b).multiplyScalar(0.5); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(w);
  }
  // the bow mooring point and stern bitts the lines run from (site.js draws the lines to the seawall)
  g.userData.lines = [
    new THREE.Vector3(BOW - 1.2, DECK + 0.4, -HALF + 0.6), new THREE.Vector3(BOW - 3.5, DECK + 0.4, -HALF + 0.3),
    new THREE.Vector3(STERN + 1.2, DECK + 0.4, -HALF + 0.3), new THREE.Vector3(STERN + 0.4, DECK + 0.4, -1.2),
  ];
  g.userData.anchorLines = [new THREE.Vector3(BOW - 0.8, DECK - 0.2, 0.3), new THREE.Vector3(BOW - 2, DECK - 0.2, HALF - 0.3)];
  g.userData.door = new THREE.Vector3(STERN, DECK, 0);
  g.userData.parts = { glass: m.glass, door: m.door, bulb: m.bulb };
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  flag.userData.sign = true;
  return g;
}
