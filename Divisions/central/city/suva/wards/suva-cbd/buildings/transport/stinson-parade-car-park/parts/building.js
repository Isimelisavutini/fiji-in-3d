/*
  The Stinson Parade car park, from the user's photos and sketch:
    - five long concrete bands, one in front of each parking level and one round the roof, leaning out
      to a lip at the bottom; khaki on the long sides, mustard by the corner, the roof band brown
    - dark open parking floors behind them on grey columns, teal columns at the ground floor
    - on Stinson Parade the wall steps forward, and a terracotta open stair zig-zags up in the corner
      of the step
    - the market on the ground floor: cream walls set back under the first level
    - the tsunami siren (a stack of dark discs) and an aerial on the corner of the roof
  The outline is OpenStreetMap way 719058473. The photos show the Stinson Parade and Central Street
  sides; the other two sides are drawn the same way. Heights are estimated from the photos.

  Model frame (1 unit = 1 m): the origin is the corner by the traffic island, +x along Central Street
  away from the sea, +z out of the Central Street side, -x out to Stinson Parade, floor at y = 0.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { offsetOutline, slab } from '../../../../../../../../../../city/shared/outline.js';
import { signBoard } from '../../../../../../../../../../city/shared/sign.js';

/* the outline, clockwise from above starting at the corner: Central Street, the lane, the back, Stinson Parade */
export const OUTLINE = [[0, 0], [42.5, 0], [42.7, -21.6], [46.4, -21.6], [46.5, -38.9], [-2.6, -38.9], [-2.7, -19.5], [0, -19.5]].map(([x, z]) => ({ x, z }));
export const LEVELS = [3.6, 7.7, 10.6, 13.5, 16.4];     // underside of each band; the last is the roof's
export const BAND = 1.7;                                // height of a band
export const DECK = 0.55;                               // the parking floor stands this far above the underside of its band
export const STAIR = { z0: -19.5, z1: -13.6 };          // the stair, in the corner of the step
const HAS_DOM = typeof document !== 'undefined';

/* weathered concrete panels: a joint at each side of the tile and rain marks running down; tinted by the material's colour */
let weather = null;
function weathered() {
  if (!HAS_DOM) return null;
  if (weather) return weather;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'); let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 90; i++) {
    const x = r() * 512, h = 25 + r() * 100, w = 3 + r() * 26, f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, `rgba(60,52,44,${0.03 + r() * 0.11})`); f.addColorStop(1, 'rgba(60,52,44,0)');
    g.fillStyle = f; g.fillRect(x, 0, w, h);
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(50,44,38,0.07)'; g.fillRect(r() * 512, r() * 128, 2, 2); }
  g.fillStyle = 'rgba(60,50,40,0.3)'; g.fillRect(0, 118, 512, 10);
  g.fillStyle = 'rgba(40,34,28,0.75)'; g.fillRect(0, 0, 4, 128);
  weather = new THREE.CanvasTexture(c); weather.colorSpace = THREE.SRGBColorSpace; weather.wrapS = weather.wrapT = THREE.RepeatWrapping; weather.anisotropy = 4;
  return weather;
}

/* collects faces by colour; each colour becomes one mesh that keeps its texture (userData.sign, see batch.js) */
class Faces {
  constructor() { this.by = new Map(); }
  quad(m, a, b, c, d, u = 1) {
    const f = this.by.get(m) || this.by.set(m, { p: [], uv: [] }).get(m);
    f.p.push(...a, ...b, ...c, ...a, ...c, ...d); f.uv.push(0, 0, u, 0, u, 1, 0, 0, u, 1, 0, 1);
  }
  addTo(root, name) {
    for (const [m, f] of this.by) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(f.uv, 2)); g.computeVertexNormals();
      const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.sign = true; o.name = name; root.add(o);
    }
  }
}

