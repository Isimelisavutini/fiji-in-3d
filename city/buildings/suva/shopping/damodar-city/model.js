/*
  Damodar City: the shopping and cinema centre on Grantham Road, Laucala Beach, opened in 2013 by
  the Damodar Group and Federal Pacific. Built on its real outline from OpenStreetMap, which wraps
  round three sides of the open car park.

  From public reports: four cinemas (a V-Max "5-storey high" cinema with a 23.8 m screen, a premium
  cinema and two commercial ones), a supermarket and shops. From OpenStreetMap: the outline, where
  the cinema is, and where the named shops are.
  Guessed: the two-storey height of the shopping wings, the colours, the glass shopfronts and
  canopies on the car park side, and the cinema block's shape (the part of the outline round the
  mapped cinema point, raised to about 17 m).
*/
import { box, group } from '../../../../shared/parts.js';
import { C, mat } from '../../../../shared/materials.js';
import { signBoard } from '../../../../shared/sign.js';
import * as THREE from '../../../../shared/three.js';
import { rectOutline, offsetOutline, slab } from '../../../../shared/outline.js';

export const meta = { id: 'damodar-city', name: 'Damodar City', storeys: 2, size: [140, 170] };

const WALL = '#eceae4', BAND = '#7a1f2b', TRIM = '#3b3f45', CINEMA = '#3a3f47', CANOPY = '#f4f2ec';
const H = 10.5, CINEMA_H = 17;

/* a band round the top of the walls: the outline grown by out, less the outline shrunk by inn */
function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, -inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, mat(color)); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

/* a thin panel along an edge a-b of the outline, pushed out by off metres on the edge's outer side */
function along(g, a, b, out, off, y, h, t, color, inset = 0) {
  const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 2 * inset + 1) return;
  const m = box(g, L - 2 * inset, h, t, color, (a.x + b.x) / 2 + out.x * off, y, (a.z + b.z) / 2 + out.z * off);
  m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
}

/* outline: {x,z} points in the model frame; cinema: the cinema block's footprint; front(i): true
   when edge i faces the car park; shops: [{ n, x, z }] name boards on the nearest facade */
export function build({ outline = null, cinema = null, front = null, shops = [], faceTo = null, name = 'Damodar City' } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(80, 24);
  const isFront = front || (i => i === 0);
  let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].z - P[i].x * P[j].z;
  const sign = s > 0 ? 1 : -1;
  const outward = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: sign * (b.z - a.z) / L, z: -sign * (b.x - a.x) / L }; };

  slab(g, P, 0, H, WALL);                                             // the shopping wings
  ring(g, P, 0.25, 0.5, H, 1.1, BAND);                                // parapet band, the centre's maroon (guess)
  slab(g, offsetOutline(P, -0.5), H, 0.25, mat('#b9bec2', 'metal'));     // flat roof behind it
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], o = outward(a, b);
    if (isFront(i)) {
      along(g, a, b, o, 0.06, 0.1, 3.4, 0.12, mat(C.glassBlue, 'glass'), 0.8);   // shopfronts
      along(g, a, b, o, 2.0, 3.7, 0.25, 4.0, CANOPY, 0.3);                       // canopy over the walkway
      along(g, a, b, o, 4.0, 3.45, 0.5, 0.1, TRIM, 0.3);                          // canopy edge
      along(g, a, b, o, 0.06, 5.2, 3.6, 0.12, mat(C.glassDark, 'glass'), 1.5);    // upper floor glazing
    } else {
      along(g, a, b, o, 0.06, 6.0, 1.4, 0.1, mat(C.glassDark, 'glass'), 3);       // high windows on the back walls
    }
  }
  // the cinema block, tall and dark, with the cinema names on it
  const K = cinema && cinema.length >= 3 ? cinema : rectOutline(26, 20).map(p => ({ x: p.x + (P[0].x + P[1].x) / 2, z: p.z + (P[0].z + P[1].z) / 2 }));
  slab(g, K, 0, CINEMA_H, CINEMA);
  ring(g, K, 0.2, 0.5, CINEMA_H, 0.9, BAND);
  slab(g, offsetOutline(K, -0.5), CINEMA_H, 0.2, mat('#8d969b', 'metal'));
  let ks = 0; for (let i = 0, j = K.length - 1; i < K.length; j = i++) ks += K[j].x * K[i].z - K[i].x * K[j].z;
  const kg = ks > 0 ? 1 : -1, to = faceTo || { x: 0, z: 0 };
  let best = null;                                                    // the longest edge facing the car park carries the sign
  for (let i = 0; i < K.length; i++) {
    const a = K[i], b = K[(i + 1) % K.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    const o = { x: kg * (b.z - a.z) / L, z: -kg * (b.x - a.x) / L }, toward = o.x * (to.x - (a.x + b.x) / 2) + o.z * (to.z - (a.z + b.z) / 2);
    if (L > 8 && toward > 0 && (!best || L > best.L)) best = { a, b, L, o };
  }
  if (best) {
    const { a, b, L, o } = best;
    const yaw = Math.atan2(o.x, o.z), mx = (a.x + b.x) / 2 + o.x * 0.15, mz = (a.z + b.z) / 2 + o.z * 0.15;
    signBoard(g, 'DAMODAR CINEMAS', Math.min(L * 0.8, 18), 2.4, mx, CINEMA_H - 4, mz, yaw, '#2a2d33', '#f0c419');
    signBoard(g, 'V-MAX', Math.min(L * 0.3, 7), 1.8, mx, CINEMA_H - 7.4, mz, yaw, '#2a2d33', '#ffffff');
  }
  // the centre's name at the ends of the wings (the edges facing out at either end of the C)
  const ends = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (!isFront(i) && L > 12 && L < 30) ends.push({ a, b, L, o: outward(a, b) });
  }
  for (const e of ends.slice(0, 3)) {
    signBoard(g, name.toUpperCase(), Math.min(e.L * 0.85, 16), 1.8, (e.a.x + e.b.x) / 2 + e.o.x * 0.1, H - 2.6, (e.a.z + e.b.z) / 2 + e.o.z * 0.1, Math.atan2(e.o.x, e.o.z), BAND, '#ffffff');
  }
  // shop name boards above the canopy, on the facade nearest each mapped shop
  for (const sh of shops) {
    let near = null;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0.1, Math.min(0.9, ((sh.x - a.x) * dx + (sh.z - a.z) * dz) / L2));
      const px = a.x + dx * t, pz = a.z + dz * t, dd = Math.hypot(sh.x - px, sh.z - pz);
      if (!near || dd < near.dd) near = { dd, px, pz, o: outward(a, b) };
    }
    if (near) signBoard(g, sh.n, Math.min(6.2, Math.max(4, sh.n.length * 0.42)), 0.9, near.px + near.o.x * 0.1, 4.05, near.pz + near.o.z * 0.1, Math.atan2(near.o.x, near.o.z), '#ffffff', '#1b2a3a');
  }
  return g;
}
