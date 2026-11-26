/*
  Building sites beside the road. Each site is placed relative to the road, not by map coordinates,
  so it moves with the road if the route changes.

    u       stop position along the route where the site stands (route/route.js; milestone i sits at T[i])
    side    -1 left of the road (coast side in chapter 1, clear of the reading panel), +1 right
    offset  metres from the road centre to the middle of the building
    w, d    footprint width and depth in metres, including garden and fence
    turn    extra turn in radians; 0 faces the road square-on, negative turns the front towards arriving visitors
    front   distance from the middle of the building to where the path to the road starts (outside any front fence)
    pad     height of the level building pad above the road (m)
    kind    which model to build (building-site.js)

  The ground is levelled into a pad under each site with a gentle bank, a raised path runs straight from
  the front steps to the road edge, and plants keep clear of both. Pure maths, so the tests can check it.

  Real buildings should be labelled as such on the page. Any other building is a generic illustration.
*/
import { lat, K, SPU, T, roadY, sm } from '../../route/route.js';

const MPS = SPU * K, xc = u => lat(u) * K, zc = u => -u * MPS;
const ROAD_EDGE = 4.6;

export const SITES = [
  // No buildings yet. Add one line per site, for example:
  // { id: 'my-site', kind: 'my-model', u: T[10], side: -1, offset: 40, w: 30, d: 30, turn: 0, front: 15, pad: 0.4 }
]

/* world (x, z) to the site's own coordinates: lx across the front, lz out of the front door; and back */
export function toLocal(f, x, z) {
  const dx = x - f.x, dz = z - f.z, c = Math.cos(f.yaw), n = Math.sin(f.yaw);
  return { lx: dx * c - dz * n, lz: dx * n + dz * c };
}
export function toWorld(f, lx, lz) {
  const c = Math.cos(f.yaw), n = Math.sin(f.yaw);
  return { x: f.x + lx * c + lz * n, z: f.z - lx * n + lz * c };
}

/* where a site stands: centre, facing (local +Z out of the front door), pad height, and its path */
export function siteFrame(s) {
  const dx = xc(s.u + 0.01) - xc(s.u - 0.01), dz = zc(s.u + 0.01) - zc(s.u - 0.01), L = Math.hypot(dx, dz);
  const nx = -dz / L, nz = dx / L;                       // unit normal pointing to the right of the direction of travel
  const x = xc(s.u) + nx * s.side * s.offset, z = zc(s.u) + nz * s.side * s.offset;
  const fx = -s.side * nx, fz = -s.side * nz;            // from the building towards the road
  const f = { x, z, yaw: Math.atan2(fx, fz) - s.side * (s.turn || 0), y: roadY(s.u) + s.pad, roadY: roadY(s.u) };
  // path: from the front of the site straight to the near edge of the road
  const a = toWorld(f, 0, s.front ?? s.d / 2);
  const au = -a.z / MPS, b = { x: xc(au) + nx * s.side * ROAD_EDGE, z: zc(au) + nz * s.side * ROAD_EDGE };
  f.path = { a, b, len: Math.hypot(b.x - a.x, b.z - a.z) };
  return f;
}
export const FRAMES = SITES.map(s => ({ s, f: siteFrame(s) }));

/* distance from (x, z) to the path, and how far along it (0 at the steps, 1 at the road) */
function alongPath(p, x, z) {
  const vx = p.b.x - p.a.x, vz = p.b.z - p.a.z, k = Math.max(0, Math.min(1, ((x - p.a.x) * vx + (z - p.a.z) * vz) / (p.len * p.len)));
  return { k, dist: Math.hypot(x - (p.a.x + vx * k), z - (p.a.z + vz * k)) };
}

const BANK = 7;      // width of the grassy bank around a pad (m)
const PATH = 1.2;    // half width of the path to the road (m); a site may set pathW for a wider driveway
const halfW = s => s.pathW || PATH;

/* ground height after levelling for sites; y is the natural ground height */
export function siteGround(x, z, y) {
  for (const { s, f } of FRAMES) {
    const dx = x - f.x, dz = z - f.z; if (dx * dx + dz * dz > (s.offset + s.d + BANK) ** 2) continue;
    const { lx, lz } = toLocal(f, x, z);
    // the pad: level inside the footprint, easing back to the natural ground across the bank
    const ex = Math.max(0, Math.abs(lx) - s.w / 2), ez = Math.max(0, Math.abs(lz) - s.d / 2);
    const wPad = 1 - sm(Math.hypot(ex, ez), 0, BANK);
    if (wPad > 0) y = y + (f.y - y) * wPad;
    // the path: a raised walk from the steps to the road, sloping evenly between their heights
    const { k, dist } = alongPath(f.path, x, z);
    const wPath = 1 - sm(dist - halfW(s), 0, 3);
    if (wPath > 0 && k < 1) y = y + (f.y + (f.roadY - f.y) * k - y) * wPath;
  }
  return y;
}

/* true where a plant may grow: clear of every pad (plus margin) and every path */
export function clearOfSites(x, z, margin = 6) {
  for (const { s, f } of FRAMES) {
    const { lx, lz } = toLocal(f, x, z);
    if (Math.abs(lx) < s.w / 2 + margin && Math.abs(lz) < s.d / 2 + margin) return false;
    if (alongPath(f.path, x, z).dist < halfW(s) + margin) return false;
  }
  return true;
}

/* the path as a strip of points for drawing: pairs of [x, z] either side of the centre line */
export function pathStrip(f, n = 40, from = -1.1, to = 1.1) {
  // a strip running from the steps to the road, between two offsets across the centre line (m)
  const p = f.path, vx = (p.b.x - p.a.x) / p.len, vz = (p.b.z - p.a.z) / p.len, px = -vz, pz = vx, pts = [];
  for (let k = 0; k <= n; k++) { const t = k / n, cx = p.a.x + (p.b.x - p.a.x) * t, cz = p.a.z + (p.b.z - p.a.z) * t; pts.push([cx + px * from, cz + pz * from], [cx + px * to, cz + pz * to]); }
  return pts;
}
