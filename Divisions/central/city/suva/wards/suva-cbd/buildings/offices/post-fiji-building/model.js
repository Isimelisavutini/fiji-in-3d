/*
  The Post Fiji building behind the Suva Curio & Handicraft Centre, from what the user's photo and
  sketch show of it over the centre's roof (Dec 2026): grey concrete floors with long ribbon windows
  between deep ledges, and a taller stair tower standing out in front with a window on every floor.
  The outline is OpenStreetMap way 719058472 (5 storeys). Its ground floor and its other sides are not
  in the photos: they are drawn plainly.

  Model frame (1 unit = 1 m): the origin is the north end of the side facing the Handicraft Centre, +x
  along that side towards the car park, +z out of it, ground at y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';

export const meta = { id: 'post-fiji-building', name: 'Post Fiji building', storeys: 5, size: [43, 18] };
const L = 41.4, D = 15.1, G = 4, F = 3.3, FLOORS = 5, H = G + (FLOORS - 1) * F;

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = { wall: std('#a7a59f'), ledge: std('#8a8883'), tower: std('#6f6e6c'), frame: std('#d5d3cc', 0.6), glass: std('#36454f', 0.2, { metalness: 0.3 }), pale: std('#a9bac2', 0.3, { metalness: 0.2 }), dark: std('#34373a') };
  const box = (x0, x1, y0, y1, z0, z1, m, name) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; if (name) o.name = name; root.add(o); return o;
  };
  box(0.6, L - 0.6, 0, H, -D + 0.6, -0.6, M.wall, 'body');
  let k = 0;
  const TX = [8.6, 13];
  for (let n = 0; n < FLOORS; n++) {
    const y = n ? G + (n - 1) * F : 0, top = n ? y + F : G;
    for (const s of [0, 1]) {                                          // ribbon windows on the two long sides
      const z = s ? -D + 0.6 : -0.6, o = s ? -1 : 1;
      for (let x = 1; x < L - 1.6; x += 1.92) box(x, x + 1.8, y + 1.1, top - 0.6, Math.min(z, z + o * 0.06), Math.max(z, z + o * 0.06), (k++ * 5) % 7 < 2 ? M.pale : M.glass, 'window');
      box(0.8, L - 0.8, y + 1, y + 1.12, Math.min(z, z + o * 0.14), Math.max(z, z + o * 0.14), M.frame);
      if (n) box(-0.1, L + (s ? 0.1 : 1), y - 0.25, y + 0.55, Math.min(z, z + o * 1.05), Math.max(z, z + o * 1.05), M.ledge, 'ledge');
    }
    for (const x of [0.6, L - 0.6]) { const o = x < 1 ? -1 : 1; for (let z = -D + 2; z < -3; z += 3.6) box(Math.min(x, x + o * 0.06), Math.max(x, x + o * 0.06), y + 1.1, top - 0.6, z, z + 2.6, M.glass, 'window'); }
  }
  box(-0.2, L + 1.1, H - 0.1, H + 0.55, -D - 0.2, 0.7, M.ledge, 'roof edge');
  // the stair tower
  box(TX[0], TX[1], 0, H + 3.4, -4.4, 2.2, M.tower, 'stair tower');
  for (let n = 0; n < FLOORS; n++) { const y = G + n * F - 0.4; box(TX[0] + 0.3, TX[1] - 0.3, y, y + 1.6, 2.2, 2.27, n % 2 ? M.pale : M.glass, 'tower window'); }
  box(TX[0] - 0.12, TX[1] + 0.12, H + 3.4, H + 3.65, -4.5, 2.32, M.ledge);
  box(22, 30, H + 0.5, H + 2.7, -10, -5, M.wall, 'plant room');
  signBoard(root, 'POST FIJI', 5, 0.8, 27, G - 0.55, 0.5, 0, '#ffffff', '#b3261e');
  return root;
}