export function buildDeck(root) {
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const panel = color => std(color, 0.93, { map: weathered(), side: THREE.DoubleSide });
  const M = {
    khaki: panel('#b9ae92'), mustard: panel('#b39e68'), brown: panel('#8f6148'), terra: panel('#935744'), soffit: panel('#8f7a4c'),
    concrete: std('#8f8b83'), floor: std('#77746e', 0.95), roof: std('#8b8982', 0.95), dark: std('#24211f', 1), teal: std('#2b6a70', 0.7),
    cream: std('#d8c9aa'), pink: std('#b98f7c'), glass: std('#27333a', 0.25, { metalness: 0.3 }), duct: std('#6d8796', 0.5, { metalness: 0.4 }), black: std('#22242a', 0.7), line: std('#dcdad2'),
  };
  const box = (x0, x1, y0, y1, z0, z1, m, name) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; if (name) o.name = name; root.add(o); return o;
  };
  const flat = (P, y, h, m, name) => { slab(root, P, y, h, m); const o = root.children.at(-1); if (name) o.name = name; };

  // ---- the bands ----
  const F = new Faces(), n = OUTLINE.length;
  const rings = [[-0.75, 0], [-0.45, 0], [0, 0.32], [-0.3, BAND], [-0.75, BAND]].map(([d, y]) => ({ y, P: offsetOutline(OUTLINE, d) }));   // underside, bevel, face, top
  LEVELS.forEach((y0, l) => {
    const roof = l === LEVELS.length - 1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = Math.hypot(OUTLINE[j].x - OUTLINE[i].x, OUTLINE[j].z - OUTLINE[i].z), u = Math.max(1, Math.round(L / 4.9));
      const face = roof ? M.brown : i === n - 1 ? M.mustard : M.khaki;               // the last side is Stinson Parade's, by the corner
      for (let k = 0; k < rings.length; k++) {
        const a = rings[k], b = rings[(k + 1) % rings.length], at = (r, q) => [r.P[q].x, y0 + r.y, r.P[q].z];
        F.quad(k === 1 || k === 0 ? M.soffit : face, at(a, j), at(a, i), at(b, i), at(b, j), u);
      }
    }
  });

  // ---- the stair: at each level a parapet slopes down from the end of the wall to a landing half a storey below ----
  const X = -2.65, zs = STAIR.z0, zm = zs + 3.2, ze = STAIR.z1, T = 0.3;
  LEVELS.forEach((y0, l) => {
    const drop = l === LEVELS.length - 1 ? 0.9 : l ? 1.45 : 2, y1 = y0 - drop;
    for (const x of [X, X + T]) F.quad(M.terra, [x, y0, zs - 0.05], [x, y1, zm], [x, y1 + BAND, zm], [x, y0 + BAND, zs - 0.05]);
    F.quad(M.terra, [X, y0 + BAND, zs], [X, y1 + BAND, zm], [X + T, y1 + BAND, zm], [X + T, y0 + BAND, zs]);
    F.quad(M.soffit, [X, y0, zs], [X, y1, zm], [0.6, y1, zm], [0.6, y0, zs]);            // under the flight
    const plan = [[X, zm], [X, ze - 1.5], [X + 1.4, ze], [0.2, ze]];                     // round the landing, its corner cut off
    for (let k = 0; k + 1 < plan.length; k++) {
      const [ax, az] = plan[k], [bx, bz] = plan[k + 1];
      F.quad(M.terra, [ax, y1, az], [bx, y1, bz], [bx, y1 + BAND, bz], [ax, y1 + BAND, az]);
    }
    const P = plan.map(([x, z]) => ({ x, z })).concat({ x: 0.2, z: zm });
    flat(P, y1 + 0.02, 0.22, M.concrete, 'stair landing');
    if (l < LEVELS.length - 1) flat(P.map(p => ({ x: p.x + (p.x < 0 ? T : 0), z: p.z })), y1 + BAND - 0.05, 0.05, M.dark);
  });
  F.addTo(root, 'car park bands');
  box(-0.15, 0.35, 0, LEVELS[4] + 0.4, zm, ze - 0.7, M.concrete, 'stair wall');
  box(-2.3, -1.95, 0, LEVELS[4] - 0.6, zm - 0.1, zm + 0.45, M.concrete);

  // ---- floors, columns and the dark inside ----
  const inner = offsetOutline(OUTLINE, -0.6), core = offsetOutline(OUTLINE, -9);
  LEVELS.forEach((y, l) => flat(inner, y + DECK - 0.35, 0.35, l === 4 ? M.roof : M.floor, 'parking floor'));
  flat(core, 0, LEVELS[4], M.dark, 'inside');
  const line = offsetOutline(OUTLINE, -1.5);
  for (let i = 0; i < n; i++) {
    const a = line[i], b = line[(i + 1) % n], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(L / 6.8));
    for (let s = 0; s < k; s++) {
      const x = a.x + (b.x - a.x) * s / k, z = a.z + (b.z - a.z) * s / k;
      box(x - 0.32, x + 0.32, 0, LEVELS[0] + 0.3, z - 0.32, z + 0.32, M.teal);
      box(x - 0.28, x + 0.28, LEVELS[0] + 0.3, LEVELS[4], z - 0.28, z + 0.28, M.concrete);
    }
  }

  // ---- the market on the ground floor ----
  flat(offsetOutline(OUTLINE, -2.8), 0, LEVELS[0] + 0.2, M.cream, 'market walls');
  flat(offsetOutline(OUTLINE, -0.3), 0, 0.1, M.concrete, 'market floor');
  for (let i = 0; i < 6; i++) box(4 + i * 6.4, 7.6 + i * 6.4, 1.75, 2.75, -2.84, -2.74, i === 4 ? M.pink : M.glass, 'market window');
  box(2.9, 39.6, 0.1, 1.1, -2.83, -2.76, M.pink);
  for (const [z0, z1, m] of [[-5.6, -3.6, M.glass], [-9.6, -7.4, M.dark], [-12.8, -10.6, M.glass], [-23.4, -20.8, M.dark], [-30.4, -27.8, M.dark], [-36, -33.6, M.glass]])
    box(z0 < -19 ? 0.05 : 2.72, z0 < -19 ? 0.15 : 2.86, m === M.dark ? 0.1 : 1.1, 2.7, z0, z1, m, m === M.dark ? 'market door' : 'market window');
  signBoard(root, 'SUVA HANDICRAFT MARKET', 6.4, 0.7, 1.1, 2.72, -8, -Math.PI / 2, '#efe6cf', '#6b3a22').name = 'sign: Suva Handicraft Market';

  // ---- the blue duct up the wall from the food shelters ----
  box(-3.35, -2.75, 2.6, 7.3, -22.6, -21.9, M.duct, 'kitchen duct');
  const hood = box(-3.75, -2.7, 7.2, 7.75, -22.65, -21.85, M.duct); hood.rotation.z = -0.35;

  // ---- the roof: bays, stair head, siren and aerial ----
  const R = LEVELS[4] + DECK;
  box(13, 19, R, R + 2.6, -24, -18, M.khaki, 'stair head'); box(12.8, 19.2, R + 2.6, R + 2.8, -24.2, -17.8, M.brown);
  for (let i = 0; i <= 14; i++) box(3 + i * 2.6 - 0.05, 3 + i * 2.6 + 0.05, R, R + 0.02, -5.9, -1.1, M.line);
  for (let i = 0; i <= 16; i++) box(1 + i * 2.6 - 0.05, 1 + i * 2.6 + 0.05, R, R + 0.02, -37.8, -33, M.line);
  const top = LEVELS[4] + BAND;
  box(0.75, 0.95, R, top + 0.5, -1.6, -1.4, M.black);
  for (let k = 0; k < 6; k++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.26, 14), M.black); d.position.set(0.85, top + 0.45 + k * 0.4, -1.5); d.castShadow = true; d.name = 'siren'; root.add(d);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 8), M.black); m.position.set(0.85, top + 0.65 + k * 0.4, -1.5); root.add(m);
  }
  box(3.2, 4.2, R, top + 0.7, -2.4, -1.4, M.concrete); box(4.75, 4.81, R, top + 3.2, -2, -1.94, M.concrete, 'aerial');
  return M;
}
