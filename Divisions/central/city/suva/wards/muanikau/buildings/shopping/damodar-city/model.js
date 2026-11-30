/*
  Damodar City: the shopping and cinema centre on Grantham Road, Laucala Beach, opened in 2013 by
  the Damodar Group and Federal Pacific. Built on its real outline from OpenStreetMap, which wraps
  round three sides of the open car park.

  From public reports: four cinemas (a V-Max "5-storey high" cinema with a 23.8 m screen, a premium
  cinema and two commercial ones), a supermarket and shops. From OpenStreetMap: the outline, where
  the cinema is, and where the named shops are.
  Guessed: the two-storey height of the shopping wings, the colours, the glass shopfronts and
  canopies on the car park side, the rooftop plant and the cinema block's shape
  (the part of the outline round the mapped cinema point, raised to about 17 m).

  The parts each have their own file in this folder: palette.js (colours, heights), edges.js (walls
  along the outline), facade.js (shopfronts, canopy, back walls), cinema.js, mural.js, roof.js.
*/
import { group } from '../../../../../../../../../city/shared/parts.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rng } from '../../../../../../../../../city/shared/rng.js';
import { rectOutline, slab } from '../../../../../../../../../city/shared/outline.js';
import { edges, ring } from './edges.js';
import { P, H, CANOPY_Y, CANOPY_D } from './palette.js';
import { shopfront, backWall } from './facade.js';
import { cinema as cinemaBlock } from './cinema.js';
import { roof } from './roof.js';

export const meta = { id: 'damodar-city', name: 'Damodar City', storeys: 2, size: [140, 170] };

/* outline: {x,z} points in the model frame; cinema: the cinema block's footprint; front(i): true
   when edge i faces the car park; shops: [{ n, x, z }] name boards on the nearest facade */
export function build({ outline = null, cinema = null, front = null, galleryGaps = [], shops = [], faceTo = null, name = 'Damodar City' } = {}) {
  const g = group(meta.name), r = rng(2013);
  const O = outline && outline.length >= 3 ? outline : rectOutline(80, 24);
  const isFront = front || (i => i === 0);
  const E = edges(O);

  slab(g, O, 0, H, P.wall);                                           // the shopping wings
  ring(g, O, 0.25, 0.45, H, 0.95, P.band);                            // maroon parapet band
  ring(g, O, 0.32, 0.1, H + 0.95, 0.1, P.cap);                        // capping on top of it
  roof(g, O, cinema, r);

  // two-storey shop galleries on the car park walls, plain walls behind
  const fronts = E.filter(e => isFront(e.i));
  for (const e of E) {
    if (isFront(e.i)) shopfront(g, e, galleryGaps[e.i]);
    else backWall(g, e, r);
  }

  // the cinema block, tall and dark, with the cinema names on it
  const K = cinema && cinema.length >= 3 ? cinema : rectOutline(26, 20).map(p => ({ x: p.x + (O[0].x + O[1].x) / 2, z: p.z + (O[0].z + O[1].z) / 2 }));
  cinemaBlock(g, K, faceTo || { x: 0, z: 0 });

  // the centre's name at the ends of the wings (the short walls facing out at either end of the C)
  const ends = E.filter(e => !isFront(e.i) && e.L > 12 && e.L < 30);
  for (const e of ends.slice(0, 3)) {
    const w = Math.min(e.L * 0.75, 15), m = { x: (e.a.x + e.b.x) / 2 + e.o.x * 0.32, z: (e.a.z + e.b.z) / 2 + e.o.z * 0.32 };
    signBoard(g, name.toUpperCase(), w, 1.7, m.x, H - 2.7, m.z, Math.atan2(e.o.x, e.o.z), '#c4262e', '#ffffff');
  }
  // shop name boards on the cladding over the canopy, on the car park wall nearest each mapped shop,
  // nudged along the wall so neighbouring boards never overlap
  const placed = new Map();
  for (const sh of shops) {
    const w = Math.min(6.2, Math.max(4, sh.n.length * 0.42));
    let near = null;
    for (const e of fronts.length ? fronts : E) {
      const t = Math.max(w / 2 + 1, Math.min(e.L - w / 2 - 1, (sh.x - e.a.x) * e.d.x + (sh.z - e.a.z) * e.d.z));
      const dd = Math.hypot(sh.x - e.a.x - e.d.x * t, sh.z - e.a.z - e.d.z * t);
      if (!near || dd < near.dd) near = { dd, t, e };
    }
    if (!near) continue;
    const { e } = near, list = placed.get(e) || []; let t = near.t;
    for (let k = 0; k < 8 && list.some(q => Math.abs(q.t - t) < (q.w + w) / 2 + 0.6); k++) {
      const q = list.find(q => Math.abs(q.t - t) < (q.w + w) / 2 + 0.6);
      t = q.t + Math.sign(t - q.t || 1) * ((q.w + w) / 2 + 0.6);
    }
    if (t < w / 2 || t > e.L - w / 2) continue;
    list.push({ t, w }); placed.set(e, list);
    const aboveDrive = galleryGaps[e.i]?.some(([a, b]) => t + w / 2 >= a - 0.5 && t - w / 2 <= b + 0.5);
    const signDepth = aboveDrive ? 0.27 : CANOPY_D + 0.1;
    signBoard(g, sh.n, w, 0.7, e.a.x + e.d.x * t + e.o.x * signDepth, CANOPY_Y - 0.5, e.a.z + e.d.z * t + e.o.z * signDepth, Math.atan2(e.o.x, e.o.z), '#ffffff', '#1b2a3a');
  }
  return g;
}
