/*
  ANZ House on Renwick Road, Suva, from the user's street photos and satellite views (Dec 2026): an
  eight-storey bank and office tower with
    - six rows of blue-green ribbon windows between bands of pale panels, a grey panelled top edge
    - a first floor of larger windows with blinds, set back between dark grey piers
    - a windowless dark grey block on each side, the one towards J.R White standing above the roof
    - a long bright blue canopy, dark blue at its right end, over the shopfront: a roller shutter, the
      office entrance, the bank's doors and windows, and a lobby with four cash machines
    - a terrace over the low right-hand part, and air-conditioning plant in a well in the roof
    - a one-storey parking deck behind, on Joske Street (parts/deck.js)
  The positions come from OpenStreetMap; the canopy, the side blocks and the depth are measured from the
  satellite view. Heights, the back wall and the deck's walls are estimates. The name is in plain
  lettering, without the bank's logo.

  Model frame (1 unit = 1 m): the origin is the Pratt Street end of the mapped front, +x along Renwick
  Road towards J.R White, +z out to the road. The footpath is y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, fill, painted, write, sign } from '../../../../../../../../../city/shared/facade.js';
import { buildParkingDeck } from './parts/deck.js';

export const meta = { id: 'anz-house', name: 'ANZ House', storeys: 8, size: [30.4, 48] };

const V = (x, z) => ({ x, z }), rect = (x0, x1, z0, z1) => [V(x0, z1), V(x1, z1), V(x1, z0), V(x0, z0)];
const X0 = -2.4, X1 = 28;                                  // the whole street front, under the canopy
const T0 = 2.3, T1 = 20.3, D = 30;                         // the tower's two sides, and its depth
const G = 4.5, F1 = 7.7, F = 3.3, ROWS = 6, TOP = F1 + F * ROWS, ROOF = TOP + 1.6;   // first floor, first pale band, storey, top of the windows, parapet
const OUT = 0.35;                                          // the bands stand this far out over the piers
const SW = { x1: 23.4, z0: -20.5, z1: -10.7, h: ROOF + 3 };          // the dark block towards J.R White
const NE = { x0: -1.9, z0: -17, z1: -9.6, h: ROOF - 0.8 };           // the one towards Pratt Street
const WELL = { z0: -19.5, z1: -9, y: ROOF - 2.2 };                   // the plant well in the roof
export const CANOPY = 3;

/* everything that stands on the ground, in this frame: the bank, and the parking deck behind it */
export const OUTLINE = rect(X0, X1, -D, 0);
export const DECK = { x0: 1.3, x1: 24.2, z0: -45, z1: -31, y: 3.3 };
export const DECK_OUTLINE = rect(DECK.x0, DECK.x1, DECK.z0, DECK.z1);

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const lit = { emissive: '#ffe2b0', emissiveIntensity: 0 };
  const M = {
    pale: std('#d3d5d8', 0.45, { metalness: 0.25 }), joint: std('#9b9ea2'), grey: std('#85878a', 0.5, { metalness: 0.25 }), seam: std('#aeb0b2'), pier: std('#6b6768'), trim: std('#c3c7ca', 0.5, { metalness: 0.3 }),
    glass: std('#2f5a70', 0.15, { metalness: 0.45 }), glassLit: std('#356478', 0.15, { metalness: 0.45, ...lit }), teal: std('#3fa3ad', 0.3, { metalness: 0.2, ...lit }),
    blind: std('#dfe3dc', 0.85, lit), shop: std('#24343d', 0.2, { metalness: 0.3, ...lit }), blue: std('#1f8fc6', 0.55), navy: std('#123a63', 0.55), shutter: std('#24506b', 0.6), dark: std('#26282b'), soffit: std('#6f5f4e'),
    lamp: std('#fff4dc', 0.6, { emissive: '#ffe9c0', emissiveIntensity: 0.3 }), screen: std('#6fc3ea', 0.4, { emissive: '#3fa9e0', emissiveIntensity: 0.5 }), lobby: std('#1d5fa3', 0.6, { emissive: '#1d5fa3', emissiveIntensity: 0 }),
    roof: std('#b9b3a5'), wall: std('#c9bfb0'), plant: std('#d9dad8', 0.6), fan: std('#3a3d40'), rail: std('#5c86a8', 0.5), steel: std('#b9bdc0', 0.4, { metalness: 0.5 }),
  };

  // ---- the ground floor: solid behind the shopfront, with the office entrance and the cash machine lobby cut in ----
  const HALL = { x0: 3, x1: 5.8, d: 2.6 }, ATM = { x0: 16, x1: 19.6, d: 1.8 }, b = -0.4;
  fill(root, [V(X0, b), V(HALL.x0, b), V(HALL.x0, -HALL.d), V(HALL.x1, -HALL.d), V(HALL.x1, b), V(ATM.x0, b), V(ATM.x0, -ATM.d), V(ATM.x1, -ATM.d), V(ATM.x1, b), V(X1, b), V(X1, -D), V(X0, -D)], 0, G - 0.4, M.wall);
  fill(root, OUTLINE, G - 0.4, G, M.roof);
  const f = new THREE.Group(); root.add(f);
  for (const [a, c] of [[X0, -2.1], [1.6, 3], [8.3, 9.6], [14.9, 16], [19.6, 20.7], [26.6, X1]]) bx(f, a, c, 0, 3.4, b, 0, M.pier);
  bx(f, X0, X1, 3.4, G - 0.4, b, -0.05, M.dark);
  bx(f, -2.1, 1.6, 0, 3.4, b, -0.2, M.shutter); for (let y = 0.25; y < 3.3; y += 0.25) bx(f, -2.1, 1.6, y, y + 0.03, -0.2, -0.17, M.dark);
  bx(f, HALL.x0, HALL.x1, 0, 2.6, -HALL.d, -HALL.d + 0.06, M.shop); bx(f, HALL.x0, HALL.x1, 2.6, 3.4, -0.5, -0.4, M.dark);     // the way in to the offices
  bx(f, 4.36, 4.44, 0, 2.6, -HALL.d + 0.06, -HALL.d + 0.12, M.trim);
  bx(f, 5.8, 8.3, 0, 3.4, b, -0.25, M.shop); for (const x of [5.8, 6.55, 7.3, 8.22]) bx(f, x, x + 0.08, 0, 3.4, -0.25, -0.17, M.trim);   // the bank's doors
  bx(f, 5.88, 8.22, 2.9, 3.4, -0.25, -0.2, M.navy); bx(f, 6.4, 6.46, 0.9, 1.6, -0.17, -0.1, M.steel); bx(f, 6.72, 6.78, 0.9, 1.6, -0.17, -0.1, M.steel);
  bx(f, 8.7, 9.2, 0.35, 2, 0, 0.12, M.steel); bx(f, 8.78, 9.12, 1.5, 1.8, 0.12, 0.14, M.dark);                                  // the deposit box on the pier
  const shopWindow = (a, c, n) => {
    bx(f, a, c, 0, 0.6, b, -0.08, M.dark); bx(f, a, c, 0.6, 3.4, b, -0.25, M.shop); bx(f, a, c, 2.95, 3.4, -0.25, -0.2, M.navy);
    for (let i = 0; i <= n; i++) { const x = a + (c - a - 0.08) * i / n; bx(f, x, x + 0.08, 0.6, 3.4, -0.25, -0.15, M.trim); }
    bx(f, a, c, 0.6, 0.68, -0.25, -0.13, M.trim);
  };
  shopWindow(9.6, 14.9, 3); shopWindow(20.7, 26.6, 3);
  bx(f, ATM.x0, ATM.x1, 0, 3, -ATM.d, -ATM.d + 0.08, M.lobby); bx(f, ATM.x0, ATM.x1, 3, 3.4, -ATM.d, -0.2, M.trim);
  for (let i = 0; i < 4; i++) {
    const x = ATM.x0 + 0.5 + i * 0.87; bx(f, x - 0.3, x + 0.3, 0.75, 1.95, -ATM.d + 0.08, -ATM.d + 0.22, M.dark);
    bx(f, x - 0.24, x + 0.24, 1.35, 1.7, -ATM.d + 0.22, -ATM.d + 0.24, M.screen); bx(f, x - 0.28, x + 0.28, 0.9, 1.05, -ATM.d + 0.22, -ATM.d + 0.42, M.steel);
  }

  // ---- the canopy ----
  const c0 = 3.25, c1 = 4.55, NAVY = 4.2;
  bx(f, X0, X1, c0 + 0.12, c1 - 0.05, 0, CANOPY - 0.1, M.soffit); bx(f, X0, X1, c0, c1, CANOPY - 0.12, CANOPY, M.blue);
  bx(f, X0 - 0.06, X0 + 0.06, c0, c1, 0, CANOPY, M.blue); bx(f, X1 - 0.06, X1 + 0.06, c0, c1, 0, CANOPY, M.navy);
  for (let z = 0.3; z < CANOPY - 0.2; z += 0.3) bx(f, X0, X1, c0 + 0.08, c0 + 0.12, z, z + 0.05, M.dark);
  for (let x = X0 + 1.6; x < X1; x += 2.7) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10), M.lamp); o.position.set(x, c0 + 0.07, 1.5); f.add(o); }
  sign(f, NAVY, c1 - c0, X1 - NAVY / 2, (c0 + c1) / 2, CANOPY + 0.02, painted(840, 260, '#123a63', (g, w, h) => {
    g.fillStyle = '#1f8fc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#123a63'; g.beginPath(); g.moveTo(170, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(40, h); g.fill(); write(g, 'ANZ', w * 0.58, h * 0.54, 170, 420, '#ffffff', '900');
  }), 'ANZ canopy');
  sign(f, 2.4, 0.42, X0 + 1.5, c0 + 0.4, CANOPY + 0.02, painted(480, 84, '#1f8fc6', (g, w, h) => { g.fillStyle = '#1f8fc6'; g.fillRect(0, 0, w, h); write(g, 'ANZ House', w / 2, h / 2, 62, 440, '#ffffff', '600'); }), 'ANZ House');
  const board = (text, w, x, y, z, bg = '#24343d') => sign(f, w, w / 4, x, y, z, painted(512, 128, bg, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); write(g, text, W / 2, H / 2, 74, 470, '#e9f2f6', '700'); }), text);
  board('BULA VINAKA', 1.6, 10.55, 2.2, -0.23); board('ANZ', 1.3, 4.4, 3, -0.38, '#26282b'); board('BANK ON THE GO', 1.7, 23.65, 2.2, -0.23);

  // ---- the tower ----
  const inset = 0.3, body = (z0, z1, y1) => fill(root, rect(T0 + inset, T1 - inset, z0, z1), G, y1, M.roof);
  body(WELL.z1, -inset, ROOF - 0.3); body(WELL.z0, WELL.z1, WELL.y); body(-D + inset, WELL.z0, ROOF - 0.3);
  /* six floors of n windows from x0 to x1 of a wall, with the pale bands and the grey top */
  const ribbons = (g, x0, x1, n, tealAt) => {
    const w = (x1 - x0) / n;
    for (let r = 0; r < ROWS; r++) {
      const y = F1 + r * F, sill = y + 1.72;
      bx(g, x0, x1, y, sill, -inset, OUT, M.pale); bx(g, x0, x1, y - 0.03, y + 0.05, OUT, OUT + 0.05, M.joint); bx(g, x0, x1, sill - 0.05, sill + 0.03, OUT, OUT + 0.05, M.joint);
      for (let i = 0; i < n; i++) {
        const a = x0 + i * w, m = tealAt(i, r) ? M.teal : (i * 7 + r * 5) % 11 < 4 ? M.glassLit : M.glass;
        bx(g, a, a + w, sill, y + F, -inset, OUT - 0.07, m);
        bx(g, a - 0.03, a + 0.03, y, y + F, OUT - 0.07, OUT + 0.02, i ? M.joint : M.pale);
      }
    }
    bx(g, x0, x1, TOP, ROOF, -inset, OUT, M.grey); for (let i = 0; i <= n; i++) { const a = x0 + i * w; bx(g, a - 0.025, a + 0.025, TOP, ROOF, OUT, OUT + 0.025, M.seam); }
    bx(g, x0, x1, ROOF, ROOF + 0.3, -inset, OUT - 0.3, M.grey);
    const cant = bx(g, x0, x1, -0.03, 0.03, 0, 0.46, M.seam); cant.position.y = ROOF + 0.14; cant.position.z = OUT - 0.16; cant.rotation.x = 0.78;     // the sloping top edge
  };
  /* plain grey panels, about 1.1 by 1.65 m */
  const clad = (g, x0, x1, y0, y1, z0 = -inset, z1 = OUT) => {
    bx(g, x0, x1, y0, y1, z0, z1, M.grey); const n = Math.max(1, Math.round((x1 - x0) / 1.1)), k = Math.round((y1 - y0) / (F / 2));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; bx(g, x - 0.025, x + 0.025, y0, y1, z1, z1 + 0.02, M.seam); }
    for (let i = 1; i <= k; i++) { const y = y0 + (y1 - y0) * i / k; bx(g, x0, x1, y - 0.05, y, z1, z1 + 0.03, M.dark); }
  };
  /* the first floor between piers: n panes with their blinds let down by different amounts */
  const bay = (g, x0, x1, n) => {
    const w = (x1 - x0) / n; bx(g, x0, x1, G, F1, -inset, -0.2, M.shop); bx(g, x0, x1, F1 - 0.18, F1, -0.2, 0, M.trim); bx(g, x0, x1, G, G + 0.12, -0.2, 0, M.trim);
    for (let i = 0; i < n; i++) { const a = x0 + i * w, drop = [2.9, 0.9, 2.9, 1.3, 0.8, 1.6][(i * 5 + Math.round(x0)) % 6]; bx(g, a, a + w, F1 - 0.18 - drop, F1 - 0.18, -0.2, -0.17, M.blind); }
    for (let i = 0; i <= n; i++) { const a = x0 + i * w; bx(g, a - 0.04, a + 0.04, G, F1, -0.2, -0.05, M.trim); }
  };
  const front = wall(root, V(T0, 0), V(T1, 0)), W = T1 - T0, some = (i, r) => (i * 3 + r * 4) % 13 === 0;
  ribbons(front, -OUT, W + OUT, 17, (i, r) => i === 0 || i === 5 || i === 11 || i === 16 || (r === 0 && (i < 5 || i > 11)));
  for (const [a, c] of [[0, 0.9], [6.4, 7.3], [12.7, 13.6], [17.1, W]]) bx(front, a, c, G, F1, -inset, 0, M.pier);
  bay(front, 0.9, 6.4, 5); bay(front, 7.3, 12.7, 5); bay(front, 13.6, 17.1, 4);
  sign(front, 5, 1.45, 3.2, TOP + 0.85, OUT + 0.08, painted(700, 203, '#e8eaec', (g, w, h) => write(g, 'ANZ', w * 0.5, h * 0.54, 200, 560, '#ffffff', '900'), { transparent: true, alphaTest: 0.4 }), 'ANZ roof');

  const south = wall(root, V(T1, 0), V(T1, -D));                       // towards J.R White
  ribbons(south, 0, -SW.z1, 9, some); bx(south, 0, 0.9, G, F1, -inset, 0, M.pier); bay(south, 0.9, -SW.z1, 7);
  clad(south, -SW.z0, D, G, ROOF);
  const north = wall(root, V(T0, -D), V(T0, 0)), at = z => D + z;      // towards Pratt Street
  ribbons(north, at(NE.z1), D, 8, some); bx(north, at(NE.z1), D, G, F1, -inset, 0, M.pier);
  clad(north, 0, at(NE.z0), G, ROOF); clad(north, at(NE.z0), at(NE.z1), NE.h, ROOF);
  const back = wall(root, V(T1, -D), V(T0, -D)); ribbons(back, -OUT, W + OUT, 17, some); bx(back, 0, W, G, F1, -inset, 0, M.pier);

  /* a windowless side block: panels on the three open sides */
  const block = (x0, x1, z0, z1, h) => {
    fill(root, rect(x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05), G, h - 0.25, M.roof);
    const P = rect(x0, x1, z0, z1); P.forEach((a, i) => { const w = wall(root, a, P[(i + 1) % 4]); clad(w, 0, w.L, G, h, -0.2, 0); });
  };
  block(T1 - 1.2, SW.x1, SW.z0, SW.z1, SW.h); block(NE.x0, T0 + 0.2, NE.z0, NE.z1, NE.h);

  // ---- the roof plant, in its well ----
  for (let i = 0; i < 9; i++) {
    const x = T0 + 1.7 + (i % 5) * 3.1, z = WELL.z1 - (i < 5 ? 2.2 : 7), y = WELL.y, s = 0.9 + (i * 3 % 4) * 0.12;
    if (x > T1 - 2.8 && i > 4) continue;
    bx(root, x - s, x + s, y + 0.2, y + 1.5, z - 0.8, z + 0.8, M.plant);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14), M.fan); o.position.set(x, y + 1.55, z); root.add(o);
  }
  bx(root, T0 + 1, T1 - 2, WELL.y + 0.3, WELL.y + 0.8, WELL.z1 - 5, WELL.z1 - 4.3, M.steel);
  for (const x of [5, 9.5, 14]) bx(root, x, x + 0.4, WELL.y + 0.3, WELL.y + 0.7, WELL.z1 - 7, WELL.z1 - 2, M.steel);

  // ---- the terrace over the low right-hand part, and the two leaning flagpoles ----
  for (const y of [G + 0.45, G + 0.75, G + 1.05]) bx(root, T1 + 0.4, X1, y, y + 0.05, -0.3, -0.25, M.rail);
  for (let x = T1 + 0.45; x < X1; x += 0.95) bx(root, x, x + 0.05, G, G + 1.05, -0.3, -0.25, M.rail);
  bx(root, X1 - 0.3, X1, G, G + 1.1, -D + 0.3, -0.3, M.wall); bx(root, X0, X0 + 0.25, G, G + 0.6, -D + 0.3, -0.3, M.wall); bx(root, X0, X1, G, G + 0.6, -D, -D + 0.25, M.wall);
  sign(root, 2.4, 1.8, X1 - 1.5, G + 1, -2.4, painted(480, 360, '#d9d9d6', (g, w, h) => {                       // the pebble-pattern screen
    g.fillStyle = '#e3e3e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f9294';
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(45 + i * 80 + (r % 2) * 30, 38 + r * 72, 24 + (i * r) % 3 * 5, 15 + (i + r) % 3 * 4, (i * 5 + r * 3) % 7 * 0.45, 0, 7); g.fill(); }
  }), 'terrace screen').material.side = THREE.DoubleSide;
  for (const x of [T1 - 1.6, T1 + 1.6]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 5, 6), M.steel); o.position.set(x - 0.65, G + 2.35, 1.6); o.rotation.set(0.3, 0, 0.27); o.castShadow = true; root.add(o); }

  buildParkingDeck(root, DECK);
  root.userData.glow = [[M.glassLit, 0.55], [M.teal, 0.25], [M.blind, 0.35], [M.shop, 0.3], [M.lobby, 0.7]];
  return root;
}
